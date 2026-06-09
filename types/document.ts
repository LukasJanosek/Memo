export interface Document {
  id: string;
  shortId?: string; // first 8 chars of id; optional for backward compat with existing docs
  title: string;
  body: string;
  createdAt: number;
  updatedAt: number;
  folderId?: string | null; // null = unfiled; optional for backward compat with existing docs
  deletedAt?: number | null; // null/absent = active; timestamp = soft-deleted
}
