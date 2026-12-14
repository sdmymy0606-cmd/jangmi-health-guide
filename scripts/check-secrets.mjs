#!/usr/bin/env node
// Claude Code PostToolUse 훅: Edit/Write 직후 바뀐 파일에 비밀값처럼 보이는 문자열이 있는지 검사한다.
//
// - 입력: 훅이 stdin으로 넘기는 JSON (tool_input.file_path 사용)
//   훅 없이 직접 실행할 때는 파일 경로를 인자로 줄 수 있다: node scripts/check-secrets.mjs <파일>...
// - 발견하면 한국어 경고를 stderr로 내고 종료 코드 2로 끝난다. (Claude Code가 경고를 Claude에게 전달한다)
// - 검사할 때마다 .claude/hooks.log 에 "시각 파일이름" 한 줄만 남긴다. 찾은 값은 어디에도 출력·기록하지 않는다.
// - .env.local 은 실제 키를 두는 곳이므로 검사하지 않는다.

import { appendFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const PROJECT_DIR =
  process.env.CLAUDE_PROJECT_DIR ?? resolve(dirname(fileURLToPath(import.meta.url)), "..");
const LOG_FILE = join(PROJECT_DIR, ".claude", "hooks.log");
const MAX_BYTES = 2 * 1024 * 1024; // 너무 큰 파일(빌드 결과 등)은 건너뛴다.

// 검사하지 않는 파일
const SKIP_BASENAMES = new Set([".env.local"]);

// 비밀값 패턴. 값 자체가 있어야 걸리도록 만들어, "service_role 키를 쓰지 않는다" 같은 안내 문구는 걸리지 않게 했다.
const PATTERNS = [
  {
    name: "Supabase secret 키 (sb_secret_...)",
    re: /sb_secret_[A-Za-z0-9_-]{6,}/,
  },
  {
    name: "service_role 키 대입",
    // SUPABASE_SERVICE_ROLE_KEY=값  /  serviceRoleKey: "값"  /  service_role = '값'
    re: /(^|[^A-Za-z])[A-Za-z_]*service_?role[A-Za-z_]*\s*[:=]\s*["'`]?[A-Za-z0-9._-]{8,}/im,
  },
  {
    name: "JWT 토큰 (eyJ...)",
    re: /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/,
  },
  {
    name: "비밀번호 대입",
    // password = "값"  /  dbPassword: '값'  /  DB_PASSWORD=값 (.env 형식)
    re: /(^|[^A-Za-z])[A-Za-z_]*(password|passwd|pwd)[A-Za-z_]*\s*[:=]\s*(["'`][^"'`\s]{4,}["'`]|[^\s"'`,;)]{4,}\s*$)/im,
  },
];

function readStdin() {
  try {
    return readFileSync(0, "utf8");
  } catch {
    return "";
  }
}

function targetFiles() {
  const args = process.argv.slice(2);
  if (args.length > 0) return args;
  const raw = readStdin();
  if (!raw.trim()) return [];
  try {
    const input = JSON.parse(raw);
    const p = input?.tool_input?.file_path ?? input?.tool_input?.path;
    return p ? [p] : [];
  } catch {
    return [];
  }
}

function log(fileLabel) {
  try {
    mkdirSync(dirname(LOG_FILE), { recursive: true });
    appendFileSync(LOG_FILE, `${new Date().toISOString()} ${fileLabel}\n`, "utf8");
  } catch {
    // 로그를 못 남겨도 검사는 계속한다.
  }
}

/** 찾은 패턴의 이름과 줄 번호만 돌려준다. 값은 돌려주지 않는다. */
function scan(text) {
  const lines = text.split(/\r?\n/);
  const findings = [];
  lines.forEach((line, i) => {
    for (const { name, re } of PATTERNS) {
      if (re.test(line)) findings.push({ name, line: i + 1 });
    }
  });
  return findings;
}

const problems = [];

for (const file of targetFiles()) {
  const abs = isAbsolute(file) ? file : resolve(PROJECT_DIR, file);
  const label = relative(PROJECT_DIR, abs).replaceAll("\\", "/") || basename(abs);

  if (SKIP_BASENAMES.has(basename(abs))) continue;
  if (!existsSync(abs) || !statSync(abs).isFile()) continue;
  if (statSync(abs).size > MAX_BYTES) continue;

  log(label);

  const findings = scan(readFileSync(abs, "utf8"));
  for (const f of findings) problems.push({ file: label, ...f });
}

if (problems.length > 0) {
  const lines = problems.map((p) => `  - ${p.file}:${p.line}  ${p.name}`);
  process.stderr.write(
    [
      "⚠️ 비밀값으로 보이는 문자열을 찾았습니다. (값은 보안을 위해 표시하지 않습니다)",
      ...lines,
      "비밀값은 .env.local 에만 두고, 코드·주석·문서·커밋에는 넣지 마세요.",
      "실수로 실제 키가 들어갔다면 해당 줄을 지우고, 이미 공유·커밋했다면 Supabase에서 키를 재발급하세요.",
    ].join("\n") + "\n"
  );
  process.exit(2);
}

process.exit(0);
