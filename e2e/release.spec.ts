import { test, expect, type Page } from "@playwright/test";

const button = (p: Page, name: string | RegExp) =>
  p.getByRole("button", { name, exact: typeof name === "string" });
const click = async (p: Page, name: string | RegExp) => button(p, name).click({ timeout: 12000 });
async function open(p: Page, path: string) {
  const r = await p.goto(path, { waitUntil: "domcontentloaded" });
  expect(r?.ok()).toBeTruthy();
  await ready(p);
}
async function ready(p: Page) {
  await expect(p.locator("header[data-ready=true]")).toBeVisible({ timeout: 40000 });
  await expect(p.locator("main h1").first()).toBeVisible();
}
async function fit(p: Page) {
  await p.evaluate(() => document.fonts.ready.then(() => true));
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    p.url(),
  ).toBeLessThanOrEqual(1);
}
async function shot(p: Page, name: string) {
  await fit(p);
  await p.screenshot({ path: "test-results/" + name + ".png", animations: "disabled" });
}
const errors = new WeakMap<Page, string[]>();
test.beforeEach(({ page: p }) => {
  const messages: string[] = [];
  errors.set(p, messages);
  p.on("pageerror", (e) => messages.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error" || /hydration failed|did not match/i.test(m.text()))
      messages.push(m.text().slice(0, 350));
  });
  p.on("response", (r) => {
    if (r.status() >= 400) messages.push(r.status() + " " + r.url());
  });
  p.on("requestfailed", (r) => {
    const message = r.failure()?.errorText;
    if (message && !/ERR_ABORTED|ERR_FAILED.*preload/.test(message))
      messages.push(message + " " + r.url());
  });
});
test.afterEach(({ page }) => {
  expect(errors.get(page)).toEqual([]);
});

async function submit(p: Page) {
  await click(p, "Сдать");
  await p.getByRole("dialog").getByRole("button", { name: "Сдать", exact: true }).click();
}
async function respond(p: Page) {
  await p
    .getByRole("textbox")
    .fill("I learned to cook when I moved to a new city. I made soup for a friend.");
  for (const box of await p.getByRole("checkbox").all()) await box.check();
  await click(p, "Завершить практику");
}
async function check(p: Page, last: boolean) {
  await click(p, "Проверить");
  await expect(p.getByRole("status").first()).toBeVisible();
  await click(p, last ? "Завершить урок" : /Дальше/);
}

test("home, direct level, filters, dark theme and mobile navigation", async ({ page: p }) => {
  await open(p, "/");
  await shot(p, "home");
  await p.getByRole("link", { name: /C2/ }).first().click();
  await expect(button(p, /C2/)).toHaveAttribute("aria-pressed", "true");
  await p.reload();
  await ready(p);
  await expect(button(p, /C2/)).toHaveAttribute("aria-pressed", "true");
  await expect(p.locator(".levels button")).toHaveCount(6);
  await p.getByLabel("Навык", { exact: true }).selectOption("grammar");
  await expect(button(p, /Открыть /)).toHaveCount(1);
  await p.getByLabel("Сложность", { exact: true }).selectOption("0");
  await p.getByRole("searchbox").fill("articles");
  await expect(button(p, "Открыть Grammar")).toBeVisible();
  await p.getByRole("searchbox").clear();
  await shot(p, "catalog");
  await p.setViewportSize({ width: 390, height: 844 });
  await click(p, "Тёмная тема");
  await p.reload();
  await ready(p);
  await expect(button(p, "Светлая тема")).toBeVisible();
  await shot(p, "mobile-catalog");
  await click(p, "Открыть меню");
  await p.getByRole("link", { name: "Кабинет", exact: true }).click();
  await expect(p.getByRole("heading", { name: "План на сегодня" })).toBeVisible();
  await p.getByRole("combobox").selectOption("5");
  await p.reload();
  await ready(p);
  await expect(p.getByRole("combobox")).toHaveValue("5");
  await shot(p, "dashboard");
});

test("placement 24 answers and recommendation saved", async ({ page: p }) => {
  await open(p, "/learn");
  await click(p, "Пройти диагностику");
  for (let i = 0; i < 24; i++) {
    await p.getByRole("radio").first().check();
    await click(p, i < 23 ? /Дальше/ : "Получить рекомендацию");
  }
  await expect(p.getByRole("heading", { name: /Рекомендуем начать/ })).toBeVisible();
  await expect(p.getByText(/listening · \d\/6/i)).toBeVisible();
  await p.reload();
  await ready(p);
  await expect(p.getByText(/Последняя рекомендация/)).toBeVisible();
});

