"use client";

export function TryDemo({
  onClick,
  disabled,
  label = "Try demo",
}: {
  onClick: () => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      className="btn btn-ghost try-demo"
      disabled={disabled}
      onClick={onClick}
    >
      {label}
    </button>
  );
}
