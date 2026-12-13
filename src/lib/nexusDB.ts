
const DB_NAME = "nexus-nightlife-db";
const DB_VERSION = 5;

/**
 * NEXUS DATABASE
 *
 * Existing CRM stores:
 * customers, sales, events, partnerships,
 * products, suppliers, movements.
 *
 * Finance & Expenses stores:
 * expenses, budgets, invoices, staffCosts,
 * eventCosts, purchases, stockLosses.
 *
 * STAFF stores:
 * staff, staffShifts, staffFeedback.
 *
 * Existing stores are never deleted or recreated.
 */

export const DB_STORES = [
  "customers",
  "sales",
  "events",
  "partnerships",
  "products",
  "suppliers",
  "movements",
  "staff",
"staffShifts",
"staffFeedback",

  // Finance
  "expenses",
  "budgets",
  "invoices",
  "staffCosts",
  "eventCosts",
  "purchases",
  "stockLosses",

  // STAFF
  "staff",
  "staffShifts",
  "staffFeedback",
] as const;

export type NexusStore = (typeof DB_STORES)[number];

let dbPromise: Promise<IDBDatabase> | null = null;

/**
 * Create indexes only when they do not already exist.
 */
function createIndexes(
  store: IDBObjectStore,
  indexes: string[]
) {
  indexes.forEach((indexName) => {
    if (!store.indexNames.contains(indexName)) {
      store.createIndex(indexName, indexName, {
        unique: false,
      });
    }
  });
}

/**
 * Create a store only if it does not exist.
 * Existing stores are never recreated.
 */
function createStore(
  db: IDBDatabase,
  storeName: NexusStore,
  indexes: string[] = []
) {
  if (db.objectStoreNames.contains(storeName)) return;

  const store = db.createObjectStore(storeName, {
    keyPath: "id",
  });

  createIndexes(store, indexes);
}

/**
 * Database migration.
 *
 * Only missing stores are created.
 * Existing records are preserved.
 */
function upgradeDatabase(
  request: IDBOpenDBRequest
) {
  const db = request.result;

  // -----------------------------------------
  // CRM STORES
  // -----------------------------------------

  createStore(db, "customers");
  createStore(db, "sales");
  createStore(db, "events");
  createStore(db, "partnerships");
  createStore(db, "products");
  createStore(db, "suppliers");
  createStore(db, "movements");

  // -----------------------------------------
  // FINANCE & EXPENSES
  // -----------------------------------------

  createStore(db, "expenses", [
    "venue",
    "date",
    "category",
    "status",
    "supplierId",
    "eventId",
  ]);

  createStore(db, "budgets", [
    "venue",
    "period",
    "category",
  ]);

  createStore(db, "invoices", [
    "venue",
    "dueDate",
    "status",
    "supplierId",
  ]);

  createStore(db, "staffCosts", [
    "venue",
    "date",
    "period",
    "employeeId",
  ]);

  createStore(db, "eventCosts", [
    "venue",
    "eventId",
    "date",
  ]);

  createStore(db, "purchases", [
    "venue",
    "date",
    "supplierId",
    "status",
  ]);

  createStore(db, "stockLosses", [
    "venue",
    "date",
    "productId",
    "reason",
  ]);

  // -----------------------------------------
  // STAFF — EMPLOYEES & MANAGERS
  // -----------------------------------------

  createStore(db, "staff", [
    "venue",
    "role",
    "department",
    "status",
    "managerId",
    "employeeType",
  ]);

  // -----------------------------------------
  // STAFF — SHIFTS
  // -----------------------------------------

  createStore(db, "staffShifts", [
    "employeeId",
    "venue",
    "date",
    "status",
    "role",
  ]);

  // -----------------------------------------
  // STAFF — ANONYMOUS FEEDBACK
  // -----------------------------------------

  createStore(db, "staffFeedback", [
    "venue",
    "subjectId",
    "subjectType",
    "createdAt",
    "category",
  ]);
}

/**
 * Open NEXUS IndexedDB.
 */
export function getDB(): Promise<IDBDatabase> {
  if (typeof window === "undefined") {
    return Promise.reject(
      new Error("IndexedDB is only available in the browser.")
    );
  }

  if (!("indexedDB" in window)) {
    return Promise.reject(
      new Error("This browser does not support IndexedDB.")
    );
  }

  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      upgradeDatabase(request);
    };

    request.onsuccess = () => {
      const db = request.result;

      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };

      resolve(db);
    };

    request.onerror = () => {
      dbPromise = null;

      reject(
        request.error ||
          new Error("Could not open the NEXUS database.")
      );
    };

    request.onblocked = () => {
      console.warn(
        "NEXUS database upgrade is blocked. Close other tabs using NEXUS."
      );
    };
  });

  dbPromise.catch(() => {
    dbPromise = null;
  });

  return dbPromise;
}

/**
 * Validate that a store exists.
 */
function validateStore(
  db: IDBDatabase,
  storeName: string
) {
  if (!db.objectStoreNames.contains(storeName)) {
    throw new Error(
      `NEXUS database store "${storeName}" does not exist.`
    );
  }
}

