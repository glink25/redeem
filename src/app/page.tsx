"use client";

import { useCallback, useEffect, useState } from "react";
import { Project, Meta, CodeRecord } from "@/lib/types";
import { serializeCsv } from "@/lib/csv";
import {
  isFsaSupported,
  pickDirectory,
  verifyPermission,
  scanCsvFiles,
  writeText,
  deleteFile,
  renameFile,
} from "@/lib/fileSystem";
import { loadDirHandle, saveDirHandle, clearDirHandle } from "@/lib/store";
import { ProjectList } from "@/components/ProjectList";
import { ProjectDetail } from "@/components/ProjectDetail";

type Status =
  | { kind: "loading" }
  | { kind: "unsupported" }
  | { kind: "needs-dir" }
  | { kind: "needs-reconnect" }
  | { kind: "ready" };

export default function Page() {
  const [status, setStatus] = useState<Status>({ kind: "loading" });
  const [dirHandle, setDirHandle] = useState<FileSystemDirectoryHandle | null>(
    null
  );
  const [projects, setProjects] = useState<Project[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);

  const scan = useCallback(async (dir: FileSystemDirectoryHandle) => {
    setScanning(true);
    setError(null);
    try {
      const found = await scanCsvFiles(dir);
      setProjects(found);
      setStatus({ kind: "ready" });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setScanning(false);
    }
  }, []);

  // 启动时尝试恢复上次的目录句柄。
  useEffect(() => {
    (async () => {
      if (!isFsaSupported()) {
        setStatus({ kind: "unsupported" });
        return;
      }
      const handle = await loadDirHandle();
      if (!handle) {
        setStatus({ kind: "needs-dir" });
        return;
      }
      setDirHandle(handle);
      const granted =
        (await handle.queryPermission?.({ mode: "readwrite" })) === "granted";
      if (granted) {
        await scan(handle);
      } else {
        setStatus({ kind: "needs-reconnect" });
      }
    })();
  }, [scan]);

  const handlePickDir = useCallback(async () => {
    try {
      const dir = await pickDirectory();
      await saveDirHandle(dir);
      setDirHandle(dir);
      await scan(dir);
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [scan]);

  const handleReconnect = useCallback(async () => {
    if (!dirHandle) return;
    const ok = await verifyPermission(dirHandle, true);
    if (ok) await scan(dirHandle);
    else setError("未获得目录读写权限");
  }, [dirHandle, scan]);

  const handleSwitchDir = useCallback(async () => {
    await clearDirHandle();
    setProjects([]);
    setSelected(null);
    setDirHandle(null);
    setStatus({ kind: "needs-dir" });
  }, []);

  const handleRescan = useCallback(async () => {
    if (dirHandle) await scan(dirHandle);
  }, [dirHandle, scan]);

  // 把项目的当前内存状态序列化并写回磁盘文件。
  const persist = useCallback(
    async (project: Project, meta: Meta, records: CodeRecord[]) => {
      const ok = await verifyPermission(project.fileHandle, true);
      if (!ok) throw new Error("未获得文件写入权限");
      const text = serializeCsv(meta, records);
      await writeText(project.fileHandle, text);
    },
    []
  );

  // 更新某项目（修改 meta / records），先写盘再更新内存。
  const updateProject = useCallback(
    async (
      fileName: string,
      updater: (p: Project) => { meta: Meta; records: CodeRecord[] }
    ) => {
      const project = projects.find((p) => p.fileName === fileName);
      if (!project) return;
      const { meta, records } = updater(project);
      await persist(project, meta, records);
      setProjects((prev) =>
        prev.map((p) => (p.fileName === fileName ? { ...p, meta, records } : p))
      );
    },
    [projects, persist]
  );

  const renameProject = useCallback(
    async (fileName: string, newBaseName: string) => {
      if (!dirHandle) return;
      const trimmed = newBaseName.trim();
      if (!trimmed) throw new Error("名称不能为空");
      const newFileName = trimmed.toLowerCase().endsWith(".csv")
        ? trimmed
        : `${trimmed}.csv`;
      if (newFileName === fileName) return;
      if (projects.some((p) => p.fileName === newFileName)) {
        throw new Error("同目录下已存在同名文件");
      }
      const project = projects.find((p) => p.fileName === fileName);
      if (!project) return;
      const text = serializeCsv(project.meta, project.records);
      const newHandle = await renameFile(dirHandle, fileName, newFileName, text);
      const renamed: Project = {
        ...project,
        fileName: newFileName,
        name: newFileName.replace(/\.csv$/i, ""),
        fileHandle: newHandle,
      };
      setProjects((prev) =>
        prev
          .map((p) => (p.fileName === fileName ? renamed : p))
          .sort((a, b) => a.name.localeCompare(b.name))
      );
      setSelected((s) => (s === fileName ? newFileName : s));
    },
    [dirHandle, projects]
  );

  const deleteProject = useCallback(
    async (fileName: string) => {
      if (!dirHandle) return;
      await deleteFile(dirHandle, fileName);
      setProjects((prev) => prev.filter((p) => p.fileName !== fileName));
      setSelected((s) => (s === fileName ? null : s));
    },
    [dirHandle]
  );

  const current = projects.find((p) => p.fileName === selected) ?? null;

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
      <header className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Redeem · 兑换码赠与管理</h1>
        {status.kind === "ready" && (
          <div className="flex gap-2 text-sm">
            <button
              onClick={handleRescan}
              disabled={scanning}
              className="rounded border px-3 py-1.5 hover:bg-black/5 disabled:opacity-50"
            >
              {scanning ? "扫描中…" : "重新扫描"}
            </button>
            <button
              onClick={handleSwitchDir}
              className="rounded border px-3 py-1.5 hover:bg-black/5"
            >
              更换文件夹
            </button>
          </div>
        )}
      </header>

      {error && (
        <div className="mb-4 rounded border border-red-300 bg-red-50 px-4 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {status.kind === "loading" && <p className="text-gray-500">加载中…</p>}

      {status.kind === "unsupported" && (
        <div className="rounded border border-amber-300 bg-amber-50 p-6 text-amber-800">
          <p className="font-medium">当前浏览器不支持 File System Access API。</p>
          <p className="mt-2 text-sm">
            请使用桌面版 Chrome 或 Edge 打开本工具，以便直接读写本地 CSV 文件。
          </p>
        </div>
      )}

      {status.kind === "needs-dir" && (
        <EmptyAction
          title="选择存放兑换码 CSV 的文件夹"
          desc="将自动扫描其中所有合法的兑换码 CSV 文件，每个文件作为一个项目。"
          actionLabel="选择文件夹"
          onAction={handlePickDir}
        />
      )}

      {status.kind === "needs-reconnect" && (
        <EmptyAction
          title="重新连接上次的文件夹"
          desc="浏览器需要你确认一次访问权限。"
          actionLabel="重新连接"
          onAction={handleReconnect}
          secondaryLabel="改选其它文件夹"
          onSecondary={handlePickDir}
        />
      )}

      {status.kind === "ready" && !current && (
        <ProjectList
          projects={projects}
          scanning={scanning}
          onOpen={setSelected}
          onRename={renameProject}
          onDelete={deleteProject}
        />
      )}

      {status.kind === "ready" && current && (
        <ProjectDetail
          project={current}
          onBack={() => setSelected(null)}
          onUpdate={updateProject}
        />
      )}
    </main>
  );
}

function EmptyAction({
  title,
  desc,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
}: {
  title: string;
  desc: string;
  actionLabel: string;
  onAction: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded border border-dashed py-20 text-center">
      <p className="text-lg font-medium">{title}</p>
      <p className="max-w-md text-sm text-gray-500">{desc}</p>
      <div className="mt-2 flex gap-3">
        <button
          onClick={onAction}
          className="rounded bg-blue-600 px-5 py-2 font-medium text-white hover:bg-blue-700"
        >
          {actionLabel}
        </button>
        {secondaryLabel && onSecondary && (
          <button
            onClick={onSecondary}
            className="rounded border px-5 py-2 hover:bg-black/5"
          >
            {secondaryLabel}
          </button>
        )}
      </div>
    </div>
  );
}
