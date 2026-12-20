# ENEM Study

Aplicação pessoal para organizar a preparação para o ENEM. O projeto usa Vue 3, Vite, JavaScript, CSS próprio e LocalStorage. A autenticação roda em funções Node compatíveis com Vercel. Os dados de estudo permanecem no navegador do dispositivo e não são enviados ao servidor.

## Requisitos

- Node.js 20 ou mais recente
- npm
- Conta Vercel para publicar a aplicação

## Instalação e desenvolvimento local

```bash
npm install
cp .env.example .env.local
node scripts/hash-password.js
npm run dev
```

O gerador pede a senha no terminal e imprime uma linha `APP_PASSWORD_HASH=...`. Cole o valor completo dessa linha em `.env.local`, junto com o e-mail escolhido e um segredo de sessão. A senha precisa ter pelo menos 12 caracteres. O modo interativo do terminal não exibe o que é digitado.

Para criar o segredo da sessão, use:

```bash
openssl rand -base64 48
```

Exemplo de `.env.local` (substitua os valores; não use este exemplo como credencial):

```dotenv
APP_EMAIL=seu-email@example.com
APP_PASSWORD_HASH=scrypt:16384:8:1:salt-base64url:hash-base64url
SESSION_SECRET=valor-aleatorio-gerado-com-openssl
```

O servidor Vite fornece as rotas locais `/api/login`, `/api/logout` e `/api/session`; elas usam as mesmas funções Node do deploy. O arquivo `.env.local` está ignorado pelo Git.

## Compilação

```bash
npm run build
npm run preview
```

`npm run build` gera os arquivos estáticos em `dist/`. O `preview` serve a compilação localmente.

## Publicação na Vercel

1. Envie este projeto para um repositório Git e importe o repositório no painel da Vercel.
2. Use o preset Vite ou deixe a Vercel detectar o projeto. O comando de build é `npm run build` e a pasta de saída é `dist`.
3. Em **Settings → Environment Variables**, configure `APP_EMAIL`, `APP_PASSWORD_HASH` e `SESSION_SECRET` nos ambientes que serão publicados.
4. Para `APP_PASSWORD_HASH`, execute `node scripts/hash-password.js` localmente e cadastre o resultado completo. Não cadastre a senha em texto puro.
5. Gere `SESSION_SECRET` com `openssl rand -base64 48`. Use um valor forte e mantenha-o apenas nas variáveis de ambiente da Vercel.
6. Faça um novo deploy depois de salvar as variáveis e acesse a URL gerada.

As funções em `api/` validam o e-mail e o hash scrypt, emitem uma sessão HMAC com validade de sete dias e usam cookie `HttpOnly`, `SameSite=Lax` e `Secure` em produção. A interface nunca recebe o hash ou o segredo da sessão. Não há cadastro público, recuperação de senha, sincronização de dados nem armazenamento de credenciais no LocalStorage.

## Uso e dados

- Tarefas, matérias e tópicos, sessões, Pomodoro, leituras, redações, links, questões, simulados e preferências ficam no LocalStorage deste navegador.
- O timer calcula o tempo usando timestamps e conserva o estado ao trocar de página ou recarregar.
- A área de configurações exporta e importa backups JSON. A importação valida a estrutura e pede confirmação antes de substituir os dados atuais.
- Apagar os dados locais pede confirmação e não pode ser desfeito.
- Um backup JSON é a forma de transferir dados entre dispositivos. A sessão de login não transfere esses dados.
- A PWA instala no Android e em navegadores compatíveis. No iPhone, abra no Safari e use **Compartilhar → Adicionar à Tela de Início**. A página offline informa quando não há conexão; o login depende das funções da aplicação.

## Variáveis de ambiente

| Variável | Uso |
| --- | --- |
| `APP_EMAIL` | Único endereço autorizado a entrar. |
| `APP_PASSWORD_HASH` | Hash scrypt criado pelo script local. A senha não é publicada. |
| `SESSION_SECRET` | Chave aleatória para assinar e verificar os cookies de sessão. |

Não publique valores reais dessas variáveis em repositórios, capturas de tela ou registros.
