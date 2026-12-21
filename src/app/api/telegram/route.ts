import { NextRequest, NextResponse } from "next/server";
import {
  buildCsvExport,
  detectDomainTypo,
  escapeHtml,
  extractContextNote,
  extractEmails,
  type SheetEmailRow,
} from "@/lib/telegram-bot";

const DEFAULT_SHEET_URL =
  "https://docs.google.com/spreadsheets/d/1hASUMXy3rKSsnr0aIDZVhHhyuUQ3JdJShDZYVNVCtnM/edit?gid=0#gid=0";

const MAIN_KEYBOARD = {
  keyboard: [
    [{ text: "Добавить email" }, { text: "Последние записи" }],
    [{ text: "Статистика базы" }, { text: "Удалить последнюю" }],
    [{ text: "Экспорт CSV" }, { text: "Помощь" }],
  ],
  resize_keyboard: true,
  input_field_placeholder: "Введите email или текст с почтой...",
};

interface TelegramUser {
  username?: string;
  first_name?: string;
  last_name?: string;
}

interface TelegramMessage {
  message_id: number;
  text?: string;
  chat: { id: number };
  from?: TelegramUser;
}

interface TelegramCallbackQuery {
  id: string;
  data?: string;
  from: TelegramUser;
  message?: {
    message_id: number;
    chat: { id: number };
  };
}

interface TelegramUpdate {
  message?: TelegramMessage;
  callback_query?: TelegramCallbackQuery;
}

interface InlineButton {
  text: string;
  url?: string;
  callback_data?: string;
}

interface SheetsAppendResult {
  ok: true;
  id: number;
  createdAtMsk: string;
  email: string;
  domain: string;
  status: string;
  totalCount: number;
}

interface SheetsListResult {
  ok: true;
  rows: SheetEmailRow[];
  totalGlobal: number;
  totalUser: number;
}

interface SheetsStatsResult {
  ok: true;
  totalRows: number;
  uniqueEmails: number;
  repeatCount: number;
  userRows: number;
  topDomains: Array<{ domain: string; count: number }>;
  lastAtMsk: string | null;
}

interface SheetsDeleteResult {
  ok: boolean;
  deleted?: { id: number; email: string };
  error?: string;
}

interface SheetsExportResult {
  ok: true;
  rows: SheetEmailRow[];
}

async function callTelegramApi(
  botToken: string,
  method: string,
  body: Record<string, unknown>
) {
  await fetch(`https://api.telegram.org/bot${botToken}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
}

async function sendMessage(
  botToken: string,
  chatId: number,
  htmlText: string,
  options?: {
    inlineRows?: InlineButton[][];
    withMenu?: boolean;
  }
) {
  const replyMarkup = options?.inlineRows
    ? { inline_keyboard: options.inlineRows }
    : options?.withMenu
      ? MAIN_KEYBOARD
      : undefined;

  await callTelegramApi(botToken, "sendMessage", {
    chat_id: chatId,
    text: htmlText,
    parse_mode: "HTML",
    disable_web_page_preview: true,
    ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
  });
}

async function sendCsvDocument(
  botToken: string,
  chatId: number,
  csvContent: string,
  caption: string
) {
  const form = new FormData();
  form.append("chat_id", String(chatId));
  form.append("caption", caption);
  form.append(
    "document",
    new Blob([csvContent], { type: "text/csv;charset=utf-8" }),
    "novaskill_emails.csv"
  );

  await fetch(`https://api.telegram.org/bot${botToken}/sendDocument`, {
    method: "POST",
    body: form,
    signal: AbortSignal.timeout(12000),
  });
}

async function callAppsScript<T>(
  webhookUrl: string,
  payload: Record<string, unknown>
): Promise<T> {
  const res = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(12000),
  });

  if (!res.ok) {
    throw new Error(`Apps Script HTTP ${res.status}`);
  }

  const rawText = await res.text();
  let parsed: { ok?: boolean; error?: string };
  try {
    parsed = JSON.parse(rawText) as { ok?: boolean; error?: string };
  } catch {
    throw new Error("Apps Script returned invalid JSON");
  }

  if (!parsed.ok) {
    throw new Error(parsed.error || "Apps Script returned ok=false");
  }

  return parsed as T;
}

