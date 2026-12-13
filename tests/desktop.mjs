import { _electron as electron } from "playwright";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { schema } from "../src/model.ts";
import { readFileSync } from "node:fs";
const { version } = JSON.parse(readFileSync("package.json", "utf8"));

const dir = await mkdtemp(join(tmpdir(), "orbit-desktop-test-"));
const env = {
  ...process.env,
  XDG_CONFIG_HOME: join(dir, "config"),
  XDG_CACHE_HOME: join(dir, "cache"),
  XDG_DATA_HOME: join(dir, "data"),
  HOME: dir,
};
const executablePath = join(dir, "Orbit", "orbit-desktop");
let app;
async function launch() {
  app = await electron.launch({
    executablePath,
    env,
    chromiumSandbox: !process.env.GITHUB_ACTIONS,
    timeout: 20000,
  });
  const p = await app.firstWindow();
  p.setDefaultTimeout(9000);
  await p.getByRole("heading", { name: /Good / }).waitFor();
  assert.ok(p.url().startsWith("orbit://workspace/"));
  assert.equal(await p.evaluate(() => typeof window.require), "undefined");
  assert.equal(await app.evaluate(({ app }) => app.isPackaged), true);
  const profile = await app.evaluate(({ app }) => app.getPath("userData"));
  assert.ok(profile.startsWith(dir + "/"));
  return p;
}
try {
  execFileSync("tar", [
    "-xzf",
    "artifacts/orbit-" + version + "-linux-x64.tar.gz",
    "-C",
    dir,
  ]);
  let p = await launch();
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const nav = (name) => p.getByRole("link", { name, exact: true }).click();
  const title = (value) => p.locator("input[name=title]").fill(value);
  await click("Task");
  await title("Finish the desktop check");
  await click("Add task");
  await click("Cancel");
  await p.getByRole("checkbox").click();
  await p.locator("[aria-checked=true]").waitFor();
  await click("Goal");
  await title("Read");
  await p.locator("[name=target]").fill("20");
  await p.locator("[name=unit]").fill("books");
  await click("Create goal");
  await p.getByText("Read", { exact: true }).waitFor();
  await click("Event");
  await title("Check-in");
  await p.getByLabel("All day").check();
  await click("Create event");
  await p.getByText("Check-in").waitFor();
  if (process.env.SCREENSHOTS) {
    await p.locator(".toast:empty").waitFor({ state: "attached" });
    await p.mouse.move(1, 1);
    await p.screenshot({ path: "artifacts/desktop.png" });
  }
  await nav("Calendar");
  await click("Day");
  await p.getByText("Check-in").waitFor();
  await nav("Settings");
  await p.getByLabel("Appearance").selectOption("Light");
  await p.locator("[data-theme=Light]").waitFor();
  // Electron handles downloads in its main process. Choose a temporary
  // destination in place of the operating system's Save As dialog.
  const file = join(dir, "export.json");
  await app.evaluate(({ session }, file) => {
    session.defaultSession.orbitTestDownload = new Promise((resolve) => {
      session.defaultSession.once("will-download", (_event, item) => {
        item.setSavePath(file);
        item.once("done", (_event, state) => resolve(state));
      });
      setTimeout(() => resolve("timeout"), 10000).unref();
    });
  }, file);
  await click("Export JSON");
  assert.equal(
    await app.evaluate(
      ({ session }) => session.defaultSession.orbitTestDownload,
    ),
    "completed",
  );
  const data = schema.parse(JSON.parse(await readFile(file, "utf8")));
  assert.equal(data.items.length, 3);
  await app.close();
  p = await launch();
  await p.locator("[data-theme=Light] [aria-checked=true]").waitFor();
  await p.getByText("Read", { exact: true }).click();
  await click("Delete");
  await click("Delete permanently");
  await p.getByText("No active goals").waitFor();
  await nav("Settings");
  await p.locator("#backup").setInputFiles(file);
  await click("Replace data");
  await p.getByText("Backup restored").waitFor();
  await nav("Goals");
  await p.getByText("Read", { exact: true }).waitFor();
  await nav("Tasks");
  await click("Completed");
  await p.getByText("Finish the desktop check").waitFor();
  console.log(
    "Packaged desktop passed all five pages, restart persistence, export and restore",
  );
} finally {
  await app?.close();
  await rm(dir, { recursive: true, force: true });
}
