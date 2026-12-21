var SPREADSHEET_ID = "1hASUMXy3rKSsnr0aIDZVhHhyuUQ3JdJShDZYVNVCtnM";
var SHEET_TASK1 = "Задание №1";
var SHEET_TASK2 = "Задача 2";

var TASK2_HEADERS = [
  "№",
  "Дата и время (МСК)",
  "Email",
  "Домен",
  "Telegram",
  "Имя",
  "Статус",
  "Контекст",
  "Chat ID"
];

function jsonOut(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function formatMsk(dateObj) {
  return Utilities.formatDate(dateObj || new Date(), "Europe/Moscow", "dd.MM.yyyy HH:mm:ss");
}

function ensureTask2Sheet(ss) {
  var sheet = ss.getSheetByName(SHEET_TASK2);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_TASK2);
  }

  var firstCell = String(sheet.getRange(1, 1).getValue() || "").trim();
  var secondCell = String(sheet.getRange(1, 2).getValue() || "").trim();

  // Remove old headerless test row (2026-12-21T05:16:00Z | check@example.com) once on upgrade
  if (firstCell.indexOf("2026-12-21T05:16:00Z") === 0 && secondCell === "check@example.com") {
    sheet.clearContents();
    sheet.clearFormats();
    firstCell = "";
  }

  if (firstCell !== "№") {
    if (sheet.getLastRow() > 0 && firstCell !== "") {
      sheet.insertRowBefore(1);
    }
    var headerRange = sheet.getRange(1, 1, 1, TASK2_HEADERS.length);
    headerRange.setValues([TASK2_HEADERS]);
    headerRange.setBackground("#111113");
    headerRange.setFontColor("#FFFFFF");
    headerRange.setFontWeight("bold");
    headerRange.setFontSize(10);
    headerRange.setVerticalAlignment("middle");
    headerRange.setHorizontalAlignment("left");
    sheet.setRowHeight(1, 34);
    sheet.setFrozenRows(1);

    var widths = [56, 168, 250, 155, 145, 165, 115, 230, 120];
    for (var i = 0; i < widths.length; i++) {
      sheet.setColumnWidth(i + 1, widths[i]);
    }
  }

  return sheet;
}

function getAllTask2Rows(sheet) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  return sheet.getRange(2, 1, lastRow - 1, TASK2_HEADERS.length).getValues();
}

function nextId(rows) {
  var maxId = 0;
  for (var i = 0; i < rows.length; i++) {
    var val = Number(rows[i][0]);
    if (!isNaN(val) && val > maxId) {
      maxId = val;
    }
  }
  return maxId + 1;
}

function handleAppend(sheet, data) {
  var email = String(data.email || "").trim().toLowerCase();
  if (!email) {
    return { ok: false, error: "Email is required" };
  }
  var domain = String(data.domain || (email.indexOf("@") !== -1 ? email.split("@")[1] : "")).toLowerCase();
  var username = String(data.username || "—");
  var senderName = String(data.senderName || "Без имени");
  var chatId = String(data.chatId || "");
  var context = String(data.context || "Прямая отправка в бот");
  var createdAtMsk = formatMsk(new Date());

  var rows = getAllTask2Rows(sheet);
  var isRepeat = false;
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][2] || "").trim().toLowerCase() === email) {
      isRepeat = true;
      break;
    }
  }

  var id = nextId(rows);
  var status = isRepeat ? "Повторный" : "Новый";
  var rowValues = [id, createdAtMsk, email, domain, username, senderName, status, context, chatId];

  sheet.appendRow(rowValues);
  var targetRow = sheet.getLastRow();
  var rowRange = sheet.getRange(targetRow, 1, 1, TASK2_HEADERS.length);
  rowRange.setFontSize(10);
  rowRange.setVerticalAlignment("middle");
  rowRange.setBackground(targetRow % 2 === 0 ? "#FFFFFF" : "#FAFAFA");
  rowRange.setBorder(true, true, true, true, true, true, "#E4E4E7", SpreadsheetApp.BorderStyle.SOLID);
  sheet.setRowHeight(targetRow, 28);

  sheet.getRange(targetRow, 1).setHorizontalAlignment("center").setFontWeight("bold");
  sheet.getRange(targetRow, 3).setFontWeight("bold");

  var statusCell = sheet.getRange(targetRow, 7);
  statusCell.setHorizontalAlignment("center").setFontWeight("bold");
  if (isRepeat) {
    statusCell.setBackground("#FFFBEB").setFontColor("#92400E");
  } else {
    statusCell.setBackground("#ECFDF5").setFontColor("#065F46");
  }

  return {
    ok: true,
    id: id,
    createdAtMsk: createdAtMsk,
    email: email,
    domain: domain,
    status: status,
    totalCount: rows.length + 1
  };
}

