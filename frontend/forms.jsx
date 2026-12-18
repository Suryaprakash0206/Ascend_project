import React, { useEffect, useRef, useState } from "react";
import { X, Download, Trash2, LogOut, Check } from "lucide-react";
import { api, categories, stages, fmt, time } from "./api";

function Field({
  label,
  name,
  values,
  options,
  type = "text",
  optional = false,
  ...props
}) {
  const attrs = {
    name,
    defaultValue: values?.[name] ?? "",
    required: !optional,
    ...props,
  };
  return (
    <label>
      {label}
      {options ? (
        <select {...attrs}>
          {options.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      ) : type === "area" ? (
        <textarea rows="4" {...attrs} />
      ) : (
        <input type={type} {...attrs} />
      )}
    </label>
  );
}
export function Login({ refresh }) {
  const [error, set] = useState("");
  return (
    <div className="splash center">
      <form
        className="card stack"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            const { token } = await api(
              "/login",
              "POST",
              Object.fromEntries(new FormData(e.target)),
            );
            sessionStorage.token = token;
            refresh();
          } catch (err) {
            set(err.message);
          }
        }}
      >
        <div className="logo">
          <img src="/mark.svg" />
          Ascend
        </div>
        <h2>Welcome back</h2>
        <Field name="email" type="email" label="Email" />
        <Field name="password" type="password" label="Password" />
        {error && <span>{error}</span>}
        <button className="primary">Sign in</button>
      </form>
    </div>
  );
}

