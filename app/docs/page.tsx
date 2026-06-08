"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getAllDocuments, createDocument } from "@/lib/db";
import { Document } from "@/types/document";

function formatDate(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export default function DocsPage() {
  const router = useRouter();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [query, setQuery] = useState("");

  useEffect(() => {
    getAllDocuments().then(setDocuments);
  }, []);

  async function handleNewDocument() {
    const doc = await createDocument();
    setDocuments((prev) => [doc, ...prev]);
    router.push(`/docs/${doc.id}`);
  }

  const filtered = query.trim()
    ? documents.filter((d) =>
        (d.title || "Untitled").toLowerCase().includes(query.toLowerCase())
      )
    : documents;

  return (
    <div className="flex flex-col md:flex-row h-screen">
      {/* Sidebar */}
      <aside className="w-full md:w-[260px] md:shrink-0 flex flex-col border-b md:border-b-0 md:border-r border-gray-200 bg-gray-50">
        {/* Header */}
        <div className="p-4 border-b border-gray-200">
          <span className="text-lg font-semibold text-gray-800">DocVault</span>
        </div>

        {/* New document button */}
        <div className="p-3 border-b border-gray-200">
          <button
            onClick={handleNewDocument}
            className="w-full rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
          >
            New document
          </button>
        </div>

        {/* Search */}
        <div className="p-3 border-b border-gray-200">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search documents…"
            className="w-full rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Document list */}
        <div className="flex-1 overflow-y-auto">
          {documents.length === 0 ? (
            <p className="p-4 text-sm text-gray-400">
              No documents yet. Create one to get started.
            </p>
          ) : filtered.length === 0 ? (
            <p className="p-4 text-sm text-gray-400">No results for &ldquo;{query}&rdquo;</p>
          ) : (
            <ul>
              {filtered.map((doc) => (
                <li key={doc.id}>
                  <button
                    onClick={() => router.push(`/docs/${doc.id}`)}
                    className="w-full text-left px-4 py-3 hover:bg-gray-100 border-b border-gray-100 transition-colors"
                  >
                    <p className="text-sm font-medium text-gray-800 truncate">
                      {doc.title || "Untitled"}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">{formatDate(doc.updatedAt)}</p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>

      {/* Content area */}
      <main className="flex-1 flex items-center justify-center bg-white">
        <p className="text-sm text-gray-400">Select a document to get started</p>
      </main>
    </div>
  );
}
