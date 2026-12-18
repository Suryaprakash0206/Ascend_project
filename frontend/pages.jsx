import React, { useState, useEffect, useRef } from "react";
import {
  Plus,
  ArrowRight,
  BookOpen,
  CalendarDays,
  BriefcaseBusiness,
  Mic,
  Send,
  Check,
  ChevronRight,
  ArrowLeft,
  ArrowUpRight,
  Clock3,
  NotebookPen,
} from "lucide-react";
import { dates, fmt, time, stages, shift } from "./api";
import { Heatmap } from "./main";

function Heading({ name, desc, children }) {
  return (
    <div className="between heading">
      <div>
        <h1>
          {name}
          <svg viewBox="0 0 48 40" className="growth" aria-hidden="true">
            <path fill="#53a97b" d="M9 33Q7 16 25 6Q28 20 9 33" />
            <path fill="#92cb72" d="M13 34Q27 20 42 24Q30 38 13 34" />
            <circle cx="36" cy="12" r="4.5" fill="#ecb453" />
          </svg>
        </h1>
        <p className="subtitle">{desc}</p>
      </div>
      {children}
    </div>
  );
}
export function Calendar(props) {
  const { d, open } = props;
  const [month, set] = useState(d.today.slice(0, 7));
  const history = [...new Set([...d.days.map((x) => x.date), d.today])]
    .filter((day) => day.startsWith(month) && day <= d.today)
    .sort()
    .reverse();
  return (
    <>
      <Heading
        name="Calendar"
        desc="Select a day to revisit your tasks and notes."
      />
      <div className="stack">
        <div className="card">
          <h2>Yearly activity</h2>
          <Heatmap full {...props} />
        </div>
        <div className="card">
          <div className="between">
            <h2>Daily history</h2>
            <input
              aria-label="Month"
              type="month"
              value={month}
              max={d.today.slice(0, 7)}
              onChange={(e) => set(e.target.value)}
            />
          </div>
          {history.map((day) => (
            <button
              key={day}
              className="wide line"
              onClick={() => open({ type: "Day", day })}
            >
              <b>{fmt(day)}</b>
              <span>
                {d.tasks.filter((x) => x.date === day && x.done).length} tasks
                done
              </span>
              <small>
                {d.days.find((x) => x.date === day)?.submitted_at
                  ? "Submitted"
                  : "Open details"}
              </small>
              <ChevronRight />
            </button>
          ))}
          {!history.length && <p>No activity this month.</p>}
        </div>
      </div>
    </>
  );
}
export function Learning({ d, open }) {
  const [search, set] = useState("");
  const notes = d.learnings
    .filter((x) =>
      [x.topic, x.tags, x.notes]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
    )
    .reverse()
    .sort((a, b) => b.date.localeCompare(a.date));
  return (
    <>
      <Heading
        name="Learning log"
        desc="Keep track of what clicked, one topic at a time."
      >
        <button className="primary" onClick={() => open({ type: "Note" })}>
          <Plus />
          Add learning
        </button>
      </Heading>
      <div className="stack">
        <input
          type="search"
          aria-label="Search notes"
          placeholder="Search topics, notes or tags…"
          value={search}
          onChange={(e) => set(e.target.value)}
        />
        {!notes.length && (
          <div className="card blank">
            <BookOpen />
            <h2>
              {search
                ? "No matching notes"
                : "Your learning history starts here"}
            </h2>
            <p>
              {search
                ? "Try a different keyword."
                : "Add a topic, a takeaway and your study time."}
            </p>
          </div>
        )}
        {notes.map((x) => (
          <button
            key={x.id}
            className="card note"
            onClick={() => open({ type: "Note", item: x })}
          >
            <div className="between">
              <h2>{x.topic}</h2>
              <small>
                {fmt(x.date)} · {time(x.minutes)}
              </small>
            </div>
            <p>{x.notes}</p>
            <div className="row">
              {x.tags
                .split(",")
                .filter(Boolean)
                .map((t, i) => (
                  <span key={i} className="tag purple">
                    {t.trim()}
                  </span>
                ))}
            </div>
          </button>
        ))}
      </div>
    </>
  );
}
export function Drives({ d, open, run }) {
  const [over, set] = useState("");
  async function move(x, status) {
    if (x && x.status !== status)
      await run(
        "/drives/" + x.id,
        "PUT",
        { ...x, status },
        "Moved to " + status,
      );
  }
  return (
    <>
      <Heading
        name="Drives"
        desc="Drag an application to a stage or open it to edit the timeline."
      >
        <button className="primary" onClick={() => open({ type: "Drive" })}>
          <Plus />
          Add drive
        </button>
      </Heading>
      <div className="board">
        {stages.map((stage, i) => {
          const rows = d.drives.filter((x) => x.status === stage);
          return (
            <section
              key={stage}
              onDragOver={(e) => {
                e.preventDefault();
                set(stage);
              }}
              onDragLeave={() => set("")}
              onDrop={(e) => {
                e.preventDefault();
                set("");
                move(
                  d.drives.find(
                    (x) =>
                      x.id === Number(e.dataTransfer.getData("text/plain")),
                  ),
                  stage,
                );
              }}
              className={"lane " + (over === stage ? "over" : "")}
            >
              <div className="between">
                <strong>
                  <i
                    style={{
                      background: [
                        "#9982fc",
                        "#56abf7",
                        "#ffb258",
                        "#f48fc6",
                        "#48c693",
                        "#a5adbd",
                      ][i],
                    }}
                  />
                  {stage}
                </strong>
                <small>{rows.length}</small>
              </div>
              {rows.map((x) => (
                <button
                  key={x.id}
                  draggable
                  onDragStart={(e) =>
                    e.dataTransfer.setData("text/plain", x.id)
                  }
                  onClick={() => open({ type: "Drive", item: x })}
                  className="card note"
                >
                  <b>{x.company}</b>
                  <p>{x.role}</p>
                  <small>{x.package}</small>
                  {x.oa_date && <small>OA · {fmt(x.oa_date)}</small>}
                  {x.interview_date && (
                    <small>Interview · {fmt(x.interview_date)}</small>
                  )}
                </button>
              ))}
              {!rows.length && <div className="slot">No applications</div>}
            </section>
          );
        })}
      </div>
    </>
  );
}