function rowToObject(row) {
  return {
    id: Number(row[0]),
    createdAtMsk: String(row[1] || ""),
    email: String(row[2] || ""),
    domain: String(row[3] || ""),
    username: String(row[4] || ""),
    senderName: String(row[5] || ""),
    status: String(row[6] || ""),
    context: String(row[7] || "")
  };
}

function handleList(sheet, data) {
  var chatId = String(data.chatId || "");
  var limit = Math.min(20, Math.max(1, Number(data.limit || 5)));
  var allRows = getAllTask2Rows(sheet);
  var userRows = [];

  for (var i = 0; i < allRows.length; i++) {
    if (!chatId || String(allRows[i][8] || "") === chatId) {
      userRows.push(rowToObject(allRows[i]));
    }
  }

  var recent = userRows.slice(-limit).reverse();
  return {
    ok: true,
    rows: recent,
    totalGlobal: allRows.length,
    totalUser: userRows.length
  };
}

function handleStats(sheet, data) {
  var chatId = String(data.chatId || "");
  var allRows = getAllTask2Rows(sheet);
  var unique = {};
  var domainCounts = {};
  var userRows = 0;
  var repeatCount = 0;
  var lastAtMsk = null;

  for (var i = 0; i < allRows.length; i++) {
    var email = String(allRows[i][2] || "").trim().toLowerCase();
    var domain = String(allRows[i][3] || "").trim().toLowerCase();
    var rowChat = String(allRows[i][8] || "");
    var rowStatus = String(allRows[i][6] || "");

    if (email) unique[email] = true;
    if (domain) domainCounts[domain] = (domainCounts[domain] || 0) + 1;
    if (rowChat === chatId) userRows++;
    if (rowStatus === "Повторный") repeatCount++;
    lastAtMsk = String(allRows[i][1] || "");
  }

  var domains = [];
  for (var d in domainCounts) {
    if (Object.prototype.hasOwnProperty.call(domainCounts, d)) {
      domains.push({ domain: d, count: domainCounts[d] });
    }
  }
  domains.sort(function (a, b) {
    return b.count - a.count;
  });

  return {
    ok: true,
    totalRows: allRows.length,
    uniqueEmails: Object.keys(unique).length,
    repeatCount: repeatCount,
    userRows: userRows,
    topDomains: domains.slice(0, 5),
    lastAtMsk: lastAtMsk
  };
}

function handleDelete(sheet, data) {
  var chatId = String(data.chatId || "");
  var targetId = data.id ? Number(data.id) : null;
  var allRows = getAllTask2Rows(sheet);

  for (var i = allRows.length - 1; i >= 0; i--) {
    var rowId = Number(allRows[i][0]);
    var rowChat = String(allRows[i][8] || "");
    if (rowChat !== chatId) continue;
    if (targetId && rowId !== targetId) continue;

    var deletedEmail = String(allRows[i][2] || "");
    sheet.deleteRow(i + 2);
    return {
      ok: true,
      deleted: { id: rowId, email: deletedEmail }
    };
  }

  return { ok: false, error: "not_found" };
}

function handleExport(sheet, data) {
  var chatId = String(data.chatId || "");
  var allRows = getAllTask2Rows(sheet);
  var out = [];

  for (var i = 0; i < allRows.length; i++) {
    if (String(allRows[i][8] || "") === chatId) {
      out.push(rowToObject(allRows[i]));
    }
  }

  return { ok: true, rows: out.slice(-500) };
}

