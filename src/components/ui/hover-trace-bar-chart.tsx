"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  Rectangle,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  type BarShapeProps,
  type CartesianViewBox,
} from "recharts";
import { useMotionValueEvent, useReducedMotion, useSpring } from "motion/react";
import NumberFlow from "@number-flow/react";

export interface HoverTraceDatum {
  key: string;
  label: string;
  shortLabel: string;
  value: number;
  hotValue?: number;
}

interface HoverTraceBarChartProps {
  data: HoverTraceDatum[];
  selectedKey: string;
  onSelectKey?: (key: string) => void;
}

interface HoverTraceLabelProps {
  viewBox?: CartesianViewBox;
  value: number;
  chartMargin: number;
}

function HoverTraceLabel({ viewBox, value, chartMargin }: HoverTraceLabelProps) {
  const x = viewBox?.x ?? 0;
  const y = viewBox?.y ?? 0;
  const formattedValue = value.toLocaleString("ru-RU");
  const width = Math.max(34, formattedValue.length * 10 + 14);

  return (
    <g>
      <rect
        x={x - chartMargin}
        y={y - 11}
        width={width}
        height={22}
        fill="var(--cta-bg)"
        rx={6}
      />
      <text
        className="font-mono text-xs"
        fontWeight={600}
        x={x - chartMargin + width / 2}
        y={y + 4}
        textAnchor="middle"
        fill="var(--cta-fg)"
      >
        {formattedValue}
      </text>
    </g>
  );
}

interface HoverTraceBarShapeProps extends BarShapeProps {
  highlightedIndex: number;
}

function HoverTraceBarShape(props: HoverTraceBarShapeProps) {
  const { x, y, width, height, index, isActive, highlightedIndex } = props;
  const active = isActive || index === highlightedIndex;

  return (
    <g style={{ cursor: "pointer" }}>
      <Rectangle
        x={x}
        y={0}
        width={width}
        height={200}
        fill="transparent"
        pointerEvents="all"
      />
      <Rectangle
        x={x}
        y={y}
        width={width}
        height={height}
        radius={6}
        fill="var(--cta-bg)"
        fillOpacity={active ? 1 : 0.22}
        stroke={isActive ? "var(--text-primary)" : undefined}
        strokeOpacity={isActive ? 0.35 : undefined}
        strokeWidth={isActive ? 1 : undefined}
        className="transition-opacity duration-200"
      />
    </g>
  );
}

export function HoverTraceBarChart({
  data,
  selectedKey,
  onSelectKey,
}: HoverTraceBarChartProps) {
  const [hoveredIndex, setHoveredIndex] = React.useState<number | null>(null);
  const [narrowChart, setNarrowChart] = React.useState(false);
  const chartWrapRef = React.useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  React.useEffect(() => {
    const el = chartWrapRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const update = () => setNarrowChart(el.clientWidth < 360);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  React.useEffect(() => {
    setHoveredIndex(null);
  }, [selectedKey]);

  const selectedIndex = React.useMemo(() => {
    const idx = data.findIndex((item) => item.key === selectedKey);
    return idx >= 0 ? idx : 0;
  }, [data, selectedKey]);

  const activeIndex = hoveredIndex ?? selectedIndex;
  const activeItem = data[activeIndex] ?? data[0];
  const chartMargin = narrowChart ? 36 : 48;

  const valueSpring = useSpring(activeItem.value, {
    stiffness: 120,
    damping: 22,
  });
  const [springValue, setSpringValue] = React.useState(activeItem.value);

  React.useEffect(() => {
    if (prefersReduced) {
      setSpringValue(activeItem.value);
      return;
    }
    valueSpring.set(activeItem.value);
  }, [activeItem.value, prefersReduced, valueSpring]);

  useMotionValueEvent(valueSpring, "change", (latest) => {
    if (!prefersReduced) {
      setSpringValue(Math.round(latest));
    }
  });

  const handleChartKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!data.length || !onSelectKey) return;
    let nextIdx: number | null = null;
    if (e.key === "ArrowRight") nextIdx = (selectedIndex + 1) % data.length;
    else if (e.key === "ArrowLeft")
      nextIdx = (selectedIndex - 1 + data.length) % data.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = data.length - 1;
    if (nextIdx !== null) {
      e.preventDefault();
      setHoveredIndex(null);
      onSelectKey(data[nextIdx].key);
    }
  };

  return (
    <div className="flex flex-col">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-sm font-medium text-[var(--text-muted)] sm:text-base">
            Тёплых контактов в день
          </div>
          <div className="mt-1.5 flex items-baseline gap-3">
            <span className="text-4xl font-semibold tracking-tight tabular-nums text-[var(--text-primary)] sm:text-5xl">
              <NumberFlow value={activeItem.value} locales="ru-RU" />
            </span>
            {activeItem.hotValue != null && (
              <span className="text-base font-medium tabular-nums text-[var(--text-secondary)] sm:text-lg">
                · {activeItem.hotValue} горячих
              </span>
            )}
          </div>
        </div>

        <div className="text-left sm:text-right">
          <div className="text-lg font-semibold text-[var(--text-primary)] sm:text-xl">
            {activeItem.label}
          </div>
        </div>
      </div>

      <div
        ref={chartWrapRef}
        tabIndex={0}
        role="group"
        aria-label={`Динамика потока: ${activeItem.label}, ${activeItem.value} тёплых в день. Используйте стрелки влево и вправо для смены периода.`}
        onKeyDown={handleChartKeyDown}
        className="h-52 w-full rounded-xl focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-4 sm:h-60 [&_.recharts-surface]:outline-none [&_.recharts-wrapper]:outline-none [&_svg]:outline-none"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            accessibilityLayer={false}
            data={data}
            margin={{ top: 16, right: 12, left: chartMargin, bottom: 6 }}
            onMouseMove={(state) => {
              if (state?.activeTooltipIndex != null) {
                setHoveredIndex(Number(state.activeTooltipIndex));
              }
            }}
            onMouseLeave={() => setHoveredIndex(null)}
            onClick={(state) => {
              if (state?.activeTooltipIndex != null && onSelectKey) {
                const clicked = data[Number(state.activeTooltipIndex)];
                if (clicked) {
                  onSelectKey(clicked.key);
                }
              }
            }}
          >
            <XAxis
              dataKey="shortLabel"
              interval={0}
              tickLine={false}
              tickMargin={10}
              axisLine={false}
              tickFormatter={(value: string) =>
                narrowChart
                  ? value === "Август"
                    ? "Авг"
                    : value === "Запуск"
                      ? "Зап"
                      : value
                  : value
              }
              tick={{ fill: "var(--text-secondary)", fontSize: narrowChart ? 12 : 13, fontWeight: 500 }}
            />

            <Tooltip cursor={false} content={() => null} />

            <Bar
              dataKey="value"
              radius={6}
              maxBarSize={46}
              shape={(props: BarShapeProps) => (
                <HoverTraceBarShape
                  {...props}
                  highlightedIndex={activeIndex}
                />
              )}
              activeBar={(props: BarShapeProps) => (
                <HoverTraceBarShape
                  {...props}
                  highlightedIndex={activeIndex}
                />
              )}
            />

            <ReferenceLine
              y={prefersReduced ? activeItem.value : springValue}
              stroke="var(--text-primary)"
              strokeDasharray="3 3"
              strokeOpacity={0.55}
              label={<HoverTraceLabel value={activeItem.value} chartMargin={chartMargin} />}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
