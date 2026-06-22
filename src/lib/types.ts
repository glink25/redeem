// 兑换码 CSV 的列布局（实测，12 列，无表头）：
//   col0 = 兑换码
//   col1 = redeem URL
//   col2..col9 = 空（8 列）
//   col10 = 收件邮箱
//   col11 = 用户名备注
export const CSV_COLUMNS = 12;
export const COL_CODE = 0;
export const COL_URL = 1;
export const COL_EMAIL = 10;
export const COL_USERNAME = 11;

// 内嵌配置行（哨兵行）的 col0 取值，不可能与真实兑换码冲突。
export const META_SENTINEL = "#REDEEM_META";

// 单条兑换码记录。rawCols 保留原始 13 列，回写时仅覆盖 email/username 列，其余无损保留。
export interface CodeRecord {
  code: string;
  url: string;
  email: string;
  username: string;
  rawCols: string[];
}

// 邮件赠与模板。
export interface Template {
  id: string;
  name: string;
  subject: string;
  body: string;
}

// 内嵌进 CSV 哨兵行的配置（不含项目名 —— 项目名即文件名）。
export interface Meta {
  templates: Template[];
  // 按兑换码记录发送时间（ISO 字符串）。
  sentLog: Record<string, string>;
}

export function emptyMeta(): Meta {
  return { templates: [], sentLog: {} };
}

// 一个项目 = 一个合法兑换码 CSV 文件。
export interface Project {
  // 文件名（含 .csv），同时作为唯一标识。
  fileName: string;
  // 项目名 = 文件名去掉 .csv 后缀。
  name: string;
  fileHandle: FileSystemFileHandle;
  meta: Meta;
  records: CodeRecord[];
}

// 模板可替换的动态变量。
export interface TemplateVars {
  code: string;
  link: string;
  username: string;
  email: string;
}
