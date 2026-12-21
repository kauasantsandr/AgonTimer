import { describe, expect, it } from 'vitest';
import { defaultServerUrl, migrateServerUrl } from '../src/lib/serverUrl';
describe('endereço do servidor multiplayer', () => {
  it('usa VITE_SERVER_URL quando existe, sem barra no fim', () => {
    expect(defaultServerUrl('https://cubing-server.onrender.com/', 'resenha-timer.vercel.app')).toBe('https://cubing-server.onrender.com');
  });
  it('sem a variável, mantém o servidor local da porta 3001', () => {
    expect(defaultServerUrl(undefined, 'localhost')).toBe('http://localhost:3001');
    expect(defaultServerUrl('  ', '192.168.15.7')).toBe('http://192.168.15.7:3001');
  });
  it('troca só o padrão antigo salvo; endereço digitado pela pessoa fica', () => {
    const def = 'https://cubing-server.onrender.com', host = 'resenha-timer.vercel.app';
    expect(migrateServerUrl('http://resenha-timer.vercel.app:3001', def, host)).toBe(def);
    expect(migrateServerUrl('https://meu-servidor.exemplo', def, host)).toBeNull();
    expect(migrateServerUrl('http://localhost:3001', 'http://localhost:3001', 'localhost')).toBeNull();
  });
});
