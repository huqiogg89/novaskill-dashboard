"use client";

import * as React from "react";
import type { FunnelKey, FunnelSeries } from "@/data/novaskill";

interface VerticalFunnelCardProps {
  activeFunnel: FunnelSeries;
  funnelKey: FunnelKey;
  onChangeFunnel: (key: FunnelKey) => void;
  hintSlot?: React.ReactNode;
}

const BAR_OPACITIES = [0.95, 0.72, 0.5, 0.34] as const;

function pctWidth(pct: number): number {
  return Number((36 + (Math.max(0, Math.min(100, pct)) / 100) * 64).toFixed(2));
}

export function VerticalFunnelCard({
  activeFunnel,
  funnelKey,
  onChangeFunnel,
  hintSlot,
}: VerticalFunnelCardProps) {
  const [hoveredStage, setHoveredStage] = React.useState<number | null>(null);
  const stages = activeFunnel.stages;

  return (
    <div className="flex h-full flex-col justify-between py-2 sm:py-3">
      {/* Header matching Flow Dynamics height & segmented tab sizing */}
      <div className="mb-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Воронка (из 100)
          </h2>
          {hintSlot}
        </div>

        <div
          role="tablist"
          aria-label="Выбор воронки"
          className="inline-flex w-fit rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1"
        >
          {(
            [
              { key: "hot", label: "Горячие" },
              { key: "warm", label: "Тёплые" },
            ] as const
          ).map((item) => {
            const active = funnelKey === item.key;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setHoveredStage(null);
                  onChangeFunnel(item.key);
                }}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] sm:text-base ${
                  active
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Synchronized row-by-row funnel + descriptions directly on canvas */}
      <div className="flex flex-1 flex-col justify-center">
        {stages.map((stage, idx) => {
          const wPct = pctWidth(stage.conversionFromStartPct);
          const nextStage = stages[idx + 1];
          const nextWPct = nextStage ? pctWidth(nextStage.conversionFromStartPct) : null;
          const isHighlighted = hoveredStage === idx;
          const isDimmed = hoveredStage !== null && !isHighlighted;
          const neckDimmed =
            hoveredStage !== null && hoveredStage !== idx && hoveredStage !== idx + 1;

          const barOpacity = isHighlighted
            ? Math.min(1, BAR_OPACITIES[idx] + 0.14)
            : isDimmed
              ? BAR_OPACITIES[idx] * 0.25
              : BAR_OPACITIES[idx];

          return (
            <React.Fragment key={stage.label}>
              <button
                type="button"
                aria-pressed={isHighlighted}
                onMouseEnter={() => setHoveredStage(idx)}
                onMouseLeave={() => setHoveredStage(null)}
                onClick={() => setHoveredStage((prev) => (prev === idx ? null : idx))}
                className="grid w-full cursor-pointer grid-cols-12 items-center gap-3 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-2 sm:gap-5"
              >
                {/* Left: Centered funnel segment */}
                <div className="relative z-10 col-span-5 flex items-center justify-center sm:col-span-5">
                  <div
                    style={{ width: `${wPct}%` }}
                    className="relative flex h-12 items-center justify-center overflow-hidden rounded-[10px] transition-[width] duration-300 ease-out sm:h-[52px]"
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        backgroundColor: "var(--cta-bg)",
                        opacity: barOpacity,
                      }}
                      className="absolute inset-0 transition-opacity duration-200"
                    />
                    <span
                      style={{
                        backgroundColor: "var(--bg-canvas)",
                        color: "var(--text-primary)",
                        opacity: isDimmed ? 0.45 : 0.96,
                      }}
                      className="relative z-10 rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums shadow-xs transition-opacity duration-200"
                    >
                      {stage.conversionFromStartPct}%
                    </span>
                  </div>
                </div>

                {/* Right: Synchronized description block */}
                <div
                  className={`col-span-7 rounded-xl px-2.5 py-1.5 transition-[background-color,opacity,box-shadow] duration-200 sm:col-span-7 sm:px-3 ${
                    isHighlighted
                      ? "bg-[var(--bg-surface)]/80 opacity-100 shadow-xs"
                      : isDimmed
                        ? "opacity-30"
                        : "opacity-100 hover:bg-[var(--bg-surface)]/55"
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-medium leading-tight text-[var(--text-secondary)] sm:text-sm">
                      {stage.label}
                    </span>
                    <span className="shrink-0 text-base font-semibold tabular-nums text-[var(--text-primary)] sm:text-lg">
                      {stage.count}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-[var(--text-muted)] sm:text-[13px]">
                    {idx === 0
                      ? "Стартовая база ТЗ"
                      : `${stage.stepConversionPct}% от предыдущего шага`}
                  </div>
                </div>
              </button>

              {/* Tapered transition connector flush between Stage i and Stage i+1 */}
              {nextWPct !== null && (
                <div className="-my-1 grid grid-cols-12 items-center gap-3 sm:gap-5">
                  <div className="col-span-5 sm:col-span-5">
                    <svg
                      viewBox="0 0 100 24"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                      style={{ opacity: neckDimmed ? 0.18 : 0.65 }}
                      className="block h-7 w-full transition-opacity duration-200 sm:h-8"
                    >
                      <defs>
                        <linearGradient
                          id={`funnel-neck-${idx}`}
                          x1="0%"
                          y1="0%"
                          x2="0%"
                          y2="100%"
                        >
                          <stop
                            offset="0%"
                            stopColor="var(--cta-bg)"
                            stopOpacity={BAR_OPACITIES[idx]}
                          />
                          <stop
                            offset="100%"
                            stopColor="var(--cta-bg)"
                            stopOpacity={BAR_OPACITIES[idx + 1]}
                          />
                        </linearGradient>
                      </defs>
                      <polygon
                        points={`${50 - wPct / 2},0 ${50 + wPct / 2},0 ${50 + nextWPct / 2},24 ${50 - nextWPct / 2},24`}
                        fill={`url(#funnel-neck-${idx})`}
                      />
                    </svg>
                  </div>
                  <div className="col-span-7 sm:col-span-7" />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