test("A1 grammar, ordering, corrections, mistakes and goal history", async ({ page: p }) => {
  await open(p, "/learn");
  await click(p, /A1/);
  await click(p, "Открыть Grammar");
  await p.getByRole("radio", { name: /has$/ }).check();
  await check(p, false);
  await p.getByRole("textbox").fill("an");
  await check(p, false);
  await p.getByRole("radio", { name: /We$/ }).check();
  await check(p, false);
  await p.getByRole("textbox").fill("on");
  await check(p, false);
  for (const w of ["Tom", "often", "walks", "home"]) await click(p, w);
  await check(p, false);
  await p.getByRole("textbox").fill("plays");
  await check(p, true);
  await expect(p.getByText(/Верно 5 из 6/)).toBeVisible();
  await click(p, /Повторить ошибки/);
  await p.getByRole("textbox").fill("at");
  await check(p, true);
  await expect(p.getByText(/Верно 1 из 1/)).toBeVisible();
  await open(p, "/dashboard");
  await expect(p.getByText(/2 из 3 занятий/)).toBeVisible();
  await open(p, "/learn");
  await expect(p.getByText(/A1 · 1 из 6/)).toBeVisible();
});

test("save a word, relearn it, confirm interval after restart", async ({ page: p }) => {
  await open(p, "/learn");
  await click(p, "Карточки");
  await click(p, "Сохранить слово");
  await click(p, "Показать перевод");
  await click(p, /Ещё учу/);
  await click(p, /Трудные · 1/);
  await click(p, "Показать перевод");
  await click(p, /Знаю · 1/);
  await p.reload();
  await ready(p);
  await click(p, "Карточки");
  await expect(button(p, /Сохранённые · 1/)).toBeEnabled();
  await expect(button(p, /Трудные · 0/)).toBeDisabled();
  await expect(p.getByText(/Знаю на этом уровне · 1/)).toBeVisible();
});
test("mobile reading, listening transcript and vocabulary quiz", async ({ page: p }) => {
  await p.setViewportSize({ width: 375, height: 812 });
  await open(p, "/learn");
  await click(p, /B2/);
  for (const [skill, count] of [
    ["Reading", 5],
    ["Listening", 5],
    ["Vocabulary", 7],
  ] as const) {
    await click(p, "Открыть " + skill);
    if (skill === "Listening") {
      await click(p, "Открыть текст");
      await expect(button(p, "Скрыть текст")).toBeVisible();
    }
    await fit(p);
    for (let i = 0; i < count; i++) {
      await p.getByRole("radio").first().check();
      await check(p, i === count - 1);
    }
    await expect(p.getByText(new RegExp("из " + count + " ·"))).toBeVisible();
    await click(p, /К занятиям/);
  }
});
test("writing workshop autosave and speaking with optional media", async ({ page: p, context }) => {
  await open(p, "/learn");
  await click(p, "Открыть Writing");
  await click(p, "Тема 2");
  await respond(p);
  await expect(button(p, "Практика сохранена")).toBeVisible();
  await click(p, /К занятиям/);
  await click(p, "Открыть Writing");
  await click(p, "Тема 2");
  await expect(p.getByRole("textbox")).toHaveValue(/cook/);
  await click(p, /К занятиям/);
  await click(p, "Открыть Speaking");
  await context.grantPermissions(["microphone"]);
  await click(p, "Записать ответ");
  await expect(button(p, "Остановить запись")).toBeVisible();
  await p.waitForTimeout(650);
  await click(p, "Остановить запись");
  await expect(p.locator("audio")).toHaveAttribute("src", /^blob:/);
  await p.locator("audio").evaluate((el) => (el as HTMLMediaElement).play());
  await click(p, "Удалить запись");
  await expect(p.locator("audio")).toHaveCount(0);
  await respond(p);
  await expect(button(p, "Практика сохранена")).toBeVisible();
});
test("IELTS Reading flags, pause, refresh, result and retry", async ({ page: p }) => {
  await open(p, "/practice/reading");
  await click(p, "Начать");
  await p.getByRole("radio").first().check();
  await click(p, "Отметить для проверки");
  await click(p, "Следующий вопрос");
  await click(p, "Пауза");
  await p.reload();
  await ready(p);
  await expect(button(p, /Вопрос 1, отвечен, отмечен/)).toBeVisible();
  await click(p, "Продолжить");
  await shot(p, "reading");
  await submit(p);
  await expect(p.getByText(/из 10 верно/)).toBeVisible();
  await expect(p.getByText("Разбор ответов")).toBeVisible();
  await click(p, /Повторить ошибки/);
  await expect(button(p, "Сдать")).toBeVisible();
  await open(p, "/progress");
  await expect(p.locator("#mistake-review-title")).toBeVisible();
});
test("IELTS Mini all sections, actual file playback, report and reentry", async ({ page: p }) => {
  await open(p, "/practice");
  await click(p, "Открыть мини-экзамен");
  await click(p, "Начать");
  await click(p, "Начать сначала");
  await p.waitForFunction(
    () => {
      const a = document.querySelector("audio");
      return a && a.currentTime > 0.25 && a.duration > 40;
    },
    {},
    { timeout: 12000 },
  );
  await click(p, "Открыть текст");
  await expect(p.getByText(/Riverside Library community/)).toBeVisible();
  await p.getByRole("radio", { name: /Saturday/ }).check();
  await submit(p);
  await click(p, "Начать");
  await p.getByRole("radio").first().check();
  await submit(p);
  await respond(p);
  await expect(button(p, "Записать ответ")).toBeVisible();
  await respond(p);
  await expect(p.getByText("Итоги мини-экзамена")).toBeVisible();
  await p.reload();
  await ready(p);
  await click(p, "Открыть мини-экзамен");
  await expect(p.getByText("Итоги мини-экзамена")).toBeVisible();
  await shot(p, "mock");
  await click(p, /Повторить ошибки · Listening/);
  await click(p, "Начать");
  await expect(button(p, "Сдать")).toBeVisible();
});
test("IELTS separate Task drafts, speaking prompts and self-review", async ({ page: p }) => {
  await open(p, "/practice/writing");
  const box = p.getByRole("textbox");
  await box.fill("In my opinion, local parks deserve funding.");
  await click(p, /Task 1/);
  await box.fill("The table compares daily use.");
  await p.reload();
  await ready(p);
  await expect(box).toHaveValue(/^In my/);
  await click(p, /Task 1/);
  await expect(box).toHaveValue(/^The table/);
  await open(p, "/practice/speaking");
  await click(p, /Part 2/);
  await click(p, /Part 3/);
  await p.getByRole("textbox").fill("Compare with a specific example.");
  for (const check of await p.getByRole("checkbox").all()) await check.check();
  await click(p, "Сохранить self-review");
  await expect(button(p, "Практика сохранена")).toBeVisible();
});
test("SAT Math numeric, progress and filtered Reading and Writing", async ({ page: p }) => {
  await open(p, "/practice/sat-math");
  await click(p, "Начать");
  await p.getByRole("textbox").fill("4.00");
  await submit(p);
  await expect(p.getByText("1 из 30 верно")).toBeVisible();
  await expect(p.getByText("SAT · результат по доменам")).toBeVisible();
  await open(p, "/practice/sat-reading-writing");
  await click(p, "Hard");
  await click(p, "Начать");
  await p.getByRole("radio").first().check();
  await submit(p);
  await expect(p.getByText(/из \d+ верно/)).toBeVisible();
  await open(p, "/progress");
  await expect(p.locator("#sat-domain-progress")).toBeVisible();
});
test("mobile home, all major routes and tablet", async ({ page: p }) => {
  await p.setViewportSize({ width: 360, height: 800 });
  await open(p, "/");
  await shot(p, "phone");
  for (const route of [
    "learn",
    "practice",
    "practice/writing",
    "practice/speaking",
    "practice/sat-reading-writing",
    "practice/sat-math",
    "practice/reading",
    "practice/listening",
    "progress",
    "resources",
    "dashboard",
  ]) {
    await open(p, "/" + route);
    await fit(p);
    if (route === "practice/listening") {
      await click(p, "Начать");
      await p.evaluate(() => window.scrollTo(0, 0));
      await shot(p, "listen-mobile");
    }
  }
  await p.setViewportSize({ width: 820, height: 1080 });
  await open(p, "/learn");
  await shot(p, "tablet");
});
test("quick practice gives immediate feedback and keyboard dialog can be cancelled", async ({
  page: p,
}) => {
  await open(p, "/practice/reading");
  await p.getByRole("radio", { name: /Quick/ }).click();
  await click(p, "Начать");
  await p.getByRole("radio").nth(1).check();
  await expect(p.getByText("Верно", { exact: true })).toBeVisible();
  await click(p, "Сдать");
  await p.keyboard.press("Escape");
  await expect(p.getByRole("dialog")).toHaveCount(0);
  await click(p, "Следующий вопрос");
  await p.getByRole("radio").first().check();
  await submit(p);
  await expect(p.getByText(/из 2 верно/)).toBeVisible();
});
test("malformed history and denied microphone leave text practice usable", async ({ page: p }) => {
  await p.addInitScript(() => {
    localStorage.setItem("bandpilot.study.v1", "{broken");
    Object.defineProperty(navigator, "mediaDevices", {
      value: { getUserMedia: () => Promise.reject(new DOMException("Denied", "NotAllowedError")) },
    });
  });
  await open(p, "/learn");
  await expect(p.getByRole("alert")).toBeVisible();
  await click(p, "Открыть Speaking");
  await click(p, "Записать ответ");
  await expect(p.getByText(/Микрофон недоступен/)).toBeVisible();
  await p.getByRole("textbox").fill("An example");
  expect(await p.evaluate(() => localStorage.getItem("bandpilot.study.v1"))).toBe("{broken");
});