export function Modal({ d, open, modal, toast, run, busy, go, reminders }) {
  const { type, item, day } = modal;
  const ref = useRef();
  const [confirm, set] = useState(false);
  useEffect(() => {
    ref.current.showModal();
  }, []);
  const config = {
    Task: ["tasks", "task"],
    Drive: ["drives", "drive"],
    Note: ["learnings", "learning"],
  };
  const form = config[type];
  const title = form
    ? (item ? "Edit " : "Add ") + form[1]
    : type === "Day"
      ? fmt(day, {
          weekday: "long",
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : type;
  const values =
    item ||
    (type === "Settings"
      ? d.user
      : { date: d.today, applied_on: d.today, minutes: 30 });
  const field = (name, label, props = {}) => (
    <Field {...{ name, label, values, ...props }} />
  );
  const minutes = field("minutes", "Minutes", {
    type: "number",
    min: 1,
    max: 1440,
  });
  async function submit(e) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target));
    for (const key in body)
      if (typeof body[key] === "string") body[key] = body[key].trim();
    let ok;
    if (type === "Settings") {
      body.freeze = !!body.freeze;
      ok = await run("/profile", "PATCH", body, "Settings saved");
    } else if (type === "Submit day") {
      ok = await run(
        "/days/" + d.today + "/submit",
        "POST",
        null,
        "Day submitted! Well done.",
      );
    } else if (form) {
      if (type === "Drive") {
        body.oa_date ||= null;
        body.interview_date ||= null;
      }
      const path =
        "/" +
        form[0] +
        (item ? "/" + item.id : type === "Task" ? "?day=" + day : "");
      ok = await run(
        path,
        item ? (type === "Task" ? "PATCH" : "PUT") : "POST",
        body,
        "Saved",
      );
    }
    if (ok) open(null);
  }
  function backup() {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(d, null, 2)], { type: "application/json" }),
    );
    link.download = "Ascend-" + d.today + ".json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  const record = d.days.find((x) => x.date === day);
  const history = [...d.tasks, ...d.learnings].filter((x) => x.date === day);
  return (
    <dialog
      ref={ref}
      onCancel={() => open(null)}
      onClick={(e) => {
        if (e.target === ref.current) open(null);
      }}
    >
      <div className="inside">
        {toast && (
          <div role="status" className="toast">
            {toast}
          </div>
        )}
        <div className="between">
          <h2>{title}</h2>
          <button
            className="icon"
            aria-label="Close"
            onClick={() => open(null)}
          >
            <X />
          </button>
        </div>
        <form onSubmit={submit} className="stack">
          {type === "Task" && (
            <>
              {field("title", "Task", {
                placeholder: "What will you work on?",
                maxLength: 180,
                autoFocus: true,
              })}
              <div className="pair">
                {field("category", "Category", { options: categories })}
                {minutes}
              </div>
            </>
          )}
          {type === "Note" && (
            <>
              {field("topic", "Topic", { autoFocus: true, maxLength: 180 })}
              {field("notes", "What did you learn?", { type: "area" })}
              <div className="pair">
                {field("date", "Date", { type: "date", max: d.today })}
                {minutes}
              </div>
              {field("tags", "Tags", {
                placeholder: "DSA, Graphs",
                optional: true,
              })}
            </>
          )}
          {type === "Drive" && (
            <>
              <div className="pair">
                {field("company", "Company", { autoFocus: true })}
                {field("role", "Role")}
              </div>
              <div className="pair">
                {field("status", "Stage", { options: stages })}
                {field("applied_on", "Applied on", { type: "date" })}
              </div>
              <div className="pair">
                {field("oa_date", "Assessment date", {
                  type: "date",
                  optional: true,
                })}
                {field("interview_date", "Interview date", {
                  type: "date",
                  optional: true,
                })}
              </div>
              {field("package", "Compensation", {
                optional: true,
                placeholder: "e.g. ₹12 LPA",
              })}
              {field("notes", "Notes", {
                optional: true,
                type: "area",
                rows: 2,
              })}
              {item && (
                <div>
                  <strong>Timeline</strong>
                  {d.drive_events
                    .filter((x) => x.drive_id === item.id)
                    .reverse()
                    .map((x) => (
                      <div className="line" key={x.id}>
                        <small>
                          {fmt(x.happened_on.slice(0, 10))} · {x.status}
                        </small>
                        {x.notes}
                      </div>
                    ))}
                </div>
              )}
            </>
          )}
          {type === "Settings" && (
            <>
              {field("name", "Display name", { maxLength: 48 })}
              <label className="row">
                <input
                  type="checkbox"
                  name="freeze"
                  defaultChecked={d.user.freeze}
                />
                Weekly streak freeze
              </label>
              <small>
                Bridge one missed day per Monday–Sunday week. Only submitted
                days count toward your streak.
              </small>
              <div className="line">
                Asia/Kolkata ·{" "}
                {d.storage === "sqlite" ? "Local SQLite" : "PostgreSQL"} ·{" "}
                {d.ai ? "Claude enabled" : "Offline practice"}
              </div>
              <button type="button" className="secondary" onClick={backup}>
                <Download />
                Export workspace JSON
              </button>
              {d.login && (
                <button
                  type="button"
                  onClick={() => {
                    sessionStorage.removeItem("token");
                    location.reload();
                  }}
                >
                  <LogOut />
                  Sign out
                </button>
              )}
            </>
          )}
          {type === "Submit day" && (
            <p>
              Submitting locks today’s task list and saves your completion
              percentage. You can still add learning notes.
            </p>
          )}
          {type === "Reminders" && (
            <>
              {reminders.length === 0 && (
                <p>
                  No scheduled assessments or interviews. Add dates to a drive
                  to see reminders here.
                </p>
              )}
              {reminders.map((x) => (
                <button
                  key={x.id + x.k}
                  type="button"
                  className="between line"
                  onClick={() => open({ type: "Drive", item: x })}
                >
                  {x.company} · {x.k}
                  <small>{fmt(x.date)}</small>
                </button>
              ))}
              <button type="button" className="primary" onClick={() => go(3)}>
                Open drives
              </button>
            </>
          )}
          {type === "Day" && (
            <>
              <strong>
                {record?.submitted_at
                  ? record.completion + "% submitted"
                  : d.streak.frozen.includes(day)
                    ? "Streak freeze applied"
                    : "Not submitted"}
              </strong>
              {history.length === 0 && <p>No tasks or notes on this day.</p>}
              {history.map((x) => (
                <div key={(x.topic ? "l" : "t") + x.id} className="line">
                  <small>
                    {x.topic ? "Learning" : x.done ? "Completed" : "Incomplete"}{" "}
                    · {time(x.minutes)}
                  </small>
                  <b>{x.title || x.topic}</b>
                  <p>{x.notes}</p>
                </div>
              ))}
              {day === d.today && (
                <button type="button" className="primary" onClick={() => go(0)}>
                  Open today
                </button>
              )}
            </>
          )}
          {type !== "Day" && type !== "Reminders" && (
            <div className="between actions">
              {item ? (
                <button
                  className="danger"
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    if (!confirm) {
                      set(true);
                      return;
                    }
                    if (
                      await run(
                        "/" + form[0] + "/" + item.id,
                        "DELETE",
                        null,
                        "Archived",
                      )
                    )
                      open(null);
                  }}
                >
                  <Trash2 />
                  {confirm ? "Confirm archive" : "Archive"}
                </button>
              ) : (
                <button type="button" onClick={() => open(null)}>
                  Cancel
                </button>
              )}
              <button className="primary" disabled={busy}>
                <Check />
                {type === "Submit day" ? "Submit day" : "Save"}
              </button>
            </div>
          )}
        </form>
      </div>
    </dialog>
  );
}
