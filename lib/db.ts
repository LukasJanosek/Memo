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

// Returns all documents sorted by updatedAt descending (most recently edited first).
export async function getAllDocuments(): Promise<Document[]> {
  const db = await getDB();
  const docs = await db.getAllFromIndex('documents', 'by-updatedAt');
  return docs.reverse();
}

// Returns a single document by id, or undefined if it does not exist.
export async function getDocument(id: string): Promise<Document | undefined> {
  const db = await getDB();
  return db.get('documents', id);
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
  const doc: Document = {
    id: crypto.randomUUID(),
    title: '',
    body: '',
    createdAt: now,
    updatedAt: now,
  };
  await saveDocument(doc);
  return doc;
}
