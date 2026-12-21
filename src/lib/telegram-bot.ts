const EMAIL_GLOBAL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

const COMMON_DOMAIN_TYPOS: Record<string, string> = {
  "gmai.com": "gmail.com",
  "gmial.com": "gmail.com",
  "gnail.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gmail.ru": "gmail.com",
  "yadex.ru": "yandex.ru",
  "yndex.ru": "yandex.ru",
  "yanex.ru": "yandex.ru",
  "yande.ru": "yandex.ru",
  "mal.ru": "mail.ru",
  "maik.ru": "mail.ru",
  "meil.ru": "mail.ru",
  "hotmal.com": "hotmail.com",
  "outlok.com": "outlook.com",
  "iclod.com": "icloud.com",
};

export interface SheetEmailRow {
  id: number;
  createdAtMsk: string;
  email: string;
  domain: string;
  username: string;
  senderName: string;
  status: string;
  context: string;
}

/** Extracts normalized unique emails in appearance order from free-form text. */
export function extractEmails(text: string): string[] {
  const matches = text.match(EMAIL_GLOBAL_REGEX);
  if (!matches) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of matches) {
    const normalized = raw.trim().toLowerCase();
    if (!seen.has(normalized)) {
      seen.add(normalized);
      result.push(normalized);
    }
  }
  return result;
}

/** Returns a suggested domain correction when a common typo is detected, otherwise null. */
export function detectDomainTypo(email: string): string | null {
  const atIndex = email.lastIndexOf("@");
  if (atIndex === -1) return null;
  const domain = email.slice(atIndex + 1).toLowerCase();
  const corrected = COMMON_DOMAIN_TYPOS[domain];
  if (!corrected) return null;
  return `${email.slice(0, atIndex)}@${corrected}`;
}

/** Extracts non-email note text from a message, falling back to a default source label. */
export function extractContextNote(text: string): string {
  const cleaned = text
    .replace(EMAIL_GLOBAL_REGEX, " ")
    .replace(/[,;|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "Прямая отправка в бот";
  return cleaned.length > 120 ? `${cleaned.slice(0, 117)}...` : cleaned;
}

/** Escapes HTML special characters for Telegram HTML parse_mode. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (safe.includes(";") || safe.includes('"') || safe.includes("\n")) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

/** Builds a UTF-8 with BOM semicolon-delimited CSV string ready for Excel/Google Sheets. */
export function buildCsvExport(rows: SheetEmailRow[]): string {
  const header = [
    "ID",
    "Дата и время (МСК)",
    "Email",
    "Домен",
    "Telegram",
    "Имя",
    "Статус",
    "Контекст",
  ];
  const lines = [
    header.map(escapeCsvCell).join(";"),
    ...rows.map((row) =>
      [
        row.id,
        row.createdAtMsk,
        row.email,
        row.domain,
        row.username,
        row.senderName,
        row.status,
        row.context,
      ]
        .map(escapeCsvCell)
        .join(";")
    ),
  ];
  return `\uFEFF${lines.join("\r\n")}`;
}