function buildHelpText(): string {
  return [
    "<b>Бот базы email · Задача №2</b>",
    "",
    "Отправьте любой email в чат (одним адресом или внутри обычной фразы) — бот сразу проверит его и запишет на лист <b>«Задача 2»</b> в Google Таблице.",
    "",
    "<b>Возможности:</b>",
    "• Мгновенная запись одного или нескольких адресов из сообщения",
    "• Автоматическое определение домена, времени (МСК) и статуса (Новый / Повторный)",
    "• Просмотр последних записей (<code>/last</code>) и статистики базы (<code>/stats</code>)",
    "• Удаление своей ошибочной записи (<code>/undo</code> или кнопкой под сообщением)",
    "• Выгрузка ваших записей в CSV (<code>/export</code>)",
  ].join("\n");
}

function buildMissingConfigReply(emails?: string[]): string {
  const prefix = emails?.length
    ? `Email (${escapeHtml(emails.join(", "))}) распознан, но`
    : "Операция пока недоступна:";
  return `${prefix} подключение к Google Таблице (GOOGLE_SHEETS_WEBHOOK_URL) не настроено.`;
}

async function handleCallbackQuery(
  botToken: string,
  sheetsWebhookUrl: string | undefined,
  sheetUrl: string,
  cq: TelegramCallbackQuery
) {
  const data = cq.data ?? "";
  if (!data.startsWith("del:")) {
    await callTelegramApi(botToken, "answerCallbackQuery", { callback_query_id: cq.id });
    return;
  }

  const id = Number(data.slice(4));
  if (!Number.isInteger(id) || id <= 0 || !sheetsWebhookUrl) {
    await callTelegramApi(botToken, "answerCallbackQuery", {
      callback_query_id: cq.id,
      text: "Не удалось удалить запись.",
      show_alert: true,
    });
    return;
  }

  const chatId = cq.message?.chat.id;
  if (!chatId) {
    await callTelegramApi(botToken, "answerCallbackQuery", { callback_query_id: cq.id });
    return;
  }

  try {
    const res = await callAppsScript<SheetsDeleteResult>(sheetsWebhookUrl, {
      action: "delete",
      chatId,
      id,
    });

    await callTelegramApi(botToken, "answerCallbackQuery", {
      callback_query_id: cq.id,
      text: `Запись #${id} удалена из таблицы`,
    });

    if (cq.message) {
      await callTelegramApi(botToken, "editMessageText", {
        chat_id: chatId,
        message_id: cq.message.message_id,
        parse_mode: "HTML",
        text: `Запись <b>#${id}</b> (${escapeHtml(res.deleted?.email ?? "")}) удалена с листа <b>«Задача 2»</b>.`,
        reply_markup: {
          inline_keyboard: [[{ text: "Открыть Google Таблицу", url: sheetUrl }]],
        },
      });
    }
  } catch {
    await callTelegramApi(botToken, "answerCallbackQuery", {
      callback_query_id: cq.id,
      text: "Запись уже удалена или принадлежит другому чату.",
      show_alert: true,
    });
  }
}

