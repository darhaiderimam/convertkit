"use client";

export function BusyBar({
  label = "Working…",
  detail,
}: {
  label?: string;
  detail?: string;
}) {
  return (
    <div className="busy-bar" role="status" aria-live="polite">
      <span className="busy-bar__spinner" aria-hidden />
      <div>
        <strong>{label}</strong>
        {detail ? <span>{detail}</span> : null}
      </div>
    </div>
  );
}
