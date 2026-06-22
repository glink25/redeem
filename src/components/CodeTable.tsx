"use client";

import { useMemo, useState } from "react";
import { CodeRecord, Project } from "@/lib/types";

type Filter = "all" | "assigned" | "unassigned";

export function CodeTable({
  project,
  onGift,
}: {
  project: Project;
  onGift: (record: CodeRecord) => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return project.records.filter((r) => {
      if (filter === "assigned" && !r.email) return false;
      if (filter === "unassigned" && r.email) return false;
      if (!q) return true;
      return (
        r.code.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.username.toLowerCase().includes(q)
      );
    });
  }, [project.records, query, filter]);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="搜索兑换码 / 邮箱 / 用户名"
          className="flex-1 rounded border px-3 py-1.5 text-sm"
        />
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as Filter)}
          className="rounded border px-2 py-1.5 text-sm"
        >
          <option value="all">全部</option>
          <option value="unassigned">未赠与</option>
          <option value="assigned">已赠与</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded border">
        <table className="w-full text-sm">
          <thead className="bg-black/5 text-left">
            <tr>
              <th className="px-3 py-2 font-medium">兑换码</th>
              <th className="px-3 py-2 font-medium">收件邮箱</th>
              <th className="px-3 py-2 font-medium">用户名</th>
              <th className="px-3 py-2 font-medium">状态</th>
              <th className="px-3 py-2 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.code} className="border-t">
                <td className="px-3 py-2 font-mono">{r.code}</td>
                <td className="px-3 py-2">{r.email || "—"}</td>
                <td className="px-3 py-2">{r.username || "—"}</td>
                <td className="px-3 py-2">
                  {r.email ? (
                    <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-700">
                      已赠与
                    </span>
                  ) : (
                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                      未赠与
                    </span>
                  )}
                </td>
                <td className="px-3 py-2 text-right">
                  <button
                    onClick={() => onGift(r)}
                    className="rounded border px-3 py-1 text-xs hover:bg-black/5"
                  >
                    {r.email ? "重新赠与" : "赠与"}
                  </button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-3 py-8 text-center text-gray-500">
                  无匹配记录
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-gray-500">共 {rows.length} 条</p>
    </div>
  );
}
