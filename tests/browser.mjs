import { chromium, firefox } from "playwright";
import { preview } from "vite";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { fresh, schema } from "../src/model.ts";
const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
const url = "http://127.0.0.1:" + server.httpServer.address().port;
const date = "2026-06-16";
function entry(kind, title, category, extra) {
  return {
    kind,
    title,
    category,
    date,
    notes: "",
    id: crypto.randomUUID(),
    ...extra,
  };
}
const sample = {
  ...fresh,
  name: "Alex",
  items: [
    ...[
      "Review the launch checklist",
      "Book a dentist appointment",
      "Plan weekend hike",
      "Send project update",
      "Morning run",
    ].map((title, i) =>
      entry(
        "Task",
        title,
        ["Work", "Personal", "Outdoors", "Work", "Health"][i],
        {
          priority: ["High", "Medium", "Low", "Medium", "Low"][i],
          done: i >= 3,
        },
      ),
    ),
    ...["Design review", "Lunch with Sam", "Yoga class", "Team planning"].map(
      (title, i) =>
        entry("Event", title, "", {
          date: i === 3 ? "2026-06-17" : date,
          start: ["10:00", "12:30", "18:00", "09:00"][i],
          end: ["10:45", "13:30", "19:00", "10:00"][i],
        }),
    ),
    ...[
      "Sketch workshop",
      "Trail walk",
      "Book club",
      "Studio visit",
      "Dinner with friends",
      "Volunteer day",
      "Piano lesson",
      "Community meetup",
    ].map((title, i) =>
      entry("Event", title, "", {
        date: "2026-06-" + ["02", "06", "10", "12", "14", "20", "23", "27"][i],
        start: "",
        end: "",
      }),
    ),
    entry("Goal", "Read 24 books", "Personal", {
      target: 24,
      current: 15,
      unit: "books",
      date: "2026-12-31",
      plan: "",
      reason: "",
    }),
    entry("Goal", "Run 100 km", "Health", {
      target: 100,
      current: 42,
      unit: "km",
      date: "2026-07-31",
      plan: "",
      reason: "",
    }),
  ],
};
async function run(engine) {
  const browser = await engine.launch(
    engine === chromium ? { channel: "chromium" } : {},
  );
  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
      timezoneId: "Europe/London",
      reducedMotion: "reduce",
    });
    const p = await context.newPage();
    p.setDefaultTimeout(10000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.clock.setFixedTime(new Date(date + "T08:00:00Z"));
    const button = (name) => p.getByRole("button", { name, exact: true });
    const click = (name) => button(name).first().click();
    const nav = async (name) => {
      await p.getByRole("link", { name, exact: true }).click();
      await p.locator("a[aria-current]").filter({ hasText: name }).waitFor();
    };
    const field = (n) => p.locator("dialog [name=" + n + "]");
    const fill = (n, v) => field(n).fill(v);
    const text = (t) => p.getByText(t, { exact: true }).first();
    const audit = async (name) => {
      await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
      const failures = await p.evaluate(async () =>
        (
          await window.axe.run(document, {
            runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
          })
        ).violations.map((v) => [
          v.id,
          v.nodes.slice(0, 2).map((n) => [n.target, n.failureSummary]),
        ]),
      );
      if (failures.length) errors.push({ name, failures });
      await fit(name);
    };
    async function fit(name) {
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        name + " overflows",
      );
    }
    const upload = async (data) =>
      p.locator("#backup").setInputFiles({
        name: "backup.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(data)),
      });
    await p.goto(url);
    await text("No tasks here").waitFor();
    await audit("first visit");
    await click("Toggle sidebar");
    await p.locator(".collapsed").waitFor();
    await click("Toggle sidebar");
    await click("personalise your workspace");
    await p.getByLabel("Display name").waitFor();
    await nav("Dashboard");
    for (const name of ["Add task", "Add goal", "Add event", "Goal", "Event"]) {
      await click(name);
      await click("Close");
    }
    await click("New");
    await p
      .locator("dialog")
      .getByRole("button", { name: "Task", exact: true })
      .click();
    await field("title").pressSequentially("Draft for deletion");
    await fill("notes", "Preserve this while editing.");
    await click("Create task");
    await text("Draft for deletion").click();
    await fill("title", "Keep these changes");
    await click("Delete");
    await p
      .locator("dialog dialog")
      .getByRole("button", { name: "Cancel" })
      .click();
    assert.equal(await field("title").inputValue(), "Keep these changes");
    await click("Delete");
    await p.keyboard.press("Escape");
    assert.equal(
      await field("notes").inputValue(),
      "Preserve this while editing.",
    );
    await click("Delete");
    await click("Delete permanently");
    await text("No tasks here").waitFor();
    await click("View all today’s tasks");
    const rows = () => p.locator(".task .grow").allTextContents();
    for (const [title, when, cat, priority] of [
      ["Buy oat milk", "2026-06-15", "Home", "Low"],
      ["Arrange handover", "2026-06-18", "Work", "High"],
      ["Read a chapter", "", "Home", "Medium"],
    ]) {
      await click("New task");
      await fill("title", title);
      await fill("date", when);
      await fill("category", cat);
      await field("priority").selectOption(priority);
      await click("Create task");
      await text(title).waitFor();
    }
    await click("Overdue");
    assert.deepEqual(await rows(), ["Buy oat milk"]);
    await click("Upcoming");
    assert.deepEqual(await rows(), ["Arrange handover"]);
    await click("All");
    for (const [sort, expected] of [
      ["Priority", "Arrange handover"],
      ["Title", "Arrange handover"],
      ["Due date", "Buy oat milk"],
    ]) {
      await p.getByLabel("Sort by").selectOption(sort);
      assert.equal((await rows())[0], expected);
    }
    await p.getByLabel("Filter category").selectOption("Home");
    assert.equal((await rows()).length, 2);
    await p.getByLabel("Search list").fill("OAT");
    assert.deepEqual(await rows(), ["Buy oat milk"]);
    await p.getByLabel("Search list").fill("unknown");
    await click("Clear filters");
    assert.equal((await rows()).length, 3);
    await nav("Dashboard");
    await click("View all active goals");
    await click("Active");
    await nav("Dashboard");
    await click("View all upcoming events");
    await click("Previous");
    await text("May 2026").waitFor();
    await p.getByLabel("Jump to date").fill("2026-06-18");
    await p.getByRole("button", { name: "2026-06-18 · 1 scheduled" }).click();
    await click("+ Task");
    assert.equal(await field("date").inputValue(), "2026-06-18");
    await click("Cancel");
    await click("+ Event");
    await fill("title", "Call the garage");
    await click("Create event");
    await text("Call the garage").waitFor();
    await click("Week");
    await p.locator(".agenda header button").first().click();
    await click("Next");
    await click("Previous");
    await click("Today");
    await click("Month");
    await click("Personalisation");
    for (const [label, value] of [
      ["Start of week", "Sunday"],
      ["Time format", "24-hour"],
      ["Appearance", "System"],
    ]) {
      await p.getByLabel(label).selectOption(value);
      await p.locator("main[aria-busy=false]").waitFor();
      assert.equal(await p.getByLabel(label).inputValue(), value);
    }
    await p.emulateMedia({ colorScheme: "light" });
    await p.reload();
    await p.locator("[data-theme=System]").waitFor();
    assert.equal(
      await p
        .locator(".app")
        .evaluate((el) => getComputedStyle(el).colorScheme),
      "light",
    );
    await nav("Calendar");
    assert.equal(await p.locator(".month small").first().textContent(), "Sun");
    await p.getByRole("button", { name: "2026-06-18 · 2 scheduled" }).click();
    await text("09:00 – 10:00").waitFor();
    await click("Search Orbit");
    await p.getByLabel("Search everything").fill("missing");
    await text("No results").waitFor();
    await click("Close");
    await nav("Settings");
    const chooser = p.waitForEvent("filechooser");
    await click("Import JSON");
    await (
      await chooser
    ).setFiles({
      name: "reset.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(fresh)),
    });
    await click("Replace data");
    await p.locator("[data-theme=Dark]").waitFor();
    await nav("Dashboard");
    await click("Task");
    await fill("title", "Test task");
    await fill("category", "Planning");
    await field("priority").selectOption("High");
    await audit("editor");
    await click("Create task");
    await text("Test task").waitFor();
    await p.reload();
    await text("Test task").click();
    await fill("title", "Updated task");
    await click("Save changes");
    await nav("Tasks");
    await click("Today");
    await p.getByRole("checkbox").click();
    await click("Completed");
    await text("Updated task").waitFor();
    await p.getByRole("checkbox").click();
    await click("All");
    await audit("tasks");
    await p.keyboard.press("Control+k");
    await p
      .getByRole("searchbox", { name: "Search everything" })
      .fill("updated");
    await p.locator("dialog .row").click();
    await p.keyboard.press("Escape");
    await nav("Goals");
    await click("New goal");
    await fill("title", "Walk");
    await fill("unit", "km");
    await fill("target", "50");
    await text("SMART goal guidance").click();
    await fill("plan", "Walk each day");
    await click("Create goal");
    await text("Walk").click();
    await fill("current", "50");
    await click("Save changes");
    await click("Completed");
    await text("100%").waitFor();
    await audit("goals");
    await nav("Calendar");
    await click("New event");
    await fill("title", "Meeting");
    await fill("end", "08:00");
    await click("Create event");
    await text("End time must be after start time.").waitFor();
    await p.getByLabel("All day").check();
    await click("Create event");
    await text("Meeting").waitFor();
    await click("Next");
    await text("July 2026").waitFor();
    await click("Today");
    await click("Week");
    await text("Meeting").click();
    await p.getByLabel("All day").uncheck();
    await fill("start", "14:00");
    await fill("end", "15:00");
    await click("Save changes");
    await click("Day");
    await text("2:00 PM – 3:00 PM").waitFor();
    await text("Updated task").waitFor();
    await nav("Settings");
    await p.getByLabel("Display name").fill("Sky");
    await click("Save name");
    await text("Preferences saved").waitFor();
    await p.getByLabel("Appearance").selectOption("Light");
    await p.locator("[data-theme=Light]").waitFor();
    await audit("settings light");
    const downloading = p.waitForEvent("download");
    await click("Export JSON");
    const backup = schema.parse(
      JSON.parse(await readFile(await (await downloading).path(), "utf8")),
    );
    assert.equal(backup.items.length, 3);
    assert.equal(backup.name, "Sky");
    await upload({ broken: true });
    await p.getByRole("alert").waitFor();
    await upload(sample);
    await click("Cancel");
    await upload(sample);
    await click("Replace data");
    await p.locator("[data-theme=Dark]").waitFor();
    await nav("Dashboard");
    await p.getByRole("heading", { name: "Good morning, Alex." }).waitFor();
    await p.locator(".toast:empty").waitFor({ state: "attached" });
    await audit("dashboard");
    const screenshot = async (name) => {
      await p.mouse.move(1, 1);
      if (process.env.SCREENSHOTS && engine === chromium)
        await p.screenshot({
          path: "docs/" + name + ".png",
          fullPage: name !== "mobile",
        });
    };
    await screenshot("dashboard");
    await nav("Calendar");
    await audit("calendar");
    await screenshot("calendar");
    await p.locator(".more").first().click();
    await text("Lunch with Sam").waitFor();
    await click("Month");
    await nav("Settings");
    await p.getByLabel("Appearance").selectOption("Light");
    await p.locator("[data-theme=Light]").waitFor();
    for (const page of [
      "Dashboard",
      "Goals",
      "Tasks",
      "Settings",
      "Calendar",
    ]) {
      await nav(page);
      await audit(page + " light");
    }
    await nav("Settings");
    await p.getByLabel("Appearance").selectOption("Dark");
    await p.locator("[data-theme=Dark]").waitFor();
    await nav("Calendar");
    await p.locator(".toast:empty").waitFor({ state: "attached" });

    await p.setViewportSize({ width: 390, height: 844 });
    await fit("mobile month");
    await click("Agenda " + date);
    await text("Design review").waitFor();
    await nav("Dashboard");
    await screenshot("mobile");
    await audit("mobile");
    await p.setViewportSize({ width: 320, height: 700 });
    for (const name of [
      "Dashboard",
      "Tasks",
      "Goals",
      "Calendar",
      "Settings",
    ]) {
      await nav(name);
      await fit(name);
    }
    await upload(backup);
    await click("Replace data");
    await nav("Dashboard");
    for (const title of ["Updated task", "Meeting", "Walk"]) {
      await p.keyboard.press("Control+k");
      await p.locator("dialog .row").filter({ hasText: title }).click();
      await fit("mobile edit");
      await click("Delete");
      await click("Delete permanently");
      await p.locator("dialog").first().waitFor({ state: "detached" });
    }
    await p.reload();
    await text("No tasks here").waitFor();
    const other = await p.context().newPage();
    await other.goto(url);
    await other.getByText("No tasks here").waitFor();
    await click("Task");
    await fill("title", "Persist this");
    await click("Create task");
    await text("Persist this").waitFor();
    await other.getByRole("button", { name: "Task", exact: true }).click();
    await other.locator("input[name=title]").fill("Stale");
    await other.getByRole("button", { name: "Create task" }).click();
    await other
      .getByText(/Orbit changed in another tab/)
      .waitFor({ timeout: 4000 });
    await other.reload();
    await other.getByText("Persist this").waitFor();
    const mobile = await browser.newContext({
      viewport: { width: 375, height: 812 },
      hasTouch: true,
      colorScheme: "light",
    });
    const phone = await mobile.newPage();
    phone.setDefaultTimeout(9000);
    phone.on("pageerror", (e) => errors.push(e.message));
    await phone.goto(url);
    const tap = async (name) =>
      phone.getByRole("button", { name, exact: true }).first().tap();
    const phoneNav = async (name) =>
      phone.getByRole("link", { name, exact: true }).tap();
    await tap("Task");
    await phone.locator("[name=title]").fill("Take the train 🚆");
    await phone.locator("[name=category]").fill("Travel");
    await tap("Create task");
    await phone.getByText("Take the train 🚆").waitFor();
    await phone.getByRole("checkbox").tap();
    await phone.locator("[aria-checked=true]").waitFor();
    await phoneNav("Settings");
    await phone.getByLabel("Appearance").selectOption("Light");
    await phone.locator("[data-theme=Light]").waitFor();
    await phoneNav("Goals");
    await tap("New goal");
    await phone.locator("[name=title]").fill("Practice piano");
    await phone.locator("[name=unit]").fill("hours");
    await phone.locator("[name=target]").fill("20");
    await phone.locator("[name=current]").fill("2.5");
    await tap("Create goal");
    await phone.getByText("13%").waitFor();
    await phoneNav("Calendar");
    await tap("New event");
    await phone.locator("[name=title]").fill("Rehearsal");
    await phone.getByLabel("All day").check();
    await tap("Create event");
    await phone.locator("dialog").waitFor({ state: "detached" });
    await tap("Day");
    await phone.getByText("Rehearsal").waitFor();
    await phoneNav("Dashboard");
    await phone.reload();
    await phone.locator("[data-theme=Light] [aria-checked=true]").waitFor();
    await phone.getByText("Practice piano").waitFor();
    await phone.getByText("Rehearsal").waitFor();
    await mobile.close();
    assert.deepEqual(errors, []);
    console.log(
      engine.name(),
      "passed workflows, responsive checks and axe scans",
    );
  } finally {
    await browser.close();
  }
}
try {
  for (const engine of [chromium, firefox]) await run(engine);
} finally {
  await server.close();
}
