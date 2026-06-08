import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { Document } from '@/types/document';

interface DocVaultDB extends DBSchema {
  documents: {
    key: string;
    value: Document;
    indexes: { 'by-updatedAt': number };
  };
}

let dbPromise: Promise<IDBPDatabase<DocVaultDB>> | null = null;

function getDB(): Promise<IDBPDatabase<DocVaultDB>> {
  if (!dbPromise) {
    dbPromise = openDB<DocVaultDB>('docvault', 1, {
      upgrade(db) {
        const store = db.createObjectStore('documents', { keyPath: 'id' });
        store.createIndex('by-updatedAt', 'updatedAt');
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
  };
  await saveDocument(doc);
  return doc;
}
