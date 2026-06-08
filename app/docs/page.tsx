"use client";

import { createDocument } from "@/lib/db";

export default function DocsPage() {
  async function handleNewDocument() {
    const doc = await createDocument();
    console.log("Created document:", doc);
  }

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
            placeholder="Search documents…"
            className="w-full rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Document list */}
        <div className="flex-1 overflow-y-auto p-3">
          <p className="text-sm text-gray-400">No documents yet</p>
        </div>
      </aside>

      {/* Content area */}
      <main className="flex-1 flex items-center justify-center bg-white">
        <p className="text-sm text-gray-400">Select a document to get started</p>
      </main>
    </div>
  );
}
