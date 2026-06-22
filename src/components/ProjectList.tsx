"use client";

import { useState } from "react";
import { Project } from "@/lib/types";

export function ProjectList({
  projects,
  scanning,
  onOpen,
  onRename,
  onDelete,
}: {
  projects: Project[];
  scanning: boolean;
  onOpen: (fileName: string) => void;
  onRename: (fileName: string, newBaseName: string) => Promise<void>;
  onDelete: (fileName: string) => Promise<void>;
}) {
  if (projects.length === 0) {
    return (
      <p className="rounded border border-dashed py-16 text-center text-gray-500">
        {scanning ? "扫描中…" : "该文件夹下没有发现合法的兑换码 CSV。"}
      </p>
    );
  }

  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {projects.map((p) => (
        <ProjectCard
          key={p.fileName}
          project={p}
          onOpen={onOpen}
          onRename={onRename}
          onDelete={onDelete}
        />
      ))}
    </ul>
  );
}

function ProjectCard({
  project,
  onOpen,
  onRename,
  onDelete,
}: {
  project: Project;
  onOpen: (fileName: string) => void;
  onRename: (fileName: string, newBaseName: string) => Promise<void>;
  onDelete: (fileName: string) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const assigned = project.records.filter((r) => r.email).length;
  const total = project.records.length;

  const handleRename = async () => {
    const next = window.prompt("重命名项目（即重命名 CSV 文件）", project.name);
    if (next == null) return;
    setBusy(true);
    try {
      await onRename(project.fileName, next);
    } catch (e) {
      window.alert(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (
      !window.confirm(
        `确定删除文件 “${project.fileName}”？此操作会从磁盘删除该 CSV，不可恢复。`
      )
    )
      return;
    setBusy(true);
    try {
      await onDelete(project.fileName);
    } catch (e) {
      window.alert(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  };

  return (
    <li className="rounded border p-4">
      <button
        onClick={() => onOpen(project.fileName)}
        className="block w-full text-left"
      >
        <p className="truncate font-medium">{project.name}</p>
        <p className="mt-1 text-sm text-gray-500">
          {total} 个兑换码 · 已赠与 {assigned}
        </p>
      </button>
      <div className="mt-3 flex gap-2 text-sm">
        <button
          onClick={() => onOpen(project.fileName)}
          className="rounded bg-blue-600 px-3 py-1 text-white hover:bg-blue-700"
        >
          打开
        </button>
        <button
          onClick={handleRename}
          disabled={busy}
          className="rounded border px-3 py-1 hover:bg-black/5 disabled:opacity-50"
        >
          重命名
        </button>
        <button
          onClick={handleDelete}
          disabled={busy}
          className="rounded border border-red-300 px-3 py-1 text-red-600 hover:bg-red-50 disabled:opacity-50"
        >
          删除
        </button>
      </div>
    </li>
  );
}