export async function POST(req: NextRequest) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const sheetsWebhookUrl = process.env.GOOGLE_SHEETS_WEBHOOK_URL;
  const sheetUrl = process.env.GOOGLE_SHEET_URL || DEFAULT_SHEET_URL;

  if (!botToken) {
    return NextResponse.json({ ok: false, error: "Missing TELEGRAM_BOT_TOKEN" }, { status: 500 });
  }

  let update: TelegramUpdate;
  try {
    update = (await req.json()) as TelegramUpdate;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  if (update.callback_query) {
    await handleCallbackQuery(botToken, sheetsWebhookUrl, sheetUrl, update.callback_query);
    return NextResponse.json({ ok: true });
  }

  const msg = update.message;
  if (!msg || !msg.text) {
    return NextResponse.json({ ok: true });
  }

  const chatId = msg.chat.id;
  const text = msg.text.trim();
  const cmd = text.toLowerCase();

  if (cmd === "/start" || cmd === "/help" || text === "Помощь") {
    await sendMessage(botToken, chatId, buildHelpText(), { withMenu: true });
    await sendMessage(botToken, chatId, "Ссылка на лист базы данных:", {
      inlineRows: [[{ text: "Открыть Google Таблицу (Задача 2)", url: sheetUrl }]],
    });
    return NextResponse.json({ ok: true });
  }

  if (text === "Добавить email") {
    await sendMessage(
      botToken,
      chatId,
      "Отправьте email в чат — например, <code>hr@lenivins.ai</code>.\nМожно указать несколько адресов или добавить комментарий в том же сообщении.",
      { withMenu: true }
    );
    return NextResponse.json({ ok: true });
  }

  if (cmd === "/last" || text === "Последние записи") {
    if (!sheetsWebhookUrl) {
      await sendMessage(botToken, chatId, buildMissingConfigReply(), { withMenu: true });
      return NextResponse.json({ ok: true });
    }
    try {
      const res = await callAppsScript<SheetsListResult>(sheetsWebhookUrl, {
        action: "list",
        chatId,
        limit: 5,
      });

      if (res.rows.length === 0) {
        await sendMessage(
          botToken,
          chatId,
          `В этом чате пока нет сохранённых записей (всего в таблице: <b>${res.totalGlobal}</b>).\nОтправьте любой email, чтобы добавить первую строку.`,
          {
            inlineRows: [[{ text: "Открыть таблицу", url: sheetUrl }]],
          }
        );
        return NextResponse.json({ ok: true });
      }

      const lines = res.rows.map(
        (r) =>
          `<b>#${r.id}</b> · <code>${escapeHtml(r.email)}</code> · ${escapeHtml(r.status)} · ${escapeHtml(r.createdAtMsk)}`
      );
      await sendMessage(
        botToken,
        chatId,
        [
          `<b>Ваши последние записи (${res.rows.length} из ${res.totalUser}):</b>`,
          "",
          ...lines,
          "",
          `Всего записей на листе «Задача 2»: <b>${res.totalGlobal}</b>`,
        ].join("\n"),
        {
          inlineRows: [[{ text: "Открыть лист «Задача 2»", url: sheetUrl }]],
        }
      );
    } catch {
      await sendMessage(
        botToken,
        chatId,
        "Не удалось прочитать список из Google Таблицы. Повторите запрос через пару секунд.",
        { withMenu: true }
      );
    }
    return NextResponse.json({ ok: true });
  }

  if (cmd === "/stats" || text === "Статистика базы") {
    if (!sheetsWebhookUrl) {
      await sendMessage(botToken, chatId, buildMissingConfigReply(), { withMenu: true });
      return NextResponse.json({ ok: true });
    }
    try {
      const stats = await callAppsScript<SheetsStatsResult>(sheetsWebhookUrl, {
        action: "stats",
        chatId,
      });

      const domainsText = stats.topDomains.length
        ? stats.topDomains
            .map((d) => `• <code>${escapeHtml(d.domain)}</code> — ${d.count}`)
            .join("\n")
        : "• Пока нет данных";

      await sendMessage(
        botToken,
        chatId,
        [
          "<b>Статистика листа «Задача 2»</b>",
          "",
          `Всего записей: <b>${stats.totalRows}</b>`,
          `Уникальных email: <b>${stats.uniqueEmails}</b>`,
          `Повторных отправок: <b>${stats.repeatCount}</b>`,
          `Добавлено из этого чата: <b>${stats.userRows}</b>`,
          stats.lastAtMsk ? `Последняя запись (МСК): <b>${escapeHtml(stats.lastAtMsk)}</b>` : "",
          "",
          "<b>Топ доменов:</b>",
          domainsText,
        ]
          .filter(Boolean)
          .join("\n"),
        {
          inlineRows: [[{ text: "Открыть Google Таблицу", url: sheetUrl }]],
        }
      );
    } catch {
      await sendMessage(
        botToken,
        chatId,
        "Не удалось получить статистику из таблицы. Попробуйте через пару секунд.",
        { withMenu: true }
      );
    }
    return NextResponse.json({ ok: true });
  }

  if (cmd === "/undo" || text === "Удалить последнюю") {
    if (!sheetsWebhookUrl) {
      await sendMessage(botToken, chatId, buildMissingConfigReply(), { withMenu: true });
      return NextResponse.json({ ok: true });
    }
    try {
      const res = await callAppsScript<SheetsDeleteResult>(sheetsWebhookUrl, {
        action: "delete",
        chatId,
      });
      await sendMessage(
        botToken,
        chatId,
        `Последняя ваша запись <b>#${res.deleted?.id}</b> (<code>${escapeHtml(res.deleted?.email ?? "")}</code>) удалена с листа <b>«Задача 2»</b>.`,
        {
          inlineRows: [[{ text: "Проверить в таблице", url: sheetUrl }]],
        }
      );
    } catch {
      await sendMessage(
        botToken,
        chatId,
        "В таблице нет записей из этого чата, которые можно удалить.",
        { withMenu: true }
      );
    }
    return NextResponse.json({ ok: true });
  }

  if (cmd === "/export" || text === "Экспорт CSV") {
    if (!sheetsWebhookUrl) {
      await sendMessage(botToken, chatId, buildMissingConfigReply(), { withMenu: true });
      return NextResponse.json({ ok: true });
    }
    try {
      const res = await callAppsScript<SheetsExportResult>(sheetsWebhookUrl, {
        action: "export",
        chatId,
      });
      if (res.rows.length === 0) {
        await sendMessage(
          botToken,
          chatId,
          "У вас пока нет записей для выгрузки. Отправьте любой email, чтобы начать базу.",
          { withMenu: true }
        );
        return NextResponse.json({ ok: true });
      }
      const csv = buildCsvExport(res.rows);
      await sendCsvDocument(
        botToken,
        chatId,
        csv,
        `Выгрузка ваших записей из листа «Задача 2» (${res.rows.length} шт.).`
      );
    } catch {
      await sendMessage(
        botToken,
        chatId,
        "Не удалось сформировать CSV-выгрузку. Повторите попытку чуть позже.",
        { withMenu: true }
      );
    }
    return NextResponse.json({ ok: true });
  }

  const emails = extractEmails(text);
  if (emails.length === 0) {
    await sendMessage(
      botToken,
      chatId,
      "Не нашёл корректный email в сообщении.\nПришлите адрес в формате <code>name@example.com</code> или выберите действие в меню ниже.",
      { withMenu: true }
    );
    return NextResponse.json({ ok: true });
  }

  if (!sheetsWebhookUrl) {
    await sendMessage(botToken, chatId, buildMissingConfigReply(emails), { withMenu: true });
    return NextResponse.json({ ok: true });
  }

  const senderName =
    [msg.from?.first_name, msg.from?.last_name].filter(Boolean).join(" ") || "Без имени";
  const username = msg.from?.username ? `@${msg.from.username}` : "—";
  const contextNote = extractContextNote(text);

  const saved: SheetsAppendResult[] = [];
  const failed: string[] = [];

  for (const email of emails) {
    const domain = email.slice(email.lastIndexOf("@") + 1);
    try {
      const appended = await callAppsScript<SheetsAppendResult>(sheetsWebhookUrl, {
        action: "append",
        email,
        domain,
        username,
        senderName,
        chatId,
        context: contextNote,
      });
      saved.push(appended);
    } catch {
      failed.push(email);
    }
  }

  if (saved.length === 1 && failed.length === 0) {
    const item = saved[0];
    const typoSuggestion = detectDomainTypo(item.email);
    const lines = [
      `<b>Email сохранён на лист «Задача 2»</b>`,
      "",
      `Строка: <b>#${item.id}</b>`,
      `Адрес: <code>${escapeHtml(item.email)}</code>`,
      `Домен: <code>${escapeHtml(item.domain)}</code>`,
      `Статус: <b>${escapeHtml(item.status)}</b>`,
      `Время (МСК): <b>${escapeHtml(item.createdAtMsk)}</b>`,
      `Всего записей в базе: <b>${item.totalCount}</b>`,
    ];
    if (typoSuggestion) {
      lines.push(
        "",
        `Подсказка: возможно, имелось в виду <code>${escapeHtml(typoSuggestion)}</code>? При необходимости удалите строку и отправьте исправленный адрес.`
      );
    }

    await sendMessage(botToken, chatId, lines.join("\n"), {
      inlineRows: [
        [
          { text: `Удалить #${item.id}`, callback_data: `del:${item.id}` },
          { text: "Открыть таблицу", url: sheetUrl },
        ],
      ],
    });
  } else if (saved.length > 0) {
    const savedLines = saved.map(
      (item) =>
        `• <b>#${item.id}</b> — <code>${escapeHtml(item.email)}</code> (${escapeHtml(item.status)})`
    );
    const typoNotes = saved
      .map((item) => detectDomainTypo(item.email))
      .filter((x): x is string => x !== null);

    const lines = [
      `<b>Сохранено адресов: ${saved.length}</b>`,
      "",
      ...savedLines,
      ...(failed.length ? ["", `Не удалось записать: <code>${escapeHtml(failed.join(", "))}</code>`] : []),
      ...(typoNotes.length
        ? ["", `Возможные исправления доменов: ${typoNotes.map((t) => `<code>${escapeHtml(t)}</code>`).join(", ")}`]
        : []),
    ];

    await sendMessage(botToken, chatId, lines.join("\n"), {
      inlineRows: [[{ text: "Открыть лист «Задача 2»", url: sheetUrl }]],
    });
  } else {
    await sendMessage(
      botToken,
      chatId,
      `Не удалось записать <code>${escapeHtml(failed.join(", "))}</code> в Google Таблицу. Повторите отправку через минуту.`,
      { withMenu: true }
    );
  }

  return NextResponse.json({ ok: true });
}
