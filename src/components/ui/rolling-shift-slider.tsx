"use client";

import * as React from "react";
import NumberFlow from "@number-flow/react";

interface RollingShiftSliderProps {
  id?: string;
  label?: string;
  min?: number;
  max?: number;
  value: number;
  onChange: (value: number) => void;
}

export function RollingShiftSlider({
  id = "shift-slider",
  label = "Менеджеров в смене",
  min = 4,
  max = 12,
  value,
  onChange,
}: RollingShiftSliderProps) {
  const [dragging, setDragging] = React.useState(false);
  const [dragValue, setDragValue] = React.useState<number | null>(null);

  const clamped = Math.max(min, Math.min(max, value));
  const visualValue = dragging && dragValue !== null ? dragValue : clamped;
  const span = Math.max(1, max - min);
  const pct = ((visualValue - min) / span) * 100;

  const commitRelease = React.useCallback(() => {
    setDragValue((current) => {
      if (current !== null) {
        const snapped = Math.max(min, Math.min(max, Math.round(current)));
        if (snapped !== clamped) {
          onChange(snapped);
        }
      }
      return null;
    });
    setDragging(false);
  }, [clamped, max, min, onChange]);

  React.useEffect(() => {
    if (!dragging) return;
    window.addEventListener("pointerup", commitRelease);
    window.addEventListener("pointercancel", commitRelease);
    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    let next: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") next = clamped + 1;
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = clamped - 1;
    else if (e.key === "Home") next = min;
    else if (e.key === "End") next = max;
    if (next !== null) {
      e.preventDefault();
      const bounded = Math.max(min, Math.min(max, next));
      if (bounded !== clamped) {
        onChange(bounded);
      }
    }
  };

  return () => {
      window.removeEventListener("pointerup", commitRelease);
      window.removeEventListener("pointercancel", commitRelease);
    };
  }, [dragging, commitRelease]);

  const steps = React.useMemo(
    () => Array.from({ length: span + 1 }, (_, i) => min + i),
    [min, span]
  );

  const handleRangeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.valueAsNumber;
    if (Number.isNaN(raw)) return;
    if (dragging) {
      setDragValue(raw);
    }
    const rounded = Math.max(min, Math.min(max, Math.round(raw)));
    if (rounded !== clamped) {
      onChange(rounded);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    let next: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") next = clamped + 1;
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = clamped - 1;
    else if (e.key === "Home") next = min;
    else if (e.key === "End") next = max;
    if (next !== null) {
      e.preventDefault();
      const bounded = Math.max(min, Math.min(max, next));
      if (bounded !== clamped) {
        onChange(bounded);
      }
    }
  };

  return (
    <div className="pt-11 pb-1">
      {/* Padded by half-thumb width (12px = px-3) so native range thumb center aligns 1:1 with 0%..100% */}
      <div className="relative px-3">
        <div className="relative flex h-8 items-center">
          {/* Floating digit strictly centered above thumb; "чел." anchored to its right */}
          <div
            aria-hidden="true"
            style={{ left: `${pct}%` }}
            className={`pointer-events-none absolute -top-10 -translate-x-1/2 whitespace-nowrap ${
              dragging ? "" : "transition-[left] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
            }`}
          >
            <span className="relative inline-block text-2xl font-semibold tracking-tight tabular-nums text-[var(--text-primary)] sm:text-3xl">
              <NumberFlow value={clamped} locales="ru-RU" />
              <span className="absolute bottom-0.5 left-full ml-1 text-xs font-medium text-[var(--text-muted)] sm:text-sm">
                чел.
              </span>
            </span>
          </div>

          {/* Custom monochrome track & filled bar */}
          <div
            aria-hidden="true"
            className="pointer-events-none relative h-2 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]"
          >
            <div
              style={{ width: `${pct}%` }}
              className={`h-full rounded-full bg-[var(--cta-bg)] ${
                dragging ? "" : "transition-[width] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
              }`}
            />
          </div>

          {/* Custom ringed monochrome thumb */}
          <div
            aria-hidden="true"
            style={{ left: `${pct}%` }}
            className={`pointer-events-none absolute top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[var(--bg-surface)] bg-[var(--cta-bg)] shadow-md ring-2 ring-[var(--cta-bg)]/25 ${
              dragging
                ? "scale-110 ring-[var(--cta-bg)]/45"
                : "transition-[left,transform] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
            }`}
          />
        </div>

        {/* Continuous native range overlay covering exact padded width */}
        <input
          id={id}
          aria-label={label}
          type="range"
          min={min}
          max={max}
          step={0.01}
          value={visualValue}
          onChange={handleRangeChange}
          onKeyDown={handleKeyDown}
          onPointerDown={() => setDragging(true)}
          onPointerUp={commitRelease}
          onPointerCancel={commitRelease}
          onBlur={commitRelease}
          className="absolute inset-0 z-10 h-8 w-full cursor-pointer opacity-0"
        />

        {/* Subtle clickable dot ticks aligned at exact center X% below each position */}
        <div className="relative mt-2.5 h-5">
          {steps.map((stepVal) => {
            const tickPct = ((stepVal - min) / span) * 100;
            const isCurrent = stepVal === clamped;
            const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    let next: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") next = clamped + 1;
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = clamped - 1;
    else if (e.key === "Home") next = min;
    else if (e.key === "End") next = max;
    if (next !== null) {
      e.preventDefault();
      const bounded = Math.max(min, Math.min(max, next));
      if (bounded !== clamped) {
        onChange(bounded);
      }
    }
  };

  return (
              <button
                key={stepVal}
                type="button"
                aria-label={`${stepVal} чел.`}
                style={{ left: `${tickPct}%` }}
                onClick={() => {
                  setDragging(false);
                  setDragValue(null);
                  onChange(stepVal);
                }}
                className="group absolute top-0 flex h-7 w-7 -translate-x-1/2 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
              >
                <span
                  className={`block rounded-full transition-[background-color,transform] ${
                    isCurrent
                      ? "h-2 w-2 bg-[var(--text-primary)]"
                      : "h-1.5 w-1.5 bg-[var(--border-strong)] group-hover:scale-125 group-hover:bg-[var(--text-muted)]"
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
