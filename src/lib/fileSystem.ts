import { isValidRedeemCsv, parseCsv } from "./csv";
import { Project } from "./types";

export function isFsaSupported(): boolean {
  return typeof window !== "undefined" && "showDirectoryPicker" in window;
}

// 选择根目录（一次用户手势），返回可读写的目录句柄。
export async function pickDirectory(): Promise<FileSystemDirectoryHandle> {
  if (!window.showDirectoryPicker) {
    throw new Error("当前浏览器不支持 File System Access API");
  }
  return window.showDirectoryPicker({ mode: "readwrite" });
}

// 确保句柄具备所需权限；必要时弹窗请求（需在用户手势上下文中调用）。
export async function verifyPermission(
  handle: FileSystemHandle,
  readwrite: boolean
): Promise<boolean> {
  const opts = { mode: readwrite ? "readwrite" : "read" } as const;
  if ((await handle.queryPermission?.(opts)) === "granted") return true;
  if ((await handle.requestPermission?.(opts)) === "granted") return true;
  return false;
}

export async function readText(handle: FileSystemFileHandle): Promise<string> {
  const file = await handle.getFile();
  return file.text();
}

export async function writeText(
  handle: FileSystemFileHandle,
  text: string
): Promise<void> {
  const writable = await handle.createWritable();
  await writable.write(text);
  await writable.close();
}

function isFileHandle(
  handle: FileSystemFileHandle | FileSystemDirectoryHandle
): handle is FileSystemFileHandle {
  return handle.kind === "file";
}

// 扫描目录下所有 .csv，过滤出合法兑换码 CSV，解析为 Project 列表。
export async function scanCsvFiles(
  dir: FileSystemDirectoryHandle
): Promise<Project[]> {
  const projects: Project[] = [];
  for await (const entry of dir.values()) {
    if (!isFileHandle(entry)) continue;
    if (!entry.name.toLowerCase().endsWith(".csv")) continue;
    let text: string;
    try {
      text = await readText(entry);
    } catch {
      continue;
    }
    if (!isValidRedeemCsv(text)) continue;
    const { meta, records } = parseCsv(text);
    projects.push({
      fileName: entry.name,
      name: entry.name.replace(/\.csv$/i, ""),
      fileHandle: entry,
      meta,
      records,
    });
  }
  projects.sort((a, b) => a.name.localeCompare(b.name));
  return projects;
}

// 删除目录下某个文件。
export async function deleteFile(
  dir: FileSystemDirectoryHandle,
  fileName: string
): Promise<void> {
  await dir.removeEntry(fileName);
}

// 重命名磁盘文件。优先用原子 move()，回退为「新建+写入+删旧」。
// 返回新的文件句柄。
export async function renameFile(
  dir: FileSystemDirectoryHandle,
  oldName: string,
  newName: string,
  contents: string
): Promise<FileSystemFileHandle> {
  const oldHandle = await dir.getFileHandle(oldName);
  if (typeof oldHandle.move === "function") {
    await oldHandle.move(newName);
    return dir.getFileHandle(newName);
  }
  // 回退路径。
  const newHandle = await dir.getFileHandle(newName, { create: true });
  await writeText(newHandle, contents);
  await dir.removeEntry(oldName);
  return newHandle;
}
