"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

interface Props {
  documentTitle: string;
  onConfirm: () => void;
  onCancel: () => void;
}

function Modal({ documentTitle, onConfirm, onCancel }: Props) {
  const [visible, setVisible] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  // Trigger fade+scale animation after first paint.
  useEffect(() => {
    const id = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(id);
  }, []);

  // Auto-focus Cancel so Escape / Tab work immediately.
  useEffect(() => {
    cancelRef.current?.focus();
  }, []);

  // Escape closes; Tab cycles within the modal.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") { onCancel(); return; }
      if (e.key !== "Tab") return;

      const focusable = modalRef.current?.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (!focusable || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === first) { e.preventDefault(); last.focus(); }
      } else {
        if (document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
      onClick={onCancel}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-modal-title"
        onClick={(e) => e.stopPropagation()}
        className={`w-[440px] bg-white rounded-2xl p-6 shadow-xl transition-all duration-150 ease-out ${
          visible ? "opacity-100 scale-100" : "opacity-0 scale-95"
        }`}
      >
        {/* Red trash icon */}
        <div className="flex justify-center mb-4">
          <span className="material-symbols-outlined text-red-500" style={{ fontSize: 40 }}>
            delete
          </span>
        </div>

        {/* Title */}
        <h2 id="delete-modal-title" className="text-lg font-semibold text-gray-900 text-center mb-2">
          Delete this document?
        </h2>

        {/* Body */}
        <p className="text-sm text-gray-500 text-center mb-6">
          &ldquo;{documentTitle || "Untitled"}&rdquo; will be permanently removed. You can&apos;t undo this.
        </p>

        {/* Buttons */}
        <div className="flex gap-3">
          <button
            ref={cancelRef}
            onClick={onCancel}
            className="flex-1 px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-400"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 px-4 py-2 rounded-lg bg-red-600 text-sm font-medium text-white hover:bg-red-700 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

// Rendered into document.body via a portal to avoid z-index / overflow issues.
export default function ConfirmDeleteModal(props: Props) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return createPortal(<Modal {...props} />, document.body);
}
