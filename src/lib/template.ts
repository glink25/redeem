import { Template, TemplateVars } from "./types";

// mailto 正文经验上限，超出多数邮件客户端会被截断。
export const MAILTO_MAX_LENGTH = 2000;

export const TEMPLATE_VARIABLES: { key: keyof TemplateVars; label: string }[] = [
  { key: "code", label: "兑换码" },
  { key: "link", label: "兑换链接" },
  { key: "username", label: "用户名备注" },
  { key: "email", label: "收件邮箱" },
];

// 替换文本中的所有 {{var}}。未知变量原样保留。
export function applyTemplate(text: string, vars: TemplateVars): string {
  return text.replace(/\{\{\s*(\w+)\s*\}\}/g, (whole, name: string) => {
    if (name in vars) return vars[name as keyof TemplateVars] ?? "";
    return whole;
  });
}

export function renderTemplate(
  tpl: Template,
  vars: TemplateVars
): { subject: string; body: string } {
  return {
    subject: applyTemplate(tpl.subject, vars),
    body: applyTemplate(tpl.body, vars),
  };
}

// 构造 mailto: URL，唤起本地邮件客户端并预填收件人/主题/正文。
export function buildMailto(
  to: string,
  subject: string,
  body: string
): string {
  const params = new URLSearchParams();
  if (subject) params.set("subject", subject);
  if (body) params.set("body", body);
  const query = params.toString().replace(/\+/g, "%20");
  return `mailto:${encodeURIComponent(to)}${query ? `?${query}` : ""}`;
}

export function newTemplateId(): string {
  return `tpl_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}
