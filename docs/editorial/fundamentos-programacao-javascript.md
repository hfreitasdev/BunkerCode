# Fundamentos de Programação com JavaScript

Identidade: `fundamentos-programacao-javascript`. Identidade visual: JS existente, referência `#F7DF1E`. Metadados ativos em `content/courses/fundamentos-programacao-javascript/course.json`.

## Lição 01 integrada pelo Studio

O proprietário autorizou a primeira lição, **O que significa programar?**, subtítulo **O conhecimento invisível**, slug `o-que-significa-programar`. A fonte solicitada é `/home/henrique/Downloads/bunkercode-licao-01-fonte.md`, com 15.431 bytes e SHA-256 `be0eb4f0bfa8a1f6e8a9cc244e7d1d9c6122f0f0328ac52b17e16d5243100751`.

A fonte foi conferida pelo tamanho e SHA-256. A lição foi criada pelo diálogo do Studio, com inserção visual das duas notas, do exemplo JavaScript e do quiz; foi salva, conferida no arquivo físico e reaberta. Arquivo ativo: `content/courses/fundamentos-programacao-javascript/lessons/o-que-significa-programar/lesson.md`. O texto narrativo, humor, ênfases e listas foram preservados. A nota inicial teve somente as entidades/marcações corrigidas; a segunda contém exatamente três parágrafos, deixando a narrativa seguinte fora do componente. O código recebeu normalização de espaços e linhas vazias. A terceira alternativa do quiz é a correta e ambos os feedbacks completos permanecem locais.

## Módulo 00 — O Fim do Piloto Automático

Identificador preservado: `antes-do-codigo`. O título atual é **O Fim do Piloto Automático**, conforme a integração editorial da Lição 03. A descrição permanece “O fim do piloto automático: da intenção humana às instruções verificáveis.”

O manifesto registra esse módulo inicial, com `number: 0`, e três lições com `moduleId: "antes-do-codigo"`, nesta ordem:

1. O que significa programar?
2. Você sabe fazer. Mas sabe explicar?
3. A arte de dividir problemas

Esse recorte de três lições substitui o planejamento anterior de seis. O Módulo 01 e o resgate de Otto permanecem futuros; a narrativa não cria desbloqueios, simulação de máquinas ou comunicação com o personagem.

## Lição 03 em rascunho editorial

**A arte de dividir problemas**, slug `a-arte-de-dividir-problemas`, encerra o Módulo 00. O manuscrito fornecido pelo autor foi integrado pelo Studio, preservando parágrafos, quatro subtítulos, lista, ênfases e a distinção entre saída no console e mensagem enviada. As duas falas usam `bunker-note` com a assinatura editorial `**Otto**`. O trecho `console.log()` usa o código em linha existente; o exemplo completo permanece um fence `javascript` editável no Studio.

O arquivo `lessons/a-arte-de-dividir-problemas/exercise.json` associa a prática existente à lição: JavaScript, código inicial vazio e teste público de `stdout` para `Calma ai, Otto! Vai dar certo.` seguido de quebra de linha. A avaliação observa a saída, sem exigir aspas, espaços ou ponto e vírgula específicos na fonte. Run depende do runner Docker já documentado; não há novo runtime. A definição da prática é editada nesse JSON, conforme o [guia de autoria](../authoring.md#exercício-de-prática-opcional), enquanto a prosa e o exemplo são editáveis no Studio.

Rascunho significa conteúdo salvo no acervo privado e ausente da seleção pública; não existe campo `status` no contrato de lição. A integração não publica a Lição 03. Não há placeholders de lições futuras.

## Revisão e candidata pública

Para continuar a autoria, abra a lição no perfil privado e use **Editar lição**, **Editor visual**, **Markdown** ou **Prévia**. O salvamento escreve no Markdown físico; Git permanece manual. Notas e feedbacks preservam parágrafos e ênfases inline em Markdown, com HTML inerte; não permitem documentos/componentes aninhados.

Para este curso, `config/publication.json` seleciona somente `{ "id": "fundamentos-programacao-javascript", "lessons": ["o-que-significa-programar"] }`. As Lições 02 e 03 permanecem privadas; a seleção de outros cursos não foi alterada por esta integração. Snapshots públicos são somente leitura. Não houve publicação ou deploy da Lição 03; a hospedagem externa depende do gate operacional documentado em `docs/publication.md`.
