const TIERS = [
  { min: 90, label: "عالی", color: "#22c55e" },
  { min: 70, label: "خوب", color: "#3b82f6" },
  { min: 50, label: "متوسط", color: "#f59e0b" },
  { min: 0, label: "نیاز به بهبود", color: "#ef4444" },
];

export const scoreTier = (score: number) =>
  TIERS.find((tier) => score >= tier.min) ?? TIERS[TIERS.length - 1];

/**
 * نوار امتیاز. امتیاز می‌تواند از ۱۰۰ بیشتر شود؛ در این حالت مقیاس بزرگ
 * می‌شود و جای امتیاز پایه (۱۰۰) با یک خط مشخص می‌شود.
 */
export default function ScoreBar({ score }: { score: number }) {
  const value = Math.max(0, score);
  const scale = Math.max(100, Math.ceil(value / 25) * 25);
  const label = `امتیاز ${score.toLocaleString("fa-IR")}، امتیاز پایه ۱۰۰`;

  return (
    <span
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={scale}
      aria-valuenow={value}
      aria-valuetext={label}
      title={label}
      className="relative block h-2 w-full overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/[0.08]"
    >
      <span
        className="block h-full rounded-full transition-[width] duration-500"
        style={{
          width: `${(value / scale) * 100}%`,
          background: scoreTier(score).color,
        }}
      />
      {scale > 100 && (
        <span
          aria-hidden="true"
          className="absolute inset-y-0 w-0.5 bg-white dark:bg-slate-900"
          style={{ insetInlineStart: `${(100 / scale) * 100}%` }}
        />
      )}
    </span>
  );
}
