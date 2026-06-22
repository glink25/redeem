"use client";

import { useMemo, useState } from "react";
import { CodeRecord, Project, TemplateVars } from "@/lib/types";
import {
  buildMailto,
  renderTemplate,
  MAILTO_MAX_LENGTH,
} from "@/lib/template";
import { Modal } from "./Modal";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function GiftDialog({
  project,
  record,
  onClose,
  onConfirm,
}: {
  project: Project;
  record: CodeRecord;
  onClose: () => void;
  onConfirm: (
    record: CodeRecord,
    email: string,
    username: string
  ) => Promise<void>;
}) {
  const [email, setEmail] = useState(record.email);
  const [username, setUsername] = useState(record.username);
  const [templateId, setTemplateId] = useState(
    project.meta.templates[0]?.id ?? ""
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const vars: TemplateVars = useMemo(
    () => ({ code: record.code, link: record.url, username, email }),
    [record, username, email]
  );

  const template = project.meta.templates.find((t) => t.id === templateId);
  const preview = template
    ? renderTemplate(template, vars)
    : { subject: "", body: "" };

  const tooLong = preview.body.length > MAILTO_MAX_LENGTH;

  const handleSend = async () => {
    if (!EMAIL_RE.test(email.trim())) {
      setError("请输入有效的邮箱地址");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      // 先写回 CSV，再唤起邮件客户端。
      await onConfirm(record, email.trim(), username.trim());
      window.location.href = buildMailto(
        email.trim(),
        preview.subject,
        preview.body
      );
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  };

  return (
    <Modal title="赠与兑换码" onClose={busy ? undefined : onClose}>
      <div className="space-y-4">
        <div className="rounded bg-black/5 px-3 py-2 font-mono text-sm">
          {record.code}
        </div>

        <label className="block">
          <span className="text-sm font-medium">收件邮箱 *</span>
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="recipient@example.com"
            className="mt-1 w-full rounded border px-3 py-2 text-sm"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium">用户名备注</span>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="可选"
            className="mt-1 w-full rounded border px-3 py-2 text-sm"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium">邮件模板</span>
          <select
            value={templateId}
            onChange={(e) => setTemplateId(e.target.value)}
            className="mt-1 w-full rounded border px-3 py-2 text-sm"
          >
            <option value="">（不使用模板）</option>
            {project.meta.templates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          {project.meta.templates.length === 0 && (
            <span className="mt-1 block text-xs text-gray-500">
              暂无模板，可在项目页「邮件模板」中添加。
            </span>
          )}
        </label>

        {template && (
          <div className="rounded border bg-black/[0.02] p-3">
            <p className="text-xs font-medium text-gray-500">正文预览</p>
            <p className="mt-1 text-sm font-medium">{preview.subject}</p>
            <pre className="mt-1 whitespace-pre-wrap break-words text-sm">
              {preview.body}
            </pre>
          </div>
        )}

        {tooLong && (
          <p className="text-xs text-amber-600">
            正文超过约 {MAILTO_MAX_LENGTH} 字符，部分邮件客户端可能截断。
          </p>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex justify-end gap-2">
          <button
            onClick={onClose}
            disabled={busy}
            className="rounded border px-4 py-2 text-sm hover:bg-black/5 disabled:opacity-50"
          >
            取消
          </button>
          <button
            onClick={handleSend}
            disabled={busy}
            className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {busy ? "保存中…" : "发送并记录"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
