/**
 * Endereço do servidor multiplayer. Em produção vem de VITE_SERVER_URL (variável do deploy, ex.: Vercel);
 * sem ela, o servidor local na porta 3001 da mesma máquina, como no desenvolvimento.
 */
export function defaultServerUrl(env: string | undefined, hostname: string): string {
  return env?.trim().replace(/\/+$/, '') || `http://${hostname}:3001`;
}
/**
 * Quem abriu o site antes de existir VITE_SERVER_URL guardou o padrão antigo (http://<site>:3001), que não existe em
 * produção. Só esse valor é trocado; um endereço digitado pela pessoa fica como está. Devolve null se nada muda.
 */
export function migrateServerUrl(saved: string, def: string, hostname: string): string | null {
  return saved === `http://${hostname}:3001` && def !== saved ? def : null;
}
