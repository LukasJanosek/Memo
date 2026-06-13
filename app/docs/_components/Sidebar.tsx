"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  getAllDocuments,
  createDocument,
  deleteDocument,
  getDocUrl,
  getFolders,
  createFolder,
  renameFolder,
  deleteFolder,
  assignDocumentToFolder,
  getTrashDocuments,
  restoreDocument,
  emptyTrash,
} from "@/lib/db";
import { Document } from "@/types/document";
import { Folder } from "@/types/folder";
import ConfirmDeleteModal from "./ConfirmDeleteModal";
import ThemeToggle from "./ThemeToggle";

interface DeleteTarget {
  id: string;
  shortId?: string;
  title: string;
}

// ─── DocRow ──────────────────────────────────────────────────────────────────
// Defined at module level so React never unmounts it mid-drag due to a
// changing function reference (which would abort the native drag operation).

interface DocRowProps {
  doc: Document;
  isActive: boolean;
  isDragged: boolean;
  onNavigate: () => void;
  onDelete: () => void;
  onDragStart: (e: React.DragEvent) => void;
  onDragEnd: () => void;
}

function DocRow({
  doc,
  isActive,
  isDragged,
  onNavigate,
  onDelete,
  onDragStart,
  onDragEnd,
}: DocRowProps) {
  return (
    <li
      className="px-0 py-0.5"
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
    >
      <div
        className={`group flex items-center mx-3 rounded-md transition-colors ${
          isDragged ? "opacity-50" : ""
        } ${isActive ? "bg-[#E9E8E8] dark:bg-gray-700" : "hover:bg-[#E9E8E8] dark:hover:bg-gray-700"}`}
      >
        <button
          onClick={onNavigate}
          className="flex-1 min-w-0 text-left px-3 py-2"
        >
          <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 truncate">
            {doc.title || "Untitled"}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            {new Date(doc.updatedAt).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </p>
        </button>
        <button
          onClick={onDelete}
          aria-label={`Delete ${doc.title || "Untitled"}`}
          className="shrink-0 mr-2 w-8 h-8 flex items-center justify-center rounded opacity-0 group-hover:opacity-100 focus:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 transition-opacity hover:bg-[#D2D1D1] dark:hover:bg-gray-600 text-[#8E8B87] dark:text-gray-400"
        >
          <span className="material-symbols-outlined" style={{ fontSize: 20 }} aria-hidden="true">
            delete
          </span>
        </button>
      </div>
    </li>
  );
}

// ─── TrashDocRow ─────────────────────────────────────────────────────────────

interface TrashDocRowProps {
  doc: Document;
  onRestore: () => void;
}

function TrashDocRow({ doc, onRestore }: TrashDocRowProps) {
  return (
    <li className="px-0 py-0.5">
      <div className="group flex items-center mx-3 rounded-md transition-colors hover:bg-[#E9E8E8] dark:hover:bg-gray-700">
        <div className="flex-1 min-w-0 px-3 py-2">
          <p className="text-sm font-semibold text-gray-500 dark:text-gray-400 truncate">
            {doc.title || "Untitled"}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            {new Date(doc.deletedAt!).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </p>
        </div>
        <button
          onClick={onRestore}
          aria-label={`Restore ${doc.title || "Untitled"}`}
          className="shrink-0 mr-2 w-8 h-8 flex items-center justify-center rounded opacity-0 group-hover:opacity-100 focus:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 transition-opacity hover:bg-[#D2D1D1] dark:hover:bg-gray-600 text-[#8E8B87] dark:text-gray-400"
        >
          <span className="material-symbols-outlined" style={{ fontSize: 20 }} aria-hidden="true">
            restore
          </span>
        </button>
      </div>
    </li>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const LS_KEY = "sidebar-folder-expanded";

function readExpandedState(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeExpandedState(state: Record<string, boolean>) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(state));
  } catch {}
}

// ─── Sidebar ─────────────────────────────────────────────────────────────────

export default function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();

  const [documents, setDocuments] = useState<Document[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [query, setQuery] = useState("");
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(
    () => (typeof window !== "undefined" ? readExpandedState() : {})
  );

  // Trash
  const [trashedDocuments, setTrashedDocuments] = useState<Document[]>([]);
  const [trashExpanded, setTrashExpanded] = useState(true);
  const [emptyTrashConfirm, setEmptyTrashConfirm] = useState(false);

  // Document delete
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

  // Folder create
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");

  // Folder rename
  const [renamingFolderId, setRenamingFolderId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");

  // Folder delete
  const [deleteFolderTarget, setDeleteFolderTarget] = useState<Folder | null>(null);

  // Drag-and-drop
  const [draggedDocId, setDraggedDocId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);

  useEffect(() => {
    getAllDocuments().then(setDocuments);
    getFolders().then(setFolders);
    getTrashDocuments().then(setTrashedDocuments);
  }, [pathname]);

  const segments = pathname.split("/");
  const activeShortId =
    segments.length >= 3 && segments[2] ? segments[2].split("-")[0] : null;

  // ── Expand/collapse ────────────────────────────────────────────────────────

  function isExpanded(groupId: string): boolean {
    return expandedGroups[groupId] ?? true;
  }

  function toggleGroup(groupId: string) {
    setExpandedGroups((prev) => {
      const next = { ...prev, [groupId]: !(prev[groupId] ?? true) };
      writeExpandedState(next);
      return next;
    });
  }

  // ── Document actions ───────────────────────────────────────────────────────

  async function handleNewDocument() {
    const doc = await createDocument();
    setDocuments((prev) => [doc, ...prev]);
    router.push(getDocUrl(doc));
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const now = Date.now();
    await deleteDocument(deleteTarget.id);
    const moved = documents.find((d) => d.id === deleteTarget.id);
    setDocuments((prev) => prev.filter((d) => d.id !== deleteTarget.id));
    if (moved) {
      setTrashedDocuments((prev) => [{ ...moved, deletedAt: now }, ...prev]);
    }
    if ((deleteTarget.shortId ?? deleteTarget.id.slice(0, 8)) === activeShortId) {
      router.push("/docs");
    }
    setDeleteTarget(null);
  }

  async function handleRestore(id: string) {
    await restoreDocument(id);
    const moved = trashedDocuments.find((d) => d.id === id);
    setTrashedDocuments((prev) => prev.filter((d) => d.id !== id));
    if (moved) {
      const restored = { ...moved, deletedAt: null };
      setDocuments((prev) =>
        [restored, ...prev].sort((a, b) => b.updatedAt - a.updatedAt)
      );
    }
  }

  async function handleEmptyTrash() {
    await emptyTrash();
    setTrashedDocuments([]);
    setEmptyTrashConfirm(false);
  }

  // ── Folder actions ─────────────────────────────────────────────────────────

  function handleNewFolder() {
    setCreatingFolder(true);
    setNewFolderName("");
  }

  async function commitCreateFolder() {
    const name = newFolderName.trim();
    setCreatingFolder(false);
    setNewFolderName("");
    if (!name) return;
    const folder = await createFolder(name);
    setFolders((prev) => [...prev, folder]);
    setExpandedGroups((prev) => {
      const next = { ...prev, [folder.id]: true };
      writeExpandedState(next);
      return next;
    });
  }

  function cancelCreateFolder() {
    setCreatingFolder(false);
    setNewFolderName("");
  }

  async function commitRenameFolder() {
    const id = renamingFolderId;
    const name = renameValue.trim();
    setRenamingFolderId(null);
    if (!id || !name) return;
    await renameFolder(id, name);
    setFolders((prev) => prev.map((f) => (f.id === id ? { ...f, name } : f)));
  }

  async function confirmDeleteFolder() {
    if (!deleteFolderTarget) return;
    const id = deleteFolderTarget.id;
    await deleteFolder(id);
    setFolders((prev) => prev.filter((f) => f.id !== id));
    setDocuments((prev) =>
      prev.map((d) => (d.folderId === id ? { ...d, folderId: null } : d))
    );
    setDeleteFolderTarget(null);
  }

  // ── Drag-and-drop handlers ─────────────────────────────────────────────────

  function handleDragOver(e: React.DragEvent, groupId: string) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    // Avoid redundant state updates (dragover fires many times per second)
    setDropTargetId((prev) => (prev === groupId ? prev : groupId));
  }

  function handleDragLeave(e: React.DragEvent) {
    // Only clear when the pointer truly leaves the drop-target element,
    // not when it moves between child elements inside it.
    if (!e.relatedTarget || !e.currentTarget.contains(e.relatedTarget as Node)) {
      setDropTargetId(null);
    }
  }

  async function handleDrop(e: React.DragEvent, folderId: string | null) {
    e.preventDefault();
    const docId = draggedDocId;
    setDropTargetId(null);
    setDraggedDocId(null);
    if (!docId) return;
    const doc = documents.find((d) => d.id === docId);
    // No-op if already in the target folder
    if (doc && (doc.folderId ?? null) === folderId) return;
    // Optimistic update first, then persist
    setDocuments((prev) =>
      prev.map((d) => (d.id === docId ? { ...d, folderId } : d))
    );
    await assignDocumentToFolder(docId, folderId);
  }

  // ── Derived data ───────────────────────────────────────────────────────────

  const filtered = query.trim()
    ? documents.filter((d) =>
        (d.title || "Untitled").toLowerCase().includes(query.toLowerCase())
      )
    : documents;

  const unfiledDocs = documents.filter((d) => !d.folderId);

  const folderActionBtn =
    "shrink-0 w-8 h-8 flex items-center justify-center rounded opacity-0 group-hover:opacity-100 focus:opacity-100 focus:outline-none hover:bg-[#D2D1D1] dark:hover:bg-gray-600 transition-opacity text-[#8E8B87] dark:text-gray-400";

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <>
      <aside aria-label="Document navigator" className="w-full md:w-[260px] md:shrink-0 flex flex-col border-b md:border-b-0 md:border-r border-gray-200 dark:border-gray-700 bg-[#F9F8F7] dark:bg-gray-800 overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 shrink-0 flex items-center gap-2">
          <span
            className="material-symbols-outlined text-blue-600"
            style={{ fontSize: 40 }}
            aria-hidden="true"
          >
            book_4
          </span>
          <span className="text-lg font-semibold text-gray-800 dark:text-gray-100">Memo</span>
        </div>

        {/* Action buttons */}
        <div className="p-3 border-b border-gray-200 dark:border-gray-700 shrink-0 flex gap-2 items-stretch">
          <button
            onClick={handleNewDocument}
            className="flex-1 rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
          >
            Create document
          </button>
          <button
            onClick={handleNewFolder}
            title="New folder"
            aria-label="New folder"
            className="shrink-0 w-10 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 hover:border-gray-400 dark:hover:border-gray-500 transition-colors"
          >
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
              create_new_folder
            </span>
          </button>
        </div>

        {/* Search */}
        <div className="p-3 border-b border-gray-200 dark:border-gray-700 shrink-0">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search documents…"
            aria-label="Search documents"
            className="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-1.5 text-sm text-gray-800 dark:text-gray-200 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Document list */}
        <div className="flex-1 overflow-y-auto py-1">
          {documents.length === 0 ? (
            <p className="p-4 text-sm text-gray-400 dark:text-gray-500">
              No documents yet. Create one to get started.
            </p>
          ) : query.trim() ? (
            /* Flat search results — no grouping, no drag target */
            filtered.length === 0 ? (
              <p className="p-4 text-sm text-gray-400 dark:text-gray-500">
                No results for &ldquo;{query}&rdquo;
              </p>
            ) : (
              <ul>
                {filtered.map((doc) => {
                  const docShortId = doc.shortId ?? doc.id.slice(0, 8);
                  return (
                    <DocRow
                      key={doc.id}
                      doc={doc}
                      isActive={docShortId === activeShortId}
                      isDragged={false}
                      onNavigate={() => router.push(getDocUrl(doc))}
                      onDelete={() =>
                        setDeleteTarget({ id: doc.id, shortId: doc.shortId, title: doc.title })
                      }
                      onDragStart={(e) => {
                        e.dataTransfer.setData("text/plain", doc.id);
                        e.dataTransfer.effectAllowed = "move";
                        setDraggedDocId(doc.id);
                      }}
                      onDragEnd={() => setDraggedDocId(null)}
                    />
                  );
                })}
              </ul>
            )
          ) : (
            /* Grouped view */
            <ul className="space-y-1">
              {/* ── Ungrouped ── */}
              <li>
                <button
                  onClick={() => toggleGroup("unfiled")}
                  onDragOver={(e) => handleDragOver(e, "unfiled")}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(e, null)}
                  aria-expanded={isExpanded("unfiled")}
                  className={`w-full flex items-center gap-1 px-3 py-1 rounded-md text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide hover:text-gray-700 dark:hover:text-gray-200 transition-colors select-none ${
                    dropTargetId === "unfiled" ? "bg-[#E9E8E8] dark:bg-gray-700" : ""
                  }`}
                >
                  <span
                    className={`material-symbols-outlined transition-transform duration-150 ${
                      isExpanded("unfiled") ? "rotate-90" : ""
                    }`}
                    style={{ fontSize: 15, color: "#9CA3AF" }}
                    aria-hidden="true"
                  >
                    chevron_right
                  </span>
                  Ungrouped
                </button>
                {isExpanded("unfiled") && (
                  <ul>
                    {unfiledDocs.length === 0 ? (
                      <li className="px-7 py-1 text-xs text-gray-500 dark:text-gray-400 italic">
                        Nothing here yet
                      </li>
                    ) : (
                      unfiledDocs.map((doc) => {
                        const docShortId = doc.shortId ?? doc.id.slice(0, 8);
                        return (
                          <DocRow
                            key={doc.id}
                            doc={doc}
                            isActive={docShortId === activeShortId}
                            isDragged={draggedDocId === doc.id}
                            onNavigate={() => router.push(getDocUrl(doc))}
                            onDelete={() =>
                              setDeleteTarget({ id: doc.id, shortId: doc.shortId, title: doc.title })
                            }
                            onDragStart={(e) => {
                              e.dataTransfer.setData("text/plain", doc.id);
                              e.dataTransfer.effectAllowed = "move";
                              setDraggedDocId(doc.id);
                            }}
                            onDragEnd={() => setDraggedDocId(null)}
                          />
                        );
                      })
                    )}
                  </ul>
                )}
              </li>

              {/* ── Folders ── */}
              {folders.map((folder) => {
                const folderDocs = documents.filter((d) => d.folderId === folder.id);
                const expanded = isExpanded(folder.id);
                const isRenaming = renamingFolderId === folder.id;

                return (
                  <li
                    key={folder.id}
                    onDragOver={(e) => handleDragOver(e, folder.id)}
                    onDragLeave={handleDragLeave}
                    onDrop={(e) => handleDrop(e, folder.id)}
                  >
                    {isRenaming ? (
                      /* Inline rename input — no drag events while renaming */
                      <div className="flex items-center gap-1 px-3 py-1">
                        <span
                          className={`material-symbols-outlined transition-transform duration-150 shrink-0 ${
                            expanded ? "rotate-90" : ""
                          }`}
                          style={{ fontSize: 15, color: "#9CA3AF" }}
                          aria-hidden="true"
                        >
                          chevron_right
                        </span>
                        <input
                          autoFocus
                          type="text"
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") commitRenameFolder();
                            if (e.key === "Escape") setRenamingFolderId(null);
                          }}
                          onBlur={commitRenameFolder}
                          aria-label="Folder name"
                          className="flex-1 min-w-0 text-xs font-semibold uppercase tracking-wide bg-transparent border-b border-blue-500 outline-none text-gray-600 dark:text-gray-300 pb-px"
                        />
                      </div>
                    ) : (
                      /* Normal header: hover actions + drop highlight */
                      <div
                        className={`group flex items-center gap-1 px-3 py-1 rounded-md ${
                          dropTargetId === folder.id ? "bg-[#E9E8E8] dark:bg-gray-700" : ""
                        }`}
                      >
                        <button
                          onClick={() => toggleGroup(folder.id)}
                          aria-expanded={expanded}
                          className="flex-1 min-w-0 flex items-center gap-1 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide hover:text-gray-700 dark:hover:text-gray-200 transition-colors select-none"
                        >
                          <span
                            className={`material-symbols-outlined transition-transform duration-150 shrink-0 ${
                              expanded ? "rotate-90" : ""
                            }`}
                            style={{ fontSize: 15, color: "#9CA3AF" }}
                            aria-hidden="true"
                          >
                            chevron_right
                          </span>
                          <span className="truncate">{folder.name}</span>
                        </button>
                        <button
                          onClick={() => {
                            setRenamingFolderId(folder.id);
                            setRenameValue(folder.name);
                          }}
                          aria-label={`Rename ${folder.name}`}
                          className={folderActionBtn}
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: 20 }} aria-hidden="true">
                            edit
                          </span>
                        </button>
                        <button
                          onClick={() => setDeleteFolderTarget(folder)}
                          aria-label={`Delete ${folder.name}`}
                          className={folderActionBtn}
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: 20 }} aria-hidden="true">
                            delete
                          </span>
                        </button>
                      </div>
                    )}

                    {expanded && (
                      <ul>
                        {folderDocs.length === 0 ? (
                          <li className="px-7 py-1 text-xs text-gray-500 dark:text-gray-400 italic">
                            No documents
                          </li>
                        ) : (
                          folderDocs.map((doc) => {
                            const docShortId = doc.shortId ?? doc.id.slice(0, 8);
                            return (
                              <DocRow
                                key={doc.id}
                                doc={doc}
                                isActive={docShortId === activeShortId}
                                isDragged={draggedDocId === doc.id}
                                onNavigate={() => router.push(getDocUrl(doc))}
                                onDelete={() =>
                                  setDeleteTarget({ id: doc.id, shortId: doc.shortId, title: doc.title })
                                }
                                onDragStart={(e) => {
                                  e.dataTransfer.setData("text/plain", doc.id);
                                  e.dataTransfer.effectAllowed = "move";
                                  setDraggedDocId(doc.id);
                                }}
                                onDragEnd={() => setDraggedDocId(null)}
                              />
                            );
                          })
                        )}
                      </ul>
                    )}
                  </li>
                );
              })}

              {/* ── Create folder inline input ── */}
              {creatingFolder && (
                <li>
                  <div className="flex items-center gap-1.5 mx-3 my-0.5 rounded-md border border-blue-400 dark:border-blue-500 bg-white dark:bg-gray-700 px-2 py-1">
                    <span
                      className="material-symbols-outlined shrink-0 text-gray-400 dark:text-gray-500"
                      style={{ fontSize: 14 }}
                      aria-hidden="true"
                    >
                      folder
                    </span>
                    <input
                      autoFocus
                      type="text"
                      value={newFolderName}
                      onChange={(e) => setNewFolderName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") commitCreateFolder();
                        if (e.key === "Escape") cancelCreateFolder();
                      }}
                      onBlur={cancelCreateFolder}
                      placeholder="Folder name…"
                      aria-label="New folder name"
                      className="flex-1 min-w-0 text-sm outline-none bg-transparent text-gray-800 dark:text-gray-200 placeholder-gray-400 dark:placeholder-gray-500"
                    />
                  </div>
                </li>
              )}

              {/* ── Empty-state create hint (no folders yet) ── */}
              {!creatingFolder && folders.length === 0 && (
                <li>
                  <button
                    onClick={handleNewFolder}
                    className="w-full flex items-center gap-1 px-4 py-1.5 text-xs text-gray-400 dark:text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 14 }} aria-hidden="true">
                      add
                    </span>
                    Create a folder
                  </button>
                </li>
              )}
            </ul>
          )}

          {/* ── Trash ── */}
          {!query.trim() && trashedDocuments.length > 0 && (
            <div className="mt-2 border-t border-gray-200 dark:border-gray-700">
              <div className="group flex items-center px-3 py-1">
                <button
                  onClick={() => setTrashExpanded((p) => !p)}
                  aria-expanded={trashExpanded}
                  className="flex-1 min-w-0 flex items-center gap-1 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide hover:text-gray-700 dark:hover:text-gray-200 transition-colors select-none"
                >
                  <span
                    className={`material-symbols-outlined transition-transform duration-150 shrink-0 ${trashExpanded ? "rotate-90" : ""}`}
                    style={{ fontSize: 15, color: "#9CA3AF" }}
                    aria-hidden="true"
                  >
                    chevron_right
                  </span>
                  Trash{trashedDocuments.length > 0 ? ` (${trashedDocuments.length})` : ""}
                </button>
                {trashedDocuments.length > 0 && (
                  <button
                    onClick={() => setEmptyTrashConfirm(true)}
                    title="Empty Trash"
                    aria-label="Empty Trash"
                    className={folderActionBtn}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 20 }} aria-hidden="true">
                      delete_forever
                    </span>
                  </button>
                )}
              </div>
              {trashExpanded && (
                <ul>
                  {trashedDocuments.map((doc) => (
                    <TrashDocRow
                      key={doc.id}
                      doc={doc}
                      onRestore={() => handleRestore(doc.id)}
                    />
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Theme toggle */}
        <div className="shrink-0 border-t border-gray-200 dark:border-gray-700 h-[61px] flex items-center px-3">
          <ThemeToggle />
        </div>
      </aside>

      {/* Document delete modal */}
      {deleteTarget && (
        <ConfirmDeleteModal
          title="Delete this document?"
          body={`"${deleteTarget.title || "Untitled"}" will be moved to Trash.`}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      {/* Folder delete modal */}
      {deleteFolderTarget && (
        <ConfirmDeleteModal
          title="Delete this folder?"
          body={`"${deleteFolderTarget.name}" will be deleted. Documents inside it will be moved to Ungrouped.`}
          onConfirm={confirmDeleteFolder}
          onCancel={() => setDeleteFolderTarget(null)}
        />
      )}

      {/* Empty trash modal */}
      {emptyTrashConfirm && (
        <ConfirmDeleteModal
          title="Empty Trash?"
          body={`${trashedDocuments.length} document${trashedDocuments.length === 1 ? "" : "s"} will be permanently deleted. You can't undo this.`}
          onConfirm={handleEmptyTrash}
          onCancel={() => setEmptyTrashConfirm(false)}
        />
      )}
    </>
  );
}
