"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { marked } from "marked";
import { getDocument, saveDocument } from "@/lib/db";
import { Document } from "@/types/document";

type Mode = "edit" | "preview";

export default function EditorPage() {
  const { id } = useParams<{ id: string }>();
  const [doc, setDoc] = useState<Document | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<Mode>("edit");
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Reset to edit mode and load the document whenever the id changes.
  useEffect(() => {
    setMode("edit");
    setLoading(true);
    getDocument(id).then((found) => {
      setDoc(found ?? null);
      setLoading(false);
    });
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [id]);

  function scheduleSave(updated: Document) {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      saveDocument(updated);
    }, 300);
  }

  function handleTitleChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (!doc) return;
    const updated = { ...doc, title: e.target.value, updatedAt: Date.now() };
    setDoc(updated);
    scheduleSave(updated);
  }

  function handleBodyChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    if (!doc) return;
    const updated = { ...doc, body: e.target.value, updatedAt: Date.now() };
    setDoc(updated);
    scheduleSave(updated);
  }

  // Enter in title moves focus to body without inserting a newline.
  function handleTitleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      bodyRef.current?.focus();
    }
  }

  if (loading) return null;

  if (!doc) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3">
        <p className="text-gray-500">Document not found.</p>
        <Link href="/docs" className="text-sm text-blue-600 underline">
          Back to workspace
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full p-6 max-w-3xl mx-auto w-full">
      <input
        type="text"
        value={doc.title}
        onChange={handleTitleChange}
        onKeyDown={handleTitleKeyDown}
        placeholder="Untitled"
        className="w-full text-2xl font-bold text-gray-900 placeholder-gray-300 border-none outline-none bg-transparent mb-4 shrink-0"
      />

      {/* Edit / Preview toggle */}
      <div role="group" aria-label="Editor mode" className="flex gap-1 mb-3 shrink-0">
        <button
          onClick={() => setMode("edit")}
          aria-pressed={mode === "edit"}
          className={`px-3 py-1 text-xs font-medium rounded-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
            mode === "edit"
              ? "bg-gray-200 text-gray-800"
              : "text-gray-500 hover:bg-gray-100"
          }`}
        >
          Edit
        </button>
        <button
          onClick={() => setMode("preview")}
          aria-pressed={mode === "preview"}
          className={`px-3 py-1 text-xs font-medium rounded-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
            mode === "preview"
              ? "bg-gray-200 text-gray-800"
              : "text-gray-500 hover:bg-gray-100"
          }`}
        >
          Preview
        </button>
      </div>

      {mode === "edit" ? (
        <textarea
          ref={bodyRef}
          value={doc.body}
          onChange={handleBodyChange}
          placeholder="Start writing…"
          className="flex-1 w-full resize-none text-gray-700 placeholder-gray-300 border-none outline-none bg-transparent text-sm leading-relaxed"
        />
      ) : (
        <div
          className="flex-1 overflow-y-auto prose prose-sm max-w-none"
          dangerouslySetInnerHTML={{ __html: marked.parse(doc.body) as string }}
        />
      )}
    </div>
  );
}
