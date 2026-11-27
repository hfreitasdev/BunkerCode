import { useLearning } from "../learning/Learning";
import {
  learningRequest,
  learningLessonPath,
  type ApprovedSolution,
} from "../learning/api";
import * as AlertDialog from "@radix-ui/react-alert-dialog";
import { useAuth } from "../auth/Auth";
import { capabilities } from "../capabilities";
import { useEffect, useRef, useState } from "react";
import {
  History,
  Copy,
  Download,
  FileCode2,
  Play,
  Send,
  WandSparkles,
  Square,
} from "lucide-react";
import type { Exercise } from "./exercise-api";
import type { CodeDiagnostic } from "./compiler";
import { compile } from "./code-tools";
import { CodeEditor } from "./CodeEditor";
import { useDraft } from "./useDraft";
import { useRuntimeAvailability } from "./useRuntimeAvailability";
import { WorkspacePanels } from "./WorkspacePanels";
import { ConfirmRestore } from "./ConfirmRestore";
import { draftScope } from "./draft-store";
import {
  readSubmissions,
  submitSolution,
  type Submission,
} from "./submission-store";
import {
  runSolution,
  cancelSolution,
  PracticeCompilationError,
  type RunResult,
} from "./runtime-api";
function runtimeErrorText(stderr: string) {
  // Keep learner locations while removing Node's internal frames.
  return stderr
    .split("\n")
    .filter(
      (line) =>
        !/^\s*at .*node:internal\//.test(line) &&
        !/^Node\.js v[0-9]/.test(line),
    )
    .join("\n")
    .replace(/file:\/\/\/(?:tmp\/)?\[eval\d*\]/g, "solucao.js")
    .trimEnd();
}

