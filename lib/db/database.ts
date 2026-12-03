import * as SQLite from 'expo-sqlite';

let database: SQLite.SQLiteDatabase | null = null;
let initPromise: Promise<SQLite.SQLiteDatabase> | null = null;
let operationChain: Promise<unknown> = Promise.resolve();

const SCHEMA_SQL = `
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS notes (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL DEFAULT '',
    content TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    is_pinned INTEGER NOT NULL DEFAULT 0
  );
`;

async function openDatabase() {
  const db = await SQLite.openDatabaseAsync('notepad.db');
  await db.execAsync(SCHEMA_SQL);
  return db;
}

export async function getDatabase() {
  if (database) {
    return database;
  }

  if (!initPromise) {
    initPromise = openDatabase()
      .then((db) => {
        database = db;
        return db;
      })
      .catch((error) => {
        initPromise = null;
        database = null;
        throw error;
      });
  }

  return initPromise;
}

export function withDatabase<T>(
  operation: (db: SQLite.SQLiteDatabase) => Promise<T>,
): Promise<T> {
  const run = async () => {
    const db = await getDatabase();
    return operation(db);
  };

  const result = operationChain.then(run, run);
  operationChain = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

export async function resetDatabaseConnection() {
  operationChain = Promise.resolve();
  initPromise = null;
  if (database) {
    try {
      await database.closeAsync();
    } catch {
      // Ignore close errors during recovery.
    }
  }
  database = null;
}
