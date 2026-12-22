/** Imagem de fundo, no IndexedDB: não cabe no localStorage com as solves, e não sai deste aparelho (nem no backup, nem no Drive). */
const open = () => new Promise<IDBDatabase>((ok, bad) => { const r = indexedDB.open('agontimer', 1); r.onupgradeneeded = () => r.result.createObjectStore('bg'); r.onsuccess = () => ok(r.result); r.onerror = () => bad(r.error); });
async function run<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open(); try { return await new Promise<T>((ok, bad) => { const t = db.transaction('bg', mode), r = f(t.objectStore('bg')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => bad(t.error); }); } finally { db.close(); }
}
const subs = new Set<() => void>(); let url: string | null = null, loading: Promise<void> | null = null;
const show = (b: Blob | null | undefined) => { if (url) URL.revokeObjectURL(url); url = b ? URL.createObjectURL(b) : null; subs.forEach((f) => f()); };
const MAX = 2560;
/** Reduz a imagem: um fundo de 8000 px só pesaria a memória. */
async function shrink(file: Blob): Promise<Blob> {
  const img = await createImageBitmap(file), k = Math.min(1, MAX / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height); img.close(); return new Promise((ok, bad) => c.toBlob((b) => (b ? ok(b) : bad(new Error('imagem'))), 'image/webp', 0.88));
}
export const bgImage = {
  get: () => url, subscribe(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
  load: () => (loading ??= run<Blob | undefined>('readonly', (s) => s.get('img')).then(show).catch(() => { loading = null; })),
  async set(file: Blob) { const b = await shrink(file); await run('readwrite', (s) => s.put(b, 'img')); loading = Promise.resolve(); show(b); },
  async clear() { await run('readwrite', (s) => s.delete('img')); show(null); },
};