interface Result {
  source: string;
  diagnostics?: CodeDiagnostic[];
  feedback?: NonNullable<RunResult["testReport"]>["cases"];
  run?: RunResult;
  message: string;
}
export default function PracticePanel({
  course,
  lesson,
  exercise,
  onApproved,
}: {
  course: string;
  lesson: string;
  exercise: Exercise;
  onApproved: () => void;
}) {
  const { user } = useAuth();
  const { summary } = useLearning();
  const published =
    summary?.courses
      .find((c) => c.courseId === course)
      ?.lessons.includes(lesson) ?? false;
  const canExecute = capabilities.remoteExecution && !!user;
  const draft = useDraft(course, lesson, exercise);
  const [approvedSolution, setApprovedSolution] =
    useState<ApprovedSolution | null>(null);
  const [solutionError, setSolutionError] = useState("");
  const [notice, setNotice] = useState("");
  const [file, setFile] = useState<"solution" | "tests">("solution");
  const [formatRequest, setFormatRequest] = useState(0);
  const [formatting, setFormatting] = useState(false);
  const {
    availability,
    check: checkRuntime,
    cancelPending: cancelRuntimeCheck,
  } = useRuntimeAvailability(canExecute);
  const submitting = useRef(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result>();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [submitError, setSubmitError] = useState("");
  const [sending, setSending] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const alive = useRef(true);
  const job = useRef<
    { controller: AbortController; id?: string; finished: boolean } | undefined
  >(undefined);
  const filename = `solucao.${exercise.language === "typescript" ? "ts" : "js"}`;
  useEffect(() => {
    alive.current = true;
    void readSubmissions(draftScope(course, lesson, exercise.id))
      .then((values) => {
        if (alive.current)
          setSubmissions((previous) =>
            [
              ...new Map(
                [...values, ...previous].map((value) => [value.id, value]),
              ).values(),
            ].sort((a, b) => b.at - a.at),
          );
      })
      .catch((error: unknown) => {
        if (alive.current)
          setSubmitError(
            error instanceof Error ? error.message : "Histórico indisponível.",
          );
      });
    return () => {
      alive.current = false;
      const current = job.current;
      current?.controller.abort();
      if (current?.id && !current.finished)
        void cancelSolution(current.id).catch((error: unknown) =>
          console.warn(error),
        );
    };
  }, [course, lesson, exercise.id]);
  useEffect(() => {
    if (!user || !published) return;
    const controller = new AbortController();
    void learningRequest(
      learningLessonPath(course, lesson) + "/solution",
      controller.signal,
    )
      .then((value) => {
        if (controller.signal.aborted) return;
        if (!value || typeof value !== "object" || !("solution" in value))
          throw new Error("Solução incompatível.");
        const solution = value.solution as ApprovedSolution | null;
        if (
          solution &&
          (typeof solution.source !== "string" ||
            solution.revision !== exercise.revision ||
            typeof solution.approvedAt !== "string" ||
            new TextEncoder().encode(solution.source).length > 65536)
        )
          throw new Error("Solução incompatível.");
        setApprovedSolution((current) => current ?? solution);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setSolutionError(
            "Solução da conta indisponível. Seu rascunho local foi preservado.",
          );
      });
    return () => controller.abort();
  }, [course, lesson, exercise.revision, user?.id, published]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(draft.code);
      setNotice("Código copiado.");
    } catch {
      setNotice(
        "Não foi possível copiar. Use Baixar código para preservar seu texto.",
      );
    }
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob([draft.code], { type: "text/plain;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice("Download do código solicitado.");
  }
  async function analyze(
    source: string,
    submit = false,
  ): Promise<Submission["state"] | undefined> {
    if (job.current && !job.current.finished) return;
    const controller = new AbortController();
    const current: NonNullable<typeof job.current> = {
      controller,
      finished: false,
    };
    job.current = current;
    setShowHistory(false);
    setNotice("");
    setBusy(true);
    setResult({
      source,
      message: submit ? "Verificando resposta…" : "Executando…",
    });
    const isCurrent = () =>
      !controller.signal.aborted && alive.current && job.current === current;
    try {
      if (new TextEncoder().encode(source).length > 65536)
        throw new Error("Código excede 64 KiB.");
      // Start or reuse the readiness request before any local compiler work.
      const readinessRequest = checkRuntime();
      const local = exercise.tests
        ? undefined
        : await compile(source, exercise.language, controller.signal);
      if (!isCurrent()) return;
      if (local?.diagnostics.length) {
        setResult({
          source,
          diagnostics: local.diagnostics,
          message: "Erros de compilação.",
        });
        return "unassessed";
      }
      const readiness = await readinessRequest;
      if (!isCurrent()) return;
      if (readiness.state !== "available") {
        // Keep useful offline diagnostics without duplicating the authoritative
        // compilation when the server can execute.
        const fallback =
          local ??
          (await compile(source, exercise.language, controller.signal));
        if (!isCurrent()) return;
        setResult({
          source,
          diagnostics: fallback.diagnostics,
          message: fallback.diagnostics.length
            ? "Erros de compilação."
            : readiness.state === "error"
              ? readiness.message
              : "Execução indisponível no momento. Tente novamente.",
        });
        return "unassessed";
      }
      current.id = crypto.randomUUID();
      const run = await runSolution(
        {
          id: current.id,
          course,
          lesson,
          exercise: exercise.id,
          revision: exercise.revision,
          source,
          javascript: local?.javascript ?? "",
        },
        controller.signal,
        submit,
      );
      if (
        controller.signal.aborted ||
        !alive.current ||
        job.current !== current
      )
        return;
      if (submit && run.approved) {
        setApprovedSolution({
          source,
          revision: exercise.revision,
          approvedAt: new Date().toISOString(),
        });
        onApproved();
        window.dispatchEvent(new Event("bunkercode-learning-change"));
      }
      const messages = {
        success:
          run.stdout || run.stderr ? "" : "Execução concluída sem saída.",
        error: "Erro de execução.",
        timeout: "Tempo limite excedido (5 s).",
        cancelled: "Execução cancelada.",
        "output-limit": "Limite de saída excedido (32 KiB).",
      };
      const assessment = exercise.tests ? run.assessment : undefined;
      setResult({
        source,
        run,
        feedback:
          submit &&
          !run.runtimeError &&
          run.state === "success" &&
          assessment === "failed" &&
          exercise.tests?.kind === "function"
            ? run.testReport?.cases.filter((item) => !item.passed).slice(0, 1)
            : undefined,
        message: run.runtimeError
          ? "Erro de execução."
          : run.state !== "success" || !submit
            ? messages[run.state]
            : assessment === "passed"
              ? "Resposta correta!"
              : assessment === "failed"
                ? "Resposta incorreta. Revise seu código e tente novamente."
                : "Resposta sem avaliação automática.",
      });
      return assessment ?? "unassessed";
    } catch (error) {
      if (
        alive.current &&
        job.current === current &&
        !controller.signal.aborted
      )
        setResult({
          source,
          diagnostics:
            error instanceof PracticeCompilationError
              ? error.diagnostics
              : undefined,
          message:
            error instanceof TypeError
              ? "Falha de conexão. Tente novamente."
              : error instanceof Error
                ? error.message
                : "Falha ao analisar código.",
        });
      return controller.signal.aborted ||
        !alive.current ||
        job.current !== current
        ? undefined
        : "unassessed";
    } finally {
      if (alive.current && job.current === current) {
        setBusy(false);
        current.finished = true;
      }
    }
  }
  async function cancel() {
    const current = job.current;
    current?.controller.abort();
    cancelRuntimeCheck();
    if (current?.id && !current.finished) {
      try {
        await cancelSolution(current.id);
      } catch (error) {
        if (alive.current && job.current === current)
          setNotice(
            error instanceof Error
              ? error.message
              : "Cancelamento não confirmado.",
          );
      }
    }
    if (alive.current && job.current === current) {
      setBusy(false);
      setResult((previous) =>
        previous
          ? { source: previous.source, message: "Operação cancelada." }
          : undefined,
      );
    }
  }
  async function submit() {
    if (submitting.current || (job.current && !job.current.finished)) return;
    submitting.current = true;
    const code = draft.code;
    setSending(true);
    setSubmitError("");
    try {
      const state = await analyze(code, true);
      if (!alive.current || state === undefined) return;
      const value = await submitSolution(
        course,
        lesson,
        exercise.id,
        exercise.revision,
        code,
        state,
      );
      if (alive.current) {
        setSubmissions((previous) => [value, ...previous]);
      }
    } catch (error) {
      if (alive.current)
        setSubmitError(
          error instanceof Error
            ? error.message
            : "Solução não registrada; código preservado.",
        );
    } finally {
      submitting.current = false;
      if (alive.current) setSending(false);
    }
  }
  return (
    <section
      aria-label="Editor de prática"
      className="practice-panel bg-surface"
    >
      <WorkspacePanels
        tabs={
          <>
            <header className="editor-toolbar">
              <div
                role="group"
                aria-label="Arquivos do exercício"
                className="editor-files"
              >
                <button
                  aria-pressed={file === "solution"}
                  onClick={() => setFile("solution")}
                >
                  <FileCode2 className="product-icon" aria-hidden="true" />
                  {filename}
                </button>
                {exercise.tests && (
                  <button
                    aria-pressed={file === "tests"}
                    onClick={() => setFile("tests")}
                  >
                    testes.json
                  </button>
                )}
              </div>
            </header>
          </>
        }
        editor={
          <div className="workspace-code-slot">
            <div hidden={file !== "solution"}>
              {draft.ready ? (
                <CodeEditor
                  lessonAppearance
                  code={draft.code}
                  language={exercise.language}
                  onChange={draft.change}
                  formatRequest={formatRequest}
                  onFormatState={(busy, message) => {
                    setFormatting(busy);
                    setNotice(message);
                  }}
                />
              ) : (
                <p role="status" className="p-4">
                  Abrindo rascunho…
                </p>
              )}
            </div>
            {exercise.tests && file === "tests" && (
              <CodeEditor
                lessonAppearance
                code={JSON.stringify(exercise.tests, null, 2)}
                language="javascript"
                readOnly
                label="Testes públicos, somente leitura"
                onChange={() => undefined}
                formatRequest={0}
                onFormatState={() => undefined}
              />
            )}
          </div>
        }
        actions={(divider) => (
          <>
            <div
              role="group"
              aria-label="Ações do código"
              className="editor-actions"
            >
              {canExecute && (
                <div className="code-primary-actions">
                  {busy ? (
                    <button
                      aria-label="Cancelar operação"
                      onClick={() => void cancel()}
                      className="text-xs"
                    >
                      <Square className="product-icon" aria-hidden="true" />
                      Cancelar
                    </button>
                  ) : (
                    <button
                      disabled={!draft.ready || sending}
                      onClick={() => {
                        if (!submitting.current) void analyze(draft.code);
                      }}
                      className="practice-run"
                    >
                      <Play className="product-icon" aria-hidden="true" />
                      Executar
                    </button>
                  )}
                  <button
                    disabled={!draft.ready || sending || busy}
                    onClick={() => void submit()}
                    className="product-primary flex items-center gap-1 text-xs"
                  >
                    <Send className="product-icon" aria-hidden="true" />
                    {sending ? "Enviando…" : "Enviar resposta"}
                  </button>
                </div>
              )}
              {divider}
              <div className="code-utilities">
                <button
                  className="format-button"
                  title="Formatar código"
                  aria-label="Formatar código"
                  disabled={
                    !draft.ready || !!draft.conflict || file === "tests"
                  }
                  aria-disabled={formatting}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    if (!formatting) setFormatRequest((value) => value + 1);
                  }}
                >
                  <WandSparkles className="product-icon" aria-hidden="true" />
                </button>
                <ConfirmRestore
                  iconOnly
                  disabled={
                    !draft.ready ||
                    !!draft.conflict ||
                    file === "tests" ||
                    formatting ||
                    busy ||
                    sending
                  }
                  onConfirm={() => {
                    draft.change(exercise.starterCode);
                    setResult(undefined);
                    setNotice("Código inicial restaurado.");
                  }}
                />
                <button
                  title="Histórico do código"
                  aria-label="Histórico do código"
                  aria-pressed={showHistory}
                  onClick={() => setShowHistory(!showHistory)}
                >
                  <History className="product-icon" aria-hidden="true" />
                </button>
              </div>
            </div>
          </>
        )}
        results={
          <>
            {draft.failed && (
              <span role="alert" className="save-status text-xs text-subtle">
                {draft.status}
              </span>
            )}
            <div className="editor-help sr-only" id="editor-keyboard-help">
              Ctrl+Space sugere nomes locais e palavras-chave. Enter aceita. Tab
              indenta; Escape, depois Tab, sai. Ctrl+F busca.
            </div>
            {notice && (
              <p
                role="status"
                className="m-0 border-t border-line px-4 py-2 text-xs text-gold"
              >
                {notice}
              </p>
            )}
            {!showHistory && (
              <section
                aria-label="Compilação e resultados"
                className="results-panel"
              >
                <h2 className="result-heading">Console</h2>
                <div role="status" className="console-output">
                  {result?.run?.stdout && (
                    <pre
                      className="result-output"
                      tabIndex={0}
                      aria-label="Saída do programa"
                    >
                      {result.run.stdout}
                    </pre>
                  )}
                  {(result?.run?.runtimeError || result?.run?.stderr) && (
                    <pre
                      className="result-output result-error"
                      tabIndex={0}
                      aria-label="Saída de erro"
                    >
                      {result.run.runtimeError ||
                        (result.run.state === "error"
                          ? runtimeErrorText(result.run.stderr)
                          : result.run.stderr)}
                    </pre>
                  )}
                  {result?.message ? (
                    <p>{result.message}</p>
                  ) : (
                    !result && (
                      <p>
                        {!canExecute
                          ? "Prática local. Seu rascunho fica neste navegador."
                          : availability.state === "unavailable"
                            ? "Execução indisponível no momento."
                            : "Aguardando execução"}
                      </p>
                    )
                  )}
                  {!!result?.diagnostics?.length && (
                    <ul className="diagnostics">
                      {result.diagnostics.map((item, index) => (
                        <li key={index}>
                          {item.line
                            ? `Linha ${item.line}${item.column ? `, coluna ${item.column}` : ""}: `
                            : ""}
                          {item.message} (TS{item.code})
                        </li>
                      ))}
                    </ul>
                  )}
                  {result?.feedback?.map((item) => (
                    <p key={item.name}>
                      {item.name}:{" "}
                      {item.error ??
                        `esperado ${item.expected}, recebido ${item.actual}.`}
                    </p>
                  ))}
                  {result && !busy && result.source !== draft.code && (
                    <p className="text-xs text-gold">
                      Resultado da versão anterior do código.
                    </p>
                  )}
                </div>
                {submitError && (
                  <p role="alert" className="text-sm">
                    {submitError} Seu código continua no editor.
                  </p>
                )}
              </section>
            )}
            {showHistory && (
              <section
                className="results-panel"
                aria-label="Histórico do código"
              >
                <h2 className="result-heading">Histórico do código</h2>
                {!draft.previous && !submissions.length && (
                  <p>
                    {canExecute
                      ? "Nenhuma resposta enviada."
                      : "Nenhuma solução registrada neste navegador. Seu rascunho é salvo localmente."}
                  </p>
                )}
                {draft.previous && (
                  <details>
                    <summary>Solução da revisão anterior do enunciado</summary>
                    <p>
                      O enunciado mudou. Compare sua solução preservada com a
                      definição atual.
                    </p>
                    <pre className="result-output">{draft.previous.code}</pre>
                  </details>
                )}
                {submissions.length > 0 && (
                  <section aria-label="Soluções registradas">
                    <h3>Soluções registradas</h3>
                    {submissions.map((value) => (
                      <details key={value.id} className="mt-3">
                        <summary className="cursor-pointer text-xs">
                          {new Date(value.at).toLocaleString("pt-BR")} ·{" "}
                          {value.state === "passed"
                            ? "aprovada nos testes locais"
                            : value.state === "failed"
                              ? "testes falharam"
                              : "não avaliada"}
                          {value.revision !== exercise.revision
                            ? " · revisão anterior"
                            : ""}
                        </summary>
                        <pre className="result-output">{value.code}</pre>
                      </details>
                    ))}
                  </section>
                )}
              </section>
            )}
            {(draft.failed || draft.recoveryError || submitError) && (
              <section
                aria-label="Recuperação do código"
                className="border-t border-line p-4"
              >
                <p className="mt-0 text-xs">
                  Preserve seu código antes de sair.
                </p>
                <div className="flex flex-wrap gap-2 text-xs">
                  <button onClick={() => void copy()}>
                    <Copy className="product-icon" aria-hidden="true" />
                    Copiar código
                  </button>
                  <button onClick={download}>
                    <Download className="product-icon" aria-hidden="true" />
                    Baixar código
                  </button>
                  {(draft.failed || draft.recoveryError) && !draft.conflict && (
                    <button onClick={draft.retry}>
                      Tentar salvar novamente
                    </button>
                  )}
                  {draft.failed && !draft.conflict && (
                    <button onClick={draft.discard}>
                      Descartar edição pendente
                    </button>
                  )}
                </div>
              </section>
            )}
            {solutionError && (
              <p role="status" className="px-4 text-sm">
                {solutionError}
              </p>
            )}
            {approvedSolution && approvedSolution.source !== draft.code && (
              <section
                className="px-4 text-sm"
                aria-label="Solução aprovada da conta"
              >
                <AlertDialog.Root>
                  <AlertDialog.Trigger
                    disabled={!draft.ready || draft.saving || !!draft.conflict}
                  >
                    Restaurar solução aprovada
                  </AlertDialog.Trigger>
                  <AlertDialog.Portal>
                    <AlertDialog.Overlay className="fixed inset-0 z-40 bg-black/70" />
                    <AlertDialog.Content className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-40px)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-line bg-surface p-6 shadow-2xl">
                      <AlertDialog.Title>
                        Restaurar solução aprovada?
                      </AlertDialog.Title>
                      <AlertDialog.Description>
                        O texto atual do editor será substituído pela solução da
                        conta. Copie seu rascunho antes de continuar se quiser
                        preservá-lo.
                      </AlertDialog.Description>
                      <div className="mt-6 flex gap-3">
                        <AlertDialog.Cancel>Cancelar</AlertDialog.Cancel>
                        <AlertDialog.Action
                          onClick={() => {
                            draft.change(approvedSolution.source);
                            setResult(undefined);
                          }}
                        >
                          Restaurar solução
                        </AlertDialog.Action>
                      </div>
                    </AlertDialog.Content>
                  </AlertDialog.Portal>
                </AlertDialog.Root>
              </section>
            )}
            {draft.recoveryError && (
              <p role="alert" className="px-4 text-xs">
                {draft.recoveryError}
              </p>
            )}
            {draft.activityError && (
              <p role="status" className="px-4 text-xs">
                Edição não registrada na atividade local: {draft.activityError}
              </p>
            )}
            {draft.conflict && (
              <section
                aria-label="Revisão de conflito"
                className="border-t border-gold/40 p-4"
              >
                <h3 className="mt-0 text-base">Outra versão foi salva</h3>
                <p className="text-sm text-subtle">
                  Seu texto continua no editor. Compare com a versão abaixo
                  antes de escolher. Carregar o código da outra aba descarta a
                  edição pendente deste editor.
                </p>
                <pre className="result-output">{draft.conflict.code}</pre>
                <div className="flex flex-wrap gap-2 text-xs">
                  <button onClick={() => draft.resolve(true)}>
                    Manter meu código e salvar
                  </button>
                  <button onClick={() => draft.resolve(false)}>
                    Carregar código da outra aba
                  </button>
                </div>
              </section>
            )}
          </>
        }
      />
    </section>
  );
}
