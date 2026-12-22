# Desenvolvimento do AgonTimer

Instalação e comandos estão no [README](../README.md).

## Estrutura

| Pasta | O que tem |
|---|---|
| `src/App.tsx` | Conexões, tentativa em andamento e navegação. Trocar de página não interrompe a solve nem derruba as conexões |
| `src/timer` | Núcleo da cronometragem (máquina de estados), entrada por teclado e toque, e o palco do timer. Regras em [timer.md](timer.md) |
| `src/hooks` | Ligação com o React: `useAttempt` une teclado, Smart Timer e Smart Cube ao núcleo |
| `src/panels`, `src/widgets` | Painel da sessão, detalhes da solve e widgets. Para criar um widget, acrescente-o a `WIDGETS` em `registry.tsx` |
| `src/views`, `src/settings` | Páginas e janela de Ajustes |
| `src/store` | Sessões, solves e ajustes, gravados no navegador |
| `src/cube` | Estado do cubo (54 facelets, ordem Kociemba), giros, scramble guiado, treino, reconstrução, 3D e GIF |
| `src/services/gan` | Bluetooth da GAN, convertido em eventos normalizados |
| `src/services/scrambles.ts` | Modalidades (`EVENTS`) e scrambles pelo cubing.js |
| `src/lib` | Funções puras: estatísticas, formatação, aparência, backup e Drive |
| `server` | Servidor das salas (Node e Socket.IO), com `GET /health` |
| `tests` | Testes do Vitest |

## Bluetooth

O Web Bluetooth exige HTTPS ou localhost.

- **GAN Smart Timer**: usa só a API estável, sem depender de flag.
- **GAN Smart Cube**: os dados vêm cifrados com uma chave derivada do MAC do cubo. A biblioteca o lê dos anúncios Bluetooth por `watchAdvertisements()`, desativado por padrão no Chrome e no Edge (flag experimental). Quando esse caminho não está disponível, o app lê o System ID que o próprio cubo informa (serviço padrão Device Information, API estável) e só aceita o MAC obtido dele se o cubo responder com um estado válido (`src/services/gan/mac.ts`). No GAN356 i Carry S real (2026-12-20, PC e Android) o System ID não veio: **para esse cubo, a flag é necessária**. Quando falta, o app mostra o passo a passo com o endereço da flag para copiar (`chrome://`, `edge://` ou `opera://`; sites não podem abrir esses endereços por link). Ninguém digita MAC, e nenhum MAC é inventado ou testado às cegas.

## Uso sem internet

O build gera um service worker (`scripts/sw.js` → `dist/sw.js`) com os arquivos do site. Ele não existe em `npm run dev`: teste com `npm run build` e `npx vite preview`. Uma versão nova entra quando todas as abas da antiga forem fechadas.

## Testar no celular (HTTPS na rede local)

1. `bash scripts/dev-cert.sh <IP desta máquina>` cria em `.cert/` (fora do Git) uma CA local, restrita a esse IP e a localhost, e o certificado do servidor. Refaça se o IP mudar.
2. No Android, instale `.cert/cubing-dev-ca.crt` em Configurações → Segurança → Criptografia e credenciais → Instalar certificado → Certificado de CA.
3. `npm run dev:all:https` e abra `https://<IP>:5173` no Chrome do celular, na mesma rede Wi-Fi.
4. Salas nesse modo, se o Online Battle estiver ligado: em Ajustes, Perfil e salas, use como servidor o próprio endereço `https://<IP>:5173` (o Vite repassa `/socket.io` ao servidor da porta 3001).

Depois dos testes, remova a CA do celular (Credenciais do usuário).

## Deploy

O Online Battle está fora do layout por enquanto (`BATTLES` em `src/lib/features.ts`); os passos 1 a 3 só valem quando ele voltar.

O site (estático) fica na Vercel; o servidor multiplayer precisa de um serviço que mantenha um processo Node rodando, com HTTPS.
1. **Servidor no Render:** New → Blueprint → este repositório (usa `render.yaml`: plano grátis, `node server/index.js`, `/health`). Anote o endereço `https://….onrender.com`. No plano grátis ele dorme após ~15 min sem uso, e a primeira conexão depois disso demora para acordar.
2. **`ALLOWED_ORIGINS`** (no Render): sites autorizados, separados por vírgula. O `render.yaml` já traz `https://resenha-timer.vercel.app`. Sem a variável, o servidor aceita qualquer origem (desenvolvimento).
3. **Vercel:** Settings → Environment Variables → `VITE_SERVER_URL` = endereço do Render, e faça um novo deploy. Quem já tinha o padrão antigo salvo (`http://<site>:3001`) passa para o novo automaticamente; um endereço digitado à mão fica.
4. **Backup e sincronização no Google Drive (opcional):** no Google Cloud, crie um projeto, ative a *Google Drive API*, configure a tela de consentimento com a permissão `drive.file` e crie um *ID do cliente OAuth* do tipo *Aplicativo da Web*, com `https://resenha-timer.vercel.app` e `http://localhost:5173` nas origens JavaScript autorizadas, e os mesmos endereços, também sem `/` no fim, nos URIs de redirecionamento autorizados (usados para renovar o acesso ao abrir). Na Vercel, `VITE_GOOGLE_CLIENT_ID` = esse ID, e faça um novo deploy. O ID é público; não use a chave secreta. Sem a variável, a opção não aparece.

As salas ficam na memória do servidor: somem quando ele reinicia ou dorme. Um servidor só, sem escalar.
