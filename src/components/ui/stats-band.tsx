"use client";

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { HelpCircle } from "lucide-react";
import { animate, useInView } from "motion/react";

export type StatVisual =
  | { kind: "trend"; values: number[] }
  | { kind: "bars"; values: number[]; highlightFromIndex?: number };

export interface StatItem {
  label: string;
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  detailLines: string[];
  contextLines: string[];
  visual?: StatVisual;
}

export interface StatsBandProps {
  title: string;
  description?: string;
  hintText?: string;
  stats: StatItem[];
  duration?: number;
  locale?: string;
}

const ENTER_EASE = [0.16, 1, 0.3, 1] as const;
const STAGGER = 0.09;
const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";

const subscribeReduced = (onChange: () => void) => {
  const query = window.matchMedia(REDUCE_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

function useReducedMotionSafe() {
  return useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCE_QUERY).matches,
    () => false
  );
}

function CountUp({
  stat,
  run,
  delay,
  duration,
  reduced,
  locale,
}: {
  stat: StatItem;
  run: boolean;
  delay: number;
  duration: number;
  reduced: boolean;
  locale: string;
}) {
  const liveRef = useRef<HTMLSpanElement>(null);
  const doneRef = useRef(false);

  const formatter = useMemo(
    () =>
      new Intl.NumberFormat(locale, {
        minimumFractionDigits: stat.decimals ?? 0,
        maximumFractionDigits: stat.decimals ?? 0,
        numberingSystem: "latn",
      }),
    [locale, stat.decimals]
  );

  const finalText = formatter.format(stat.value);

  useLayoutEffect(() => {
    if (reduced || doneRef.current || !liveRef.current) return;
    liveRef.current.textContent = formatter.format(0);
  }, [formatter, reduced]);

  useEffect(() => {
    const node = liveRef.current;
    if (!node) return;
    if (reduced) {
      node.textContent = finalText;
      doneRef.current = true;
      return;
    }
    if (!run || doneRef.current) return;

    const controls = animate(0, stat.value, {
      duration,
      delay,
      ease: ENTER_EASE,
      onUpdate: (latest) => {
        node.textContent = formatter.format(latest);
      },
      onComplete: () => {
        node.textContent = finalText;
        doneRef.current = true;
      },
    });
    return () => controls.stop();
  }, [run, reduced, stat.value, delay, duration, formatter, finalText]);

  return (
    <>
      <span className="sr-only">
        {stat.prefix}
        {finalText}
        {stat.suffix}
      </span>
      <span className="inline-flex items-baseline gap-1 tabular-nums" aria-hidden="true">
        {stat.prefix && (
          <span className="text-2xl font-medium text-[var(--text-secondary)] sm:text-3xl">
            {stat.prefix}
          </span>
        )}
        <span className="relative inline-block">
          <span className="invisible">{finalText}</span>
          <span ref={liveRef} className="absolute inset-0">
            {finalText}
          </span>
        </span>
        {stat.suffix && (
          <span className="ml-0.5 text-lg font-medium text-[var(--text-secondary)] sm:text-xl">
            {stat.suffix}
          </span>
        )}
      </span>
    </>
  );
}

function TrendSpark({ values, active }: { values: number[]; active: boolean }) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => [
    values.length > 1 ? (i / (values.length - 1)) * 100 : 100,
    46 - ((v - min) / span) * 38,
  ]);
  const d = pts
    .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(" ");
  const [endX, endY] = pts[pts.length - 1];

  return (
    <div className="relative h-14 w-full">
      <svg viewBox="0 0 100 52" preserveAspectRatio="none" className="h-full w-full overflow-visible">
        <path
          d={`${d} L100 52 L0 52 Z`}
          fill="currentColor"
          className={`transition-opacity duration-200 ${
            active ? "text-[var(--text-primary)] opacity-15" : "text-[var(--text-muted)] opacity-5"
          }`}
        />
        <path
          d={d}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          vectorEffect="non-scaling-stroke"
          className={`transition-colors duration-200 ${
            active ? "text-[var(--text-primary)]" : "text-[var(--text-secondary)]"
          }`}
        />
      </svg>
      <span
        className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--cta-bg)]"
        style={{ left: `${endX}%`, top: `${(endY / 52) * 100}%` }}
      />
    </div>
  );
}

