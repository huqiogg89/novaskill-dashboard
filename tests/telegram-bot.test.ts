import { describe, expect, it } from "vitest";
import {
  buildCsvExport,
  detectDomainTypo,
  escapeHtml,
  extractContextNote,
  extractEmails,
} from "../src/lib/telegram-bot";

describe("telegram-bot helpers", () => {
  it("extracts, normalizes, and deduplicates multiple emails from text", () => {
    const res = extractEmails("Запиши HR@Lenivins.AI, test@novaskill.ru и еще hr@lenivins.ai!");
    expect(res).toEqual(["hr@lenivins.ai", "test@novaskill.ru"]);
  });

  it("detects common domain typos without mutating valid domains", () => {
    expect(detectDomainTypo("ivan@gmai.com")).toBe("ivan@gmail.com");
    expect(detectDomainTypo("ivan@yadex.ru")).toBe("ivan@yandex.ru");
    expect(detectDomainTypo("ivan@gmail.com")).toBeNull();
  });

  it("extracts clean non-email context or falls back to default", () => {
    expect(extractContextNote("hr@lenivins.ai")).toBe("Прямая отправка в бот");
    expect(extractContextNote("Лид с вебинара: ivan@mail.ru")).toBe("Лид с вебинара:");
  });

  it("escapes HTML and builds BOM-prefixed CSV with formula protection", () => {
    expect(escapeHtml('<script>"test"</script>')).toBe("&lt;script&gt;&quot;test&quot;&lt;/script&gt;");
    const csv = buildCsvExport([
      {
        id: 1,
        createdAtMsk: "21.12.2026 22:30:00",
        email: "team@novaskill.ru",
        domain: "novaskill.ru",
        username: "@test",
        senderName: "=CMD()",
        status: "Новый",
        context: "Тест",
      },
    ]);
    expect(csv.startsWith("\uFEFFID;Дата и время (МСК)")).toBe(true);
    expect(csv).toContain("'=CMD()");
  });
});
