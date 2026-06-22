import Papa from "papaparse";
import {
  CodeRecord,
  Meta,
  Project,
  CSV_COLUMNS,
  COL_CODE,
  COL_URL,
  COL_EMAIL,
  COL_USERNAME,
  META_SENTINEL,
  emptyMeta,
} from "./types";

const CODE_RE = /^[A-Z0-9]{8,}$/;
const REDEEM_URL_PREFIX = "https://apps.apple.com/redeem";

function toRow(value: string[]): string[] {
  // 规整到固定 13 列，多删少补空串。
  const row = value.slice(0, CSV_COLUMNS);
  while (row.length < CSV_COLUMNS) row.push("");
  return row;
}

export interface ParsedCsv {
  meta: Meta;
  records: CodeRecord[];
}

// 解析 CSV 文本，抽出哨兵配置行，其余映射为兑换码记录。
export function parseCsv(text: string): ParsedCsv {
  const result = Papa.parse<string[]>(text, {
    skipEmptyLines: true,
  });
  const rows = (result.data ?? []).filter((r) => Array.isArray(r) && r.length > 0);

  let meta: Meta = emptyMeta();
  const records: CodeRecord[] = [];

  for (const raw of rows) {
    const row = toRow(raw as string[]);
    if (row[COL_CODE] === META_SENTINEL) {
      meta = parseMeta(row[1]);
      continue;
    }
    records.push({
      code: row[COL_CODE],
      url: row[COL_URL],
      email: row[COL_EMAIL],
      username: row[COL_USERNAME],
      rawCols: row,
    });
  }

  return { meta, records };
}

function parseMeta(json: string): Meta {
  try {
    const parsed = JSON.parse(json) as Partial<Meta>;
    return {
      templates: Array.isArray(parsed.templates) ? parsed.templates : [],
      sentLog:
        parsed.sentLog && typeof parsed.sentLog === "object" ? parsed.sentLog : {},
    };
  } catch {
    return emptyMeta();
  }
}

// 是否需要写出哨兵行（无模板且无发送记录时不污染原文件）。
function hasMetaContent(meta: Meta): boolean {
  return meta.templates.length > 0 || Object.keys(meta.sentLog).length > 0;
}

// 序列化回 CSV 文本：哨兵行（如有）写在首行，记录按 13 列重组、仅覆盖 email/username。
export function serializeCsv(meta: Meta, records: CodeRecord[]): string {
  const rows: string[][] = [];

  if (hasMetaContent(meta)) {
    const metaRow = new Array(CSV_COLUMNS).fill("");
    metaRow[COL_CODE] = META_SENTINEL;
    metaRow[1] = JSON.stringify(meta);
    rows.push(metaRow);
  }

  for (const rec of records) {
    const row = toRow([...rec.rawCols]);
    row[COL_CODE] = rec.code;
    row[COL_URL] = rec.url;
    row[COL_EMAIL] = rec.email;
    row[COL_USERNAME] = rec.username;
    rows.push(row);
  }

  // 保持与 Apple 原始文件一致：无表头、逗号分隔。
  return Papa.unparse(rows, { newline: "\n" });
}

// 校验是否为合法的兑换码 CSV：存在至少一条 code+redeem URL 的数据行。
export function isValidRedeemCsv(text: string): boolean {
  const result = Papa.parse<string[]>(text, {
    skipEmptyLines: true,
    preview: 20,
  });
  const rows = (result.data ?? []).filter((r) => Array.isArray(r) && r.length > 0);
  let checked = 0;
  for (const raw of rows) {
    const row = toRow(raw as string[]);
    if (row[COL_CODE] === META_SENTINEL) continue;
    checked++;
    if (!CODE_RE.test(row[COL_CODE])) return false;
    if (!row[COL_URL].startsWith(REDEEM_URL_PREFIX)) return false;
  }
  return checked > 0;
}

export type ProjectData = Pick<Project, "meta" | "records">;
