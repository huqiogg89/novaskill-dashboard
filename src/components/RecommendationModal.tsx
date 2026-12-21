"use client";

import { useEffect, useRef, useState } from "react";
import { Download, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

interface RecommendationModalProps {
  open: boolean;
  onClose: () => void;
}

const KEY_HIGHLIGHTS = [
  { label: "Рост потока (июнь → август)", value: "+91% (92 → 176 тёплых / 9 → 18 горячих в день)" },
  { label: "Запуск (среднее / 2-дневный пик)", value: "420 тёплых / 690 тёплых и 86 горячих в день" },
  { label: "Вечернее окно (64% обращений)", value: "18:30–22:30, работа 7 дней в неделю" },
  { label: "Аутсорс (штат / смена / активность)", value: "12 чел. / 9,2 в смене / 6,2 ч в день" },
  { label: "Скорость ответа аутсорса", value: "Медиана 8 ч 40 мин · 6% за 15 мин · 34% за 3 ч · 65% бот" },
  { label: "Оплаты за 14 дней (горячие / тёплые)", value: "43 из 100 против 7 из 100 (разница в 6,1 раза)" },
  { label: "Целевой собственный штат (5/2)", value: "7 в смене · 8 при 6/1 · 10 база (5/2) · 12 с резервом" },
] as const;

const STAGES = [
  {
    title: "Этап 1 (недели 1–2): своя вечерняя смена и горячий поток",
    text: "Вывести 5–7 штатных менеджеров в пиковое окно 18:30–22:30, куда приходит 64% обращений. Сфокусировать команду на горячих заявках (82% диалогов → 61% заказов → 43% полных оплат) и убрать зависимость от бота на первом касании.",
  },
  {
    title: "Этап 2 (недели 3–4): выход на базовый штат 10 человек (5/2)",
    text: "Довести команду до 10 сотрудников по графику 5/2 при норме 7 полезных часов в смену. Это гарантирует 48 полезных часов в день 7 дней в неделю (336 ч/нед) без накопления очередей и потери скорости ответа.",
  },
  {
    title: "Этап 3 (недели 5–6): ввод резерва +20% и гибридные запуски",
    text: "Добавить 2 резервных менеджера (итого 12 человек в штате) на отпуска, болезни и вечерние перегрузы. Аутсорс отключать от регулярного потока и подключать точечно только на 2-дневные пики запусков (420–690 обращений/день).",
  },
] as const;

async function generateRecommendationPdf() {
  const [pdfMakeModule, pdfFontsModule] = await Promise.all([
    import("pdfmake/build/pdfmake"),
    import("pdfmake/build/vfs_fonts"),
  ]);

  const pdfMake = (pdfMakeModule.default ?? pdfMakeModule) as unknown as {
    addVirtualFileSystem?: (vfs: Record<string, string>) => void;
    vfs?: Record<string, string>;
    createPdf: (docDefinition: unknown) => {
      download: (filename: string) => Promise<void>;
    };
  };

  const vfsPayload =
    (
      pdfFontsModule as unknown as {
        default?: Record<string, string>;
        vfs?: Record<string, string>;
        pdfMake?: { vfs?: Record<string, string> };
      }
    ).default ??
    (pdfFontsModule as unknown as { vfs?: Record<string, string> }).vfs ??
    (pdfFontsModule as unknown as { pdfMake?: { vfs?: Record<string, string> } }).pdfMake?.vfs ??
    (pdfFontsModule as unknown as Record<string, string>);

  if (typeof pdfMake.addVirtualFileSystem === "function") {
    pdfMake.addVirtualFileSystem(vfsPayload);
  } else {
    pdfMake.vfs = vfsPayload;
  }

  const docDefinition = {
    pageSize: "A4",
    pageMargins: [40, 44, 40, 44],
    defaultStyle: {
      font: "Roboto",
      fontSize: 10.5,
      lineHeight: 1.45,
      color: "#18181b",
    },
    content: [
      {
        text: "УПРАВЛЕНЧЕСКОЕ РЕШЕНИЕ · NOVASKILL",
        fontSize: 8.5,
        bold: true,
        color: "#71717a",
        margin: [0, 0, 0, 4],
      },
      {
        text: "Рекомендация по переходу к собственному отделу продаж (in-house)",
        fontSize: 17,
        bold: true,
        color: "#111113",
        margin: [0, 0, 0, 12],
      },
      {
        table: {
          widths: ["*"],
          body: [
            [
              {
                text: [
                  { text: "Ключевой вывод: ", bold: true },
                  "необходимо поэтапно переводить регулярный поток продаж с аутсорса на ",
                  { text: "собственный отдел из 12 человек", bold: true, decoration: "underline" },
                  " при графике 5/2 (10 человек базовой смены + 2 резервных). Подрядчика следует оставить исключительно как временный буфер на 2-дневные запуски при пиках до 690 контактов в день.",
                ],
                fillColor: "#f4f4f5",
                margin: [12, 10, 12, 10],
              },
            ],
          ],
        },
        layout: {
          hLineWidth: () => 0.75,
          vLineWidth: () => 0.75,
          hLineColor: () => "#d4d4d8",
          vLineColor: () => "#d4d4d8",
        },
        margin: [0, 0, 0, 16],
      },
      {
        text: "1. Почему текущий аутсорс теряет конверсию и выручку",
        fontSize: 12.5,
        bold: true,
        margin: [0, 0, 0, 6],
      },
      {
        ul: [
          {
            text: [
              { text: "Быстрый рост нагрузки: ", bold: true },
              "за лето поток вырос на +91% (с 92 тёплых / 9 горячих в июне до 176 / 18 в августе), а на 2-дневных запусках вырастает до 420 в среднем и 690 тёплых / 86 горячих в пике.",
            ],
            margin: [0, 0, 0, 4],
          },
          {
            text: [
              { text: "Провал по времени реакции: ", bold: true },
              "медиана первого ответа живого менеджера — ",
              { text: "8 ч 40 мин", bold: true, decoration: "underline" },
              ". За 15 минут отвечают только на 6% обращений, за 3 часа — на 34%, при этом на 65% входящих сначала отвечает только бот.",
            ],
            margin: [0, 0, 0, 4],
          },
          {
            text: [
              { text: "Потери горячих заявок и вечерний перекос: ", bold: true },
              "64% всех обращений приходят в окно 18:30–22:30 (отдел работает 7 дней в неделю). При воронке горячих 100 → 82 → 61 → 43 оплаты (против 100 → 64 → 18 → 7 у тёплых) каждая задержка ответа напрямую снижает оплаченные заказы.",
            ],
            margin: [0, 0, 0, 4],
          },
          {
            text: [
              { text: "Ограниченный выход на линию: ", bold: true },
              "из 12 человек по штату подрядчика в смену выходят в среднем 9,2 человека при активности 6,2 ч/день (96 попыток звонков, 118 сообщений и 128 мин разговоров в день).",
            ],
          },
        ],
        margin: [0, 0, 0, 14],
      },
      {
        text: "2. Сводка ключевых показателей расчёта (строго по ТЗ)",
        fontSize: 12.5,
        bold: true,
        margin: [0, 0, 0, 6],
      },
      {
        table: {
          widths: ["44%", "56%"],
          body: [
            [
              { text: "Показатель", bold: true, fillColor: "#f4f4f5", margin: [6, 5, 6, 5] },
              { text: "Значение в модели", bold: true, fillColor: "#f4f4f5", margin: [6, 5, 6, 5] },
            ],
            ...KEY_HIGHLIGHTS.map((row) => [
              { text: row.label, margin: [6, 4, 6, 4], color: "#52525b" },
              { text: row.value, bold: true, margin: [6, 4, 6, 4] },
            ]),
          ],
        },
        layout: {
          hLineWidth: () => 0.5,
          vLineWidth: () => 0.5,
          hLineColor: () => "#e4e4e7",
          vLineColor: () => "#e4e4e7",
        },
        margin: [0, 0, 0, 14],
      },
      {
        text: "3. Расчёт собственного штата",
        fontSize: 12.5,
        bold: true,
        margin: [0, 0, 0, 6],
      },
      {
        text: [
          "При норме ",
          { text: "48 полезных часов в день", bold: true },
          " и полезной выработке одного менеджера ",
          { text: "7 часов за смену", bold: true },
          " в 7-дневном графике (336 ч/нед) минимально нужно ",
          { text: "7 человек в смену", bold: true, decoration: "underline" },
          " (49 ч/день, загрузка 98%). При 6 сменах в неделю требуется 8 человек, при графике 5/2 — ",
          { text: "10 человек базы", bold: true },
          ", а с резервом +20% на отпуска и болезни — ",
          { text: "12 человек в штате", bold: true, decoration: "underline" },
          ".",
        ],
        margin: [0, 0, 0, 14],
      },
      {
        text: "4. Поэтапный план запуска (6 недель)",
        fontSize: 12.5,
        bold: true,
        margin: [0, 0, 0, 6],
      },
      ...STAGES.map((stage) => ({
        stack: [
          { text: stage.title, bold: true, decoration: "underline", margin: [0, 0, 0, 2] },
          { text: stage.text, color: "#3f3f46", margin: [0, 0, 0, 8] },
        ],
      })),
    ],
  };

  await pdfMake.createPdf(docDefinition).download("NovaSkill_Rekomendaciya.pdf");
}

export function RecommendationModal({ open, onClose }: RecommendationModalProps) {
  const [downloading, setDownloading] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const rafId = requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });

    const getFocusable = () => {
      const root = dialogRef.current;
      if (!root) return [] as HTMLElement[];
      return Array.from(
        root.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.offsetParent !== null || el === document.activeElement);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "Tab") {
        const items = getFocusable();
        if (!items.length) {
          e.preventDefault();
          dialogRef.current?.focus();
          return;
        }
        const first = items[0];
        const last = items[items.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (!dialogRef.current?.contains(active)) {
          e.preventDefault();
          first.focus();
          return;
        }
        if (e.shiftKey && active === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", onKeyDown, true);
      previousFocusRef.current?.focus?.();
    };
  }, [open, onClose]);

  const handleDownloadPdf = async () => {
    setPdfError(null);
    setDownloading(true);
    try {
      await generateRecommendationPdf();
    } catch {
      setPdfError("Не удалось сформировать PDF. Попробуйте повторить через секунду.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="rec-title"
        >
          <motion.div
            ref={dialogRef}
            tabIndex={-1}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            style={{ backgroundColor: "var(--bg-surface)" }}
            className="flex max-h-[88dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[var(--border-strong)] shadow-2xl focus:outline-none"
          >
            {/* Fixed modal header */}
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[var(--border-hairline)] px-5 py-4 sm:px-6 sm:py-5">
              <div>
                <div className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  Управленческое решение · NovaSkill
                </div>
                <h2
                  id="rec-title"
                  className="mt-1 text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl"
                >
                  Переходить на собственный отдел поэтапно
                </h2>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                aria-label="Закрыть"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4.5 w-4.5" strokeWidth={1.75} />
              </button>
            </div>

            {/* Tall scrollable content body */}
            <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-5 text-sm leading-relaxed text-[var(--text-secondary)] sm:px-6 sm:text-[15px]">
              {/* Executive highlight callout */}
              <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-4 text-[var(--text-primary)]">
                <span className="font-semibold">Главный вывод: </span>
                регулярный поток продаж нужно переводить с внешнего аутсорса в{" "}
                <span className="font-semibold underline decoration-[var(--text-primary)] underline-offset-4">
                  собственный отдел из 12 человек (5/2)
                </span>
                . Это закрывает норму <span className="font-semibold">48 полезных часов/день</span> с
                резервом +20%, а подрядчика стоит оставить только как буфер на{" "}
                <span className="font-semibold">2-дневные пики запусков до 690 контактов</span>.
              </div>

              {/* Section 1 */}
              <section className="space-y-2">
                <h3 className="text-base font-semibold text-[var(--text-primary)] sm:text-lg">
                  1. Почему аутсорс теряет горячие оплаты
                </h3>
                <ul className="list-disc space-y-2 pl-5">
                  <li>
                    <span className="font-semibold text-[var(--text-primary)]">
                      Поток вырос на +91% за лето:
                    </span>{" "}
                    с <span className="font-semibold text-[var(--text-primary)]">92</span> тёплых /{" "}
                    <span className="font-semibold text-[var(--text-primary)]">9</span> горячих в
                    июне до <span className="font-semibold text-[var(--text-primary)]">176 / 18</span>{" "}
                    в августе. На запусках нагрузка поднимается до{" "}
                    <span className="font-semibold text-[var(--text-primary)]">420</span> тёплых в
                    среднем и{" "}
                    <span className="font-semibold text-[var(--text-primary)]">
                      690 тёплых / 86 горячих
                    </span>{" "}
                    в пике (2 дня).
                  </li>
                  <li>
                    <span className="font-semibold text-[var(--text-primary)]">
                      Критическая задержка ответа:
                    </span>{" "}
                    медиана первого касания живого менеджера —{" "}
                    <span className="font-semibold text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-4">
                      8 ч 40 мин
                    </span>
                    . В первые 15 минут отвечают лишь на{" "}
                    <span className="font-semibold text-[var(--text-primary)]">6%</span> обращений,
                    за 3 часа — на{" "}
                    <span className="font-semibold text-[var(--text-primary)]">34%</span>, а{" "}
                    <span className="font-semibold text-[var(--text-primary)]">65%</span>{" "}
                    входящих встречает только бот.
                  </li>
                  <li>
                    <span className="font-semibold text-[var(--text-primary)]">
                      Реальная смена подрядчика:
                    </span>{" "}
                    из <span className="font-semibold text-[var(--text-primary)]">12</span> человек
                    по штату в смену выходят{" "}
                    <span className="font-semibold text-[var(--text-primary)]">9,2</span> при
                    активности <span className="font-semibold text-[var(--text-primary)]">6,2 ч</span>{" "}
                    (<span className="font-semibold text-[var(--text-primary)]">96</span> попыток
                    звонков, <span className="font-semibold text-[var(--text-primary)]">118</span>{" "}
                    сообщений и{" "}
                    <span className="font-semibold text-[var(--text-primary)]">128 мин</span> на
                    линии в день).
                  </li>
                  <li>
                    <span className="font-semibold text-[var(--text-primary)]">
                      Вечерний сдвиг трафика:
                    </span>{" "}
                    <span className="font-semibold text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-4">
                      64% всех заявок
                    </span>{" "}
                    поступают с 18:30 до 22:30 (отдел работает 7 дней в неделю).
                  </li>
                </ul>
              </section>

              {/* Section 2 */}
              <section className="space-y-2 border-t border-[var(--border-hairline)] pt-4">
                <h3 className="text-base font-semibold text-[var(--text-primary)] sm:text-lg">
                  2. Контраст воронок и приоритет в CRM
                </h3>
                <p>
                  Из <span className="font-semibold text-[var(--text-primary)]">100 горячих заявок</span>{" "}
                  <span className="font-semibold text-[var(--text-primary)]">82</span> начинают
                  диалог,{" "}
                  <span className="font-semibold text-[var(--text-primary)]">61</span> доходит до
                  заказа (74%) и{" "}
                  <span className="font-semibold text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-4">
                    43 полностью оплачивают за 14 дней
                  </span>{" "}
                  (70%). У тёплых контактов путь{" "}
                  <span className="font-semibold text-[var(--text-primary)]">
                    100 → 64 → 18 → 7 оплат
                  </span>{" "}
                  — горячий поток конвертируется в оплату в{" "}
                  <span className="font-semibold text-[var(--text-primary)]">6,1 раза выше</span>.
                  Поэтому перевод на свой штат нужно начинать с мгновенного ручного перехвата именно
                  горячих заявок и вечерних обращений.
                </p>
              </section>

              {/* Section 3 */}
              <section className="space-y-2.5 border-t border-[var(--border-hairline)] pt-4">
                <h3 className="text-base font-semibold text-[var(--text-primary)] sm:text-lg">
                  3. Математический расчёт штата
                </h3>
                <p>
                  Отдел должен закрывать{" "}
                  <span className="font-semibold text-[var(--text-primary)]">
                    48 полезных часов в день
                  </span>{" "}
                  (<span className="font-semibold text-[var(--text-primary)]">336 ч/нед</span> при
                  7-дневном графике). При выработке{" "}
                  <span className="font-semibold text-[var(--text-primary)]">7 ч/смену</span> на
                  одного менеджера получаем четыре ориентира:
                </p>
                <div className="grid grid-cols-1 gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 p-3.5 text-xs sm:grid-cols-2 sm:text-sm">
                  <div>
                    <span className="font-semibold text-[var(--text-primary)]">7 чел. — в смену</span>{" "}
                    (49 ч/день, загрузка 98%)
                  </div>
                  <div>
                    <span className="font-semibold text-[var(--text-primary)]">8 чел. — при 6/1</span>{" "}
                    (336 / 42 ч)
                  </div>
                  <div>
                    <span className="font-semibold text-[var(--text-primary)]">10 чел. — база 5/2</span>{" "}
                    (9,6 → 10 чел.)
                  </div>
                  <div>
                    <span className="font-semibold text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-2">
                      12 чел. — с резервом
                    </span>{" "}
                    (+20% на отпуска и пики)
                  </div>
                </div>
              </section>

              {/* Section 4 */}
              <section className="space-y-3 border-t border-[var(--border-hairline)] pt-4">
                <h3 className="text-base font-semibold text-[var(--text-primary)] sm:text-lg">
                  4. Поэтапный план перехода (6 недель)
                </h3>
                <div className="space-y-3">
                  {STAGES.map((stage) => (
                    <div
                      key={stage.title}
                      className="rounded-xl border border-[var(--border-hairline)] p-3.5"
                    >
                      <div className="font-semibold text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-4">
                        {stage.title}
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                        {stage.text}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {pdfError && (
                <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-3 text-xs text-[var(--text-primary)]">
                  {pdfError}
                </div>
              )}
            </div>

            {/* Fixed bottom footer: Download PDF on left, Close on right */}
            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[var(--border-hairline)] px-4 py-3.5 sm:gap-3 sm:px-6 sm:py-4">
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={downloading}
                className="inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 text-[13px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-muted)] disabled:opacity-60 sm:px-4 sm:text-sm"
              >
                <Download className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>{downloading ? "Готовим PDF..." : "Скачать PDF"}</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-10 shrink-0 items-center justify-center whitespace-nowrap rounded-xl bg-[var(--cta-bg)] px-4 text-[13px] font-medium text-[var(--cta-fg)] transition-colors hover:bg-[var(--cta-hover)] sm:px-5 sm:text-sm"
              >
                Закрыть
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
