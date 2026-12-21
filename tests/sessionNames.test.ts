import { describe, expect, it } from 'vitest';
import { renameLegacySessions } from '../src/lib/sessionNames';
const s = (id: string, name: string, event: string) => ({ id, name, event, solves: [] });
describe('nomes antigos de sessão', () => {
  it('troca nomes de modalidade por "Sessão N" livre dentro da modalidade e preserva os demais', () => {
    const out = renameLegacySessions([s('a', 'Sessão 1', '222'), s('b', '2x2', '222'), s('c', '2x2', '333'), s('d', 'Treino OLL', '333'), s('e', '4x4', '444')]);
    expect(out.map((x) => x.name)).toEqual(['Sessão 1', 'Sessão 2', 'Sessão 1', 'Treino OLL', 'Sessão 1']);
    expect(out.map((x) => x.id)).toEqual(['a', 'b', 'c', 'd', 'e']);
    const same = [s('a', 'Sessão 1', '333')]; expect(renameLegacySessions(same)).toBe(same);
  });
});
