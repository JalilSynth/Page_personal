/** IndexedDB de la demo de Inkeleon: `data` guarda el estado y quién está presente; `images`, los archivos. */
const NAME = 'inkeleon-demo';

export const result = <T>(request: IDBRequest): Promise<T> =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result as T);
    request.onerror = () => reject(request.error);
  });

export const done = (tx: IDBTransaction): Promise<void> =>
  new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = tx.onerror = () => reject(tx.error ?? new DOMException('Aborted', 'AbortError'));
  });

export function open(): Promise<IDBDatabase> {
  const request = indexedDB.open(NAME, 1);
  request.onupgradeneeded = () => {
    request.result.createObjectStore('data');
    request.result.createObjectStore('images');
  };
  return result<IDBDatabase>(request);
}

/** Vuelve al documento de bienvenida: borra textos, imágenes y borradores de este navegador. */
export async function reset(): Promise<void> {
  const db = await open();
  try {
    const tx = db.transaction(['data', 'images'], 'readwrite');
    tx.objectStore('data').clear();
    tx.objectStore('images').clear();
    await done(tx);
  } finally {
    db.close();
  }
  for (const key of Object.keys(localStorage)) if (key.startsWith('draft:')) localStorage.removeItem(key);
}
