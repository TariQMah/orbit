import { z } from "zod";
import { openDB } from "idb";
const date = z.iso.date().refine((v) => v >= "1000-01-01");
const time = z.iso.time({ precision: -1 });
const base = {
  id: z.uuid(),
  title: z.string().trim().min(1).max(150),
  category: z.string().trim().max(48),
  notes: z.string().max(4000),
};
const amount = z.number().min(0).max(1e12);
export const itemSchema = z
  .discriminatedUnion("kind", [
    z.strictObject({
      ...base,
      kind: z.literal("Task"),
      date: date.or(z.literal("")),
      priority: z.enum(["Low", "Medium", "High"]),
      done: z.boolean(),
    }),
    z.strictObject({
      ...base,
      kind: z.literal("Goal"),
      date,
      target: amount.positive(),
      current: amount,
      unit: z.string().trim().min(1).max(32),
      plan: z.string().max(1000),
      reason: z.string().max(1000),
    }),
    z.strictObject({
      ...base,
      kind: z.literal("Event"),
      date,
      start: time.or(z.literal("")),
      end: time.or(z.literal("")),
    }),
  ])
  .refine(
    (v) =>
      v.kind !== "Event" ||
      (!v.start && !v.end) ||
      (!!v.start && v.start < v.end),
    "End time must be after start time.",
  );
export const schema = z
  .strictObject({
    version: z.literal(1),
    name: z.string().trim().max(40),
    theme: z.enum(["Dark", "Light", "System"]),
    monday: z.boolean(),
    clock24: z.boolean(),
    items: z.array(itemSchema),
  })
  .refine(
    (d) => new Set(d.items.map((i) => i.id)).size === d.items.length,
    "Duplicate IDs",
  );
export type Data = z.infer<typeof schema>;
export type Item = z.infer<typeof itemSchema>;
export type Kind = Item["kind"];
export type Task = Extract<Item, { kind: "Task" }>;
export type Goal = Extract<Item, { kind: "Goal" }>;
export const fresh: Data = {
  version: 1,
  name: "",
  theme: "Dark",
  monday: true,
  clock24: false,
  items: [],
};
export function day(d = new Date()) {
  return [
    String(d.getFullYear()).padStart(4, "0"),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export const local = (s: string) => new Date(s + "T12:00:00");
export function shift(s: string, n: number, months = false) {
  const d = local(s);
  if (months) {
    const num = d.getDate();
    d.setDate(1);
    d.setMonth(d.getMonth() + n);
    d.setDate(
      Math.min(num, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()),
    );
  } else d.setDate(d.getDate() + n);
  return day(d);
}
export function weekStart(s: string, monday: boolean) {
  return shift(s, -((local(s).getDay() + 7 - Number(monday)) % 7));
}
export const fmt = (
  s: string,
  opt: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" },
) => local(s).toLocaleDateString("en-US", opt);
export function suggestedTimes(date: string, now = new Date()) {
  const minutes = now.getHours() * 60 + now.getMinutes();
  const start =
    date === day(now)
      ? Math.min(1438, Math.max(540, Math.ceil(minutes / 30) * 30))
      : 540;
  const format = (m: number) =>
    String(Math.floor(m / 60)).padStart(2, "0") +
    ":" +
    String(m % 60).padStart(2, "0");
  return { start: format(start), end: format(Math.min(start + 60, 1439)) };
}
export function clock(s: string, h24: boolean) {
  if (!s) return "All day";
  const [h, m] = s.split(":");
  return h24 ? s : (+h % 12 || 12) + ":" + m + (+h >= 12 ? " PM" : " AM");
}
export const percent = (g: Goal) =>
  Math.min(
    g.current >= g.target ? 100 : 99,
    Math.round((g.current / g.target) * 100),
  );
export const priorities = { High: 3, Medium: 2, Low: 1 };
export function selectTasks(
  tasks: Task[],
  today: string,
  filter: string,
  query: string,
  cat: string,
  sort: string,
) {
  return tasks
    .filter(
      (t) =>
        (!cat || t.category === cat) &&
        [t.title, t.notes, t.category]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase()) &&
        (filter === "Completed"
          ? t.done
          : !t.done &&
            (filter === "All" ||
              (filter === "Today"
                ? t.date === today
                : filter === "Upcoming"
                  ? t.date > today
                  : !!t.date && t.date < today))),
    )
    .sort((a, b) =>
      sort === "Priority"
        ? priorities[b.priority] - priorities[a.priority]
        : sort === "Title"
          ? a.title.localeCompare(b.title)
          : (a.date || "z").localeCompare(b.date || "z"),
    );
}
export type RecordState = { revision: number; data: Data };
const connect = () =>
  openDB("orbit", 1, {
    upgrade(db) {
      db.createObjectStore("workspace");
    },
  });
let connection: ReturnType<typeof connect>;
export async function load(): Promise<RecordState> {
  const db = await (connection = connect());
  const rec = await db.get("workspace", 1);
  return rec
    ? { revision: rec.revision, data: schema.parse(rec.data) }
    : { revision: 0, data: fresh };
}
export async function save(data: Data, revision: number) {
  const next = { revision: revision + 1, data: schema.parse(data) };
  const tx = (await connection).transaction("workspace", "readwrite");
  if (((await tx.store.get(1))?.revision ?? 0) !== revision)
    throw Error("Orbit changed in another tab. Reload before editing.");
  await tx.store.put(next, 1);
  await tx.done;
  return next;
}