/**
 * Get all records from a store.
 */
export async function getAll<T = any>(
  storeName: NexusStore
): Promise<T[]> {
  const db = await getDB();

  return new Promise((resolve, reject) => {
    try {
      validateStore(db, storeName);

      const transaction = db.transaction(
        storeName,
        "readonly"
      );

      const request = transaction
        .objectStore(storeName)
        .getAll();

      request.onsuccess = () => {
        resolve(request.result as T[]);
      };

      request.onerror = () => {
        reject(
          request.error ||
            new Error(`Could not read ${storeName}.`)
        );
      };
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Get one record by ID.
 */
export async function getOne<T = any>(
  storeName: NexusStore,
  id: IDBValidKey
): Promise<T | undefined> {
  const db = await getDB();

  return new Promise((resolve, reject) => {
    try {
      validateStore(db, storeName);

      const transaction = db.transaction(
        storeName,
        "readonly"
      );

      const request = transaction
        .objectStore(storeName)
        .get(id);

      request.onsuccess = () => {
        resolve(request.result as T | undefined);
      };

      request.onerror = () => {
        reject(
          request.error ||
            new Error(
              `Could not read record from ${storeName}.`
            )
        );
      };
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Insert or update one record.
 */
export async function putOne<T = any>(
  storeName: NexusStore,
  item: T
): Promise<void> {
  const db = await getDB();

  return new Promise((resolve, reject) => {
    try {
      validateStore(db, storeName);

      const transaction = db.transaction(
        storeName,
        "readwrite"
      );

      transaction.objectStore(storeName).put(item);

      transaction.oncomplete = () => resolve();

      transaction.onerror = () => {
        reject(
          transaction.error ||
            new Error(
              `Could not save record in ${storeName}.`
            )
        );
      };

      transaction.onabort = () => {
        reject(
          transaction.error ||
            new Error(
              `Saving to ${storeName} was aborted.`
            )
        );
      };
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Insert or update multiple records.
 */
export async function putMany<T = any>(
  storeName: NexusStore,
  items: T[]
): Promise<void> {
  const db = await getDB();

  return new Promise((resolve, reject) => {
    try {
      validateStore(db, storeName);

      const transaction = db.transaction(
        storeName,
        "readwrite"
      );

      const store = transaction.objectStore(storeName);

      items.forEach((item) => {
        store.put(item);
      });

      transaction.oncomplete = () => resolve();

      transaction.onerror = () => {
        reject(
          transaction.error ||
            new Error(
              `Could not save records in ${storeName}.`
            )
        );
      };

      transaction.onabort = () => {
        reject(
          transaction.error ||
            new Error(
              `Saving records to ${storeName} was aborted.`
            )
        );
      };
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Delete one record by ID.
 */
export async function removeOne(
  storeName: NexusStore,
  id: IDBValidKey
): Promise<void> {
  const db = await getDB();

  return new Promise((resolve, reject) => {
    try {
      validateStore(db, storeName);

      const transaction = db.transaction(
        storeName,
        "readwrite"
      );

      transaction.objectStore(storeName).delete(id);

      transaction.oncomplete = () => resolve();

      transaction.onerror = () => {
        reject(
          transaction.error ||
            new Error(
              `Could not delete record from ${storeName}.`
            )
        );
      };

      transaction.onabort = () => {
        reject(
          transaction.error ||
            new Error(
              `Deleting from ${storeName} was aborted.`
            )
        );
      };
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Replace all records in a store.
 *
 * Atomic operation.
 * Use carefully because it clears existing records.
 */
export async function replaceAll<T = any>(
  storeName: NexusStore,
  items: T[]
): Promise<void> {
  const db = await getDB();

  return new Promise((resolve, reject) => {
    try {
      validateStore(db, storeName);

      const transaction = db.transaction(
        storeName,
        "readwrite"
      );

      const store = transaction.objectStore(storeName);

      store.clear();

      items.forEach((item) => {
        store.put(item);
      });

      transaction.oncomplete = () => resolve();

      transaction.onerror = () => {
        reject(
          transaction.error ||
            new Error(
              `Could not replace records in ${storeName}.`
            )
        );
      };

      transaction.onabort = () => {
        reject(
          transaction.error ||
            new Error(
              `Replacing records in ${storeName} was aborted.`
            )
        );
      };
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Delete all records from one store.
 *
 * This does not delete the store itself.
 */
export async function clearStore(
  storeName: NexusStore
): Promise<void> {
  const db = await getDB();

  return new Promise((resolve, reject) => {
    try {
      validateStore(db, storeName);

      const transaction = db.transaction(
        storeName,
        "readwrite"
      );

      transaction.objectStore(storeName).clear();

      transaction.oncomplete = () => resolve();

      transaction.onerror = () => {
        reject(
          transaction.error ||
            new Error(
              `Could not clear ${storeName}.`
            )
        );
      };

      transaction.onabort = () => {
        reject(
          transaction.error ||
            new Error(
              `Clearing ${storeName} was aborted.`
            )
        );
      };
    } catch (error) {
      reject(error);
    }
  });
}
