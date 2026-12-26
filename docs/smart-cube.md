# Smart Cube: contas e orientação

## Giros, TPS e ETPS (`src/cube/cfop.ts`)

O cubo informa quartos de volta: um R2 chega como `R R`. `Solve.mv` guarda exatamente o que chegou. Tudo que conta ou nomeia giros usa `mergeTimed`: giros seguidos da mesma face viram um só (`R R` = `R2` = 1), e `R R'` se anula.

| Medida | Conta |
|---|---|
| TPS da solve | giros ÷ tempo da solve, sem penalidade |
| ETPS da solve | giros ÷ soma das execuções das fases |
| Reconhecimento da fase | do último giro da fase anterior ao primeiro desta |
| Execução da fase | do primeiro ao último giro da fase |
| TPS da fase | giros ÷ (reconhecimento + execução) |
| ETPS da fase | giros ÷ execução |

- O horário de um giro é o de quando ele termina. O tempo do primeiro giro de cada fase cai no reconhecimento, então o ETPS de fases muito curtas sai um pouco alto.
- A cruz não tem reconhecimento medido (o relógio do cubo começa no primeiro giro), e fase pulada também não: aparece um traço, e nada é estimado. Com um giro só, não há ETPS.
- Um R2 partido entre duas fases conta uma vez no total e uma em cada fase.

## Orientação (`src/cube/orient.ts`)

Só muda o que se vê no replay, no GIF e no texto. Os giros, tempos e estatísticas são os mesmos nos três casos.

1. **Giroscópio**: se a solve tem `gy`, é ele, sempre.
2. **Previsão experimental de rotação** (`Settings.guessRot`): `guess.ts` procura, entre as 24 posições, o caminho que deixa os giros mais naturais. Com confiança média abaixo de `MIN_CONFIDENCE`, não é usada. A tela, o texto e o GIF dizem que é estimativa.
3. **Convencional**: a cruz embaixo.

`gyro.push` guarda as amostras com a hora de chegada. Ao salvar, `trackOf` as passa para o tempo dos giros, usando os giros que têm os dois horários, e `encodeTrack` grava de 1 s antes do primeiro giro a 0,3 s depois do último. São mantidos só os pontos que a interpolação não refaz com 3° de erro; a solve muito longa aumenta a tolerância até caber em `MAX_KEYS`. Cada ponto ocupa 7 caracteres.

A orientação é relativa à última calibração. A troca entre as 24 posições exige passar de 55°, para a inclinação da mão não virar rotação.