function BarsSpark({
  values,
  highlightFromIndex = 0,
  active,
}: {
  values: number[];
  highlightFromIndex?: number;
  active: boolean;
}) {
  const max = Math.max(...values) || 1;
  return (
    <div className="flex h-14 items-end gap-[3px]">
      {values.map((v, i) => {
        const pct = Math.max(14, Math.round((v / max) * 100));
        const emphasized = i >= highlightFromIndex;
        return (
          <span
            key={i}
            className="flex-1 rounded-[2px] transition-[background-color,opacity] duration-200"
            style={{
              height: `${pct}%`,
              backgroundColor:
                active || emphasized ? "var(--cta-bg)" : "var(--bg-muted)",
              opacity: active ? (emphasized ? 1 : 0.65) : emphasized ? 0.9 : 0.75,
            }}
          />
        );
      })}
    </div>
  );
}

export function StatsBand({
  title,
  description,
  hintText,
  stats,
  duration = 1.1,
  locale = "ru-RU",
}: StatsBandProps) {
  const listRef = useRef<HTMLDListElement>(null);
  const inView = useInView(listRef, { once: true, amount: 0.25 });
  const reduced = useReducedMotionSafe();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [hintOpen, setHintOpen] = useState(false);
  const hintRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!hintOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (hintRef.current && !hintRef.current.contains(e.target as Node)) {
        setHintOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setHintOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [hintOpen]);

  return (
    <div className="flex h-full flex-col justify-between">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {title}
          </h1>
          {description && (
            <p className="mt-2 text-sm text-[var(--text-secondary)] sm:text-base">
              {description}
            </p>
          )}
        </div>

        {hintText && (
          <div
            ref={hintRef}
            className="relative shrink-0"
            onMouseEnter={() => setHintOpen(true)}
            onMouseLeave={() => setHintOpen(false)}
          >
            <button
              type="button"
              onClick={() => setHintOpen((prev) => !prev)}
              aria-label="Подсказка"
              aria-expanded={hintOpen}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <HelpCircle className="h-5 w-5" strokeWidth={1.75} />
            </button>

            {hintOpen && (
              <div
                role="tooltip"
                style={{ backgroundColor: "var(--bg-surface)" }}
                className="absolute right-0 top-full z-30 mt-2 w-64 rounded-xl border border-[var(--border-strong)] p-3.5 text-sm leading-relaxed text-[var(--text-primary)] shadow-xl"
              >
                {hintText}
              </div>
            )}
          </div>
        )}
      </div>

      <dl
        ref={listRef}
        className="mt-6 grid grid-cols-1 divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)] sm:grid-cols-3 sm:divide-x sm:divide-y-0"
      >
        {stats.map((stat, index) => {
          const isActive = activeIndex === index;
          const lines = isActive ? stat.contextLines : stat.detailLines;
          return (
            <div
              key={stat.label}
              onMouseEnter={() => setActiveIndex(index)}
              onMouseLeave={() => setActiveIndex((prev) => (prev === index ? null : prev))}
              onClick={() => setActiveIndex((prev) => (prev === index ? null : index))}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setActiveIndex((prev) => (prev === index ? null : index));
                }
              }}
              onFocus={() => setActiveIndex(index)}
              onBlur={() => setActiveIndex((prev) => (prev === index ? null : prev))}
              tabIndex={0}
              role="button"
              aria-pressed={isActive}
              className="group cursor-pointer rounded-xl py-5 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-2 sm:px-5 sm:py-6 first:sm:pl-0 last:sm:pr-0"
            >
              <dt className="text-sm font-medium text-[var(--text-muted)] sm:text-base">
                {stat.label}
              </dt>
              <dd className="mt-2 text-4xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-5xl">
                <CountUp
                  stat={stat}
                  run={inView}
                  delay={index * STAGGER}
                  duration={duration}
                  reduced={reduced}
                  locale={locale}
                />
              </dd>

              {stat.visual && (
                <dd className="mt-4" aria-hidden="true">
                  {stat.visual.kind === "trend" ? (
                    <TrendSpark values={stat.visual.values} active={isActive} />
                  ) : (
                    <BarsSpark
                      values={stat.visual.values}
                      highlightFromIndex={stat.visual.highlightFromIndex}
                      active={isActive}
                    />
                  )}
                </dd>
              )}

              <dd className="mt-3.5 min-h-[4.25rem] space-y-1 text-sm leading-snug">
                {lines.map((line, lineIdx) => (
                  <div
                    key={lineIdx}
                    className={
                      isActive
                        ? "font-medium text-[var(--text-primary)]"
                        : "text-[var(--text-muted)]"
                    }
                  >
                    {line}
                  </div>
                ))}
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
