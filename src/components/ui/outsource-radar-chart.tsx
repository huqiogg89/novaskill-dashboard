"use client";

import * as React from "react";
import { motion, useInView } from "motion/react";

export interface OutsourceAxisMetric {
  key: string;
  axisTitle: string;
  axisShortValue: string;
  /** Normalized 0..100 fill radius on the 6-axis hexagon */
  scorePct: number;
  title: string;
  primaryValue: string;
  primaryUnit?: string;
  secondaryDetail: string;
  extraNote?: string;
}

interface OutsourceRadarChartProps {
  metrics: OutsourceAxisMetric[];
  hintSlot?: React.ReactNode;
}

const CX = 230;
const CY = 180;
const RADIUS = 108;
const RINGS = [0.25, 0.5, 0.75, 1];
const ANGLES = [-90, -30, 30, 90, 150, 210].map((deg) => (deg * Math.PI) / 180);

function polarPoint(angleRad: number, ratio: number): [number, number] {
  return [
    CX + Math.cos(angleRad) * RADIUS * ratio,
    CY + Math.sin(angleRad) * RADIUS * ratio,
  ];
}

function ringPoints(ratio: number): string {
  return ANGLES.map((a) => polarPoint(a, ratio).map((n) => n.toFixed(1)).join(",")).join(" ");
}

