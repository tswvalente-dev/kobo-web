import { openDB } from 'idb';
import type { IDBPDatabase } from 'idb';

export interface Book {
  id: string;
  title: string;
  addedAt: number;
  currentPage: number;
  totalPages: number;
  bookmarks: number[];
  fileData: ArrayBuffer;
}

export type Theme = 'day' | 'sepia' | 'night';

let dbInstance: IDBPDatabase | null = null;

async function getDB() {
  if (dbInstance) return dbInstance;
  dbInstance = await openDB('kobo-reader', 1, {
    upgrade(db) {
      db.createObjectStore('books', { keyPath: 'id' });
      db.createObjectStore('settings');
    },
  });
  return dbInstance;
}

export async function getAllBooks(): Promise<Omit<Book, 'fileData'>[]> {
  const db = await getDB();
  const all = await db.getAll('books') as Book[];
  return all.map(({ fileData: _, ...rest }) => rest);
}

export async function getBookFile(id: string): Promise<ArrayBuffer | null> {
  const db = await getDB();
  const book = await db.get('books', id) as Book | undefined;
  return book?.fileData ?? null;
}

export async function addBook(title: string, fileData: ArrayBuffer): Promise<Book> {
  const db = await getDB();
  const book: Book = {
    id: Date.now().toString(),
    title,
    addedAt: Date.now(),
    currentPage: 1,
    totalPages: 0,
    bookmarks: [],
    fileData,
  };
  await db.put('books', book);
  return book;
}

export async function updateBookProgress(id: string, page: number, total: number) {
  const db = await getDB();
  const book = await db.get('books', id) as Book;
  if (!book) return;
  await db.put('books', { ...book, currentPage: page, totalPages: total });
}

export async function toggleBookmark(id: string, page: number) {
  const db = await getDB();
  const book = await db.get('books', id) as Book;
  if (!book) return;
  const has = book.bookmarks.includes(page);
  const bookmarks = has ? book.bookmarks.filter(p => p !== page) : [...book.bookmarks, page];
  await db.put('books', { ...book, bookmarks });
  return bookmarks;
}

export async function removeBook(id: string) {
  const db = await getDB();
  await db.delete('books', id);
}

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const db = await getDB();
  const val = await db.get('settings', key);
  return val ?? fallback;
}

export async function setSetting(key: string, value: unknown) {
  const db = await getDB();
  await db.put('settings', value, key);
}