export function Mocks({ d, run, busy, notify }) {
  const [id, select] = useState(null),
    [answer, set] = useState(""),
    [draft, preview] = useState(""),
    [pending, setPending] = useState("");
  const mock = d.mock_sessions.find((x) => x.id === id);
  const chat = d.mock_messages.filter((m) => m.session_id === id);
  const report = d.mock_feedback.find((f) => f.session_id === id)?.report;
  const thread = useRef();
  useEffect(() => {
    if (thread.current) thread.current.scrollTop = thread.current.scrollHeight;
  }, [draft, chat.length]);
  async function begin(e) {
    e.preventDefault();
    const session = await run(
      "/mocks",
      "POST",
      Object.fromEntries(new FormData(e.target)),
    );
    if (session) select(session.id);
  }
  async function reply(e) {
    e.preventDefault();
    if (!answer.trim()) return;
    setPending(answer);
    preview("");
    const ok = await run(
      "/mocks/" + id + "/message",
      "POST",
      { text: answer },
      null,
      (t) => preview((old) => old + t),
    );
    if (ok) set("");
    preview("");
    setPending("");
  }
  if (!mock)
    return (
      <>
        <Heading
          name="Mock interviews"
          desc={
            d.ai
              ? "Claude will receive your setup and answers to conduct and score each interview."
              : "Offline practice · Three guided questions per topic. Connect Claude for adaptive interviews and scoring."
          }
        />
        <div className="dashboard">
          <form className="stack card" onSubmit={begin}>
            <h2>
              <span className="tile purple">
                <Mic />
              </span>
              New interview
            </h2>
            <label>
              Target role
              <input
                name="role"
                defaultValue="Backend Developer"
                required
                maxLength={100}
              />
            </label>
            <div className="pair">
              <label>
                Interview type
                <select name="kind">
                  {["DSA", "System Design", "HR", "Project", "Resume"].map(
                    (x) => (
                      <option key={x}>{x}</option>
                    ),
                  )}
                </select>
              </label>
              <label>
                Difficulty
                <select name="difficulty" defaultValue="Medium">
                  {["Easy", "Medium", "Hard"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
            </div>
            {d.ai ? (
              <label>
                Project or résumé context (optional)
                <textarea
                  name="context"
                  maxLength="12000"
                  placeholder="Leave out sensitive personal details."
                />
              </label>
            ) : (
              <small>
                Role and difficulty are saved as labels in offline mode.
              </small>
            )}
            <button disabled={busy} className="primary">
              {busy ? "Starting…" : "Start interview"}
              <ArrowRight />
            </button>
          </form>
          <div className="card">
            <h2>Interview history</h2>
            {[...d.mock_sessions].reverse().map((x) => (
              <button
                className="line wide"
                onClick={() => select(x.id)}
                key={x.id}
              >
                <div>
                  <b>
                    {x.kind} · {x.role}
                  </b>
                  <small>
                    {fmt(x.started_at.slice(0, 10))} ·{" "}
                    {d.mock_feedback.some((f) => f.session_id === x.id)
                      ? "Review"
                      : "Resume"}
                  </small>
                </div>
                <ChevronRight />
              </button>
            ))}
            {!d.mock_sessions.length && <p>Your sessions will appear here.</p>}
          </div>
        </div>
      </>
    );
  return (
    <div className="stack">
      <button
        className="link"
        disabled={busy}
        onClick={() => {
          select(null);
          set("");
        }}
      >
        <ArrowLeft />
        All interviews
      </button>
      <div className="card stack">
        <div className="between">
          <h2>
            {mock.kind} · {mock.role}
          </h2>
          <small>
            {mock.difficulty} · {mock.ai ? "Claude" : "Offline"}
          </small>
        </div>
        <div ref={thread} className="thread">
          {chat.map((x) => (
            <p key={x.id} className={x.role}>
              {x.content}
            </p>
          ))}
          {pending && (
            <>
              <p className="user">{pending}</p>
              <p className="assistant">{draft || "Thinking…"}</p>
            </>
          )}
        </div>
        {!report && (
          <>
            {(mock.ai || chat.length < 7) && (
              <form className="row" onSubmit={reply}>
                <textarea
                  rows="2"
                  maxLength={8000}
                  aria-label="Your answer"
                  value={answer}
                  onChange={(e) => set(e.target.value)}
                  placeholder="Type your answer…"
                  required
                />
                <button className="primary" disabled={busy || !answer.trim()}>
                  <Send />
                  Send
                </button>
              </form>
            )}
            <button
              className="secondary"
              disabled={busy || chat.length < 3}
              onClick={() => run("/mocks/" + id + "/finish")}
            >
              {busy && !pending ? "Preparing review…" : "Finish and review"}
            </button>
          </>
        )}
      </div>
      {report && (
        <div className="card stack">
          <h2>{mock.ai ? "Interview feedback" : "Self-review"}</h2>
          {mock.ai ? (
            <>
              <p>
                Communication {report.communication}/10 · Technical{" "}
                {report.technical}/10 · Problem solving {report.problem_solving}
                /10
              </p>
              <strong>Strengths</strong>
              {report.strengths}
              <strong>Areas to improve</strong>
              {report.gaps}
            </>
          ) : (
            <p>
              Review your answers using these practice prompts. Offline sessions
              are unscored.
            </p>
          )}
          <strong>Suggested tasks for tomorrow</strong>
          {report.actions.map((action, i) => {
            const title = action.slice(0, 180),
              tomorrow = shift(d.today, 1),
              added = d.tasks.some(
                (t) => t.title === title && t.date === tomorrow,
              );
            return (
              <button
                className="line wide"
                key={i}
                disabled={busy || added}
                onClick={() =>
                  run(
                    "/tasks?day=" + tomorrow,
                    "POST",
                    { title, minutes: 20, category: "Interview" },
                    "Added for tomorrow",
                  )
                }
              >
                {action}
                {added ? <Check /> : <Plus />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function Analytics({ d }) {
  const [len, set] = useState(7);
  const period = dates(d.today, len),
    tasks = d.tasks.filter((x) => period.includes(x.date)),
    notes = d.learnings.filter((x) => period.includes(x.date));
  const scored = d.mock_sessions
    .filter((x) => period.includes(x.started_at.slice(0, 10)) && x.ai)
    .map((x) => d.mock_feedback.find((f) => f.session_id === x.id)?.report)
    .filter(Boolean);
  const topics = [...new Set(notes.map((x) => x.topic))];
  const minutes = notes.reduce((sum, x) => sum + x.minutes, 0);
  const done = tasks.filter((t) => t.done).length;
  return (
    <>
      <Heading name="Analytics" desc="Study time comes from your learning log.">
        <select
          aria-label="Period"
          value={len}
          onChange={(e) => set(Number(e.target.value))}
        >
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
        </select>
      </Heading>
      <div className="stack">
        <div className="metrics">
          {[
            ["Study time", time(minutes)],
            ["Tasks done", done + " / " + tasks.length],
            [
              "Completion",
              (tasks.length ? Math.round((done / tasks.length) * 100) : 0) +
                "%",
            ],
            ["Topics", topics.length],
          ].map(([k, v]) => (
            <div key={k} className="card">
              <small>{k}</small>
              <h1>{v}</h1>
            </div>
          ))}
        </div>
        <div className="pair">
          {["Minutes studied", "Tasks completed"].map((title, i) => (
            <Chart
              key={title}
              title={title}
              labels={period.map((day) => fmt(day))}
              values={period.map((day) =>
                i
                  ? tasks.filter((t) => t.date === day && t.done).length
                  : notes
                      .filter((t) => t.date === day)
                      .reduce((s, t) => s + t.minutes, 0),
              )}
            />
          ))}
        </div>
        <div className="pair">
          <div className="card">
            <h2>Topic mix</h2>
            {!topics.length && <p>Log a learning to see your topics.</p>}
            {topics.map((t) => {
              const m = notes
                .filter((x) => x.topic === t)
                .reduce((s, x) => s + x.minutes, 0);
              return (
                <div key={t} className="line">
                  <div className="between">
                    {t}
                    <small>{time(m)}</small>
                  </div>
                  <div className="track">
                    <div style={{ width: (m / minutes) * 100 + "%" }} />
                  </div>
                </div>
              );
            })}
          </div>
          <Chart
            title="Mock scores out of 10"
            labels={scored.map((x, i) => "#" + (i + 1))}
            values={scored.map((x) =>
              Number(
                (
                  (x.technical + x.communication + x.problem_solving) /
                  3
                ).toFixed(1),
              ),
            )}
          />
        </div>
      </div>
    </>
  );
}
function Chart({ title, labels, values }) {
  const max = Math.max(1, ...values);
  return (
    <section className="card">
      <h2>{title}</h2>
      {!values.length ? (
        <p>Complete a scored interview to see results.</p>
      ) : (
        <>
          <div className="bars">
            {values.map((v, i) => (
              <div
                title={labels[i] + ": " + v}
                key={i}
                style={{ height: Math.max(2, (v / max) * 90) + "%" }}
              >
                {values.length <= 8 && <small>{v}</small>}
              </div>
            ))}
          </div>
          <div className="between">
            <small>{labels[0]}</small>
            <small>{labels.at(-1)}</small>
          </div>
        </>
      )}
    </section>
  );
}
