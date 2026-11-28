# AGENTS.md — BunkerCode

## 1. Produto e referências ativas

BunkerCode é uma plataforma pessoal e aberta para estudar programação e construir conhecimento autoral; o autor é seu primeiro usuário. Fluxo principal: estudar, praticar, escrever entendimento próprio em Markdown, revisar no leitor/Studio e fazer commit manualmente.

- **Referências ativas:** `docs/architecture/overview.md` (arquitetura), `docs/authoring.md` (autoria), `docs/architecture/sql-assessment.md` (SQL) e `docs/agent-workflow.md` (gate documental, validação, evidências, fixtures e handoff).
- **Histórico:** relatórios em `docs/implementation/`, `docs/audits/`, `docs/history/` e arquitetura de reconstrução anterior são históricos; não reautorizam backlog nem obrigam compatibilidade.

## 2. Arquitetura, stack e comandos

Monorepo PNPM: `apps/frontend` (React/Vite), `apps/backend` (monólito modular NestJS) e `content/courses`. Configs da raiz configuram o repo; Vite/Playwright/tsconfigs específicos ficam nas aplicações. Compartilhar package/opções somente com necessidade real.

```bash
pnpm lint                # ESLint no monorepo
pnpm typecheck           # Build de @bunkercode/content + typecheck recursivo
pnpm test                # Suíte automatizada (tactics-core, backend, scripts, e2e node)
pnpm build               # Build completo (ou pnpm build:public para publicação)
pnpm test:browser        # Validação E2E de navegador (modo local)
pnpm test:browser:public # Validação E2E de navegador (modo público)
```

- **Navegador e `browser-verify`:** para qualquer verificação de UI/navegador, conecte a skill global `browser-verify` (Playwright MCP) aos scripts existentes `pnpm test:browser` e `pnpm test:browser:public`, evitando recriar scripts ad-hoc. Apenas o supervisor `scripts/browser-backend.mjs` gerencia fixtures temporárias fora do checkout (detalhes em `docs/agent-workflow.md`).

## 3. Regras invioláveis de arquitetura e escopo

- **Não reintroduzir:** `Workbench`, `System`, `Surface`, `LaboratoryService`, protocolo universal, runtime manager genérico, wrappers do legado, nem os contratos/executores aposentados no MVP 02. Não antecipar microservices, CMS, analyzer vazio, editor universal, auth, social ou gamificação.
- **Conteúdo fora da UI:** `course.json` define identidade, título e ordem; cada lição é Markdown independente. Adicionar curso/lição não exige editar React/Nest. Seções editoriais são sugestões, nunca schema obrigatório.
- **Autoria e prática:** não atribuir texto demonstrativo ou experiências inventadas ao autor; identificar exemplos iniciais. MVP 03 + Refinamento 01 autorizam CodeMirror + rascunhos no IndexedDB (separados do Studio), atividade local, compilação TS/JS, Run em containers restritos e Submit local não avaliado. Fences Markdown são texto inerte; prática só executa por ação explícita com isolamento demonstrado.

## 4. Implementação, segurança e dados locais

- TypeScript estrito, tipos próximos dos produtores, `unknown` validado, erros explícitos. Evitar `any`, `catch` vazio, mega classes e abstrações sem consumidor concreto.
- Validar IDs/slugs conhecidos e paths derivados; recusar path traversal e symlinks inesperados. Markdown não executa HTML/JavaScript; preservar renderer consolidado, sanitização e highlighting como apresentação.
- **Proteção de dados locais:** não modificar projetos irmãos, não expor secrets/credenciais/`.env` e não limpar arquivos ignorados. `.bunkercode`, `.bunkerlab` e `.backendlab` são dados locais preservados (incluindo SQLite e capturas) — não abrir, migrar ou apagar bancos aposentados. Demolição de código versionado exige autorização e ausência de consumidor; inventariar dados ignorados antes de exclusões.
- Testes de navegador devem usar diretórios de saída novos por rodada para preservar evidências anteriores.

