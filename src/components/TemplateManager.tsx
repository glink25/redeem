"use client";

import { useRef, useState } from "react";
import { Template } from "@/lib/types";
import { TEMPLATE_VARIABLES, newTemplateId } from "@/lib/template";
import { Modal } from "./Modal";

export function TemplateManager({
  templates,
  onClose,
  onSave,
}: {
  templates: Template[];
  onClose: () => void;
  onSave: (templates: Template[]) => Promise<void>;
}) {
  const [list, setList] = useState<Template[]>(() =>
    templates.map((t) => ({ ...t }))
  );
  const [selectedId, setSelectedId] = useState<string | null>(
    templates[0]?.id ?? null
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const subjectRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const activeField = useRef<"subject" | "body">("body");

  const selected = list.find((t) => t.id === selectedId) ?? null;

  const patchSelected = (patch: Partial<Template>) => {
    setList((prev) =>
      prev.map((t) => (t.id === selectedId ? { ...t, ...patch } : t))
    );
  };

  const addTemplate = () => {
    const tpl: Template = {
      id: newTemplateId(),
      name: "新模板",
      subject: "你的兑换码",
      body: "你好 {{username}}，\n\n这是你的兑换码：{{code}}\n兑换链接：{{link}}\n\n谢谢！",
    };
    setList((prev) => [...prev, tpl]);
    setSelectedId(tpl.id);
  };

  const deleteTemplate = (id: string) => {
    setList((prev) => prev.filter((t) => t.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  // 在当前聚焦字段的光标处插入 {{var}}。
  const insertVar = (key: string) => {
    if (!selected) return;
    const token = `{{${key}}}`;
    const field = activeField.current;
    const el = field === "subject" ? subjectRef.current : bodyRef.current;
    const value = field === "subject" ? selected.subject : selected.body;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const next = value.slice(0, start) + token + value.slice(end);
    patchSelected(field === "subject" ? { subject: next } : { body: next });
    requestAnimationFrame(() => {
      if (el) {
        const pos = start + token.length;
        el.focus();
        el.setSelectionRange(pos, pos);
      }
    });
  };

  const handleSave = async () => {
    for (const t of list) {
      if (!t.name.trim()) {
        setError("每个模板都需要名称");
        return;
      }
    }
    setBusy(true);
    setError(null);
    try {
      await onSave(list.map((t) => ({ ...t, name: t.name.trim() })));
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  };

  return (
    <Modal title="邮件模板" onClose={busy ? undefined : onClose} wide>
      <div className="grid gap-4 sm:grid-cols-[180px_1fr]">
        <div className="space-y-2">
          <ul className="space-y-1">
            {list.map((t) => (
              <li key={t.id}>
                <button
                  onClick={() => setSelectedId(t.id)}
                  className={`w-full truncate rounded px-2 py-1.5 text-left text-sm ${
                    t.id === selectedId
                      ? "bg-blue-600 text-white"
                      : "hover:bg-black/5"
                  }`}
                >
                  {t.name || "（未命名）"}
                </button>
              </li>
            ))}
          </ul>
          <button
            onClick={addTemplate}
            className="w-full rounded border border-dashed px-2 py-1.5 text-sm hover:bg-black/5"
          >
            + 新增模板
          </button>
        </div>

        <div>
          {!selected ? (
            <p className="py-12 text-center text-sm text-gray-500">
              选择或新增一个模板
            </p>
          ) : (
            <div className="space-y-3">
              <label className="block">
                <span className="text-sm font-medium">模板名称</span>
                <input
                  value={selected.name}
                  onChange={(e) => patchSelected({ name: e.target.value })}
                  className="mt-1 w-full rounded border px-3 py-2 text-sm"
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium">邮件主题</span>
                <input
                  ref={subjectRef}
                  value={selected.subject}
                  onFocus={() => (activeField.current = "subject")}
                  onChange={(e) => patchSelected({ subject: e.target.value })}
                  className="mt-1 w-full rounded border px-3 py-2 text-sm"
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium">邮件正文</span>
                <textarea
                  ref={bodyRef}
                  value={selected.body}
                  onFocus={() => (activeField.current = "body")}
                  onChange={(e) => patchSelected({ body: e.target.value })}
                  rows={8}
                  className="mt-1 w-full rounded border px-3 py-2 font-mono text-sm"
                />
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-gray-500">插入变量：</span>
                {TEMPLATE_VARIABLES.map((v) => (
                  <button
                    key={v.key}
                    onClick={() => insertVar(v.key)}
                    className="rounded border px-2 py-1 text-xs hover:bg-black/5"
                  >
                    {v.label}
                  </button>
                ))}
              </div>

              <button
                onClick={() => deleteTemplate(selected.id)}
                className="text-sm text-red-600 hover:underline"
              >
                删除此模板
              </button>
            </div>
          )}
        </div>
      </div>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      <div className="mt-5 flex justify-end gap-2">
        <button
          onClick={onClose}
          disabled={busy}
          className="rounded border px-4 py-2 text-sm hover:bg-black/5 disabled:opacity-50"
        >
          取消
        </button>
        <button
          onClick={handleSave}
          disabled={busy}
          className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {busy ? "保存中…" : "保存"}
        </button>
      </div>
    </Modal>
  );
}
