"use client";

import { ReactNode } from "react";

export function Modal({
  title,
  onClose,
  children,
  wide,
}: {
  title: string;
  onClose?: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className={`mt-12 w-full rounded-lg bg-white p-5 shadow-xl ${
          wide ? "max-w-2xl" : "max-w-md"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold">{title}</h3>
          {onClose && (
            <button
              onClick={onClose}
              className="rounded px-2 text-xl leading-none text-gray-400 hover:text-gray-700"
              aria-label="关闭"
            >
              ×
            </button>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}
