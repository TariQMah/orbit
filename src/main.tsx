import { createRoot } from "react-dom/client";
import { useState, useEffect, useRef } from "react";
import {
  day,
  load,
  save,
  type Item,
  type Data,
  type Kind,
  type Task,
  type RecordState,
} from "./model";
import { Dashboard, Calendar, Lists, kinds, pages, type Page } from "./views";
import { Editor, Modal, Settings, type Draft } from "./forms";
import { I } from "./art";
import logo from "../assets/icon.svg";
import "./style.css";

type Overlay = { draft: Draft } | { restore: Data } | "Search" | "New";
function locationPage() {
  return (
    pages.find((p) => p.toLowerCase() === location.hash.slice(1)) ?? "Dashboard"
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
    [query, search] = useState("");
  const lock = useRef(false),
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
    modal({ draft: { kind, date } });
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
    }
    function keys(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!document.querySelector("dialog")) modal("Search");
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
      const id = setTimeout(() => notify(""), 2500);
      return () => clearTimeout(id);
    }
  }, [notice]);
  async function change(next: Data, message = "Preferences saved") {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      setState(await save(next, state.revision));
      fail("");
      show(null);
      notify(message);
    } catch (e) {
      fail(
        e instanceof Error && e.message.startsWith("Orbit changed")
          ? e.message
          : "Could not save. Check browser storage and try again.",
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function submit(i: Item) {
    const exists = data.items.some((x) => x.id === i.id);
    change(
      {
        ...data,
        items: exists
          ? data.items.map((x) => (x.id === i.id ? i : x))
          : [i, ...data.items],
      },
      i.kind + (exists ? " updated" : " created"),
    );
  }
  const props = {
    data,
    today,
    now,
    go,
    add,
    edit,
    toggle: (t: Task) => submit({ ...t, done: !t.done }),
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
          {page === "Dashboard" ? (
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
      <div role="status" className="toast">
        {notice}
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
              remove={(remove) =>
                change(
                  {
                    ...data,
                    items: data.items.filter((i) => i.id !== remove.id),
                  },
                  remove.kind + " deleted",
                )
              }
              categories={[
                ...new Set(data.items.map((i) => i.category).filter(Boolean)),
              ]}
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
        <h1>Orbit couldn’t open your data</h1>Check that site storage is allowed
        and that you’re using a compatible version.{" "}
        <button onClick={() => location.reload()}>Retry</button>
      </main>,
    ),
  );
