"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, MotionConfig } from "motion/react";
import {
  BarChart3,
  FileText,
  HelpCircle,
  LayoutGrid,
  Menu,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import {
  FUNNEL_DATA,
  FunnelKey,
  LAUNCH_PEAK_METRICS,
  OUTSOURCE_TEAM_METRICS,
  PERIOD_DATA,
  PeriodKey,
  STAFFING_ASSUMPTIONS,
} from "@/data/novaskill";
import {
  calculateHeadcountSummary,
  calculateShiftScenario,
} from "@/lib/calculations";
import { RecommendationModal } from "@/components/RecommendationModal";
import { ThemeToggle } from "@/components/ThemeToggle";
import { StatsBand, type StatItem } from "@/components/ui/stats-band";
import { AmbientParticlesBackground } from "@/components/ui/ambient-particles-background";
import {
  HoverTraceBarChart,
  type HoverTraceDatum,
} from "@/components/ui/hover-trace-bar-chart";
import {
  OutsourceRadarChart,
  type OutsourceAxisMetric,
} from "@/components/ui/outsource-radar-chart";
import NumberFlow from "@number-flow/react";
import { VerticalFunnelCard } from "@/components/ui/vertical-funnel-card";
import { RollingShiftSlider } from "@/components/ui/rolling-shift-slider";

const PERIOD_KEYS: PeriodKey[] = ["june", "july", "august"];

const HERO_STATS: StatItem[] = [
  {
    label: "Рост за лето",
    value: 91,
    prefix: "+",
    suffix: "%",
    detailLines: ["Июнь → август", "Средний поток в день"],
    contextLines: [
      "92 → 176 тёплых в день",
      "9 → 18 горячих в день",
      "64% обращений вечером",
    ],
    visual: { kind: "trend", values: [92, 110, 127, 152, 176] },
  },
  {
    label: "Медиана ответа",
    value: 8,
    suffix: " ч 40 мин",
    detailLines: ["Первое касание", "Текущий аутсорс"],
    contextLines: [
      "6% за 15 минут",
      "34% за 3 часа",
      "65% встречает только бот",
    ],
    visual: {
      kind: "bars",
      values: [14, 18, 22, 28, 34, 42, 50, 60, 72, 82, 90, 100],
      highlightFromIndex: 8,
    },
  },
  {
    label: "Нужный штат",
    value: 12,
    suffix: " чел.",
    detailLines: ["График 5/2", "С учётом резерва"],
    contextLines: [
      "7 чел. в смене",
      "10 чел. — база (5/2)",
      "+2 чел. — резерв на пики",
    ],
    visual: {
      kind: "bars",
      values: [70, 70, 70, 70, 70, 70, 70, 85, 85, 85, 100, 100],
      highlightFromIndex: 10,
    },
  },
];

const FLOW_CHART_DATA: HoverTraceDatum[] = [
  {
    key: "june",
    label: "Июнь 2026",
    shortLabel: "Июнь",
    value: PERIOD_DATA.june.warmContactsPerDay,
    hotValue: PERIOD_DATA.june.hotLeadsPerDay,
  },
  {
    key: "july",
    label: "Июль 2026",
    shortLabel: "Июль",
    value: PERIOD_DATA.july.warmContactsPerDay,
    hotValue: PERIOD_DATA.july.hotLeadsPerDay,
  },
  {
    key: "august",
    label: "Август 2026",
    shortLabel: "Август",
    value: PERIOD_DATA.august.warmContactsPerDay,
    hotValue: PERIOD_DATA.august.hotLeadsPerDay,
  },
  {
    key: "launch-avg",
    label: "Запуск (среднее)",
    shortLabel: "Запуск",
    value: LAUNCH_PEAK_METRICS.avgWarmLaunchDay,
  },
  {
    key: "launch-peak",
    label: "Пик запуска (2 дня)",
    shortLabel: "Пик",
    value: LAUNCH_PEAK_METRICS.maxWarmLaunchDay,
    hotValue: LAUNCH_PEAK_METRICS.maxHotLaunchDay,
  },
];

function CrossedHelpIcon({ className = "h-4 w-4 shrink-0" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
      <path d="M12 17h.01" />
      <line x1="4" y1="20" x2="20" y2="4" />
    </svg>
  );
}

function SectionHint({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={wrapRef}
      className="relative shrink-0"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Подсказка"
        aria-expanded={open}
        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
      >
        <HelpCircle className="h-5 w-5" strokeWidth={1.75} />
      </button>
      {open && (
        <div
          role="tooltip"
          style={{ backgroundColor: "var(--bg-surface)" }}
          className="absolute right-0 top-full z-30 mt-2 w-64 rounded-xl border border-[var(--border-strong)] p-3.5 text-sm leading-relaxed text-[var(--text-primary)] shadow-xl"
        >
          {text}
        </div>
      )}
    </div>
  );
}

const OUTSOURCE_RADAR_METRICS: OutsourceAxisMetric[] = [
  {
    key: "shift",
    axisTitle: "Штат и смена",
    axisShortValue: `${OUTSOURCE_TEAM_METRICS.headcount} / ${OUTSOURCE_TEAM_METRICS.avgManagersPerShift.toLocaleString("ru-RU")}`,
    scorePct: 77,
    title: "Штат / в смене",
    primaryValue: `${OUTSOURCE_TEAM_METRICS.headcount} / ${OUTSOURCE_TEAM_METRICS.avgManagersPerShift.toLocaleString("ru-RU")}`,
    primaryUnit: "чел.",
    secondaryDetail: `${OUTSOURCE_TEAM_METRICS.headcount} человек в команде подрядчика, в смену выходят в среднем ${OUTSOURCE_TEAM_METRICS.avgManagersPerShift.toLocaleString("ru-RU")}.`,
  },
  {
    key: "activity",
    axisTitle: "Активность в день",
    axisShortValue: `${OUTSOURCE_TEAM_METRICS.activeHoursPerDay.toLocaleString("ru-RU")} ч`,
    scorePct: 89,
    title: "Активность в день",
    primaryValue: `${OUTSOURCE_TEAM_METRICS.activeHoursPerDay.toLocaleString("ru-RU")}`,
    primaryUnit: "ч",
    secondaryDetail: "Активного рабочего времени в день на 1 менеджера аутсорса.",
  },
  {
    key: "calls",
    axisTitle: "Звонки и минуты",
    axisShortValue: `${OUTSOURCE_TEAM_METRICS.callAttemptsPerManager} / ${OUTSOURCE_TEAM_METRICS.phoneMinutesPerDay} мин`,
    scorePct: 80,
    title: "Звонки и минуты в день",
    primaryValue: `${OUTSOURCE_TEAM_METRICS.callAttemptsPerManager} / ${OUTSOURCE_TEAM_METRICS.phoneMinutesPerDay}`,
    primaryUnit: "мин",
    secondaryDetail: `${OUTSOURCE_TEAM_METRICS.callAttemptsPerManager} попыток звонков и ${OUTSOURCE_TEAM_METRICS.phoneMinutesPerDay} минут разговоров в день.`,
  },
  {
    key: "messages",
    axisTitle: "Сообщения",
    axisShortValue: `${OUTSOURCE_TEAM_METRICS.messagesPerManager}`,
    scorePct: 82,
    title: "Сообщений в день",
    primaryValue: `${OUTSOURCE_TEAM_METRICS.messagesPerManager}`,
    primaryUnit: "в день",
    secondaryDetail: `${OUTSOURCE_TEAM_METRICS.messagesPerManager} сообщений и диалогов в день на 1 менеджера.`,
  },
  {
    key: "sla",
    axisTitle: "Ответ 15м / 3ч",
    axisShortValue: `${OUTSOURCE_TEAM_METRICS.answeredIn15MinPct}% / ${OUTSOURCE_TEAM_METRICS.answeredIn3HoursPct}%`,
    scorePct: OUTSOURCE_TEAM_METRICS.answeredIn3HoursPct,
    title: "Скорость ответа за 15 мин / 3 ч",
    primaryValue: `${OUTSOURCE_TEAM_METRICS.answeredIn15MinPct}% / ${OUTSOURCE_TEAM_METRICS.answeredIn3HoursPct}%`,
    secondaryDetail: `Только ${OUTSOURCE_TEAM_METRICS.answeredIn15MinPct}% обращений получают ответ за 15 минут и ${OUTSOURCE_TEAM_METRICS.answeredIn3HoursPct}% за 3 часа.`,
  },
  {
    key: "median",
    axisTitle: "Медиана и бот",
    axisShortValue: `${OUTSOURCE_TEAM_METRICS.medianFirstTouch}`,
    scorePct: 100 - OUTSOURCE_TEAM_METRICS.botOnlyFirstPct,
    title: "Медиана ответа и доля бота",
    primaryValue: OUTSOURCE_TEAM_METRICS.medianFirstTouch,
    secondaryDetail: `Медиана первого ответа живого менеджера — ${OUTSOURCE_TEAM_METRICS.medianFirstTouch}.`,
    extraNote: `На ${OUTSOURCE_TEAM_METRICS.botOnlyFirstPct}% входящих сначала отвечает только бот.`,
  },
];

const NAV_LINKS = [
  { href: "#overview", label: "Ключевые показатели", icon: LayoutGrid },
  { href: "#outsource", label: "Текущий аутсорс", icon: Users },
  { href: "#flow", label: "Динамика и воронка", icon: BarChart3 },
  { href: "#staffing", label: "Сценарий штата", icon: SlidersHorizontal },
] as const;

export function NovaSkillDashboard() {
  const [flowBarKey, setFlowBarKey] = useState<string>("august");
  const [funnel, setFunnel] = useState<FunnelKey>("hot");
  const [managersPerShift, setManagersPerShift] = useState<number>(7);
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [hintsEnabled, setHintsEnabled] = useState<boolean>(true);
  const [particlesEnabled, setParticlesEnabled] = useState<boolean>(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [activeNav, setActiveNav] = useState<string>("#overview");
  const [statusPopoverOpen, setStatusPopoverOpen] = useState<boolean>(false);
  const statusWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!statusPopoverOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (statusWrapRef.current && !statusWrapRef.current.contains(e.target as Node)) {
        setStatusPopoverOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setStatusPopoverOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [statusPopoverOpen]);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const ids = NAV_LINKS.map((item) => item.href.slice(1));
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (!elements.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target?.id) {
          setActiveNav(`#${visible[0].target.id}`);
        }
      },
      { rootMargin: "-25% 0px -55% 0px", threshold: 0.05 }
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const activeFunnel = FUNNEL_DATA[funnel];
  const shiftScenario = useMemo(
    () => calculateShiftScenario(managersPerShift),
    [managersPerShift]
  );
  const headcount = useMemo(() => calculateHeadcountSummary(), []);

  const hasModifiedScenario =
    flowBarKey !== "august" || funnel !== "hot" || managersPerShift !== 7;

  const resetScenario = () => {
    setFlowBarKey("august");
    setFunnel("hot");
    setManagersPerShift(7);
  };

  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string,
    onNavigate?: () => void
  ) => {
    e.preventDefault();
    setActiveNav(href);
    onNavigate?.();
    const id = href.replace("#", "");
    const target = document.getElementById(id);
    if (!target) return;
    const headerEl = document.querySelector("header");
    const headerH = headerEl ? headerEl.getBoundingClientRect().height : 76;
    const visibleH = window.innerHeight - headerH;
    const rect = target.getBoundingClientRect();
    const elementTop = rect.top + window.scrollY;
    const scrollTarget =
      rect.height >= visibleH
        ? elementTop - headerH - 16
        : elementTop - headerH - (visibleH - rect.height) / 2;
    window.scrollTo({
      top: Math.max(0, scrollTarget),
      behavior: "smooth",
    });
  };

  const renderSidebarBody = (onNavigate?: () => void) => (
    <div className="flex flex-col">
      <div className="px-2 text-sm font-semibold uppercase tracking-wider text-[var(--text-muted)]">
        Разделы
      </div>
      <nav aria-label="Разделы отчёта" className="mt-3 space-y-1.5">
        {NAV_LINKS.map(({ href, label, icon: Icon }) => {
          const isCurrent = activeNav === href;
          return (
            <a
              key={href}
              href={href}
              onClick={(e) => handleNavClick(e, href, onNavigate)}
              aria-current={isCurrent ? "location" : undefined}
              className={`flex items-center gap-3.5 rounded-xl px-3.5 py-3 text-base font-medium transition-colors ${
                isCurrent
                  ? "bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Icon
                className={`h-5 w-5 shrink-0 ${
                  isCurrent ? "text-[var(--text-primary)]" : "text-[var(--text-muted)]"
                }`}
                strokeWidth={1.75}
              />
              <span>{label}</span>
            </a>
          );
        })}
      </nav>

      <div className="mt-4 space-y-2.5 border-t border-[var(--border-hairline)] pt-4">
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            setModalOpen(true);
          }}
          className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-[var(--cta-bg)] px-4 py-3 text-base font-medium text-[var(--cta-fg)] transition-colors hover:bg-[var(--cta-hover)]"
        >
          <FileText className="h-5 w-5 shrink-0" strokeWidth={1.75} />
          <span>Рекомендация</span>
        </button>

        {hasModifiedScenario && (
          <button
            type="button"
            onClick={resetScenario}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-[var(--border-hairline)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <RotateCcw className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>Сбросить выбор</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
    <div className="relative min-h-dvh bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {particlesEnabled && <AmbientParticlesBackground />}

      <header
        inert={modalOpen}
        aria-hidden={modalOpen || undefined}
        className="sticky top-0 z-30 h-[68px] border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 backdrop-blur-md sm:h-[76px]"
      >
        <div className="flex h-full w-full items-center justify-between gap-2 px-3 min-[360px]:gap-3 min-[360px]:px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="inline-flex h-8 w-8 min-[360px]:h-9 min-[360px]:w-9 items-center justify-center rounded-xl bg-[var(--cta-bg)] text-sm min-[360px]:text-base font-bold text-[var(--cta-fg)] sm:h-10 sm:w-10">
              N
            </span>
            <span className="text-base min-[360px]:text-lg font-semibold tracking-tight sm:text-xl">
              NovaSkill
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setHintsEnabled((prev) => !prev)}
              aria-pressed={!hintsEnabled}
              aria-label={hintsEnabled ? "Отключить подсказки" : "Включить подсказки"}
              title={hintsEnabled ? "Отключить подсказки" : "Включить подсказки"}
              className="inline-flex h-8 w-8 min-[360px]:h-9 min-[360px]:w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] sm:h-11 sm:w-11"
            >
              {hintsEnabled ? (
                <HelpCircle className="h-4 w-4 min-[360px]:h-4.5 min-[360px]:w-4.5 sm:h-5 sm:w-5" strokeWidth={1.75} />
              ) : (
                <CrossedHelpIcon className="h-4 w-4 min-[360px]:h-4.5 min-[360px]:w-4.5 sm:h-5 sm:w-5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setParticlesEnabled((prev) => !prev)}
              aria-pressed={particlesEnabled}
              aria-label={particlesEnabled ? "Скрыть точки фона" : "Показать точки фона"}
              title={particlesEnabled ? "Скрыть точки фона" : "Показать точки фона"}
              className={`inline-flex h-8 w-8 min-[360px]:h-9 min-[360px]:w-9 shrink-0 items-center justify-center rounded-xl border transition-colors sm:h-11 sm:w-11 ${
                particlesEnabled
                  ? "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)] opacity-55 hover:opacity-100"
              }`}
            >
              <Sparkles className="h-4 w-4 min-[360px]:h-4.5 min-[360px]:w-4.5 sm:h-5 sm:w-5" strokeWidth={1.75} />
            </button>

            <ThemeToggle variant="icon" />

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? "Закрыть меню" : "Открыть меню"}
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-8 w-8 min-[360px]:h-9 min-[360px]:w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] sm:h-11 sm:w-auto sm:gap-2 sm:px-3.5 lg:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4 min-[360px]:h-4.5 min-[360px]:w-4.5" strokeWidth={1.75} />
              ) : (
                <Menu className="h-4 w-4 min-[360px]:h-4.5 min-[360px]:w-4.5" strokeWidth={1.75} />
              )}
              <span className="hidden text-sm font-medium sm:inline">Меню</span>
            </button>
          </div>
        </div>
      </header>

      {/* Desktop static left sidebar */}
      <aside
        inert={modalOpen}
        aria-hidden={modalOpen || undefined}
        className="fixed top-[76px] bottom-0 left-0 z-20 hidden w-64 border-r border-[var(--border-hairline)] bg-[var(--bg-surface)]/90 p-5 backdrop-blur-md lg:block"
      >
        {renderSidebarBody()}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="fixed top-0 bottom-0 left-0 z-50 w-72 border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--cta-bg)] text-sm font-bold text-[var(--cta-fg)]">
                  N
                </span>
                <span className="text-base font-semibold">NovaSkill</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Закрыть меню"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)]"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
            {renderSidebarBody(() => setMobileMenuOpen(false))}
          </aside>
        </div>
      )}

      <main inert={modalOpen} aria-hidden={modalOpen || undefined} className="relative z-10 lg:pl-64">
        <div className="mx-auto w-full max-w-[1200px] space-y-6 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          {/* 1. Centered StatsBand Hero (same size) */}
          <section id="overview" className="flex scroll-mt-24 justify-center">
            <div className="w-full max-w-[840px] rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8">
              <StatsBand
                title="Ключевые показатели"
                hintText={
                  hintsEnabled
                    ? "Наведите мышью или нажмите на любую метрику ниже, чтобы увидеть подробности расчёта."
                    : undefined
                }
                stats={HERO_STATS}
              />
            </div>
          </section>

          {/* 2. Outsource Radar on open canvas: heading aligned with Hero (840px), wide spacing for radar + spotlight */}
          <section id="outsource" className="scroll-mt-24 py-4 sm:py-6">
            <div className="mx-auto w-full max-w-[840px] px-6 sm:px-8">
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                Текущий аутсорс
              </h2>
            </div>

            <OutsourceRadarChart
              metrics={OUTSOURCE_RADAR_METRICS}
              hintSlot={
                hintsEnabled ? (
                  <SectionHint text="Наведите или нажмите на любую точку радара, чтобы увидеть точные показатели подрядчика из отчёта." />
                ) : undefined
              }
            />
          </section>

          <hr className="my-2 border-0 border-t border-[var(--border-hairline)] sm:my-4" />

          {/* 3. Period switcher with HoverTraceBarChart on canvas (left) + Vertical Funnel on canvas (right, matched height) */}
          <section id="flow" className="grid scroll-mt-24 grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
          <div className="flex h-full flex-col justify-between py-2 sm:py-3 lg:col-span-6 lg:pr-2">
            <div className="mb-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                  Динамика потока
                </h2>
                {hintsEnabled && (
                  <SectionHint text="Вечером (18:30–22:30) приходит 64% всех обращений. Наведите или нажмите на любой столбец (июнь–август, запуск или пик), чтобы посмотреть точное число контактов." />
                )}
              </div>

              <div
                role="tablist"
                aria-label="Выбор периода"
                className="inline-flex w-fit rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1"
              >
                {PERIOD_KEYS.map((key) => {
                  const active = flowBarKey === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setFlowBarKey(key)}
                      className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] sm:text-base ${
                        active
                          ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                          : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {PERIOD_DATA[key].shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            <HoverTraceBarChart
              data={FLOW_CHART_DATA}
              selectedKey={flowBarKey}
              onSelectKey={(k) => setFlowBarKey(k)}
            />
          </div>

          <div className="lg:col-span-6">
            <VerticalFunnelCard
              activeFunnel={activeFunnel}
              funnelKey={funnel}
              onChangeFunnel={setFunnel}
              hintSlot={
                hintsEnabled ? (
                  <SectionHint text="Конверсия от 100 входящих до полной оплаты в течение 14 дней. Наведите на этап, чтобы выделить его и шаг конверсии." />
                ) : undefined
              }
            />
          </div>
        </section>

        {/* 4. Interactive shift slider & staffing summary */}
        <section id="staffing" className="!mt-12 scroll-mt-24 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:!mt-16 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl lg:whitespace-nowrap">
                Сценарий «Менеджеров в смене»
              </h2>
              {hintsEnabled && (
                <SectionHint
                  text={`Дневная норма — ${STAFFING_ASSUMPTIONS.requiredHoursPerDay} полезных часов (1 менеджер = ${STAFFING_ASSUMPTIONS.productiveHoursPerShift} ч/смену). Сдвиньте ползунок, чтобы проверить баланс часов.`}
                />
              )}
            </div>

            {/* 3 live shift readouts in top-right on the same horizontal line */}
            <div className="flex items-center gap-4">
              <div className="whitespace-nowrap">
                <div className="text-xs text-[var(--text-muted)] sm:text-[13px]">Часы смены</div>
                <div className="mt-0.5 flex items-baseline gap-1 text-xl font-semibold tabular-nums sm:text-2xl">
                  <NumberFlow value={shiftScenario.availableHoursPerDay} locales="ru-RU" />
                  <span className="text-xs font-normal text-[var(--text-secondary)] sm:text-sm">ч</span>
                </div>
              </div>
              <div className="whitespace-nowrap">
                <div className="text-xs text-[var(--text-muted)] sm:text-[13px]">На человека</div>
                <div className="mt-0.5 flex items-baseline gap-1 text-xl font-semibold tabular-nums sm:text-2xl">
                  <NumberFlow value={shiftScenario.hoursPerManager} locales="ru-RU" />
                  <span className="text-xs font-normal text-[var(--text-secondary)] sm:text-sm">ч</span>
                </div>
              </div>
              <div className="whitespace-nowrap">
                <div className="text-xs text-[var(--text-muted)] sm:text-[13px]">Загрузка</div>
                <div className="mt-0.5 flex items-baseline gap-0.5 text-xl font-semibold tabular-nums sm:text-2xl">
                  <NumberFlow value={shiftScenario.utilizationPct} locales="ru-RU" />
                  <span className="text-xs font-normal text-[var(--text-secondary)] sm:text-sm">%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Status badge placed below the 3 metrics on the right, above slider track */}
          <div className="mt-4 flex justify-start border-t border-[var(--border-hairline)] pt-4 sm:justify-end">
            <div
              ref={statusWrapRef}
              className="relative w-fit shrink-0"
              onMouseEnter={() => setStatusPopoverOpen(true)}
              onMouseLeave={() => setStatusPopoverOpen(false)}
            >
              <button
                type="button"
                onClick={() => setStatusPopoverOpen((prev) => !prev)}
                aria-expanded={statusPopoverOpen}
                className="block rounded-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
              >
                {shiftScenario.status === "deficit" ? (
                  <motion.div
                    key="status-deficit"
                    initial={{ x: 0 }}
                    animate={{ x: [0, -5, 5, -4, 4, -2, 0] }}
                    transition={{ duration: 0.42, ease: "easeOut" }}
                    className="inline-flex h-11 w-fit shrink-0 items-center gap-2.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-5 text-base font-semibold text-[var(--text-primary)]"
                  >
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 rounded-full border-2 border-[var(--text-primary)]"
                    />
                    <span>{shiftScenario.statusLabel}</span>
                  </motion.div>
                ) : shiftScenario.status === "reserve" ? (
                  <motion.div
                    key="status-reserve"
                    initial={{ scale: 0.96, opacity: 0.85 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.2 }}
                    className="inline-flex h-11 w-fit shrink-0 items-center gap-2 rounded-full border border-[var(--cta-bg)] bg-[var(--cta-bg)] px-5 text-base font-semibold text-[var(--cta-fg)]"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2.4}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                      className="h-4.5 w-4.5 shrink-0"
                    >
                      <motion.path
                        d="M5 12.5 10 17.5 20 7.5"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                      />
                    </svg>
                    <span>{shiftScenario.statusLabel}</span>
                  </motion.div>
                ) : (
                  <div className="inline-flex h-11 w-fit shrink-0 items-center gap-2.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-5 text-base font-semibold text-[var(--text-primary)]">
                    <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-[var(--cta-bg)]" />
                    <span>{shiftScenario.statusLabel}</span>
                  </div>
                )}
              </button>

              {statusPopoverOpen && (
                <div
                  role="tooltip"
                  style={{ backgroundColor: "var(--bg-surface)" }}
                  className="absolute left-0 top-full z-30 mt-2 w-[min(21rem,calc(100vw-4rem))] rounded-xl border border-[var(--border-strong)] p-4 text-sm leading-relaxed text-[var(--text-primary)] shadow-xl sm:left-auto sm:right-0"
                >
                  <div>{shiftScenario.statusNote}</div>
                  <div className="mt-2.5 space-y-1 border-t border-[var(--border-hairline)] pt-2.5 text-xs text-[var(--text-muted)]">
                    <div className="font-medium text-[var(--text-secondary)]">План ТЗ:</div>
                    <div>{headcount.roundedDailyShiftNeed} чел. — в смену</div>
                    <div>{headcount.staffAt6Shifts} чел. — при графике 6/1</div>
                    <div>{headcount.baseStaffAt52} чел. — база (5/2)</div>
                    <div>{headcount.staffWithReserve} чел. — с резервом (+20%)</div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="mt-3 space-y-6">
            <RollingShiftSlider
              id="shift-slider"
              label="Менеджеров в смене"
              min={4}
              max={12}
              value={managersPerShift}
              onChange={setManagersPerShift}
            />

            <div className="grid grid-cols-2 gap-4 border-t border-[var(--border-hairline)] pt-5 sm:flex sm:items-start sm:justify-between">
              <div>
                <div className="text-sm text-[var(--text-muted)]">В смену</div>
                <div className="mt-1 flex items-baseline gap-1 text-2xl font-semibold tabular-nums sm:text-3xl">
                  <span>{headcount.roundedDailyShiftNeed}</span>
                  <span className="text-xs font-medium text-[var(--text-muted)] sm:text-sm">чел.</span>
                </div>
              </div>
              <div>
                <div className="text-sm text-[var(--text-muted)]">При 6/1</div>
                <div className="mt-1 flex items-baseline gap-1 text-2xl font-semibold tabular-nums sm:text-3xl">
                  <span>{headcount.staffAt6Shifts}</span>
                  <span className="text-xs font-medium text-[var(--text-muted)] sm:text-sm">чел.</span>
                </div>
              </div>
              <div>
                <div className="text-sm text-[var(--text-muted)]">База 5/2</div>
                <div className="mt-1 flex items-baseline gap-1 text-2xl font-semibold tabular-nums sm:text-3xl">
                  <span>{headcount.baseStaffAt52}</span>
                  <span className="text-xs font-medium text-[var(--text-muted)] sm:text-sm">чел.</span>
                </div>
              </div>
              <div>
                <div className="text-sm font-medium text-[var(--text-primary)]">С резервом</div>
                <div className="mt-1 flex items-baseline gap-1 text-2xl font-semibold tabular-nums sm:text-3xl">
                  <span>{headcount.staffWithReserve}</span>
                  <span className="text-xs font-medium text-[var(--text-muted)] sm:text-sm">чел.</span>
                </div>
              </div>
            </div>
          </div>
        </section>

          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-5 pb-2 text-xs text-[var(--text-muted)] sm:text-[13px]">
            <span>NovaSkill · Интерактивный отчёт</span>
            <a
              href="https://t.me/oooo12345oooo"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Telegram: @oooo12345oooo"
              className="inline-flex items-center gap-1.5 rounded-md py-1 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
            >
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
                className="h-3.5 w-3.5 shrink-0"
              >
                <path d="M21.93 3.29a1.5 1.5 0 0 0-1.63-.21L2.74 10.67a1.5 1.5 0 0 0 .14 2.81l4.46 1.38 1.77 5.51a1.2 1.2 0 0 0 2.04.44l2.58-2.71 4.35 3.19a1.5 1.5 0 0 0 2.35-.92l3.1-15.46a1.5 1.5 0 0 0-.6-1.62ZM9.46 14.37l8.53-6.56a.35.35 0 0 1 .45.53l-6.98 7.05a1.5 1.5 0 0 0-.4.78l-.41 2.26-1.15-3.59a.75.75 0 0 1 .27-.84l-.31.37Z" />
              </svg>
              <span>: @oooo12345oooo</span>
            </a>
          </footer>
        </div>
      </main>

      <RecommendationModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
    </MotionConfig>
  );
}
