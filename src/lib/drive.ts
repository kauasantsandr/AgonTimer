import { tl } from './i18n';
/**
 * Google Drive da própria pessoa, direto do navegador: não há servidor nosso no caminho.
 * Permissão `drive.file`: o app só enxerga os arquivos que ele mesmo criou.
 * Precisa de VITE_GOOGLE_CLIENT_ID (variável do deploy, ver docs/desenvolvimento.md). Sem ela, a opção não aparece.
 *
 * O acesso do Google vale cerca de 1 hora, e renová-lo sem clique exige sair da página e voltar. Isso só é feito logo ao abrir (`renewOnOpen`),
 * antes de a pessoa mexer em algo: no meio do uso, derrubaria o Bluetooth e a solve. Depois disso, a renovação é por um clique.
 */
const CLIENT = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined, SCOPE = 'https://www.googleapis.com/auth/drive.file';
const API = 'https://www.googleapis.com/drive/v3', UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files', KEY = 'cubing.drive', TRIP = 'cubing.drive.trip';
export interface DriveFile { id: string; name: string; createdTime: string; size?: string; headRevisionId?: string }
interface TokenReply { access_token?: string; expires_in?: number | string; scope?: string }
interface Gis { accounts: { oauth2: { initTokenClient(o: { client_id: string; scope: string; login_hint?: string; prompt?: string; callback(r: TokenReply): void; error_callback(e: { type?: string }): void }): { requestAccessToken(): void } } } }
/** Guardado neste navegador: o acesso temporário, a conta, se a sincronização está ligada e as sessões já vistas no Drive. */
interface Saved { token?: string; until?: number; email?: string; auto?: boolean; known?: string[] }
const gis = () => (window as unknown as { google?: Gis }).google;
const read = (): Saved => { try { return (JSON.parse(localStorage.getItem(KEY) ?? '{}') as Saved) ?? {}; } catch { return {}; } };
const patch = (p: Partial<Saved>) => { try { localStorage.setItem(KEY, JSON.stringify({ ...read(), ...p })); } catch { /* cota */ } };
/** Falta entrar no Google: só um clique da pessoa resolve. */
export class NeedLogin extends Error { constructor() { super(tl`O acesso ao Google venceu. Clique para entrar de novo.`); } }
const valid = () => { const s = read(); return s.token && Date.now() < (s.until ?? 0) ? s.token : null; };
const accept = (r: TokenReply) => patch({ token: r.access_token, until: Date.now() + (Number(r.expires_in) - 60) * 1000 });
const granted = (r: TokenReply) => !!r.scope?.split(' ').includes(SCOPE);

