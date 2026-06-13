"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { marked } from "marked";
import DOMPurify from "dompurify";
import { getDocumentByShortId, saveDocument, getDocUrl } from "@/lib/db";
import { Document } from "@/types/document";

type Mode = "edit" | "preview";

export default function EditorPage() {
  const { slug } = useParams<{ slug: string }>();
  // The shortId is the first segment before the first hyphen, e.g. "7cb30c36" from "7cb30c36-my-title".
  const shortId = slug.split("-")[0];

  const [doc, setDoc] = useState<Document | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<Mode>("edit");
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Reset to edit mode and load the document whenever the shortId changes.
  useEffect(() => {
    setMode("edit");
    setLoading(true);
    getDocumentByShortId(shortId).then((found) => {
      if (found && !found.deletedAt) {
        setDoc(found);
        // Normalize the URL to the canonical slug for this document.
        history.replaceState(null, "", getDocUrl(found));
      } else {
        setDoc(null);
      }
      setLoading(false);
    });
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [shortId]);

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
    // Keep the URL slug in sync as the user types.
    history.replaceState(null, "", getDocUrl(updated));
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
      <div className="flex h-full flex-col items-center justify-center gap-6">
        <span className="material-symbols-outlined text-gray-400 dark:text-gray-500" style={{ fontSize: 48 }} aria-hidden="true">
          visibility_off
        </span>
        <p className="text-base font-semibold text-gray-700 dark:text-gray-300 text-center max-w-xs">
          Looks like this document has been deleted or never existed.
        </p>
        <Link
          href="/docs"
          className="px-4 py-2 rounded-lg bg-blue-600 text-sm font-medium text-white hover:bg-blue-700 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          Go to workspace
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex flex-col flex-1 px-6 pt-6 max-w-3xl mx-auto w-full">
        <input
          type="text"
          value={doc.title}
          onChange={handleTitleChange}
          onKeyDown={handleTitleKeyDown}
          placeholder="Untitled"
          aria-label="Document title"
          className="w-full text-2xl font-bold text-gray-900 dark:text-gray-100 placeholder-gray-300 dark:placeholder-gray-600 border-none outline-none bg-transparent mb-4 shrink-0"
        />

        {/* Edit / Preview segmented control */}
        <div role="group" aria-label="Editor mode" className="flex gap-1 mb-3 shrink-0 bg-gray-100 dark:bg-gray-800 rounded-lg p-1 self-start">
          <button
            onClick={() => setMode("edit")}
            aria-pressed={mode === "edit"}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              mode === "edit"
                ? "bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 shadow-sm"
                : "text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"
            }`}
          >
            Edit
          </button>
          <button
            onClick={() => setMode("preview")}
            aria-pressed={mode === "preview"}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              mode === "preview"
                ? "bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 shadow-sm"
                : "text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"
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
            aria-label="Document body"
            className="flex-1 w-full resize-none text-gray-700 dark:text-gray-300 placeholder-gray-300 dark:placeholder-gray-600 border-none outline-none bg-transparent text-sm leading-relaxed"
          />
        ) : (
          <div
            className="flex-1 overflow-y-auto text-sm text-gray-700 dark:text-gray-300 leading-relaxed
              [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:mt-6 [&_h1]:mb-2
              [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:mt-5 [&_h2]:mb-2
              [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:mt-4 [&_h3]:mb-1
              [&_h4]:text-base [&_h4]:font-semibold [&_h4]:mt-3 [&_h4]:mb-1
              [&_h5]:text-sm [&_h5]:font-semibold [&_h5]:mt-3 [&_h5]:mb-1
              [&_h6]:text-sm [&_h6]:font-medium [&_h6]:text-gray-500 [&_h6]:mt-3 [&_h6]:mb-1
              [&_p]:my-3
              [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:my-3
              [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:my-3
              [&_li]:my-1"
            dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(marked.parse(doc.body) as string) }}
          />
        )}
      </div>

      <div className="shrink-0 border-t border-gray-200 dark:border-gray-700 px-6 h-[61px] flex items-center">
        <span className="text-sm text-gray-500 dark:text-gray-400">
          {doc.body.trim().split(/\s+/).filter(Boolean).length} words
        </span>
      </div>
    </div>
  );
}
