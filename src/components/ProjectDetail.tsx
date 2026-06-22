"use client";

import { useState } from "react";
import { CodeRecord, Meta, Project, Template } from "@/lib/types";
import { CodeTable } from "./CodeTable";
import { GiftDialog } from "./GiftDialog";
import { TemplateManager } from "./TemplateManager";

export function ProjectDetail({
  project,
  onBack,
  onUpdate,
}: {
  project: Project;
  onBack: () => void;
  onUpdate: (
    fileName: string,
    updater: (p: Project) => { meta: Meta; records: CodeRecord[] }
  ) => Promise<void>;
}) {
  const [gifting, setGifting] = useState<CodeRecord | null>(null);
  const [showTemplates, setShowTemplates] = useState(false);

  const assigned = project.records.filter((r) => r.email).length;

  const handleGiftConfirm = async (
    record: CodeRecord,
    email: string,
    username: string
  ) => {
    await onUpdate(project.fileName, (p) => {
      const records = p.records.map((r) =>
        r.code === record.code ? { ...r, email, username } : r
      );
      const sentLog = { ...p.meta.sentLog, [record.code]: new Date().toISOString() };
      return { meta: { ...p.meta, sentLog }, records };
    });
  };

  const handleTemplatesSave = async (templates: Template[]) => {
    await onUpdate(project.fileName, (p) => ({
      meta: { ...p.meta, templates },
      records: p.records,
    }));
  };

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="rounded border px-3 py-1.5 text-sm hover:bg-black/5"
          >
            ← 返回
          </button>
          <div>
            <h2 className="text-xl font-semibold">{project.name}</h2>
            <p className="text-sm text-gray-500">
              {project.records.length} 个兑换码 · 已赠与 {assigned}
            </p>
          </div>
        </div>
        <button
          onClick={() => setShowTemplates(true)}
          className="rounded border px-3 py-1.5 text-sm hover:bg-black/5"
        >
          邮件模板（{project.meta.templates.length}）
        </button>
      </div>

      <CodeTable
        project={project}
        onGift={(record) => setGifting(record)}
      />

      {gifting && (
        <GiftDialog
          project={project}
          record={gifting}
          onClose={() => setGifting(null)}
          onConfirm={handleGiftConfirm}
        />
      )}

      {showTemplates && (
        <TemplateManager
          templates={project.meta.templates}
          onClose={() => setShowTemplates(false)}
          onSave={handleTemplatesSave}
        />
      )}
    </div>
  );
}
