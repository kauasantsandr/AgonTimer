# Versionamento do CUBING

O CUBING segue o [Semantic Versioning](https://semver.org/lang/pt-BR/): `MAJOR.MINOR.PATCH`, com identificador de pré-lançamento (`-beta.N`, `-rc.N`) antes da versão estável.

## Onde fica a versão

- A única fonte é o campo `version` do `package.json`. O `package-lock.json` acompanha.
- O `vite.config.ts` lê o `package.json` e define `__APP_VERSION__`; o app usa `src/version.ts`. Não escreva o número em nenhum outro arquivo.
- Aparece em "Perfil e ajustes", no fim da página: `CUBING v1.0.0-beta.3`.

## Quando subir cada parte

| Parte | Quando | Exemplo |
|---|---|---|
| PATCH | Correção de bug ou ajuste pequeno, sem funcionalidade nova relevante | 1.0.1 |
| MINOR | Funcionalidade nova compatível com a versão atual | 1.1.0 |
| MAJOR | Mudança incompatível (dados salvos, protocolo do servidor) ou arquitetural que abra uma nova geração | 2.0.0 |
| beta | Versão de desenvolvimento e validação, antes da estável | 1.0.0-beta.2 |
| rc | Candidata à estável: só entram correções | 1.0.0-rc.1 |

Sequência prevista até a 1.0: `1.0.0-beta.2` → `1.0.0-beta.2` → … → `1.0.0-rc.1` → `1.0.0`.

A versão marca um marco de desenvolvimento ou distribuição. Não suba a cada commit.

## CHANGELOG

- Durante o trabalho, registre cada mudança relevante em `## [Não lançado]`, em uma destas seções:
  - `### Major changes`: funcionalidades novas ou mudanças que a pessoa percebe de cara.
  - `### Minor changes`: ajustes, correções, remoções e mudanças de texto.
  - `### Known Issues`: problemas conhecidos e validações pendentes.
- Uma funcionalidade é uma entrada só: junte tudo o que mudou nela em um item, em vez de listar cada detalhe.
- As versões até a 1.0.0-beta.3 usam as seções antigas (Added, Changed, Fixed, Removed); não as reescreva.
- Ao lançar, renomeie esse bloco para `## [X.Y.Z-…] - AAAA-MM-DD`, crie um `## [Não lançado]` vazio acima dele e atualize os links no fim do arquivo.
- Não reescreva entradas de versões já lançadas. Uma correção posterior entra na versão seguinte.
- Registre apenas o que está no código. Compatibilidade com aparelho só com teste em hardware.

## Como lançar uma versão

1. `npm version 1.0.0-beta.2 --no-git-tag-version` (atualiza `package.json` e `package-lock.json`).
2. Atualize o `CHANGELOG.md` como descrito acima.
3. Valide: `npm run typecheck`, `npm test`, `npm run build`, e confira a versão em "Perfil e ajustes".
4. Commit: `git commit -am "Versão 1.0.0-beta.2"`.
5. Tag anotada local: `git tag -a v1.0.0-beta.2 -m "CUBING 1.0.0-beta.2"`.
6. Depois de revisar, publique: `git push origin main` e `git push origin v1.0.0-beta.2`.
7. No GitHub, crie a release a partir da tag. Marque "Set as a pre-release" para beta e rc. A descrição copia a seção da versão no CHANGELOG, com Major changes, Minor changes e Known Issues. Com o `gh`: `gh release create v1.0.0-beta.2 --prerelease --title "CUBING 1.0.0-beta.2" --notes-file <arquivo com a seção>`.

Tags seguem o formato `vX.Y.Z[-pré]`, por exemplo `v1.0.0-beta.2`. Uma tag publicada não é movida nem apagada: um erro se corrige com uma versão nova.
