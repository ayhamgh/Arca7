
import { Task, Message, ChatGroup, User } from './types.ts';

const DB_NAME = 'ArkanDB_v2'; // تغيير الاسم لضمان بداية نظيفة
const DB_VERSION = 1;

export type SyncEvent = 
  | { type: 'NEW_MESSAGE'; payload: Message }
  | { type: 'NEW_TASK'; payload: Task }
  | { type: 'UPDATE_TASK'; payload: { id: string, status: any } }
  | { type: 'DELETE_TASK'; payload: string }
  | { type: 'NEW_GROUP'; payload: ChatGroup };

export class StorageService {
  private db: IDBDatabase | null = null;
  private onSyncCallback: ((event: SyncEvent) => void) | null = null;
  private memoryFallback: Record<string, any[]> = {};

  async init(): Promise<void> {
    return new Promise((resolve) => {
      try {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = (e) => {
          const db = (e.target as IDBOpenDBRequest).result;
          ['messages', 'tasks', 'groups', 'users'].forEach(store => {
            if (!db.objectStoreNames.contains(store)) db.createObjectStore(store, { keyPath: 'id' });
          });
        };
        request.onsuccess = () => {
          this.db = request.result;
          resolve();
        };
        request.onerror = () => {
          console.warn("Using Memory Fallback");
          resolve();
        };
      } catch (err) {
        resolve();
      }
    });
  }

  setSyncListener(callback: (event: SyncEvent) => void) {
    this.onSyncCallback = callback;
  }

  async save<T>(storeName: string, data: T, broadcast = true): Promise<void> {
    if (this.db) {
      const tx = this.db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(data);
    } else {
      this.memoryFallback[storeName] = this.memoryFallback[storeName] || [];
      this.memoryFallback[storeName].push(data);
    }
  }

  async getAll<T>(storeName: string): Promise<T[]> {
    if (!this.db) return (this.memoryFallback[storeName] || []) as T[];
    return new Promise((resolve) => {
      try {
        const tx = this.db!.transaction(storeName, 'readonly');
        const request = tx.objectStore(storeName).getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => resolve([]);
      } catch { resolve([]); }
    });
  }

  async delete(storeName: string, id: string): Promise<void> {
    if (this.db) {
      const tx = this.db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(id);
    }
  }
  
  async broadcastUpdate(event: SyncEvent) {
    if (this.onSyncCallback) this.onSyncCallback(event);
  }
}

export const dbService = new StorageService();
