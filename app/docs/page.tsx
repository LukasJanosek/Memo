"use client";

import { useRouter } from "next/navigation";
import { createDocument, getDocUrl } from "@/lib/db";

export default function DocsPage() {
  const router = useRouter();

  async function handleNewDocument() {
    const doc = await createDocument();
    router.push(getDocUrl(doc));
  }

  return (
    <div className="flex h-full flex-col items-center justify-center gap-6">
      <p className="text-base font-semibold text-gray-700 dark:text-gray-300 text-center max-w-xs">
        Select a document to get started
      </p>
      <button
        onClick={handleNewDocument}
        className="px-4 py-2 rounded-lg bg-blue-600 text-sm font-medium text-white hover:bg-blue-700 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      >
        Create document
      </button>
    </div>
  );
}