let script: Promise<void> | null = null, touched = false;
/** Carrega o login do Google. Chame antes do clique: a janela de login só abre em resposta a ele. */
function prepare(): Promise<void> {
  return (script ??= new Promise<void>((ok, fail) => {
    const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = () => ok();
    s.onerror = () => { script = null; s.remove(); fail(new Error(tl`Não foi possível abrir o login do Google. Confira a conexão ou o bloqueador de anúncios.`)); };
    document.head.append(s);
  }));
}
/** Garante o acesso, abrindo a janela do Google se preciso. Chame em resposta a um clique. */
async function login(): Promise<void> {
  if (valid()) return;
  await prepare();
  await new Promise<void>((ok, fail) => gis()!.accounts.oauth2.initTokenClient({
    client_id: CLIENT!, scope: SCOPE, prompt: '', login_hint: read().email,
    callback: (r) => {
      if (!r.access_token) return fail(new Error(tl`O Google não liberou o acesso.`));
      if (!granted(r)) return fail(new Error(tl`Falta a permissão do Drive: marque a caixa dela na tela do Google.`));
      accept(r); ok();
    },
    error_callback: (e) => fail(new Error(e.type === 'popup_failed_to_open' ? tl`O navegador bloqueou a janela do Google. Libere os pop-ups deste site.` : tl`Login do Google cancelado.`)),
  }).requestAccessToken());
  // A conta entra no pedido de renovação: com várias contas no navegador, sem ela o Google perguntaria qual usar.
  const email = ((await (await call(`${API}/about?fields=user(emailAddress)`)).json()) as { user?: { emailAddress?: string } }).user?.emailAddress;
  patch(email === read().email ? {} : { email, known: [] });
}
async function call(url: string, init: RequestInit = {}, auth = true): Promise<Response> {
  const t = auth ? valid() : ''; if (t == null) throw new NeedLogin(); let r: Response;
  try { r = await fetch(url, { ...init, headers: { ...init.headers, ...(auth ? { Authorization: `Bearer ${t}` } : {}) } }); } catch { throw new Error(tl`Sem conexão com o Google Drive.`); }
  if (r.status === 401) { patch({ token: undefined }); throw new NeedLogin(); }
  if (!r.ok) throw new Error(tl`O Google Drive recusou o pedido (erro ${r.status}).`);
  return r;
}
type Kind = 'backup' | 'sync';
/** Grava um arquivo novo, ou por cima de `id`. Devolve o id e a revisão gravada. */
async function put(text: string, to: { id: string } | { name: string; kind: Kind }): Promise<{ id: string; headRevisionId?: string }> {
  const old = 'id' in to, start = await call(`${UPLOAD}${old ? '/' + encodeURIComponent(to.id) : ''}?uploadType=resumable&fields=id,headRevisionId`, { method: old ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json; charset=UTF-8' }, body: JSON.stringify(old ? {} : { name: to.name, mimeType: 'application/json', appProperties: { cubing: to.kind } }) });
  const where = start.headers.get('Location'); if (!where) throw new Error(tl`O Google Drive não aceitou o envio.`);
  return (await call(where, { method: 'PUT', body: new Blob([text], { type: 'application/json' }) }, false)).json();
}
async function list(kind: Kind, orderBy: string): Promise<DriveFile[]> {
  const q = new URLSearchParams({ q: `trashed = false and appProperties has { key='cubing' and value='${kind}' }`, orderBy, pageSize: '20', fields: 'files(id,name,createdTime,size,headRevisionId)' });
  return ((await (await call(`${API}/files?${q}`)).json()) as { files?: DriveFile[] }).files ?? [];
}
/** Todos os arquivos de um tipo, página por página. */
async function every(kind: Kind): Promise<string[]> {
  const out: string[] = []; let pageToken = '';
  do {
    const q = new URLSearchParams({ q: `trashed = false and appProperties has { key='cubing' and value='${kind}' }`, pageSize: '100', fields: 'nextPageToken,files(id)', ...(pageToken ? { pageToken } : {}) });
    const r = (await (await call(`${API}/files?${q}`)).json()) as { files?: { id: string }[]; nextPageToken?: string }; out.push(...(r.files ?? []).map((f) => f.id)); pageToken = r.nextPageToken ?? '';
  } while (pageToken);
  return out;
}
/** Vai para a lixeira do Drive, de onde a pessoa ainda recupera por 30 dias. */
const trash = async (ids: string[]) => { for (const id of ids) await call(`${API}/files/${encodeURIComponent(id)}?fields=id`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: '{"trashed":true}' }); };
export const drive = {
  enabled: !!CLIENT, prepare, login, ready: () => valid() != null, email: () => read().email,
  auto: () => !!CLIENT && !!read().auto, setAuto: (auto: boolean) => patch({ auto }),
  known: () => new Set(read().known ?? []), setKnown: (ids: string[]) => patch({ known: ids }),
  /** Cria um arquivo novo a cada backup: um backup vazio nunca passa por cima de um cheio. */
  backup: async (name: string, text: string) => { await put(text, { name, kind: 'backup' }); },
  /** Troca todos os backups por um novo. O novo sobe antes: se algo falhar, os antigos ainda estão lá. Devolve quantos saíram. */
  replaceBackups: async (name: string, text: string) => { const old = await every('backup'); await put(text, { name, kind: 'backup' }); await trash(old); return old.length; },
  /** Manda para a lixeira os backups e o arquivo de sincronização. Devolve quantos arquivos saíram. */
  clear: async () => { const all = [...(await every('backup')), ...(await every('sync'))]; await trash(all); patch({ known: [] }); return all.length; },
  /** Os 20 backups mais recentes. */ backups: () => list('backup', 'createdTime desc'),
  /** Arquivos de sincronização, o mais antigo primeiro (dois só se dois aparelhos estrearem ao mesmo tempo). */ syncFiles: () => list('sync', 'createdTime'),
  putSync: (text: string, id?: string) => put(text, id ? { id } : { name: 'cubing-sincronizacao.json', kind: 'sync' }),
  read: async (id: string) => (await call(`${API}/files/${encodeURIComponent(id)}?alt=media`)).text(),
  /** Ao carregar a página: recebe o acesso, se o Google acabou de devolver a pessoa para cá, e limpa o endereço. */
  boot() {
    for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { touched = true; }, { once: true, capture: true });
    const h = new URLSearchParams(location.hash.slice(1)); if (!h.has('state') || !(h.has('access_token') || h.has('error'))) return;
    let trip: { state?: string } = {}; try { trip = JSON.parse(sessionStorage.getItem(TRIP) ?? '{}'); } catch { /* ilegível */ }
    history.replaceState(null, '', location.pathname + location.search);
    const r: TokenReply = { access_token: h.get('access_token') ?? undefined, expires_in: h.get('expires_in') ?? 0, scope: h.get('scope') ?? '' };
    if (h.get('state') === trip.state && r.access_token && granted(r)) accept(r);
  },
  /** Renova o acesso indo ao Google e voltando, sem perguntas. Só ao abrir, com o Google acessível, sem nada iniciado, e no máximo uma vez a cada 10 min. false: não deu, precisa de um clique. */
  async renewOnOpen(): Promise<boolean> {
    const { email } = read(); if (!email || !navigator.onLine) return false;
    try {
      const trip = JSON.parse(sessionStorage.getItem(TRIP) ?? '{}') as { at?: number }; if (Date.now() - (trip.at ?? 0) < 600_000) return false;
      await fetch('https://www.googleapis.com/generate_204', { mode: 'no-cors', cache: 'no-store', signal: AbortSignal.timeout(2500) });
      if (touched) return false;
      const state = crypto.randomUUID(); sessionStorage.setItem(TRIP, JSON.stringify({ state, at: Date.now() }));
      location.replace('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: CLIENT!, redirect_uri: location.origin, /* sem barra no fim: precisa ser idêntico ao cadastrado no Google */ response_type: 'token', scope: SCOPE, prompt: 'none', login_hint: email, state }));
      return true;
    } catch { return false; }
  },
};
