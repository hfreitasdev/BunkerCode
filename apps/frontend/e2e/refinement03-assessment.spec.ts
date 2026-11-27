import { authenticatedGet } from "./auth-fixture";
import { expect, test, type Page } from "./auth-fixture";
const textbox = (page: Page) =>
  page.getByRole("textbox", { name: "Código da solução", exact: true });
async function runCases(page: Page, passed: number) {
  const response = page.waitForResponse(
    (result) =>
      result.url().endsWith("/practice/runs") &&
      result.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Executar", exact: true }).click();
  expect(await (await response).json()).toMatchObject({
    testReport: { passed, total: 4 },
  });
  await expect(
    page.getByRole("button", { name: "Executar", exact: true }),
  ).toBeEnabled();
}
async function code(page: Page, source: string) {
  await textbox(page).click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.insertText(source);
}
test("Lesson 03 stays private and starts empty while assessing real console output rather than source style", async ({
  page,
  request,
}) => {
  test.setTimeout(90000);
  const lesson =
    "/courses/fundamentos-programacao-javascript/lessons/a-arte-de-dividir-problemas";
  expect((await page.request.get("/api/content" + lesson)).status()).toBe(404);
  expect((await request.get("/api/content" + lesson)).status()).toBe(200);
  await page.goto(lesson);
  await expect(textbox(page)).toBeVisible();
  await expect(textbox(page)).toHaveText("");
  await expect(page.locator(".study-explanation p > code").first()).toHaveText(
    "console.log()",
  );
  await expect(
    page.getByRole("complementary", { name: "Otto", exact: true }),
  ).toHaveCount(2);
  const runtime = await request.get("/api/practice/runtime");
  const status = (await runtime.json()) as {
    available: boolean;
    reason: string;
  };
  test.skip(!status.available, status.reason);
  const results = page.getByRole("region", { name: "Compilação e resultados" });
  const checklist = page.getByRole("region", {
    name: "Uma mensagem para Otto",
  });
  await expect(checklist.getByRole("listitem")).toHaveCount(4);
  await expect(checklist.locator("code").first()).toHaveText("console.log()");
  await expect(checklist).not.toContainText("O que observar");
  await expect(
    page.getByRole("button", { name: "Próxima", exact: true }),
  ).toBeDisabled();
  for (const [source, expected, assessment] of [
    ['console.log("Outra mensagem");', "Outra mensagem", "failed"],
    [
      'console.log("Calma ai, Otto! Vai dar certo.");',
      "Calma ai, Otto! Vai dar certo.",
      "passed",
    ],
    [
      "const message = 'Calma ai, Otto! Vai dar certo.'\nconsole.log(message)",
      "Calma ai, Otto! Vai dar certo.",
      "passed",
    ],
  ]) {
    await code(page, source!);
    const run = page.waitForResponse(
      (response) =>
        response.url().endsWith("/practice/runs") &&
        response.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Executar", exact: true }).click();
    const response = await run;
    expect(response.ok()).toBe(true);
    expect(await response.json()).toMatchObject({ assessment });
    await expect(results.getByText(expected!, { exact: true })).toBeVisible({
      timeout: 30000,
    });
  }
  await expect(results).not.toContainText(
    /testes aprovados|TypeScript|JavaScript gerado|Resposta correta/,
  );
  await expect(results.locator(".result-output").last()).toHaveText(
    "Calma ai, Otto! Vai dar certo.\n",
  );
});
for (const language of ["javascript", "typescript"] as const)
  test(`real ${language} function Run, fresh Submit, history, format and restore`, async ({
    page,
  }, info) => {
    test.setTimeout(150000);
    const ts = language === "typescript";
    await page.goto(
      ts
        ? "/courses/typescript/lessons/values-and-types"
        : "/courses/javascript/lessons/functions",
    );
    await expect(textbox(page)).toBeVisible();
    await expect(
      page.getByText("Aguardando execução", { exact: true }),
    ).toBeVisible();
    const runtime = await authenticatedGet(page, "/api/practice/runtime");
    const status = (await runtime.json()) as {
      available: boolean;
      reason: string;
    };
    test.skip(!status.available, status.reason);
    await page
      .getByRole("button", { name: "testes.json", exact: true })
      .click();
    await expect(
      page.getByRole("textbox", { name: "Testes públicos, somente leitura" }),
    ).toContainText("function");
    await page
      .getByRole("button", {
        name: ts ? "solucao.ts" : "solucao.js",
        exact: true,
      })
      .click();
    const results = page.getByRole("region", {
      name: "Compilação e resultados",
    });
    await code(page, ts ? 'const n: number = "bad";' : "function broken( {");
    await page.getByRole("button", { name: "Executar", exact: true }).click();
    await expect(results).toContainText("Erros de compilação", {
      timeout: 30000,
    });
    await code(page, 'console.log("36");');
    await runCases(page, 0);
    await expect(results.locator(".result-output")).toHaveText("36");
    const partial = ts
      ? "function isAvailable(stock: number): boolean { return stock >= 0; }"
      : "/** @param {number} price @param {number} quantity */\nfunction totalPrice(price, quantity) { return quantity === 0 ? 1 : price * quantity; }";
    await code(page, partial);
    await runCases(page, 3);
    const correct = ts
      ? "function isAvailable(stock:number):boolean{return stock>0}"
      : "/** @param {number} price @param {number} quantity */\nfunction totalPrice(price,quantity){return price*quantity}";
    await code(page, correct);
    await expect(results).toContainText("versão anterior");
    await page
      .getByRole("button", { name: "Formatar código", exact: true })
      .click();
    await expect(
      page.getByText("Código formatado.", { exact: true }),
    ).toBeVisible();
    await runCases(page, 4);
    const next = page.getByRole("link", { name: "Próxima", exact: true });
    if (ts) await expect(next).not.toHaveClass(/lesson-next-recommended/);
    await page
      .getByRole("button", { name: "Enviar resposta", exact: true })
      .click();
    await expect(results).toContainText("Resposta correta!", {
      timeout: 30000,
    });
    if (ts) await expect(next).toHaveClass(/lesson-next-recommended/);
    await code(page, partial);
    await page
      .getByRole("button", { name: "Enviar resposta", exact: true })
      .click();
    await expect(results).toContainText("Resposta incorreta.", {
      timeout: 30000,
    });
    if (ts) await expect(next).toHaveClass(/lesson-next-recommended/);
    await code(page, correct);
    // Submit without an intervening Run must compile and test this new snapshot.
    await page
      .getByRole("button", { name: "Enviar resposta", exact: true })
      .click();
    await expect(results).toContainText("Resposta correta!", {
      timeout: 30000,
    });
    await page
      .getByRole("button", { name: "Histórico do código", exact: true })
      .click();
    const history = page.getByRole("region", { name: "Histórico do código" });
    await expect(history.locator("details")).toHaveCount(3);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(history).toContainText("testes falharam");
    await page
      .getByRole("button", { name: "Histórico do código", exact: true })
      .click();
    await page.screenshot({
      path: info.outputPath(`phase-c-${language}.png`),
      fullPage: true,
    });
    await page
      .getByRole("button", { name: "Restaurar código inicial", exact: true })
      .click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Cancelar", exact: true })
      .click();
    await expect(textbox(page)).toContainText(ts ? "stock" : "price");
    await page
      .getByRole("button", { name: "Restaurar código inicial", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Restaurar código", exact: true })
      .click();
    await expect(textbox(page)).toContainText(
      ts ? "remainingStock" : "unitPrice",
    );
    await expect(results).toContainText("Aguardando execução");
    if (ts) {
      await page.reload();
      await expect(next).toHaveClass(/lesson-next-recommended/);
    }
  });

test("existing unassessed submission remains read-only, with its old revision and unchanged code", async ({
  page,
}) => {
  await page.goto("/courses/typescript/lessons/values-and-types");
  await expect(textbox(page)).toBeVisible();
  const starter = await textbox(page).innerText();
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open(
          "bunkercode-practice:" + window.__testIdentity,
          2,
        );
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result,
            tx = db.transaction("submissions", "readwrite");
          tx.objectStore("submissions").add({
            schema: 1,
            id: "legacy-record",
            scope: JSON.stringify([
              "bunkercode",
              window.__testIdentity,
              "typescript",
              "values-and-types",
              "product-values",
            ]),
            course: "typescript",
            lesson: "values-and-types",
            exercise: "product-values",
            revision: "a".repeat(64),
            code: "// versão antiga preservada",
            at: Date.UTC(2026, 0, 1),
            state: "unassessed",
          });
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onabort = () => {
            db.close();
            reject(tx.error);
          };
        };
      }),
  );
  await page.reload();
  await expect(textbox(page)).toBeVisible();
  await page
    .getByRole("button", { name: "Histórico do código", exact: true })
    .click();
  const history = page.getByRole("region", { name: "Histórico do código" });
  await expect(history).toContainText("não avaliada · revisão anterior");
  await history.locator("summary").click();
  await expect(history.locator("pre")).toHaveText(
    "// versão antiga preservada",
  );
  await expect(textbox(page)).toHaveText(starter, { useInnerText: true });
});
