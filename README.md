# Portal RH

Portal de recrutamento e integração admissional construído em React, TanStack Start, TanStack Router e Lovable.

O fluxo completo é: **Inscrição → Avaliação → Aprovação → Admissão**. Cada candidatura recebe um link individual com token próprio; o RH analisa as etapas pelo painel administrativo.

## Páginas

- `/inscricao` — formulário de inscrição com dados pessoais, currículo, área, vaga, cidade de atuação e disponibilidade de horário. Ao enviar, exibe o protocolo e o link individual de acompanhamento, e salva a candidatura no navegador do candidato.
- `/minhas-candidaturas` — aba com as candidaturas salvas no navegador (armazenamento local do próprio candidato): mostra o status atualizado de cada uma, permite remover o atalho e voltar ao acompanhamento sem precisar guardar o link. Candidaturas abertas por link também são salvas automaticamente nesse navegador.
- `/candidatura?c=<token>` — acompanhamento da candidatura: etapas, status, histórico, documentos enviados, links para avaliação/admissão e orientações.
- `/avaliacao?c=<token>` — questionário de avaliação com perguntas dinâmicas (trajetória, empregos anteriores, objetivos, motivação, perguntas da área e da vaga) e envio dos documentos exigidos conforme a vaga.
- `/` — área de admissão do candidato aprovado. Acesso somente pelo link individual (`/?c=<token>`); sem token, o portal redireciona para `/inscricao`, a página principal.
- `/integracao` — integração admissional, documentos, endereço e orientações; o botão **Pagar taxa via Pix** abre o pagamento via Pix com QR Code e código copia e cola.
- `/admin` — painel administrativo protegido por senha: login, métricas, filtros por status, busca, tabela de candidaturas, detalhes (currículo, respostas, documentos, histórico), ações de **liberar avaliação / aprovar / reprovar / reabrir**, download de arquivos e links/mensagem prontos para enviar ao candidato. Acesso em `/admin` com a senha definida em `ADMIN_PASSWORD` no ambiente (no servidor local de exemplo, `teste123`).

O parâmetro `?c=<token>` é preservado entre as páginas de admissão e integração. O endpoint `/api/candidates/:token` consulta primeiro as candidaturas armazenadas neste portal (mapeando `aprovado` → `approved`, `reprovado` → `closed` e os demais status → `pending`) e, se não houver registro local, encaminha a consulta à API original em `rhservicos.org`. `/api/config` também encaminha a configuração à API original, usando a configuração padrão do portal se ela estiver indisponível.

## Painel administrativo e variáveis de ambiente

Copie o modelo de `.env.example` para o ambiente onde o projeto roda (Lovable/Cloudflare, Vercel ou máquina local). **Nunca versione segredos reais.**

```env
# Painel admin (obrigatório para habilitar /admin)
ADMIN_PASSWORD=troque-por-uma-senha-forte
# Opcional: chave separada para assinar o cookie de sessão
ADMIN_SESSION_SECRET=

# Supabase (persistência online de candidaturas e arquivos)
SUPABASE_URL=https://seu-projeto.supabase.co
SUPABASE_SERVICE_ROLE_KEY=
# Alternativa em projetos com as novas chaves secretas:
# SUPABASE_SECRET_KEY=
```

- Sem `ADMIN_PASSWORD`, o login do painel fica indisponível (o painel exibe instruções de configuração).
- A sessão do admin usa cookie `HttpOnly` `SameSite=Lax` assinado com HMAC SHA-256, com validade de 8 horas. O login é limitado a 8 tentativas incorretas por 10 minutos.
- Com Supabase configurado (`SUPABASE_URL` + chave de serviço), as candidaturas e arquivos são salvos no Supabase. Sem essas variáveis, o modo de desenvolvimento grava localmente em `.data/` (ignorado pelo Git). Em produção (`NODE_ENV=production`) o fallback local é bloqueado e as APIs retornam erro claro de configuração, a menos que `ALLOW_LOCAL_STORAGE=true` seja definido explicitamente (não recomendado).
- Opcionais: `SUPABASE_RECRUITMENT_TABLE` (padrão `recruitment_applications`) e `SUPABASE_RECRUITMENT_BUCKET` (padrão `recruitment-files`).

### Supabase

1. Crie um projeto no Supabase (ou use o existente).
2. No SQL Editor, aplique `supabase/migrations/001_recruitment.sql`. Ele cria a tabela `recruitment_applications` (`token`, `protocol`, `status`, `created_at`, `updated_at`, `data jsonb`) com RLS habilitado e sem policies públicas, além do bucket privado `recruitment-files`.
   - Se o bucket ainda não existir no momento do primeiro upload, o servidor tenta criá-lo automaticamente como privado (10 MB por arquivo) usando a chave de serviço e repete o envio. Se não conseguir (por exemplo, chave sem permissão), a API retorna uma mensagem específica indicando bucket ausente ou permissão da chave.
3. Configure `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` (ou `SUPABASE_SECRET_KEY`) no ambiente do projeto. Essas chaves são usadas apenas no servidor; currículos e documentos são baixados pelo admin por rota autenticada (`/api/admin/files`), nunca por URL pública.

Status possíveis de uma candidatura:

| Status | Significado |
| --- | --- |
| `inscricao_pendente` | Inscrição recebida, aguardando análise do RH |
| `avaliacao_liberada` | RH aprovou a inscrição; candidato pode enviar a avaliação |
| `avaliacao_enviada` | Candidato enviou respostas e documentos; aguardando análise |
| `aprovado` | Candidatura aprovada; candidato liberado para admissão (`/` e `/integracao`) |
| `reprovado` | Processo encerrado nesta etapa (pode ser reaberto pelo admin) |

Limites de upload: 5 MB por arquivo; 25 MB no total da avaliação. Currículo em `.pdf`, `.doc` ou `.docx`; documentos da avaliação em `.pdf`, `.jpg`, `.jpeg`, `.png`, `.doc` ou `.docx`.

## Desenvolvimento

Requer Node.js e npm.

```sh
npm install
npm run dev
```

Para rodar localmente gravando no mesmo Supabase do site publicado, informe as credenciais do projeto:

```powershell
$env:SUPABASE_URL="https://SEU-PROJETO.supabase.co"
$env:SUPABASE_SERVICE_ROLE_KEY="sua-chave-de-servico"
$env:ADMIN_PASSWORD="senha-de-teste"
npm run dev
```

Para testar o painel admin localmente sem configurar o Supabase, basta definir a senha do painel (as candidaturas e arquivos de teste ficam na pasta `.data/`, visível somente no admin desta máquina):

```powershell
$env:ADMIN_PASSWORD="senha-de-teste"
npm run dev
```

Build de produção:

```sh
npm run build
```

## Lovable

Este projeto está conectado ao Lovable pelo repositório GitHub. Commits enviados para a branch `main` são sincronizados com o editor.
