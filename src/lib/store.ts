import { get, set, del } from "idb-keyval";

// 目录句柄因 API 限制无法序列化进 CSV，只能存 IndexedDB；
// 它仅是「记住根目录」的权限指针，不是业务数据。
const DIR_HANDLE_KEY = "redeem:dirHandle";

export async function saveDirHandle(
  handle: FileSystemDirectoryHandle
): Promise<void> {
  await set(DIR_HANDLE_KEY, handle);
}

export async function loadDirHandle(): Promise<
  FileSystemDirectoryHandle | undefined
> {
  return get<FileSystemDirectoryHandle>(DIR_HANDLE_KEY);
}

export async function clearDirHandle(): Promise<void> {
  await del(DIR_HANDLE_KEY);
}