export function OutsourceRadarChart({ metrics, hintSlot }: OutsourceRadarChartProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const tabRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const inView = useInView(containerRef, { once: true, amount: 0.25 });
  const [selectedIndex, setSelectedIndex] = React.useState<number>(0);
  const [hoveredIndex, setHoveredIndex] = React.useState<number | null>(null);
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const show = ready || inView;
  const activeIndex = hoveredIndex ?? selectedIndex;
  const activeMetric = metrics[activeIndex] ?? metrics[0];

  const vertices = React.useMemo(
    () =>
      metrics.map((m, idx) => {
        const angle = ANGLES[idx] ?? ANGLES[0];
        const ratio = Math.max(0.16, Math.min(1, m.scorePct / 100));
        return [
          Math.cos(angle) * RADIUS * ratio,
          Math.sin(angle) * RADIUS * ratio,
        ] as [number, number];
      }),
    [metrics]
  );

  const polygonPoints = vertices
    .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");

  const labelAnchors: Array<{ x: number; y: number; anchor: "middle" | "start" | "end" }> = [
    { x: CX, y: CY - RADIUS - 28, anchor: "middle" },
    {
      x: CX + Math.cos(ANGLES[1]) * (RADIUS + 20),
      y: CY + Math.sin(ANGLES[1]) * (RADIUS + 20) - 6,
      anchor: "start",
    },
    {
      x: CX + Math.cos(ANGLES[2]) * (RADIUS + 20),
      y: CY + Math.sin(ANGLES[2]) * (RADIUS + 20) + 4,
      anchor: "start",
    },
    { x: CX, y: CY + RADIUS + 24, anchor: "middle" },
    {
      x: CX + Math.cos(ANGLES[4]) * (RADIUS + 20),
      y: CY + Math.sin(ANGLES[4]) * (RADIUS + 20) + 4,
      anchor: "end",
    },
    {
      x: CX + Math.cos(ANGLES[5]) * (RADIUS + 20),
      y: CY + Math.sin(ANGLES[5]) * (RADIUS + 20) - 6,
      anchor: "end",
    },
  ];

  return (
    <div
      ref={containerRef}
      className="mt-4 grid grid-cols-1 items-center gap-6 lg:grid-cols-12"
    >
      {/* Left: Monochrome open-canvas glowing Radar chart */}
      <div className="relative flex items-center justify-center lg:col-span-7">
        {hintSlot && (
          <div className="absolute right-4 top-0 z-10 sm:right-8">
            {hintSlot}
          </div>
        )}

        <svg
          viewBox="0 0 460 360"
          className="h-auto w-full max-w-[460px] select-none overflow-visible"
          role="img"
          aria-label="Радар показателей текущего аутсорса"
        >
          <defs>
            <radialGradient id="outsource-radar-fill" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="var(--cta-bg)" stopOpacity="0.28" />
              <stop offset="100%" stopColor="var(--cta-bg)" stopOpacity="0.07" />
            </radialGradient>
            <filter id="outsource-radar-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Dashed concentric hexagons */}
          {RINGS.map((ratio) => (
            <polygon
              key={ratio}
              points={ringPoints(ratio)}
              fill="none"
              stroke="var(--border-strong)"
              strokeWidth={1}
              strokeDasharray="3 3"
              opacity={0.7}
            />
          ))}

          {/* Radial spokes */}
          {ANGLES.map((angle, i) => {
            const [ox, oy] = polarPoint(angle, 1);
            const activeSpoke = activeIndex === i;
            return (
              <line
                key={i}
                x1={CX}
                y1={CY}
                x2={ox}
                y2={oy}
                stroke={activeSpoke ? "var(--cta-bg)" : "var(--border-strong)"}
                strokeWidth={activeSpoke ? 1.5 : 1}
                strokeDasharray={activeSpoke ? undefined : "3 3"}
                opacity={activeSpoke ? 0.6 : 0.55}
              />
            );
          })}

          {/* Expanding monochrome polygon from exact center (0,0) */}
          <g transform={`translate(${CX}, ${CY})`}>
            <motion.g
              initial={{ scale: 0, opacity: 0 }}
              animate={show ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            >
              <polygon
                points={polygonPoints}
                fill="url(#outsource-radar-fill)"
                stroke="var(--cta-bg)"
                strokeWidth={2.25}
                strokeLinejoin="round"
                filter="url(#outsource-radar-glow)"
              />

              {vertices.map(([vx, vy], idx) => {
                const highlighted = activeIndex === idx;
                return (
                  <g
                    key={metrics[idx]?.key ?? idx}
                    style={{ cursor: "pointer" }}
                    onMouseEnter={() => setHoveredIndex(idx)}
                    onMouseLeave={() => setHoveredIndex(null)}
                    onClick={() => setSelectedIndex(idx)}
                  >
                    <circle cx={vx} cy={vy} r={22} fill="transparent" />
                    {highlighted && (
                      <circle
                        cx={vx}
                        cy={vy}
                        r={12}
                        fill="var(--cta-bg)"
                        opacity={0.18}
                      />
                    )}
                    <circle
                      cx={vx}
                      cy={vy}
                      r={highlighted ? 6.5 : 4.5}
                      fill={highlighted ? "var(--cta-bg)" : "var(--bg-canvas)"}
                      stroke="var(--cta-bg)"
                      strokeWidth={2.25}
                    />
                  </g>
                );
              })}
            </motion.g>
          </g>

          {/* Unclipped interactive outer axis labels */}
          {metrics.map((m, idx) => {
            const pos = labelAnchors[idx] ?? labelAnchors[0];
            const highlighted = activeIndex === idx;
            return (
              <g
                key={m.key}
                style={{ cursor: "pointer" }}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                onClick={() => setSelectedIndex(idx)}
              >
                <text
                  x={pos.x}
                  y={pos.y}
                  textAnchor={pos.anchor}
                  fill={highlighted ? "var(--text-primary)" : "var(--text-muted)"}
                  className="text-[13px] font-medium transition-colors"
                >
                  {m.axisTitle}
                </text>
                <text
                  x={pos.x}
                  y={pos.y + 17}
                  textAnchor={pos.anchor}
                  fill="var(--text-primary)"
                  opacity={highlighted ? 1 : 0.85}
                  className="text-[13px] font-semibold tabular-nums transition-opacity"
                >
                  {m.axisShortValue}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Right: Single monochrome Spotlight Inspector */}
      <div className="flex flex-col justify-center space-y-4 lg:col-span-5 lg:pl-2">
        <div className="space-y-2">
          <div className="text-sm font-medium text-[var(--text-muted)] sm:text-base">
            {activeMetric.title}
          </div>
          <div className="flex flex-wrap items-baseline gap-2.5">
            <span className="text-4xl font-semibold tracking-tight tabular-nums text-[var(--text-primary)] sm:text-5xl">
              {activeMetric.primaryValue}
            </span>
            {activeMetric.primaryUnit && (
              <span className="text-lg font-normal text-[var(--text-secondary)] sm:text-xl">
                {activeMetric.primaryUnit}
              </span>
            )}
          </div>
        </div>

        <p className="text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
          {activeMetric.secondaryDetail}
        </p>

        {activeMetric.extraNote && (
          <p className="text-sm text-[var(--text-muted)] sm:text-base">
            {activeMetric.extraNote}
          </p>
        )}

        {/* Minimal monochrome pagination dots */}
        <div
          className="flex items-center gap-2 pt-2"
          role="tablist"
          aria-label="Точки графика аутсорса"
          onKeyDown={(e) => {
            if (!metrics.length) return;
            let nextIdx: number | null = null;
            if (e.key === "ArrowRight") nextIdx = (activeIndex + 1) % metrics.length;
            else if (e.key === "ArrowLeft")
              nextIdx = (activeIndex - 1 + metrics.length) % metrics.length;
            else if (e.key === "Home") nextIdx = 0;
            else if (e.key === "End") nextIdx = metrics.length - 1;
            if (nextIdx !== null) {
              e.preventDefault();
              setSelectedIndex(nextIdx);
              tabRefs.current[nextIdx]?.focus();
            }
          }}
        >
          {metrics.map((m, idx) => {
            const active = activeIndex === idx;
            return (
              <button
                key={m.key}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={m.title}
                onClick={() => setSelectedIndex(idx)}
                className="inline-flex h-8 items-center justify-center rounded-full px-1.5 transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
              >
                <span
                  className={`block h-2 rounded-full transition-[width,background-color] ${
                    active
                      ? "w-6 bg-[var(--cta-bg)]"
                      : "w-2 bg-[var(--border-strong)] hover:bg-[var(--text-muted)]"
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
