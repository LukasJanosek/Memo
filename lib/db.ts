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

export function getDB(): Promise<IDBPDatabase<DocVaultDB>> {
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

export async function getAllDocuments(): Promise<Document[]> {
  const db = await getDB();
  return db.getAllFromIndex('documents', 'by-updatedAt');
}

export async function getDocument(id: string): Promise<Document | undefined> {
  const db = await getDB();
  return db.get('documents', id);
}

export async function putDocument(doc: Document): Promise<void> {
  const db = await getDB();
  await db.put('documents', doc);
}

export async function deleteDocument(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('documents', id);
}
