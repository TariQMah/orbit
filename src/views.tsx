import { useEffect, useRef, useState } from "react";
import { I, Skyline } from "./art";
import { TaskEditor, type Composer } from "./forms";
import { projectLink } from "./links";
import {
  clock,
  fmt,
  local,
  percent,
  selectTasks,
  groupTasks,
  ago,
  shift,
  weekStart,
  type Data,
  type Task,
  type Goal,
  type Item,
  type Kind,
} from "./model";
export const pages = [
  "Home",
  "Tasks",
  "Goals",
  "Calendar",
  "Settings",
] as const;
export type Page = (typeof pages)[number];
export type Props = {
  data: Data;
  today: string;
  now: Date;
  add: (kind: Kind, date?: string) => void;
  edit: (item: Item) => void;
  toggle: (t: Task) => void;
  go: (page: Page) => void;
  composer: Composer;
  move: (t: Task, date: string) => void;
  remove: (t: Task) => void;
  backup: () => void;
  project: string;
};
export const kinds = {
  Task: "Tasks",
  Goal: "Goals",
  Event: "Calendar",
} as const;
export function Empty({ kind, add }: { kind: Kind; add: Props["add"] }) {
  return (
    <div className="empty">
      <I n={kinds[kind]} size={26} />
      <strong>
        {
          {
            Task: "No tasks here",
            Goal: "No active goals",
            Event: "Your schedule is clear",
          }[kind]
        }
      </strong>
      <button onClick={() => add(kind)}>
        <I n="plus" size={16} />
        Add {kind.toLowerCase()}
      </button>
    </div>
  );
}
// Todoist-style "more" menu on a task row: quick reschedule and delete.
function RowMenu({
  task,
  today,
  move,
  remove,
}: { task: Task } & Pick<Props, "today" | "move" | "remove">) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open)
      box.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
  }, [open]);
  const choices: [string, string][] = [
    ["Today", today],
    ["Tomorrow", shift(today, 1)],
    ["Next week", shift(today, 7 - ((local(today).getDay() + 6) % 7))],
    ["No date", ""],
  ];
  const act = (fn: () => void) => {
    setOpen(false);
    fn();
  };
  return (
    <div
      className="menu"
      ref={box}
      onBlur={(e) => {
        if (!box.current?.contains(e.relatedTarget as Node)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.stopPropagation();
          setOpen(false);
          box.current?.querySelector<HTMLElement>("button")?.focus();
        }
        if (open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
          e.preventDefault();
          const items = [
            ...box.current!.querySelectorAll<HTMLElement>("[role=menuitem]"),
          ];
          const at = items.indexOf(document.activeElement as HTMLElement);
          items[
            (at + (e.key === "ArrowDown" ? 1 : -1) + items.length) %
              items.length
          ]?.focus();
        }
      }}
    >
      <button
        className="more"
        aria-label={"More actions for " + task.title}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <I n="dots" size={16} />
      </button>
      {open && (
        <div role="menu" aria-label={"Actions for " + task.title}>
          {choices
            .filter(([, d]) => d !== task.date)
            .map(([label, d]) => (
              <button
                role="menuitem"
                key={label}
                onClick={() => act(() => move(task, d))}
              >
                <I n={d ? "Calendar" : "close"} size={15} />
                {label}
              </button>
            ))}
          <button
            role="menuitem"
            className="danger"
            onClick={() => act(() => remove(task))}
          >
            <I n="trash" size={15} />
            Delete
          </button>
        </div>
      )}
    </div>
  );
}
function TaskRow({
  task,
  toggle,
  today,
  compact,
  composer,
  move,
  remove,
}: { task: Task; compact?: boolean } & Pick<
  Props,
  "toggle" | "edit" | "today" | "composer" | "move" | "remove"
>) {
  const steps = task.steps.length,
    stepsDone = task.steps.filter((x) => x.done).length;
  if (composer.inline?.task?.id === task.id)
    return <TaskEditor c={composer} task={task} date={task.date} />;
  return (
    <div className={"task " + (task.done ? "done" : "")}>
      <button
        className="tick"
        role="checkbox"
        aria-checked={task.done}
        aria-label={task.title}
        onClick={() => toggle(task)}
      >
        <span>{task.done && <I n="check" size={14} />}</span>
      </button>
      <button
        className="row"
        onClick={() => composer.open({ slot: "edit", date: task.date, task })}
      >
        <span className="grow">{task.title}</span>
        {task.repeat && (
          <span
            className="repeat"
            role="img"
            aria-label={"Repeats " + task.repeat.toLowerCase()}
            title={"Repeats " + task.repeat.toLowerCase()}
          >
            <I n="repeat" size={14} />
          </span>
        )}
        {steps > 0 && (
          <small
            className="progress"
            title={stepsDone + " of " + steps + " subtasks done"}
          >
            <I n="Tasks" size={13} />
            <span className="sr">Subtasks </span>
            {stepsDone}/{steps}
          </small>
        )}
        {task.category && <small className="tag">{task.category}</small>}
        {!compact && task.date && (
          <small className={task.date < today && !task.done ? "danger" : ""}>
            {task.date === today
              ? "Today"
              : fmt(task.date, {
                  month: "short",
                  day: "numeric",
                  ...(task.date.slice(0, 4) !== today.slice(0, 4)
                    ? { year: "numeric" }
                    : {}),
                })}
          </small>
        )}
        <span
          title={task.priority + " priority"}
          role="img"
          aria-label={task.priority + " priority"}
          className={task.priority}
        >
          <I n="flag" size={16} />
        </span>
      </button>
      {!task.done && (
        <RowMenu task={task} today={today} move={move} remove={remove} />
      )}
    </div>
  );
}
// Shows the inline editor for a slot, or an "Add task" row that opens it.
function TaskSlot({
  slot,
  date,
  composer,
  button = true,
}: {
  slot: string;
  date: string;
  composer: Composer;
  button?: boolean;
}) {
  if (composer.inline?.slot === slot && !composer.inline.task)
    return <TaskEditor c={composer} date={composer.inline.date} />;
  return (
    button && (
      <button className="addtask" onClick={() => composer.open({ slot, date })}>
        <I n="plus" size={16} />
        Add task
      </button>
    )
  );
}
function GoalRow({
  goal: g,
  edit,
  compact,
}: {
  goal: Goal;
  edit: Props["edit"];
  compact?: boolean;
}) {
  return (
    <button className="goal" onClick={() => edit(g)}>
      <span className="row">
        <span className="grow">{g.title}</span>
        {!compact && g.category && <small className="tag">{g.category}</small>}
        <b>{percent(g)}%</b>
      </span>
      <span className="track">
        <span style={{ width: percent(g) + "%" }} />
      </span>
      <small className="row">
        <span className="grow">
          {g.current} / {g.target} {g.unit}
        </span>
        Due {fmt(g.date, { month: "short", day: "numeric", year: "numeric" })}
      </small>
    </button>
  );
}
function SectionTitle({
  page,
  title,
  go,
}: {
  page: Page;
  title: string;
  go: Props["go"];
}) {
  return (
    <header>
      <h2>
        <I n={page} />
        {title}
      </h2>
      <button
        aria-label={"View all " + title.toLowerCase()}
        className="subtle"
        onClick={() => go(page)}
      >
        View all <I n="right" size={14} />
      </button>
    </header>
  );
}
export function Dashboard(p: Props) {
  const { data, today, now, go, add, edit, composer, backup } = p;
  // Nudge once there is something worth keeping and no export for a week.
  const stale =
    data.items.length >= 5 &&
    (!data.backedUp || data.backedUp <= shift(today, -7));
  const composing = composer.inline?.slot === "today";
  const h = now.getHours();
  const tasks = data.items
    .filter((i): i is Task => i.kind === "Task" && i.date === today)
    .sort((a, b) => Number(a.done) - Number(b.done));
  const goals = data.items.filter(
    (i): i is Goal => i.kind === "Goal" && i.current < i.target,
  );
  const events = data.items
    .filter(
      (i) =>
        i.kind === "Event" &&
        (i.date > today ||
          (i.date === today &&
            (!i.end || i.end > now.toTimeString().slice(0, 5)))),
    )
    .sort(byTime);
  const done = tasks.filter((t) => t.done).length;
  const progress = tasks.length ? Math.round((100 * done) / tasks.length) : 0;
  return (
    <>
      <div className="hero">
        <Skyline />
        <div>
          <div className="date">
            {fmt(today, {
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </div>
          <h1>
            Good {h < 12 ? "morning" : h < 18 ? "afternoon" : "evening"}
            {data.name ? ", " + data.name : ""}
            <em>.</em>
          </h1>
          <div className="quick">
            {(["Task", "Event", "Goal"] as const).map((k) => (
              <button className="secondary" key={k} onClick={() => add(k)}>
                <I n="plus" size={16} />
                {k}
              </button>
            ))}
          </div>
        </div>
      </div>
      {!data.items.length && !data.name && (
        <div className="welcome">
          <I n="user" />
          <span>
            Start with a task or{" "}
            <button onClick={() => go("Settings")}>
              personalise your workspace
            </button>
            . Your data stays on this device.
          </span>
        </div>
      )}
      {stale && (
        <div className="welcome">
          <I n="clock" />
          <span>
            Your last backup was {ago(data.backedUp, today)}. Orbit keeps your
            data on this device only.{" "}
            <button onClick={backup}>Export a backup now</button>
          </span>
        </div>
      )}
      <div className="board">
        <section>
          <SectionTitle title="Today’s tasks" page="Tasks" go={go} />
          {tasks.slice(0, 5).map((task) => (
            <TaskRow {...p} key={task.id} task={task} compact />
          ))}
          {!tasks.length && !composing ? (
            <Empty kind="Task" add={add} />
          ) : (
            <TaskSlot slot="today" date={today} composer={composer} />
          )}
        </section>
        <section>
          <SectionTitle title="Upcoming events" page="Calendar" go={go} />
          {events.slice(0, 4).map(
            (i) =>
              i.kind === "Event" && (
                <button key={i.id} className="event" onClick={() => edit(i)}>
                  <span className="stamp">
                    {fmt(i.date, { month: "short" })}
                    <strong>{+i.date.slice(-2)}</strong>
                  </span>
                  <span className="grow">
                    {i.title}
                    <small>
                      {i.date === today
                        ? "Today"
                        : i.date === shift(today, 1)
                          ? "Tomorrow"
                          : fmt(i.date, { weekday: "long" })}{" "}
                      · {clock(i.start, data.clock24)}
                      {i.end && " – " + clock(i.end, data.clock24)}
                    </small>
                  </span>
                </button>
              ),
          )}
          {!events.length && <Empty kind="Event" add={add} />}
        </section>
        <section>
          <SectionTitle title="Active goals" page="Goals" go={go} />
          {goals.slice(0, 3).map((goal) => (
            <GoalRow key={goal.id} goal={goal} edit={edit} compact />
          ))}
          {!goals.length && <Empty kind="Goal" add={add} />}
        </section>
        <section>
          <header>
            <h2>
              <I n="chart" />
              Productivity
            </h2>
            <small>Today</small>
          </header>
          <div className="summary">
            <div
              className="ring"
              style={{
                background:
                  "conic-gradient(var(--accent) " +
                  progress +
                  "%, var(--line) 0)",
              }}
            >
              <strong>{tasks.length ? progress + "%" : "—"}</strong>
            </div>
            <div>
              {tasks.length ? (
                <>
                  <strong>
                    {done} of {tasks.length} tasks
                  </strong>
                  <p>Completed</p>
                  <small>
                    {done === tasks.length
                      ? "All done for today"
                      : tasks.length - done + " left for today"}
                  </small>
                </>
              ) : (
                <>
                  <strong>No tasks due today</strong>
                  <p>Complete a task due today to track your progress.</p>
                </>
              )}
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
export function Tabs({
  choices,
  active,
  set,
}: {
  choices: string[];
  active: string;
  set: (s: string) => void;
}) {
  return (
    <div className="tabs">
      {choices.map((v) => (
        <button key={v} aria-pressed={active === v} onClick={() => set(v)}>
          {v}
        </button>
      ))}
    </div>
  );
}
export function Lists(p: Props & { kind: "Goal" | "Task" }) {
  const { kind, data, add, today, edit, composer, project } = p;
  const task = kind === "Task";
  const composing = task && composer.inline?.slot === "list";
  const [filter, set] = useState(task ? "All" : "Active"),
    [query, search] = useState(""),
    [sort, order] = useState("Due date"),
    [goalCat, setGoalCat] = useState("");
  // On Tasks the category is the project in the address (#tasks/Work), so
  // the sidebar, back button and links all agree.
  const cat = task ? project : goalCat;
  const category = (v: string) =>
    task ? (location.hash = projectLink(v)) : setGoalCat(v);
  const items = data.items.filter((i) => i.kind === kind);
  const cats = Array.from(
    new Set(items.map((i) => i.category).filter(Boolean)),
  );
  const results = task
    ? selectTasks(
        items.filter((i) => i.kind === "Task"),
        today,
        filter,
        query,
        cat,
        sort,
      )
    : items.filter(
        (i): i is Goal =>
          i.kind === "Goal" &&
          (filter === "Active"
            ? i.current < i.target
            : i.current >= i.target) &&
          (!cat || cat === i.category) &&
          i.title.toLowerCase().includes(query.toLowerCase()),
      );
  return (
    <>
      <header>
        <h1>{task && project ? project : kinds[kind]}</h1>
        <button className="primary" onClick={() => add(kind)}>
          <I n="plus" />
          New {kind.toLowerCase()}
        </button>
      </header>
      <Tabs
        active={filter}
        set={set}
        choices={
          task
            ? ["All", "Today", "Upcoming", "Overdue", "Completed"]
            : ["Active", "Completed"]
        }
      />
      <div className="tools">
        <input
          type="search"
          aria-label="Search list"
          placeholder={"Search " + kinds[kind].toLowerCase() + "…"}
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <select
          aria-label="Filter category"
          value={cat}
          onChange={(e) => category(e.target.value)}
        >
          <option value="">All categories</option>
          {cat && !cats.includes(cat) && <option>{cat}</option>}
          {cats.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        {task && (
          <select
            aria-label="Sort by"
            value={sort}
            onChange={(e) => order(e.target.value)}
          >
            {["Due date", "Priority", "Title"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        )}
      </div>
      <section>
        {task && sort === "Due date" && filter !== "Completed"
          ? groupTasks(results as Task[], today).map((g) => (
              <div
                className="group"
                key={g.key}
                role="group"
                aria-labelledby={"group-" + g.key}
              >
                <h2
                  id={"group-" + g.key}
                  className={g.key === "overdue" ? "danger" : ""}
                >
                  {g.label}
                  <small>{g.tasks.length}</small>
                </h2>
                {g.tasks.map((t) => (
                  <TaskRow key={t.id} task={t} {...p} />
                ))}
              </div>
            ))
          : results.map((i) =>
              i.kind === "Task" ? (
                <TaskRow key={i.id} task={i} {...p} />
              ) : (
                <GoalRow key={i.id} goal={i} edit={edit} />
              ),
            )}
        {task && (results.length > 0 || composing) && (
          <TaskSlot
            slot="list"
            date={filter === "Upcoming" ? shift(today, 1) : today}
            composer={composer}
          />
        )}
        {!results.length &&
          !composing &&
          (cat || query || filter !== (task ? "All" : "Active") ? (
            <div className="empty">
              No matching {kinds[kind].toLowerCase()}.
              <button
                onClick={() => {
                  search("");
                  category("");
                  set(task ? "All" : "Active");
                }}
              >
                Clear filters
              </button>
            </div>
          ) : (
            <Empty kind={kind} add={add} />
          ))}
      </section>
    </>
  );
}
function byTime(a: Item, b: Item) {
  const key = (v: Item) => v.date + (v.kind === "Event" ? v.start : "");
  return key(a).localeCompare(key(b));
}
export function Calendar({
  today,
  data,
  edit,
  add,
  toggle,
  composer,
  move: moveTask,
  remove,
}: Props) {
  const [view, set] = useState("Month"),
    [date, pick] = useState(today);
  const month = view === "Month",
    week = view === "Week";
  const start = month
    ? weekStart(date.slice(0, 8) + "01", data.monday)
    : week
      ? weekStart(date, data.monday)
      : date;
  const dates = Array.from({ length: month ? 42 : week ? 7 : 1 }, (_, i) =>
    shift(start, i),
  );
  if (month && dates[35].slice(0, 7) !== date.slice(0, 7)) dates.splice(35);
  const range = new Set(dates);
  const scheduled = data.items
    .filter((i) => i.kind !== "Goal" && range.has(i.date))
    .sort(byTime);
  const groups = Map.groupBy(scheduled, (i) => i.date);
  function move(n: number) {
    const next = shift(date, week ? 7 * n : n, month);
    if (next >= "1000-01-01" && next.length === 10) pick(next);
  }
  function open(s: string) {
    if (s.length === 10 && s >= "1000-01-01") {
      pick(s);
      set("Day");
    }
  }
  return (
    <>
      <header>
        <h1>Calendar</h1>
        <button className="primary" onClick={() => add("Event", date)}>
          <I n="plus" />
          New event
        </button>
      </header>
      <div className="calbar">
        <div className="tools">
          <button className="secondary" onClick={() => pick(today)}>
            Today
          </button>
          <button aria-label="Previous" onClick={() => move(-1)}>
            <I n="left" />
          </button>
          <button aria-label="Next" onClick={() => move(1)}>
            <I n="right" />
          </button>
          <h2 aria-live="polite">
            {week
              ? fmt(start) +
                " – " +
                fmt(shift(start, 6), {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })
              : fmt(date, {
                  year: "numeric",
                  month: "long",
                  ...(!month && !week ? { day: "numeric" } : {}),
                })}
          </h2>
        </div>
        <Tabs choices={["Month", "Week", "Day"]} active={view} set={set} />
        <input
          type="date"
          min="1000-01-01"
          max="9999-12-31"
          aria-label="Jump to date"
          value={date}
          onChange={(e) => {
            if (e.target.validity.valid && e.target.value) pick(e.target.value);
          }}
        />
      </div>
      {month ? (
        <div className="month">
          {dates.slice(0, 7).map((d) => (
            <small key={d}>{fmt(d, { weekday: "short" })}</small>
          ))}
          {dates.map((d) => {
            const list = groups.get(d) ?? [];
            const hasEvent = list.some((i) => i.kind === "Event");
            const visible =
              list.length > 3 &&
              hasEvent &&
              list.slice(0, 3).every((i) => i.kind === "Task")
                ? [...list.slice(0, 2), list.find((i) => i.kind === "Event")!]
                : list.slice(0, 3);
            if (d.length !== 10 || d < "1000-01-01") return <div key={d} />;
            return (
              <div
                key={d}
                className={d.slice(0, 7) !== date.slice(0, 7) ? "outside" : ""}
              >
                <button
                  aria-current={d === today ? "date" : undefined}
                  className={"day " + (d === today ? "current" : "")}
                  aria-label={d + " · " + list.length + " scheduled"}
                  onClick={() => open(d)}
                >
                  {local(d).getDate()}
                </button>
                {visible.map((i) => (
                  <button
                    className={"chip " + i.kind}
                    key={i.id}
                    onClick={() => edit(i)}
                  >
                    <span title={i.title}>
                      {i.kind === "Event" && i.start
                        ? clock(i.start, data.clock24) + " "
                        : i.kind === "Task" && i.done
                          ? "✓ "
                          : ""}
                      {i.title}
                    </span>
                  </button>
                ))}
                {!!list.length && (
                  <button
                    className="dots"
                    aria-label={"Agenda " + d}
                    onClick={() => open(d)}
                  >
                    • {list.length}
                  </button>
                )}
                {list.length > 3 && (
                  <button className="more" onClick={() => open(d)}>
                    +{list.length - 3} more
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        dates
          .filter((d) => d.length === 10 && d >= "1000-01-01")
          .map((d) => (
            <section key={d} className="agenda">
              <header>
                {week ? (
                  <button onClick={() => open(d)}>
                    {fmt(d, {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                    })}
                    {d === today && " · Today"}
                  </button>
                ) : (
                  <strong>
                    {d === today ? "Today" : fmt(d, { weekday: "long" })}
                  </strong>
                )}
                <div className="tools">
                  <button
                    onClick={() =>
                      composer.open({ slot: "agenda:" + d, date: d })
                    }
                  >
                    + Task
                  </button>
                  <button onClick={() => add("Event", d)}>+ Event</button>
                </div>
              </header>
              {groups.get(d)?.map((i) =>
                i.kind === "Task" ? (
                  <TaskRow
                    task={i}
                    today={today}
                    edit={edit}
                    toggle={toggle}
                    composer={composer}
                    move={moveTask}
                    remove={remove}
                    key={i.id}
                  />
                ) : (
                  i.kind === "Event" && (
                    <button className="row" key={i.id} onClick={() => edit(i)}>
                      <small>
                        {clock(i.start, data.clock24)}
                        {i.start && " – " + clock(i.end, data.clock24)}
                      </small>
                      <span className="grow">{i.title}</span>
                    </button>
                  )
                ),
              ) ??
                (composer.inline?.slot !== "agenda:" + d && (
                  <p>Nothing scheduled</p>
                ))}
              <TaskSlot
                slot={"agenda:" + d}
                date={d}
                composer={composer}
                button={false}
              />
            </section>
          ))
      )}
    </>
  );
}
