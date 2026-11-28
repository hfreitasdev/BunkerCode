# Fluxo de Validação, Documentação, Fixtures e Handoff — BunkerCode

Este documento preserva integralmente os detalhes operacionais de documentação, validação, evidências, fixtures de navegador e notas operacionais extraídos do `AGENTS.md` raiz do BunkerCode. Leia antes de planejar suítes E2E, alterar fixtures de navegador, atualizar documentação ou estruturar handoffs.

---

## 1. Gate de relevância documental e idioma

- Código, identificadores, nomes técnicos, testes e Conventional Commits permanecem em inglês.
- README, guias humanos em `docs/`, decisões arquiteturais e explicações devem usar português brasileiro acessível a quem está aprendendo desenvolvimento (termos técnicos usuais podem permanecer em inglês). Não criar i18n sem necessidade.
- README deve ser conciso e verdadeiro. Atualizar `docs/` quando mudar comportamento, contratos, estrutura ou comandos. Não gerar documentos redundantes; distinguir estado atual de história e fatos de interpretação.
- Ao concluir uma mudança, avalie se ela torna a documentação existente materialmente incorreta, incompleta ou enganosa para quem usa, desenvolve ou opera o projeto. Este é um gate de avaliação, não uma obrigação de editar documentos em toda tarefa.
- Atualize quando houver mudança relevante de experiência educacional, identidade do produto, arquitetura, segurança, autenticação, persistência, recuperação ou instruções essenciais de desenvolvimento/operação. O `README.md` apresenta o produto e sua direção; uma vez correto, não deve ser reescrito por nova lição, componente, endpoint, ajuste visual ou refactor interno. Prefira corrigir o guia existente, explicando o motivo da decisão e suas consequências práticas, sem duplicar relatórios.
- Preserve precisão, detalhes de segurança, comandos, contratos e termos técnicos. Distinga capacidade implementada, plano e registro histórico; IA auxilia engenharia, não substitui a autoria educacional do criador.
- Registre brevemente na entrega:
  - **Atualização necessária e concluída**
  - **Atualização necessária, adiada com justificativa**
  - **Nenhuma atualização necessária**
- Quando o acervo exigir revisão maior, delimite o que foi corrigido e o que foi adiado, sem reescrita geral nem exclusão de decisões históricas.

---

## 2. Histórico de escopo de aprendizagem (MVP 02 / MVP 03 / Refinamento 01)

- Não atribuir texto demonstrativo ou experiências inventadas ao autor. Identificar exemplos iniciais; incentivar autoria própria e referências. O fluxo é estudar, praticar fora do site, escrever em Markdown, revisar no leitor/Studio e fazer commit manualmente.
- Exercícios executáveis, tentativas, submissões, previsões, feedback automatizado, persistência de aprendizagem e executores foram aposentados no MVP 02. Não reintroduzir essa infraestrutura, placeholders ou alternativas sem uma nova necessidade explicitamente autorizada.
- O MVP 03 autoriza exercícios editoriais de escrita com CodeMirror e rascunhos locais no IndexedDB, separados do Studio.
- O Refinamento 01 autoriza atividade local, compilação TypeScript/JavaScript, Run em containers restritos e Submit local não avaliado. Estes módulos novos não reintroduzem os contratos/executores aposentados.
- Fences Markdown continuam texto inerte; prática só executa por ação explícita com isolamento demonstrado.

---

## 3. Validação, evidências, artefatos e handoff

### Testes e organização E2E

- Novos testes E2E devem preferencialmente ampliar os grupos funcionais existentes. Criar outro arquivo somente com razão objetiva de organização, isolamento ou manutenção; não criar automaticamente um arquivo numerado por refinamento.
- Excluir ou consolidar testes exige demonstrar equivalência integral da cobertura e conferir descoberta e execução nos runners correspondentes.
- Executar os testes justificados pelo escopo e risco; nunca reduzir ou enfraquecer validação significativa para gerar menos evidências.
- Testar autoria, renderização segura, ordem/navegação, refresh, salvamento físico, revisão obsoleta, proteções HTTP e ausência de rotas aposentadas quando forem pertinentes.
- Usar comportamento real barato antes de mocks; não criar testes que apenas reproduzam implementação.
- Para validação web/UI, reutilize os scripts oficiais (`pnpm test:browser` e `pnpm test:browser:public`) em conjunto com a skill global `browser-verify` (Playwright MCP), evitando scripts ad-hoc duplicados.

### Precisão e honestidade nos resultados

- Distinguir falha ambiental, falha de código, teste não executado e teste removido com funcionalidade aposentada. Registrar warnings, skips, flakes, falhas e reruns.
- Não declarar sucesso com check relevante falhando nem tratar testes aprovados como prova de que todo o produto funciona.
- Relatar com precisão validação automatizada, comportamento realmente exercitado no navegador/runtime, cobertura não testada, bloqueios ambientais, regressões e trabalho incompleto.
- Não declarar uma suíte aprovada se a execução original falhou, mesmo quando reruns selecionados passam.

### Política de logs, capturas e artefatos

