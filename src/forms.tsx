import { useId, useEffect, useRef, useState, type ReactNode } from "react";
import { I } from "./art";
import { version } from "../package.json";
import {
  suggestedTimes,
  itemSchema,
  parseQuick,
  ago,
  day,
  repeats,
  schema,
  type Data,
  type Kind,
  type Item,
  type Task,
} from "./model";
// randomUUID is unavailable on plain HTTP LAN origins.
function newId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  return Array.from(
    bytes,
    (b, i) =>
      ([4, 6, 8, 10].includes(i) ? "-" : "") + b.toString(16).padStart(2, "0"),
  ).join("");
}
export function Modal({
  title,
  close,
  children,
  error,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  error: string;
}) {
  const id = useId();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    d.querySelector<HTMLElement>("input:not([type=checkbox])")?.focus();
    return () => d.close();
  }, []);
  return (
    <dialog
      aria-labelledby={id}
      ref={ref}
      onCancel={(e) => {
        e.stopPropagation();
        e.preventDefault();
        close();
      }}
    >
      <header>
        <h2 id={id}>{title}</h2>
        <button aria-label="Close" onClick={close}>
          <I n="close" />
        </button>
      </header>
      {children}
      {error && <p role="alert">{error}</p>}
    </dialog>
  );
}
export type Inline = {
  slot: string;
  date: string;
  task?: Task;
  category?: string;
};
type Step = Task["steps"][number];
export type Composer = {
  inline: Inline | null;
  open: (i: Inline | null) => void;
  save: (t: Task) => Promise<boolean>;
  remove: (t: Task) => void;
  categories: string[];
  busy: boolean;
  error: string;
  today: string;
};
export function RepeatSelect({ value }: { value?: string }) {
  return (
    <select name="repeat" defaultValue={value ?? ""}>
      {repeats.map((r) => (
        <option key={r} value={r}>
          {r || "No repeat"}
        </option>
      ))}
    </select>
  );
}
// Todoist-style editor that lives in the list instead of a dialog. Adding keeps
// it open for the next task; editing closes it after saving.
export function TaskEditor({
  c,
  task,
  date,
}: {
  c: Composer;
  task?: Task;
  date: string;
}) {
  const id = useId();
  const [title, setTitle] = useState(task?.title ?? ""),
    [round, next] = useState(0),
    [confirm, ask] = useState(false),
    [error, setError] = useState(""),
    [steps, setSteps] = useState<Step[]>(task?.steps ?? []),
    [step, setStep] = useState("");
  const form = useRef<HTMLFormElement>(null);
  function addStep() {
    if (!step.trim()) return;
    setSteps([...steps, { id: newId(), title: step.trim(), done: false }]);
    setStep("");
  }
  const editStep = (i: number, change: Partial<Step>) =>
    setSteps(steps.map((x, j) => (j === i ? { ...x, ...change } : x)));
  // Quick-add syntax only applies to new tasks, so renaming "Monday standup"
  // never moves its date.
  const quick = task ? null : parseQuick(title, c.today);
  const smart = quick && quick.title && quick.found.length ? quick : null;
  useEffect(() => {
    const input = form.current?.querySelector<HTMLInputElement>("[name=title]");
    input?.focus();
    input?.scrollIntoView({ block: "nearest" });
  }, [round]);
  return (
    <>
      <form
        key={round}
        ref={form}
        className="composer"
        aria-label={task ? "Edit task" : "New task"}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.stopPropagation();
            c.open(null);
          }
        }}
        onSubmit={async (e) => {
          e.preventDefault();
          const values = Object.fromEntries(new FormData(e.currentTarget));
          if (smart) {
            values.title = smart.title;
            for (const k of ["date", "priority", "category", "repeat"] as const)
              if (smart[k]) values[k] = smart[k];
            if (smart.repeat && !values.date) values.date = c.today;
          }
          const parsed = itemSchema.safeParse({
            ...values,
            kind: "Task",
            done: task?.done ?? false,
            id: task?.id ?? newId(),
            steps: [
              ...steps.filter((x) => x.title.trim()),
              ...(step.trim()
                ? [{ id: newId(), title: step.trim(), done: false }]
                : []),
            ],
          });
          if (!parsed.success) {
            const issue = parsed.error.issues[0];
            setError(
              issue.path.length
                ? "Check " + issue.path.join(".") + ". " + issue.message
                : issue.message,
            );
            return;
          }
          setError("");
          if (!(await c.save(parsed.data as Task))) return;
          if (task) c.open(null);
          else {
            setTitle("");
            setSteps([]);
            setStep("");
            next(round + 1);
          }
        }}
      >
        <input
          name="title"
          className="title"
          aria-label="Task name"
          placeholder="Task name"
          required
          maxLength={150}
          autoComplete="off"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        {smart && (
          <p className="parsed" aria-live="polite">
            {smart.found.map((f) => (
              <mark key={f}>{f}</mark>
            ))}
          </p>
        )}
        <textarea
          name="notes"
          aria-label="Description"
          placeholder="Description"
          rows={1}
          maxLength={4000}
          defaultValue={task?.notes}
        />
        <fieldset className="steps">
          <legend className="sr">Subtasks</legend>
          {steps.map((x, i) => (
            <div className="step" key={x.id}>
              <input
                type="checkbox"
                aria-label={"Subtask " + (i + 1) + " done"}
                checked={x.done}
                onChange={(e) => editStep(i, { done: e.target.checked })}
              />
              <input
                aria-label={"Subtask " + (i + 1)}
                maxLength={150}
                value={x.title}
                className={x.done ? "done" : ""}
                onChange={(e) => editStep(i, { title: e.target.value })}
              />
              <button
                type="button"
                aria-label={"Remove subtask " + (i + 1)}
                onClick={() => setSteps(steps.filter((_, j) => j !== i))}
              >
                <I n="close" size={14} />
              </button>
            </div>
          ))}
          {steps.length < 50 && (
            <div className="step">
              <I n="plus" size={14} />
              <input
                aria-label="Add subtask"
                placeholder="Add subtask"
                maxLength={150}
                value={step}
                onChange={(e) => setStep(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addStep();
                  }
                }}
              />
            </div>
          )}
        </fieldset>
        <div className="chips">
          <label title="Due date">
            <I n="Calendar" size={15} />
            <span className="sr">Due date</span>
            <input
              type="date"
              name="date"
              min="1000-01-01"
              max="9999-12-31"
              defaultValue={date}
            />
          </label>
          <label title="Priority">
            <I n="flag" size={15} />
            <span className="sr">Priority</span>
            <select name="priority" defaultValue={task?.priority ?? "Medium"}>
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
            </select>
          </label>
          <label title="Repeat">
            <I n="repeat" size={15} />
            <span className="sr">Repeat</span>
            <RepeatSelect value={task?.repeat} />
          </label>
          <label title="Category">
            <span aria-hidden="true">#</span>
            <span className="sr">Category</span>
            <input
              name="category"
              list={id}
              maxLength={48}
              placeholder="Category"
              defaultValue={task?.category ?? c.inline?.category}
            />
          </label>
          <datalist id={id}>
            {c.categories.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </datalist>
        </div>
        {error && <div role="alert">{error}</div>}
        <footer>
          {task && (
            <button
              type="button"
              className="danger"
              aria-label="Delete"
              title="Delete task"
              onClick={() => ask(true)}
            >
              <I n="trash" size={16} />
            </button>
          )}
          <span className="grow" />
          <button type="button" onClick={() => c.open(null)}>
            Cancel
          </button>
          <button className="primary" disabled={!title.trim() || c.busy}>
            {task ? "Save" : "Add task"}
          </button>
        </footer>
      </form>
      {task && confirm && (
        <Modal title="Delete task?" error={c.error} close={() => ask(false)}>
          <p>“{task.title}” will be permanently deleted.</p>
          <footer>
            <button onClick={() => ask(false)}>Cancel</button>
            <button className="destructive" onClick={() => c.remove(task)}>
              Delete permanently
            </button>
          </footer>
        </Modal>
      )}
    </>
  );
}
export type Draft = { kind: Kind; item?: Item; date: string };
export function Editor({
  saveError,
  draft,
  submit,
  remove,
  close,
  categories,
}: {
  saveError: string;
  draft: Draft;
  submit: (i: Item) => void;
  remove: (i: Item) => void;
  close: () => void;
  categories: string[];
}) {
  const { kind, item } = draft;
  const [times] = useState(() => suggestedTimes(draft.date));
  const [confirm, ask] = useState(false);
  const task = item?.kind === "Task" ? item : null,
    goal = item?.kind === "Goal" ? item : null,
    event = item?.kind === "Event" ? item : null;
  const [all, setAll] = useState(event?.start === ""),
    [error, setError] = useState("");
  return (
    <>
      {" "}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const values = Object.fromEntries(new FormData(e.currentTarget));
          const extra =
            kind === "Task"
              ? { done: task?.done ?? false, steps: task?.steps ?? [] }
              : kind === "Goal"
                ? {
                    target: Number(values.target),
                    current: Number(values.current),
                  }
                : all
                  ? { start: "", end: "" }
                  : {};
          const parsed = itemSchema.safeParse({
            ...values,
            ...extra,
            kind,
            id: item?.id ?? newId(),
          });
          if (!parsed.success) {
            const issue = parsed.error.issues[0];
            setError(
              issue.path.length
                ? "Check " + issue.path.join(".") + ". " + issue.message
                : issue.message,
            );
            return;
          }
          submit(parsed.data);
        }}
      >
        <label>
          Title
          <input
            name="title"
            required
            maxLength={150}
            placeholder={
              kind === "Goal"
                ? "What specific outcome do you want?"
                : kind + " title"
            }
            defaultValue={item?.title}
          />
        </label>
        <div className="pair">
          <label>
            {kind === "Goal"
              ? "Deadline"
              : kind === "Task"
                ? "Due date"
                : "Date"}
            <input
              type="date"
              min="1000-01-01"
              max="9999-12-31"
              required={kind !== "Task"}
              name="date"
              defaultValue={draft.date}
            />
          </label>
          {kind === "Task" && (
            <label>
              Priority
              <select name="priority" defaultValue={task?.priority ?? "Medium"}>
                <option>Low</option>
                <option>Medium</option>
                <option>High</option>
              </select>
            </label>
          )}
          {kind === "Task" && (
            <label>
              Repeat
              <RepeatSelect value={task?.repeat} />
            </label>
          )}
          {kind === "Event" && (
            <label className="inline">
              <input
                type="checkbox"
                checked={all}
                onChange={(e) => setAll(e.target.checked)}
              />
              All day
            </label>
          )}
          {kind === "Goal" && (
            <label>
              Unit
              <input
                required
                name="unit"
                maxLength={32}
                defaultValue={goal?.unit}
                placeholder="e.g. books"
              />
            </label>
          )}
        </div>
        {kind === "Event" && (
          <div className="pair" hidden={all}>
            <label>
              Start time
              <input
                type="time"
                name="start"
                disabled={all}
                required
                defaultValue={event?.start || times.start}
              />
            </label>
            <label>
              End time
              <input
                type="time"
                name="end"
                disabled={all}
                required
                defaultValue={event?.end || times.end}
              />
            </label>
          </div>
        )}
        {kind === "Goal" && (
          <div className="pair">
            <label>
              Current progress
              <input
                type="number"
                name="current"
                min="0"
                max="1000000000000"
                step="any"
                required
                defaultValue={goal?.current ?? 0}
              />
            </label>
            <label>
              Target
              <input
                type="number"
                name="target"
                min="0"
                max="1000000000000"
                step="any"
                required
                defaultValue={goal?.target}
              />
            </label>
          </div>
        )}
        <label>
          Category
          <input
            list="categories"
            name="category"
            maxLength={48}
            placeholder="Optional"
            defaultValue={item?.category}
          />
        </label>
        <datalist id="categories">
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </datalist>
        {kind === "Goal" && (
          <details open={!!(goal?.plan || goal?.reason)}>
            <summary>SMART goal guidance</summary>
            <p>
              Set a specific, measurable outcome above and choose a realistic
              deadline.
            </p>
            <label>
              Achievable · How will you do it?
              <textarea
                name="plan"
                maxLength={1000}
                defaultValue={goal?.plan}
              />
            </label>
            <label>
              Relevant · Why does it matter?
              <textarea
                name="reason"
                maxLength={1000}
                defaultValue={goal?.reason}
              />
            </label>
          </details>
        )}
        <label>
          Notes
          <textarea
            name="notes"
            maxLength={4000}
            defaultValue={item?.notes}
            placeholder="Optional"
          />
        </label>
        {error && <div role="alert">{error}</div>}
        <footer>
          {item && (
            <button type="button" className="danger" onClick={() => ask(true)}>
              <I n="trash" size={16} />
              Delete
            </button>
          )}
          <button type="button" onClick={close}>
            Cancel
          </button>
          <button className="primary">
            {item ? "Save changes" : "Create " + kind.toLowerCase()}
          </button>
        </footer>
      </form>
      {item && confirm && (
        <Modal
          title={"Delete " + kind.toLowerCase() + "?"}
          error={saveError}
          close={() => ask(false)}
        >
          <p>“{item.title}” will be permanently deleted.</p>
          <footer>
            <button onClick={() => ask(false)}>Cancel</button>
            <button className="destructive" onClick={() => remove(item)}>
              Delete permanently
            </button>
          </footer>
        </Modal>
      )}
    </>
  );
}
export function exportBackup(data: Data) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  a.download = "orbit-backup-" + day() + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export function Settings({
  data,
  change,
  restore,
  busy,
  today,
  backup,
}: {
  busy: boolean;
  data: Data;
  today: string;
  change: (d: Data) => void;
  restore: (d: Data) => void;
  backup: () => void;
}) {
  const [error, setError] = useState("");
  return (
    <div className="settings">
      <h1>Settings</h1>
      <section>
        <h2>Personalisation</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            change({
              ...data,
              name: String(new FormData(e.currentTarget).get("name")),
            });
          }}
        >
          <label>
            Display name
            <input
              key={data.name}
              maxLength={40}
              name="name"
              defaultValue={data.name}
              placeholder="Your name"
            />
          </label>
          <button className="secondary">Save name</button>
        </form>
        {(["Appearance", "Start of week", "Time format"] as const).map(
          (s, i) => (
            <label className="setting" key={s}>
              {s}
              <select
                disabled={busy}
                value={
                  [
                    data.theme,
                    data.monday ? "Monday" : "Sunday",
                    data.clock24 ? "24-hour" : "12-hour",
                  ][i]
                }
                onChange={(e) => {
                  const v = e.target.value;
                  change({
                    ...data,
                    ...[
                      { theme: v as Data["theme"] },
                      { monday: v === "Monday" },
                      { clock24: v === "24-hour" },
                    ][i],
                  });
                }}
              >
                {[
                  ["Dark", "Light", "System"],
                  ["Monday", "Sunday"],
                  ["12-hour", "24-hour"],
                ][i].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          ),
        )}
      </section>
      <section>
        <h2>Local data</h2>
        <p>
          {location.protocol === "orbit:"
            ? "Your records live in this desktop app only."
            : "Your records live in this browser only."}{" "}
          Export a backup before clearing local data or changing devices.
          Backups include all records and preferences in plain text.
        </p>
        <p className="backed">
          Last backup: <strong>{ago(data.backedUp, today)}</strong>
        </p>
        <div className="tools">
          <button className="secondary" onClick={backup} disabled={busy}>
            Export JSON
          </button>
          <button
            className="secondary"
            onClick={() => document.getElementById("backup")?.click()}
          >
            Import JSON
          </button>
        </div>
        <input
          hidden
          id="backup"
          type="file"
          accept=".json,application/json"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            try {
              const next = schema.parse(JSON.parse(await f.text()));
              setError("");
              restore(next);
            } catch {
              setError("Invalid Orbit backup. Your data is unchanged.");
            }
          }}
        />
        {error && <p role="alert">{error}</p>}
      </section>
      <section>
        <h2>
          Orbit {location.protocol === "orbit:" && "Desktop"}{" "}
          <small>v{version}</small>
        </h2>
        <p>
          An independent personal planner for tasks, goals and events. No
          account, analytics or external services.
        </p>
        <a
          className="source"
          href="https://github.com/arthur-devv/orbit"
          target="_blank"
          rel="noopener noreferrer"
        >
          View Orbit on GitHub <I n="arrow" size={16} />
        </a>
      </section>
    </div>
  );
}
