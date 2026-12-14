"use client";

// 정보 입력 화면. 값의 범위 확인은 하지 않고 서버가 돌려준 오류를 칸 아래에 보여 준다.

import { Button, Card, ErrorBox } from "@/components/ui";

export const EMPTY_FORM = {
  heightCm: "",
  weightKg: "",
  age: "",
  sex: "",
  activity: "",
  lastPeriodStart: "",
  cycleLength: "",
};

const SEX_OPTIONS = [
  { value: "female", label: "여성" },
  { value: "male", label: "남성" },
];

const ACTIVITY_OPTIONS = [
  { value: "sedentary", label: "거의 안 함", hint: "주로 앉아서 생활" },
  { value: "light", label: "가벼움", hint: "주 1~3회 운동" },
  { value: "moderate", label: "보통", hint: "주 3~5회 운동" },
  { value: "active", label: "많음", hint: "주 6~7회 운동" },
];

const inputClass = (hasError) =>
  `w-full rounded-xl border px-3 py-2.5 text-base focus:outline-none focus:ring-2 ${
    hasError
      ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
      : "border-stone-300 focus:border-rose-500 focus:ring-rose-200"
  }`;

function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1 text-sm text-rose-600">
      {message}
    </p>
  );
}

function TextField({ name, label, unit, optional, value, error, onChange, ...props }) {
  const errorId = `${name}-error`;
  return (
    <div>
      <label htmlFor={name} className="mb-1 block text-sm font-medium text-stone-700">
        {label}
        {optional && <span className="ml-1 font-normal text-stone-400">(선택)</span>}
      </label>
      <div className="relative">
        <input
          id={name}
          name={name}
          value={value}
          onChange={(e) => onChange(name, e.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className={`${inputClass(error)} ${unit ? "pr-12" : ""}`}
          {...props}
        />
        {unit && (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-stone-400">
            {unit}
          </span>
        )}
      </div>
      <FieldError id={errorId} message={error} />
    </div>
  );
}

// 카드처럼 생긴 선택 버튼 묶음 (라디오)
function ChoiceGroup({ name, label, options, value, error, onChange, columns }) {
  return (
    <fieldset>
      <legend className="mb-1 block text-sm font-medium text-stone-700">{label}</legend>
      <div className={`grid gap-2 ${columns}`}>
        {options.map((opt) => {
          const checked = value === opt.value;
          return (
            <label
              key={opt.value}
              className={`flex min-h-11 cursor-pointer flex-col justify-center rounded-xl border px-3 py-2 text-sm transition ${
                checked
                  ? "border-rose-500 bg-rose-50 text-rose-800 ring-1 ring-rose-500"
                  : error
                    ? "border-rose-300 bg-white hover:bg-stone-50"
                    : "border-stone-300 bg-white hover:bg-stone-50"
              }`}
            >
              <input
                type="radio"
                name={name}
                value={opt.value}
                checked={checked}
                onChange={() => onChange(name, opt.value)}
                className="sr-only"
              />
              <span className="font-semibold">{opt.label}</span>
              {opt.hint && <span className="text-xs text-stone-500">{opt.hint}</span>}
            </label>
          );
        })}
      </div>
      <FieldError id={`${name}-error`} message={error} />
    </fieldset>
  );
}

export default function HealthForm({ form, fieldErrors, formErrors, loading, onChange, onSubmit }) {
  function handleSubmit(e) {
    e.preventDefault();
    onSubmit();
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">정보 입력</h1>
        <p className="mt-1 text-sm text-stone-500">
          신체정보를 입력하면 BMI, 기초대사량, 하루 권장 칼로리를 알려 드려요.
        </p>
      </div>

      <Card>
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <TextField
              name="heightCm"
              label="키"
              unit="cm"
              inputMode="decimal"
              placeholder="160"
              value={form.heightCm}
              error={fieldErrors.heightCm}
              onChange={onChange}
            />
            <TextField
              name="weightKg"
              label="몸무게"
              unit="kg"
              inputMode="decimal"
              placeholder="55"
              value={form.weightKg}
              error={fieldErrors.weightKg}
              onChange={onChange}
            />
            <TextField
              name="age"
              label="나이"
              unit="세"
              inputMode="numeric"
              placeholder="30"
              value={form.age}
              error={fieldErrors.age}
              onChange={onChange}
            />
          </div>

          <ChoiceGroup
            name="sex"
            label="성별"
            options={SEX_OPTIONS}
            value={form.sex}
            error={fieldErrors.sex}
            onChange={onChange}
            columns="grid-cols-2"
          />

          <ChoiceGroup
            name="activity"
            label="활동량"
            options={ACTIVITY_OPTIONS}
            value={form.activity}
            error={fieldErrors.activity}
            onChange={onChange}
            columns="grid-cols-2 sm:grid-cols-4"
          />

          {form.sex === "female" && (
            <div className="space-y-4 rounded-xl bg-rose-50/60 p-4">
              <p className="text-sm text-stone-600">
                생리 정보를 넣으면 지금의 주기 단계를 추정해 가이드에 참고로 반영해요. 비워 두어도 됩니다.
              </p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TextField
                  name="lastPeriodStart"
                  label="마지막 생리 시작일"
                  optional
                  type="date"
                  value={form.lastPeriodStart}
                  error={fieldErrors.lastPeriodStart}
                  onChange={onChange}
                />
                <TextField
                  name="cycleLength"
                  label="평균 주기"
                  unit="일"
                  optional
                  inputMode="numeric"
                  placeholder="28"
                  value={form.cycleLength}
                  error={fieldErrors.cycleLength}
                  onChange={onChange}
                />
              </div>
            </div>
          )}

          <ErrorBox messages={formErrors} />

          <Button type="submit" loading={loading} loadingText="계산 중…" className="w-full">
            결과 보기
          </Button>
        </form>
      </Card>
    </div>
  );
}