## 5. Infraestrutura SQL (invariantes críticas)

- SQL de aluno **nunca** executa no PostgreSQL principal nem no processo HTTP NestJS — usar somente runner SQL descartável e isolado, sem credenciais do produto, com limites explícitos e recuperação verificada.
- Check SQL nunca persiste progresso; somente Submit autenticado e avaliado independentemente pode concluir (feedback/snapshot/hash do cliente nunca autoriza progresso). Avaliação anônima segue bloqueada até haver fronteira operacional e cotas por cliente/instalação verificadas. Isolamento e autorização nunca dependem só da UI.
- Prática SQL fica nas lições; `/sql` redireciona para `/courses`. Curadoria explícita da lista legada permanece em `content/sql/laboratory.json` (ausência na lista ≠ confidencialidade).
- Oráculos e casos privados nunca entram em bundles, sourcemaps, manifests ou respostas públicas; resultado esperado formativo só é público por adesão editorial explícita, gerado no runner e vinculado à versão, sem autoridade sobre progresso. Projeções públicas devem ser explícitas e testadas.
- Definições/datasets usam validação canônica e versões publicadas imutáveis (sem catálogo TypeScript paralelo; mudança de comportamento exige nova versão). Studio exige `ADMIN`, revisão de rascunho e contratos locais de publicação.
- Admissão SQL usa cotas e vaga persistente próprias no PostgreSQL (sem consumir `AuthThrottle`; réplicas compartilham banco/segredo/daemon; claim não expira sozinho; rootful restrito a dev; rootless exige prova de identidade e limites). Mudanças SQL exigem evidência de correção, isolamento, limites, autorização e recuperação (`docs/architecture/sql-assessment.md`).

## 6. Camada global, idioma e documentação

- **Camada global (`~/.gemini/config/AGENTS.md`):** herda Git no checkout principal (`/home/henrique/Projetos/BunkerCode`, branch `main`; conferir `git status`, `git diff --stat`, `git diff --check`, `git worktree list`; proibido commit/push/branch/worktree/rebase/reset sem autorização), Contrato de Entrega Compacto (sem ZIP/TAR ou logs redundantes automáticos) e Conventional Commits sugeridos em inglês.
- **Revisões e `git diff`:** o alvo de 80–150 linhas é o padrão; expanda ou gere spec/relatório complementar fora do Git em tarefas de alto risco (auth, pagamentos, migrations, segurança) ou quando pedido. Sempre que houver alterações no repositório ou revisão, gere obrigatoriamente os dois artefatos fora do Git: o `.md` de review e um arquivo separado contendo apenas o `git diff` (referenciando seu caminho absoluto no review) — o usuário decide se envia ao revisor. Em revisões de código ou segurança (contexto limpo), inspecione o `git diff` real no repositório em vez de confiar apenas em resumos.
- **Idioma e Gate documental:** código/testes/commits em inglês; docs/explicações em PT-BR acessível (sem i18n desnecessário). Na entrega, registrar o resultado do Gate de relevância documental (**Atualização necessária e concluída** / **Atualização necessária, adiada com justificativa** / **Nenhuma atualização necessária**).

## 7. Índice de documentação (leia antes de mexer)

| Antes de mexer em... | Leia |
|---|---|
| Gate documental, regras E2E, evidências, fixtures `browser-backend.mjs` e handoff | `docs/agent-workflow.md` |
| Arquitetura ativa do monorepo | `docs/architecture/overview.md` |
| Fluxo de autoria e publicação de cursos/lições | `docs/authoring.md`, `docs/publication.md` |
| Política completa de avaliação e isolamento SQL | `docs/architecture/sql-assessment.md`, `docs/sql-practice.md` |
| Autenticação, estado de aprendizagem e deploy | `docs/authentication.md`, `docs/learning-state.md`, `docs/deployment.md` |
