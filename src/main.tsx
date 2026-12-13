import { createRoot } from "react-dom/client";
import { useState, useEffect, useRef } from "react";
import {
  day,
  fmt,
  load,
  nextDate,
  save,
  type Item,
  type Data,
  type Kind,
  type Task,
  type RecordState,
} from "./model";
import { Dashboard, Calendar, Lists, kinds, pages, type Page } from "./views";
import {
  Editor,
  Modal,
  Settings,
  type Composer,
  type Draft,
  type Inline,
} from "./forms";
import { I } from "./art";
import logo from "../assets/icon.svg";
import "./style.css";

type Overlay = { draft: Draft } | { restore: Data } | "Search" | "New";
function locationPage() {
  return (
    pages.find((p) => p.toLowerCase() === location.hash.slice(1)) ?? "Home"
  );
}
function App({ initial }: { initial: RecordState }) {
  const [state, setState] = useState(initial),
    [page, setPage] = useState(locationPage),
    [collapsed, collapse] = useState(false),
    [now, time] = useState(new Date()),
    [overlay, show] = useState<Overlay | null>(null),
    [error, fail] = useState(""),
    [notice, notify] = useState(""),
    [undo, setUndo] = useState<Data | null>(null),
    [query, search] = useState(""),
    [inline, setInline] = useState<Inline | null>(null);
  const lock = useRef(false),
    latest = useRef({ add: (_: Kind) => {}, revert: () => {} }),
    pending = useRef<Inline | null>(null),
    [busy, setBusy] = useState(false);
  const today = day(now),
    { data } = state;
  function modal(o: Overlay | null) {
    if (lock.current) return;
    fail("");
    search("");
    show(o);
  }
  function close() {
    modal(null);
  }
  function go(p: Page) {
    location.hash = p.toLowerCase();
  }
  function add(kind: Kind, date = today) {
    if (kind !== "Task") return modal({ draft: { kind, date } });
    // Tasks are created inline in the current page's list, like Todoist.
    modal(null);
    if (page === "Home" || page === "Tasks")
      setInline({ slot: page === "Tasks" ? "list" : "today", date });
    else {
      pending.current = { slot: "list", date };
      go("Tasks");
    }
  }
  function edit(item: Item) {
    modal({ draft: { kind: item.kind, item, date: item.date } });
  }
  useEffect(() => {
    function refresh() {
      const next = new Date();
      time((prev) =>
        Math.floor(prev.getTime() / 60000) ===
        Math.floor(next.getTime() / 60000)
          ? prev
          : next,
      );
    }
    document.addEventListener("visibilitychange", refresh);
    const timer = setInterval(refresh, 5000);
    function route() {
      setPage(locationPage());
      window.scrollTo(0, 0);
      close();
      setInline(pending.current);
      pending.current = null;
    }
    function keys(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!document.querySelector("dialog")) modal("Search");
      }
      // Q adds a task, as in Todoist, unless the user is typing somewhere.
      const target = e.target as HTMLElement;
      const typing = !!target.closest(
        "input, textarea, select, [contenteditable]",
      );
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === "z" &&
        !e.shiftKey &&
        !typing
      ) {
        e.preventDefault();
        latest.current.revert();
      }
      if (
        e.key.toLowerCase() === "q" &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !typing &&
        !document.querySelector("dialog")
      ) {
        e.preventDefault();
        latest.current.add("Task");
      }
    }
    window.addEventListener("hashchange", route);
    window.addEventListener("keydown", keys);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("hashchange", route);
      window.removeEventListener("keydown", keys);
    };
  }, []);
  useEffect(() => {
    document.title = page + " · Orbit";
    document
      .querySelector<HTMLElement>("article")
      ?.focus({ preventScroll: true });
  }, [page]);
  useEffect(() => {
    if (notice) {
      const id = setTimeout(
        () => {
          notify("");
          setUndo(null);
        },
        undo ? 6000 : 2500,
      );
      return () => clearTimeout(id);
    }
  }, [notice, undo]);
  // Pass undoable for quick actions (completing, deleting) so the toast offers
  // to put the previous data back.
  async function change(
    next: Data,
    message = "Preferences saved",
    undoable = false,
  ) {
    if (lock.current) return false;
    lock.current = true;
    setBusy(true);
    try {
      setState(await save(next, state.revision));
      fail("");
      show(null);
      notify(message);
      setUndo(undoable ? data : null);
      return true;
    } catch (e) {
      fail(
        e instanceof Error && e.message.startsWith("Orbit changed")
          ? e.message
          : "Could not save. Check local storage and try again.",
      );
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function submit(i: Item) {
    const exists = data.items.some((x) => x.id === i.id);
    return change(
      {
        ...data,
        items: exists
          ? data.items.map((x) => (x.id === i.id ? i : x))
          : [i, ...data.items],
      },
      i.kind + (exists ? " updated" : " created"),
    );
  }
  const categories = [
    ...new Set(data.items.map((i) => i.category).filter(Boolean)),
  ];
  function remove(item: Item) {
    return change(
      { ...data, items: data.items.filter((i) => i.id !== item.id) },
      item.kind + " deleted",
      true,
    );
  }
  const composer: Composer = {
    inline,
    open: (i) => {
      fail("");
      setInline(i);
    },
    save: submit,
    remove: async (t) => {
      if (await remove(t)) setInline(null);
    },
    categories,
    busy,
    error,
    today,
  };
  function revert() {
    if (undo) change(undo, "Undone");
  }
  latest.current = { add, revert };
  // Completing a recurring task schedules its next occurrence instead.
  function toggle(t: Task) {
    const next =
      !t.done && t.repeat
        ? { ...t, date: nextDate(t.date, t.repeat, today) }
        : { ...t, done: !t.done };
    change(
      { ...data, items: data.items.map((x) => (x.id === t.id ? next : x)) },
      next.done
        ? "Task completed"
        : t.done
          ? "Task reopened"
          : "Next due " +
            fmt(next.date, {
              weekday: "short",
              month: "short",
              day: "numeric",
            }),
      true,
    );
  }
  const due = data.items.filter(
    (i) => i.kind === "Task" && !i.done && !!i.date && i.date <= today,
  ).length;
  const props = {
    composer,
    data,
    today,
    now,
    go,
    add,
    edit,
    toggle,
  };
  const results =
    overlay !== "Search"
      ? []
      : data.items.filter((i) =>
          [i.title, i.notes, i.category]
            .join(" ")
            .toLowerCase()
            .includes(query.toLowerCase()),
        );
  return (
    <div
      className={"app " + (collapsed ? "collapsed" : "")}
      data-theme={data.theme}
    >
      <aside>
        <div className="brand">
          <img src={logo} alt="" />
          <span>Orbit</span>
        </div>
        <nav>
          {pages.map((p) => (
            <a
              key={p}
              aria-label={p}
              title={p}
              href={"#" + p.toLowerCase()}
              aria-current={p === page ? "page" : undefined}
            >
              <I n={p} />
              <span>{p}</span>
              {p === "Tasks" && due > 0 && (
                <i className="count" title={due + " due today or overdue"}>
                  {due}
                </i>
              )}
            </a>
          ))}
        </nav>
        <button
          className="profile"
          aria-label="Personalisation"
          onClick={() => go("Settings")}
        >
          <b>
            {data.name ? (
              Array.from(data.name)[0].toUpperCase()
            ) : (
              <I n="user" />
            )}
          </b>
          <span>{data.name || "My workspace"}</span>
        </button>
      </aside>
      <main aria-busy={busy}>
        <div className="top">
          <button
            className="collapse"
            aria-label="Toggle sidebar"
            aria-expanded={!collapsed}
            onClick={() => collapse(!collapsed)}
          >
            <I n="panel" />
          </button>
          <img src={logo} alt="Orbit" />
          <strong>{page}</strong>
          <button
            className="search"
            aria-label="Search Orbit"
            onClick={() => modal("Search")}
          >
            <I n="search" />
            <span>Search</span>
            <kbd>Ctrl K</kbd>
          </button>
          <button className="primary" onClick={() => modal("New")}>
            <I n="plus" size={17} />
            New
            <I n="down" size={14} />
          </button>
        </div>
        {error && !overlay && (
          <div className="error" role="alert">
            {error} <button onClick={() => location.reload()}>Reload</button>
          </div>
        )}
        <article tabIndex={-1} key={page}>
          {page === "Home" ? (
            <Dashboard {...props} />
          ) : page === "Calendar" ? (
            <Calendar {...props} />
          ) : page === "Settings" ? (
            <Settings
              busy={busy}
              data={data}
              change={change}
              restore={(restore) => modal({ restore })}
            />
          ) : (
            <Lists {...props} kind={page === "Tasks" ? "Task" : "Goal"} />
          )}
        </article>
      </main>
      <div role="status" className={"toast" + (notice ? " shown" : "")}>
        {notice}
        {notice && undo && (
          <button onClick={revert}>
            Undo <kbd>Ctrl Z</kbd>
          </button>
        )}
      </div>
      {overlay && (
        <Modal
          key={typeof overlay === "string" ? overlay : Object.keys(overlay)[0]}
          error={error}
          close={close}
          title={
            typeof overlay === "string"
              ? overlay === "New"
                ? "Create new"
                : "Search Orbit"
              : "draft" in overlay
                ? (overlay.draft.item ? "Edit " : "New ") +
                  overlay.draft.kind.toLowerCase()
                : "Replace local data?"
          }
        >
          {overlay === "New" ? (
            (Object.keys(kinds) as Kind[]).map((k) => (
              <button key={k} className="row" onClick={() => add(k)}>
                <I n={kinds[k]} />
                {k}
              </button>
            ))
          ) : overlay === "Search" ? (
            <>
              <input
                type="search"
                aria-label="Search everything"
                placeholder="Find tasks, goals and events…"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              {results.map((i) => (
                <button key={i.id} className="row" onClick={() => edit(i)}>
                  <I n={kinds[i.kind]} />
                  <span className="grow">{i.title}</span>
                  <small>
                    {i.kind} {i.date}
                  </small>
                </button>
              ))}
              {!results.length && <p>No results</p>}
            </>
          ) : "draft" in overlay ? (
            <Editor
              draft={overlay.draft}
              submit={submit}
              close={close}
              saveError={error}
              remove={remove}
              categories={categories}
            />
          ) : (
            <>
              <p>
                This replaces {data.items.length} records and your preferences
                with {overlay.restore.items.length} records and preferences from
                the backup. This cannot be undone.
              </p>
              <footer>
                <button onClick={close}>Cancel</button>
                <button
                  className="primary"
                  onClick={() => change(overlay.restore, "Backup restored")}
                >
                  Replace data
                </button>
              </footer>
            </>
          )}
        </Modal>
      )}
    </div>
  );
}
const root = createRoot(document.getElementById("root")!);
load()
  .then((initial) => root.render(<App initial={initial} />))
  .catch(() =>
    root.render(
      <main className="app fallback" role="alert">
        <h1>Orbit couldn’t open your data</h1>Check that local storage is
        allowed and that you’re using a compatible version.{" "}
        <button onClick={() => location.reload()}>Retry</button>
      </main>,
    ),
  );
