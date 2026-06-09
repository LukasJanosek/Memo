"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { getAllDocuments, createDocument, deleteDocument, getDocUrl } from "@/lib/db";
import { Document } from "@/types/document";
import ConfirmDeleteModal from "./ConfirmDeleteModal";

interface DeleteTarget {
  id: string;
  shortId?: string;
  title: string;
}

function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [query, setQuery] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

  // Re-fetch whenever the user navigates so the title stays fresh after edits.
  useEffect(() => {
    getAllDocuments().then(setDocuments);
  }, [pathname]);

  // Extract the shortId from the URL slug, e.g. /docs/7cb30c36-my-title → "7cb30c36"
  const segments = pathname.split("/");
  const activeShortId =
    segments.length >= 3 && segments[2] ? segments[2].split("-")[0] : null;

  async function handleNewDocument() {
    const doc = await createDocument();
    setDocuments((prev) => [doc, ...prev]);
    router.push(getDocUrl(doc));
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    await deleteDocument(deleteTarget.id);
    setDocuments((prev) => prev.filter((d) => d.id !== deleteTarget.id));
    if ((deleteTarget.shortId ?? deleteTarget.id.slice(0, 8)) === activeShortId) {
      router.push("/docs");
    }
    setDeleteTarget(null);
  }

  const filtered = query.trim()
    ? documents.filter((d) =>
        (d.title || "Untitled").toLowerCase().includes(query.toLowerCase())
      )
    : documents;

  return (
    <>
      <aside className="w-full md:w-[260px] md:shrink-0 flex flex-col border-b md:border-b-0 md:border-r border-gray-200 bg-[#F9F8F7] overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-gray-200 shrink-0 flex items-center gap-2">
          <span className="material-symbols-outlined text-blue-600" style={{ fontSize: 40 }}>book_4</span>
          <span className="text-lg font-semibold text-gray-800">Memo</span>
        </div>

        {/* Create document button */}
        <div className="p-3 border-b border-gray-200 shrink-0">
          <button
            onClick={handleNewDocument}
            className="w-full rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
          >
            Create document
          </button>
        </div>

        {/* Search */}
        <div className="p-3 border-b border-gray-200 shrink-0">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search documents…"
            className="w-full rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Document list */}
        <div className="flex-1 overflow-y-auto py-1">
          {documents.length === 0 ? (
            <p className="p-4 text-sm text-gray-400">
              No documents yet. Create one to get started.
            </p>
          ) : filtered.length === 0 ? (
            <p className="p-4 text-sm text-gray-400">
              No results for &ldquo;{query}&rdquo;
            </p>
          ) : (
            <ul>
              {filtered.map((doc) => {
                const docShortId = doc.shortId ?? doc.id.slice(0, 8);
                const isActive = docShortId === activeShortId;
                return (
                  <li key={doc.id} className="px-0 py-0.5">
                    <div
                      className={`group flex items-center mx-3 rounded-md transition-colors ${
                        isActive ? "bg-[#E9E8E8]" : "hover:bg-[#E9E8E8]"
                      }`}
                    >
                      <button
                        onClick={() => router.push(getDocUrl(doc))}
                        className="flex-1 min-w-0 text-left px-3 py-2"
                      >
                        <p className="text-sm font-semibold text-gray-800 truncate">
                          {doc.title || "Untitled"}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {formatDate(doc.updatedAt)}
                        </p>
                      </button>

                      {/* Delete button — hidden by default, visible on row hover */}
                      <button
                        onClick={() => setDeleteTarget({ id: doc.id, shortId: doc.shortId, title: doc.title })}
                        aria-label={`Delete ${doc.title || "Untitled"}`}
                        className="shrink-0 mr-2 w-8 h-8 flex items-center justify-center rounded opacity-0 group-hover:opacity-100 focus:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 transition-opacity hover:bg-[#D2D1D1]"
                        style={{ color: "#8E8B87" }}
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: 20 }}>delete</span>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>

      {deleteTarget && (
        <ConfirmDeleteModal
          documentTitle={deleteTarget.title}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </>
  );
}
