---
name: handoff
description: Save or resume the state of long work in docs/handoff.md. Use when a multi-step task changes stage, before /compact, /clear or ending an unfinished session, and when the user asks to continue earlier work.
argument-hint: "[salvar | retomar]"
---

# Handoff

State lives in one file, `docs/handoff.md`. This project may have no git history, so the file list here can be the only record of what changed.

## Save

When: a stage of a multi-step task ends (investigation → implementation → validation), before `/compact` or `/clear`, or when stopping with work unfinished. Skip it for tasks that finish in one go.

1. Overwrite the file with the template below, in Portuguese. Never append: old state costs tokens and misleads.
2. Write only what cannot be obtained cheaply from the code: decisions, reasons, results, pending work. Point to `file:line` instead of pasting code.
3. Report test results exactly as they happened. Mark what was not run as not run, and hypotheses as hypotheses.
4. Never include secrets.
5. Claude cannot run `/compact` or `/clear`. Suggest one to the user:
   - same task, next stage: `/compact` with a focus, e.g. `/compact manter decisões, arquivos alterados, testes e pendências de <tarefa>`
   - unrelated task: `/clear`, which costs nothing, instead of `/compact`

```markdown
# Continuidade: <tarefa>
Atualizado: <data e hora>

## Objetivo e restrições do usuário
## Etapa atual e próximo passo concreto
## Decisões (motivo; alternativas descartadas)
## Arquivos alterados (o que mudou)
## Verificação (comando → resultado; erros exatos; o que não foi executado)
## Descobertas confirmadas (arquivo:linha)
## Pendências, hipóteses e riscos
```

## Resume

1. Read `docs/handoff.md`. If it is missing, or about another task, say so and go by the user's request.
2. Check it against reality: the listed files exist and contain the changes described. Run the tests it reports if files changed since, or if the next step depends on them.
3. Continue from the next step. Don't repeat the investigation behind confirmed findings unless the code involved changed or something contradicts them.
4. When the task is finished and verified, ask the user whether to delete the file.