function formatTask1Sheet(ss) {
  var sheet = ss.getSheetByName(SHEET_TASK1);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_TASK1, 0);
  }

  sheet.clearContents();
  sheet.clearFormats();

  var rows = [
    ["NovaSkill — Интерактивный отчёт по переходу к собственному отделу продаж", ""],
    ["Кандидат", "Иван Ованисянц · @oooo12345oooo · huqiogg89@gmail.com"],
    ["1. Ссылка на опубликованную страницу (без регистрации)", "https://novaskill-dashboard-seven.vercel.app"],
    ["2. Telegram-бот базы данных (Задача №2)", "https://t.me/iloyou1489superbot (сохраняет email на лист «Задача 2»)"],
    [
      "3. Краткий управленческий вывод",
      "Переводить регулярный поток продаж с внешнего аутсорса на собственный отдел нужно поэтапно. Сейчас при росте заявок за лето на +91% (до 176 тёплых и 18 горячих в день) и вечернем перекосе (64% потока с 18:30 до 22:30) медиана первого живого ответа подрядчика составляет 8 ч 40 мин, а 65% входящих встречает бот. При норме 48 полезных часов в день и 7 ч выработки на менеджера оптимальный целевой штат составляет 12 человек по графику 5/2 (10 человек базы + 2 резервных), оставляя аутсорс только как буфер на 2-дневные пики запусков до 690 контактов."
    ],
    ["4. Фактическое время работы", "Около 4,5 часов суммарно (первичная сборка дашборда и интеграция бота + дизайн-аудит, полировка доступности, экспорт PDF и доработка CRM-функций бота)"],
    [
      "5. Стек и AI-инструменты",
      "Next.js 15, TypeScript, Tailwind CSS v4, Motion, Recharts, pdfmake (экспорт PDF), Google Apps Script, Vercel; AI-инструменты: Antigravity, Cursor, Z-code, компоненты 21st.dev"
    ]
  ];

  sheet.getRange(1, 1, rows.length, 2).setValues(rows);

  var titleRange = sheet.getRange(1, 1, 1, 2);
  titleRange.merge();
  titleRange.setBackground("#111113").setFontColor("#FFFFFF").setFontWeight("bold").setFontSize(12);
  titleRange.setVerticalAlignment("middle").setHorizontalAlignment("left");
  sheet.setRowHeight(1, 42);

  var bodyRange = sheet.getRange(2, 1, rows.length - 1, 2);
  bodyRange.setFontSize(10).setVerticalAlignment("top").setWrap(true);
  bodyRange.setBorder(true, true, true, true, true, true, "#E4E4E7", SpreadsheetApp.BorderStyle.SOLID);

  sheet.getRange(2, 1, rows.length - 1, 1).setBackground("#FAFAFA").setFontWeight("bold").setFontColor("#18181B");
  sheet.getRange(2, 2, rows.length - 1, 1).setBackground("#FFFFFF").setFontColor("#111113");

  sheet.setColumnWidth(1, 310);
  sheet.setColumnWidth(2, 620);
  sheet.setRowHeight(2, 32);
  sheet.setRowHeight(3, 32);
  sheet.setRowHeight(4, 32);
  sheet.setRowHeight(5, 118);
  sheet.setRowHeight(6, 54);
  sheet.setRowHeight(7, 54);
}

function doPost(e) {
  try {
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    var data = JSON.parse(e.postData.contents || "{}");
    var action = String(data.action || "append");

    if (action === "setup_all") {
      formatTask1Sheet(ss);
      ensureTask2Sheet(ss);
      return jsonOut({ ok: true, setup: true });
    }

    var sheet = ensureTask2Sheet(ss);

    if (action === "append") {
      return jsonOut(handleAppend(sheet, data));
    }
    if (action === "list") {
      return jsonOut(handleList(sheet, data));
    }
    if (action === "stats") {
      return jsonOut(handleStats(sheet, data));
    }
    if (action === "delete") {
      return jsonOut(handleDelete(sheet, data));
    }
    if (action === "export") {
      return jsonOut(handleExport(sheet, data));
    }

    return jsonOut({ ok: false, error: "Unknown action: " + action });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

function setupWorkbookManually() {
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  formatTask1Sheet(ss);
  ensureTask2Sheet(ss);
}
