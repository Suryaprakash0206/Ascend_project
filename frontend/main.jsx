import React, { useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  useQuery,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import {
  LayoutDashboard,
  CalendarDays,
  BookOpen,
  BriefcaseBusiness,
  Mic,
  ChartNoAxesColumn,
  Settings2,
  Bell,
  Plus,
  Clock3,
  Check,
  ArrowUpRight,
  ChevronRight,
  Flame,
  Send,
  MoreHorizontal,
  Play,
  Pause,
  RotateCcw,
  Menu,
  X,
  ListChecks,
  Snowflake,
  Leaf,
  ArrowRight,
  CalendarCheck2,
  ClipboardList,
  CodeXml,
  Layers,
  Database,
  MessagesSquare,
  Server,
  Brain,
  Monitor,
  Lightbulb,
  NotebookPen,
  ChevronDown,
} from "lucide-react";
import { api, shift, fmt, time, dates, colors, categories } from "./api";
import { Modal, Login } from "./forms";
import { Calendar, Learning, Drives, Mocks, Analytics } from "./pages";
import "./style.css";
import { Valley } from "./Valley";

const pages = [
  "Today",
  "Calendar",
  "Learning Log",
  "Drives",
  "Mock Interviews",
  "Analytics",
];
const icons = [
  LayoutDashboard,
  CalendarDays,
  BookOpen,
  BriefcaseBusiness,
  Mic,
  ChartNoAxesColumn,
];
const types = [
  CodeXml,
  Layers,
  Database,
  MessagesSquare,
  Server,
  Brain,
  Monitor,
  Lightbulb,
  ClipboardList,
];
const client = new QueryClient();

function App() {
  const query = useQuery({
    queryKey: ["state"],
    queryFn: () => api("/state"),
    retry: false,
    refetchInterval: 60000,
  });
  const [page, setPage] = useState(
    Math.max(0, pages.indexOf(decodeURI(location.hash.slice(1)))),
  );
  const [modal, open] = useState(null),
    [menu, show] = useState(false),
    [busy, setBusy] = useState(false),
    [toast, say] = useState(""),
    [confetti, celebrate] = useState(false);
  const timeout = useRef(),
    lock = useRef(false);
  function notify(message) {
    say(message);
    clearTimeout(timeout.current);
    timeout.current = setTimeout(() => say(""), 3500);
  }
  function go(index) {
    location.hash = pages[index];
    setPage(index);
    open(null);
    show(false);
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    const change = () =>
      setPage(Math.max(0, pages.indexOf(decodeURI(location.hash.slice(1)))));
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  async function run(path, method = "POST", body, msg, stream) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      const result = await api(path, method, body, stream);
      await query.refetch({ throwOnError: true });
      if (msg) notify(msg);
      if (path.endsWith("/submit")) {
        celebrate(true);
        setTimeout(() => celebrate(false), 1800);
      }
      return result ?? true;
    } catch (e) {
      notify(e.message);
      if (e.status === 401) query.refetch();
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  if (query.error?.status === 401) return <Login refresh={query.refetch} />;
  if (!query.data)
    return (
      <div className="center splash">
        <img width="46" src="/mark.svg" />
        <h2>Ascend</h2>
        {query.error ? (
          <>
            <p>Start the Ascend API to load your planner.</p>
            <button onClick={() => query.refetch()}>Retry</button>
          </>
        ) : (
          <div className="skeleton" />
        )}
      </div>
    );
  const d = query.data;
  const reminders = d.drives
    .filter((x) => !["Offer", "Rejected"].includes(x.status))
    .flatMap((x) =>
      [
        ["OA", x.oa_date],
        ["Interview", x.interview_date],
      ]
        .filter(
          ([k, date]) =>
            date >= d.today &&
            (k !== "OA" || ["Applied", "OA"].includes(x.status)),
        )
        .map(([k, date]) => ({ ...x, k, date })),
    )
    .sort((a, b) => a.date.localeCompare(b.date));
  const props = { d, open, go, run, notify, busy, reminders };
  const Page = [Home, Calendar, Learning, Drives, Mocks, Analytics][page];
  return (
    <>
      {menu && <div className="shade" onClick={() => show(false)} />}
      <aside className={menu ? "shown" : ""}>
        <div className="logo">
          <img src="/mark.svg" />
          Ascend
          <button
            className="mobile icon"
            onClick={() => show(false)}
            aria-label="Close menu"
          >
            <X />
          </button>
        </div>
        <small className="label">Workspace</small>
        <nav>
          {pages.map((label, i) => {
            const Icon = icons[i];
            return (
              <button
                key={label}
                className={i === page ? "selected" : ""}
                onClick={() => go(i)}
              >
                <Icon />
                {label}
              </button>
            );
          })}
        </nav>
        <Focus notify={notify} />
        <button
          className="settings"
          onClick={() => {
            open({ type: "Settings" });
            show(false);
          }}
        >
          <Settings2 />
          Settings
        </button>
        <button
          className="profile"
          onClick={() => {
            open({ type: "Settings" });
            show(false);
          }}
        >
          <span className="avatar">
            {d.user.name
              .split(/ +/)
              .slice(0, 2)
              .map((x) => x[0].toUpperCase())}
          </span>
          <div>
            <strong>{d.user.name}</strong>
            <small>Personal workspace</small>
          </div>
          <ChevronDown size={16} />
        </button>
      </aside>
      <main>
        <div className="wrap">
          <header className={page === 0 ? "onHome" : ""}>
            <button
              className="mobile icon"
              onClick={() => show(true)}
              aria-label="Open menu"
            >
              <Menu />
            </button>
            <span className="miniLogo">
              <img src="/mark.svg" alt="" />
              Ascend
            </span>
            <div className="row">
              <CalendarDays size={18} />
              {fmt(d.today, {
                weekday: "long",
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </div>
            <button
              className="bell icon"
              aria-label="Reminders"
              onClick={() => open({ type: "Reminders" })}
            >
              <Bell />
              {reminders.length > 0 && <i />}
            </button>
          </header>
          <section className="enter" key={page}>
            <Page {...props} />
          </section>
        </div>
      </main>
      {modal && (
        <Modal key={modal.type} modal={modal} toast={toast} {...props} />
      )}
      {toast && !modal && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
      {confetti && (
        <div className="confetti">
          {Array.from({ length: 64 }, (_, i) => (
            <i
              key={i}
              style={{
                left: ((i * 37) % 100) + "%",
                background: ["#177353", "#8de2a5", "#ffca74", "#d3f370"][i % 4],
                animationDelay: (i % 7) * 0.07 + "s",
              }}
            />
          ))}
        </div>
      )}
    </>
  );
}

function Focus({ notify }) {
  const [end, setEnd] = useState(Number(localStorage.end) || 0),
    [left, setLeft] = useState(Number(localStorage.left) || 1500);
  useEffect(() => {
    localStorage.end = end;
    if (!end) return;
    function tick() {
      const t = Math.ceil((end - Date.now()) / 1000);
      if (t <= 0) {
        setEnd(0);
        setLeft(1500);
        notify("Focus session complete! Take a short break.");
      } else setLeft(t);
    }
    tick();
    const interval = setInterval(tick, 500);
    return () => clearInterval(interval);
  }, [end]);
  useEffect(() => {
    localStorage.left = left;
  }, [left]);
  return (
    <div className={end ? "focus ticking" : "focus"}>
      <div className="row">
        <Leaf size={17} />
        Focus timer
      </div>
      <div className="row">
        <b>
          {[Math.floor(left / 60), left % 60]
            .map((x) => String(x).padStart(2, "0"))
            .join(":")}
        </b>
        <button
          aria-label={end ? "Pause timer" : "Start timer"}
          className="icon"
          onClick={() => setEnd(end ? 0 : Date.now() + left * 1000)}
        >
          {end ? <Pause /> : <Play />}
        </button>
        <button
          className="icon"
          aria-label="Reset timer"
          onClick={() => {
            setLeft(1500);
            setEnd(0);
          }}
        >
          <RotateCcw />
        </button>
      </div>
    </div>
  );
}

function Home(props) {
  const { d, open, go, reminders } = props;
  const h = Number(
    new Date().toLocaleString("en-GB", {
      hour: "2-digit",
      hourCycle: "h23",
      timeZone: "Asia/Kolkata",
    }),
  );
  const todayTasks = d.tasks.filter((x) => x.date === d.today);
  const pending = todayTasks.filter((x) => !x.done);
  const submitted = d.days.some(
    (day) => day.date === d.today && day.submitted_at,
  );
  const minutes = pending.reduce((sum, x) => sum + x.minutes, 0);
  const name = d.user.name.split(" ")[0];
  const line = submitted
    ? "Day submitted. Your progress is saved."
    : !todayTasks.length
      ? "Plan your first task for today."
      : pending.length === 0
        ? "All tasks complete. Submit your day!"
        : null;

  return (
    <>
      <section className="hero">
        <Valley />
        <div className="welcome">
          <div className="date">
            <CalendarDays />
            {fmt(d.today, { weekday: "long", month: "long", day: "numeric" })}
          </div>
          <h1>
            Good {h < 12 ? "morning" : h < 18 ? "afternoon" : "evening"},{" "}
            <em>{name}!</em>
          </h1>
          <div className="summary">
            {line || (
              <>
                <span>
                  <ListChecks />
                  {pending.length} {pending.length === 1 ? "task" : "tasks"}{" "}
                  left
                </span>
                <i />
                <span>
                  <Clock3 />
                  {time(minutes)} planned
                </span>
              </>
            )}
          </div>
        </div>
      </section>
      <div className="dashboard home">
        <div className="stack">
          <Tasks {...props} />
          <section className="card upcoming">
            <div className="between">
              <h2>
                <span className="tile blue">
                  <BriefcaseBusiness />
                </span>
                Upcoming drives
              </h2>
              <button className="link" onClick={() => go(3)}>
                View all <ArrowRight />
              </button>
            </div>
            {reminders.length ? (
              reminders.slice(0, 3).map((x) => (
                <button
                  className="wide line"
                  key={x.id + x.k}
                  onClick={() => open({ type: "Drive", item: x })}
                >
                  <strong>{x.company}</strong>
                  {x.k}
                  <small>{fmt(x.date)}</small>
                </button>
              ))
            ) : (
              <div className="between empty">
                <div>No upcoming assessments or interviews.</div>
                <button
                  className="link"
                  onClick={() => open({ type: "Drive" })}
                >
                  <Plus />
                  Add drive
                </button>
              </div>
            )}
          </section>
        </div>
        <div className="stack">
          <Streak {...props} />
          <section className="card activity">
            <div className="between">
              <h2>Activity</h2>
              <button className="link" onClick={() => go(1)}>
                View calendar <ArrowUpRight />
              </button>
            </div>
            <Heatmap {...props} />
          </section>
          <button
            className="card callout"
            onClick={() => open({ type: "Note" })}
          >
            <span className="tile purple">
              <NotebookPen />
            </span>
            <div>
              <strong>Log a learning</strong>
              <small>Capture what you learned today</small>
            </div>
            <ChevronRight />
          </button>
        </div>
      </div>
    </>
  );
}

function Tasks({ d, run, open, busy }) {
  const [next, setNext] = useState(false);
  const day = shift(d.today, +next);
  const tasks = d.tasks.filter((t) => t.date === day);
  const n = tasks.filter((t) => t.done).length,
    pct = tasks.length ? (n * 100) / tasks.length : 0;
  const submitted = d.days.find((x) => x.date === day)?.submitted_at;
  return (
    <section className="card tasks">
      <div className="between">
        <h2>
          <button
            className="plain"
            title="Switch between today and tomorrow"
            onClick={() => setNext(!next)}
          >
            {next ? "Tomorrow’s" : "Today’s"} tasks <ChevronDown size={17} />
          </button>
        </h2>
        {!submitted && (
          <button
            className="primary"
            onClick={() => open({ type: "Task", day })}
          >
            <Plus />
            Add task
          </button>
        )}
      </div>
      <div className="progressText between">
        <span>
          <b>
            {n} of {tasks.length}
          </b>{" "}
          completed
        </span>
        <strong>{Math.floor(pct)}%</strong>
      </div>
      <div
        className="track"
        role="progressbar"
        aria-label="Task completion"
        aria-valuenow={Math.floor(pct)}
      >
        <div style={{ width: pct + "%" }} />
      </div>
      {tasks.map((t) => {
        const idx = Math.max(0, categories.indexOf(t.category)),
          Icon = types[idx];
        return (
          <div key={t.id} className={"task " + (t.done ? "done" : "")}>
            <button
              className="check"
              role="checkbox"
              aria-label={t.title}
              aria-checked={t.done}
              disabled={busy || !!submitted || next}
              onClick={() => run("/tasks/" + t.id, "PATCH", { done: !t.done })}
            >
              {t.done && <Check />}
            </button>
            <div className="taskBody">
              <strong>{t.title}</strong>
              <div className="row">
                <span className={"tag " + colors[idx]}>
                  <Icon />
                  {t.category}
                </span>
                <small>
                  <Clock3 />
                  {time(t.minutes)}
                </small>
              </div>
            </div>
            {!submitted && (
              <button
                className="icon"
                aria-label={"Edit " + t.title}
                onClick={() => open({ type: "Task", item: t, day })}
              >
                <MoreHorizontal />
              </button>
            )}
          </div>
        );
      })}
      {!tasks.length && (
        <p className="blank">
          Add your first task for {next ? "tomorrow" : "today"}.
        </p>
      )}
      <div className="submit between">
        {next ? (
          <button className="link" onClick={() => setNext(false)}>
            Back to today
          </button>
        ) : submitted ? (
          <strong className="row success">
            <CalendarCheck2 />
            Day submitted · {Math.round(pct)}%
          </strong>
        ) : (
          <>
            <small>
              {pct >= 60 ? "Ready to submit!" : "Complete 60% to submit"}
            </small>
            <button
              className="primary"
              disabled={busy || pct < 60}
              onClick={() => open({ type: "Submit day" })}
            >
              <Send />
              Submit day
            </button>
          </>
        )}
      </div>
    </section>
  );
}

function Streak({ d, open }) {
  const start = shift(
    d.today,
    -(new Date(d.today + "T12:00").getDay() + 6) % 7,
  );
  return (
    <section className="card streak">
      <div className="scene">
        <span className="fire">
          <Flame />
        </span>
        <div className="run">
          <div className="row">Current streak</div>
          <div className="count" key={d.streak.count}>
            {d.streak.count}{" "}
            <span>{d.streak.count === 1 ? "day" : "days"}</span>
          </div>
        </div>
        <svg viewBox="0 0 118 74" className="sprig" aria-hidden="true">
          <path d="M4 74 Q24 36 41 45T71 41Q85 16 118 21V74Z" fill="#ddf5dc" />
          <path d="M10 74Q33 56 53 59T88 47Q101 39 118 37V74Z" fill="#b4e2b3" />
          <path d="M48 74Q83 69 118 46V74Z" fill="#82c292" />
          <path
            fill="#55a878"
            d="M55 74Q52 43 29 42Q29 63 55 74M63 62Q51 39 60 19Q74 39 63 62M67 51Q71 23 99 14Q98 38 67 51M60 65Q80 43 99 50Q89 65 60 65"
          />
          <path
            fill="none"
            stroke="#2b7047"
            strokeWidth="1.45"
            d="M57 74Q65 43 90 23M62 58L60 34M57 74L37 49M59 67Q67 58 90 54"
          />
          <path
            fill="#efb75e"
            d="M37 26Q44 25 44 17Q44 25 51 26Q44 27 44 35Q44 27 37 26M72 12Q77 11 77 6Q77 11 82 12Q77 13 77 18Q77 13 72 12"
          />
        </svg>
      </div>
      <div className="week">
        {dates(shift(start, 6), 7).map((day) => {
          const done = d.days.find((x) => x.date === day)?.submitted_at;
          return (
            <button
              key={day}
              disabled={day > d.today}
              title={day}
              onClick={() => open({ type: "Day", day })}
              className={
                (done ? "earned " : "") + (d.today === day ? "current" : "")
              }
            >
              <small>{fmt(day, { weekday: "short" })}</small>
              <span>
                {done ? (
                  <Check />
                ) : d.streak.frozen.includes(day) ? (
                  <Snowflake />
                ) : (
                  Number(day.slice(-2))
                )}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function Heatmap({ d, open, full = false }) {
  const byDate = Object.fromEntries(d.days.map((x) => [x.date, x]));
  const last = shift(d.today, (7 - new Date(d.today + "T12:00").getDay()) % 7);
  const weeks = full ? 53 : 16;
  const days = dates(last, weeks * 7);
  const cols = Array.from({ length: weeks }, (_, i) => days[i * 7]);
  return (
    <>
      <div
        className="heatScroll"
        ref={(el) => {
          if (el && full) el.scrollLeft = el.scrollWidth;
        }}
      >
        <div
          className={"heat " + (full ? "full" : "")}
          style={{ "--weeks": weeks }}
        >
          <div className="months">
            {cols.map((x, i) => (
              <span key={x}>
                {(i === 0
                  ? cols[2].slice(5, 7) === x.slice(5, 7)
                  : x.slice(5, 7) !== cols[i - 1].slice(5, 7)) && i < weeks - 1
                  ? fmt(x, { month: "short" })
                  : ""}
              </span>
            ))}
          </div>
          <div className="cells">
            {days.map((day, i) => {
              const v = byDate[day]?.completion || 0,
                level = v === 100 ? 4 : v >= 85 ? 3 : v >= 70 ? 2 : v ? 1 : 0;
              return (
                <button
                  key={day}
                  disabled={day > d.today}
                  className={"level" + level + (day === d.today ? " now" : "")}
                  style={{
                    animationDelay: ((i % 7) + Math.floor(i / 7)) * 12 + "ms",
                  }}
                  aria-label={day + " " + v + "%"}
                  title={
                    day + " · " + (v ? v + "% submitted" : "Not submitted")
                  }
                  onClick={() => open({ type: "Day", day })}
                />
              );
            })}
          </div>
        </div>
      </div>
      <div className="legend">
        Less
        {[0, 1, 2, 3, 4].map((n) => (
          <i key={n} className={"level" + n} />
        ))}
        More
      </div>
    </>
  );
}

createRoot(document.getElementById("root")).render(
  <QueryClientProvider client={client}>
    <App />
  </QueryClientProvider>,
);
