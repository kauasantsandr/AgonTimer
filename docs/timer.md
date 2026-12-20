# Timer: decisões técnicas e conflitos

Código: `src/timer/core.ts` (regras, função pura), `src/hooks/useAttempt.ts` (liga as fontes ao núcleo e grava), `src/timer/useTimerInput.ts` (teclado e toque), `src/timer/TimerDisplay.tsx` (mostrador).

## Estados

| Estado | Na interface |
|---|---|
| `idle` | aguardando |
| `inspecting` | inspeção (opcional) |
| `holding` | preparação: tecla, toque ou mãos no GAN Timer |
| `running` | em execução, com `clock` = `manual`, `gan` ou `cube` |
| `review` | resultado aguardando conferência: `save`, `checking` ou `unsolved` |
| `done` | concluído; a próxima tentativa parte daqui |

Um evento que não cabe no estado atual é ignorado. Cada transição produz no máximo um registro.

## Quem mede o tempo

| Situação | Fonte do tempo | Por quê |
|---|---|---|
| GAN Timer conectado e com leitura | tempo enviado pelo aparelho | É medido no próprio aparelho, sem o atraso do Bluetooth |
| Só o Smart Cube | relógio do cubo, do primeiro ao último giro | Mesmo relógio nas duas pontas |
| Cubo conectado, mas iniciado pelo teclado | teclado | Vale quem iniciou a tentativa |
| Sem dispositivos | teclado ou toque (`event.timeStamp`) | |

Os relógios do cubo, do aparelho e do navegador nunca são somados nem comparados. O número que corre na tela com o GAN Timer é só visual; ao parar, entra o valor do aparelho.

## Casos de conflito

| Caso | O que acontece |
|---|---|
| Cubo e GAN Timer juntos | Um registro, com o tempo do timer e os movimentos do cubo |
| O timer para antes de chegarem os últimos giros | O tempo é gravado na hora. O app espera 350 ms, pede o estado ao cubo e conclui em até 1,3 s |
| Passado esse prazo, o cubo não está resolvido | O tempo fica gravado e o app sugere +2 ou DNF. Nunca penaliza sozinho |
| O cubo é resolvido com o timer ainda correndo | Nada é gravado até o timer parar |
| O pacote de início do GAN Timer se perde | O tempo final ainda vale |
| O tempo final do GAN Timer se perde | Nada é gravado; o app avisa |
| Um aparelho desconecta durante o solve que ele mede | Nada é gravado; o app avisa |
| O cubo desconecta com outra fonte medindo | O tempo continua valendo |
| O GAN Timer conecta com o cronômetro manual rodando | O teclado ainda para. Se o GAN Timer iniciar, ele assume a tentativa |
| O último giro do cubo se perde | O solve é reconhecido ao sincronizar, sem tempo, e não é gravado |
| Troca de sessão, scramble da sala ou página durante o solve | Valem o scramble e a sessão do início |

## Inspeção

Vale para as três fontes: espaço ou toque inicia a inspeção, e o timer, o cubo ou o teclado iniciam o solve. Passar do limite vale +2; mais de 2 s além dele, DNF. O tempo do solve é guardado mesmo com DNF. Se a inspeção for abandonada, Esc cancela e nada é gravado.