- Normalmente, resumir cada validação bem-sucedida no relatório com comando/suíte, resultado e código de saída, contagens relevantes (incluindo falhas e skips) e limitações ambientais. Executar um comando não exige preservar sua saída completa como artefato.
- Não criar logs permanentes separados para cada lint, typecheck, formatação, build ou rerun bem-sucedido. Logs temporários de diagnóstico são permitidos durante o trabalho.
- Reruns não exigem arquivos de evidência separados; ao corrigir uma falha, resumir a falha inicial e a resolução.
- Preservar detalhes suficientes para reproduzir ou entender falhas não resolvidas, regressões, riscos de integridade/segurança, defeitos de concorrência, bloqueios de infraestrutura e decisões sobre operações destrutivas: comando, trecho de erro, comportamento observado e validação posterior. Manter logs/traces completos somente quando necessários ao diagnóstico ou à demonstração.
- Para mudanças visuais, guardar poucas capturas do comportamento final relevante; normalmente uma de desktop e uma de mobile bastam. Capturas adicionais devem demonstrar estado, regressão, acessibilidade ou comportamento distinto. Evitar capturas equivalentes; tarefas sem UI não precisam delas salvo motivo específico.
- Dimensionar a entrega à complexidade e ao risco. Preferir um relatório conciso em português (seguindo o Contrato de Entrega Compacto da camada global), diff unificado quando útil para revisão externa, evidência focada de falha quando necessária e poucas capturas para mudanças visuais. Usar, quando aplicável: **IMPLEMENTADO**, **VALIDADO**, **PARCIAL**, **BLOQUEADO**, **PENDENTE** e **INCERTO**.
- Não gerar ZIP/TAR, manifestos extensos, inventários de checksums, diffs duplicados, utilitários de verificação ou exportações integrais do repositório automaticamente. Preferir arquivos UTF-8 Markdown, texto, diff e PNG independentes quando for necessário entregar evidências para revisão externa. Criar arquivos compactados somente quando pedidos explicitamente ou justificados por requisito técnico concreto. Nenhum artefato deve ser criado apenas para verificar outro artefato desnecessário.
- Antes de criar cada artefato, definir qual pergunta de revisão ele responde e selecionar o menor conjunto suficiente. Guardar diagnósticos temporários fora do repositório quando possível. Não adicionar logs, capturas, traces ou pacotes gerados ao Git salvo se forem assets mantidos explicitamente.
- Nunca apagar nem sobrescrever arquivos, logs ou evidências preexistentes do usuário sem autorização. Artefatos temporários próprios podem ser geridos quando sua origem e necessidade estiverem verificadas; a limpeza não pode atingir processos, bancos, containers ou worktrees alheios.

### Git e Handoff

- Preferência persistente do autor: trabalhar diretamente no checkout principal do repositório (`/home/henrique/Projetos/BunkerCode`), na branch `main`. Conferir `git status`, `git diff --stat`, `git diff --check` e `git worktree list` (nunca assumir que um worktree aberto por ferramenta é o local desejado). Não criar branch/worktree nem isolar mudanças por padrão; usar isolamento somente por pedido explícito ou risco concreto (produção ou operação perigosa), explicando o motivo. Preservar mudanças existentes, reconciliar conflitos e deixar alterações locais prontas para commit manual.
- Não fazer commit, push, rebase, reset destrutivo ou remover worktrees automaticamente. Sugerir uma única mensagem de commit em inglês no formato Conventional Commits.
- Em HANDOFF ou interrupção, registrar objetivo original, concluído/incompleto, arquivos relevantes, gates/erros, motivo e próxima operação exata. Encerrar somente unidade atômica e conferir o estado existente antes de retomar; não substituir comportamento real por simulação para satisfazer aceitação.

---

## 4. Fixtures do navegador (`scripts/browser-backend.mjs`)

- Apenas o supervisor `scripts/browser-backend.mjs` cria e limpa a fixture de conteúdo pertencente à execução, em diretório temporário nativo fora do checkout.
- Configuração e `--list` não copiam conteúdo.
- Encerramento normal, falhas controladas e `SIGINT`/`SIGTERM` limpam a cópia; `SIGKILL` pode deixar resíduo somente no temporário do sistema.
- Diretórios fornecidos explicitamente por ambiente nunca são removidos; sobreposição com conteúdo canônico é recusada.
- Exclusão não acompanha symlinks nem adota diretórios de outras execuções.
- Preservar resultados, traces, capturas e dados locais. Testes de navegador devem usar diretórios de saída novos por rodada para preservar evidências anteriores.
- Resíduos antigos exigem inventário, dry-run, comprovação de origem e ausência de consumidores ativos antes de limpeza direcionada.
- `.bunkerlab` permanece intocado; bancos históricos não são abertos nem migrados.

---

## 5. Notas operacionais de admissão SQL

Complemento operacional das invariantes de `AGENTS.md` (política completa em `docs/architecture/sql-assessment.md`):

- A admissão SQL usa cotas e uma vaga persistente próprias no PostgreSQL, sem consumir `AuthThrottle` nem executar SQL de aluno no banco do produto.
- Todas as réplicas da instalação compartilham banco, segredo e daemon.
- Claim não expira automaticamente; falha de cleanup exige recuperação explícita com consumidores parados e inventário comprovado.
- Rootful fica restrito a desenvolvimento; implantação rootless exige prova de identidade sem acesso rootful e limites efetivos.
- Publicar exercício não o seleciona na lista legada da API: a curadoria explícita permanece em `content/sql/laboratory.json`. Não confundir ausência na lista com confidencialidade de uma projeção pública.
