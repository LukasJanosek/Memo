import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { Document } from '@/types/document';
import { Folder } from '@/types/folder';

interface DocVaultDB extends DBSchema {
  documents: {
    key: string;
    value: Document;
    indexes: { 'by-updatedAt': number };
  };
  folders: {
    key: string;
    value: Folder;
    indexes: { 'by-createdAt': number };
  };
}

let dbPromise: Promise<IDBPDatabase<DocVaultDB>> | null = null;

function getDB(): Promise<IDBPDatabase<DocVaultDB>> {
  if (!dbPromise) {
    dbPromise = openDB<DocVaultDB>('docvault', 2, {
      async upgrade(db, oldVersion, _newVersion, transaction) {
        if (oldVersion < 1) {
          const store = db.createObjectStore('documents', { keyPath: 'id' });
          store.createIndex('by-updatedAt', 'updatedAt');
        }
        if (oldVersion < 2) {
          const folderStore = db.createObjectStore('folders', { keyPath: 'id' });
          folderStore.createIndex('by-createdAt', 'createdAt');
          // Migrate existing documents: set folderId to null on any that lack it
          const docStore = transaction.objectStore('documents');
          let cursor = await docStore.openCursor();
          while (cursor) {
            if (cursor.value.folderId === undefined) {
              await cursor.update({ ...cursor.value, folderId: null });
            }
            cursor = await cursor.continue();
          }
        }
      },
    });
  }
  return dbPromise;
}

// Converts a title to a URL-safe slug. Falls back to "untitled" for blank input.
export function slugify(title: string): string {
  const result = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return result || 'untitled';
}

// Returns the canonical URL path for a document, e.g. /docs/7cb30c36-my-title.
export function getDocUrl(doc: Document): string {
  const short = doc.shortId ?? doc.id.slice(0, 8);
  return `/docs/${short}-${slugify(doc.title)}`;
}

// Returns all documents sorted by updatedAt descending (most recently edited first).
export async function getAllDocuments(): Promise<Document[]> {
  const db = await getDB();
  const docs = await db.getAllFromIndex('documents', 'by-updatedAt');
  return docs.reverse();
}

// Returns a single document by its full UUID id, or undefined if it does not exist.
export async function getDocument(id: string): Promise<Document | undefined> {
  const db = await getDB();
  return db.get('documents', id);
}

// Returns a single document by its shortId (first 8 chars of the UUID).
// Handles existing docs that pre-date the shortId field by deriving it from id.
export async function getDocumentByShortId(shortId: string): Promise<Document | undefined> {
  const db = await getDB();
  const all = await db.getAll('documents');
  return all.find((d) => (d.shortId ?? d.id.slice(0, 8)) === shortId);
}

// Creates or updates a document (full replace by id).
export async function saveDocument(doc: Document): Promise<void> {
  const db = await getDB();
  await db.put('documents', doc);
}

// Deletes a document by id.
export async function deleteDocument(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('documents', id);
}

// Creates a new blank document, persists it, and returns it.
export async function createDocument(): Promise<Document> {
  const now = Date.now();
  const id = crypto.randomUUID();
  const doc: Document = {
    id,
    shortId: id.slice(0, 8),
    title: '',
    body: '',
    createdAt: now,
    updatedAt: now,
    folderId: null,
  };
  await saveDocument(doc);
  return doc;
}

// Creates a new folder, persists it, and returns it.
export async function createFolder(name: string): Promise<Folder> {
  const db = await getDB();
  const id = crypto.randomUUID();
  const folder: Folder = {
    id,
    shortId: id.slice(0, 8),
    name,
    createdAt: Date.now(),
  };
  await db.put('folders', folder);
  return folder;
}

// Returns all folders ordered by createdAt ascending (oldest first).
export async function getFolders(): Promise<Folder[]> {
  const db = await getDB();
  return db.getAllFromIndex('folders', 'by-createdAt');
}

// Updates the name of a folder. No-op if the folder does not exist.
export async function renameFolder(id: string, name: string): Promise<void> {
  const db = await getDB();
  const folder = await db.get('folders', id);
  if (!folder) return;
  await db.put('folders', { ...folder, name });
}

// Deletes a folder and unfiles all documents that belonged to it (sets folderId to null).
export async function deleteFolder(id: string): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['folders', 'documents'], 'readwrite');
  await tx.objectStore('folders').delete(id);
  const allDocs = await tx.objectStore('documents').getAll();
  await Promise.all(
    allDocs
      .filter((d) => d.folderId === id)
      .map((d) => tx.objectStore('documents').put({ ...d, folderId: null })),
  );
  await tx.done;
}

// Assigns a document to a folder, or unfiles it when folderId is null.
export async function assignDocumentToFolder(
  documentId: string,
  folderId: string | null,
): Promise<void> {
  const db = await getDB();
  const doc = await db.get('documents', documentId);
  if (!doc) return;
  await db.put('documents', { ...doc, folderId });
}
