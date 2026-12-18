import os
from datetime import date, timedelta
from pathlib import Path
from typing import Literal

import bcrypt
import jwt
from fastapi import FastAPI, Depends, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from starlette.middleware.trustedhost import TrustedHostMiddleware
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm.exc import StaleDataError
from fastapi.responses import JSONResponse

from database import (db, initialize, today, now, data, ensure_day, User, Task, Day,
                      Learning, Drive, Event, Mock, Message, Feedback, engine)
from interviews import router, KEY

ADMIN = os.getenv("ADMIN_EMAIL")
HASH = os.getenv("PASSWORD_HASH")
SECRET = os.getenv("JWT_SECRET")
hosts = os.getenv("ALLOWED_HOSTS", "localhost,127.0.0.1").split(",")
origin = os.getenv("FRONTEND_ORIGIN")
if ADMIN or HASH or SECRET or origin or set(hosts) - {"localhost", "127.0.0.1", "testserver"} or engine.dialect.name != "sqlite":
    if not (ADMIN and HASH and SECRET and len(SECRET) >= 32):
        raise RuntimeError("Set ADMIN_EMAIL, PASSWORD_HASH and a strong JWT_SECRET in .env")

initialize()


def authorize(request: Request):
    if not request.url.path.startswith("/api/"):
        return
    if request.headers.get("X-Ascend") != "1":
        raise HTTPException(403, "Missing client header")
    if ADMIN and request.url.path != "/api/login":
        try:
            token = request.headers.get("authorization", "").removeprefix("Bearer ")
            claims = jwt.decode(token, SECRET, algorithms=["HS256"], options={"require": ["exp", "sub"]})
            if claims["sub"] != ADMIN:
                raise jwt.InvalidTokenError()
        except jwt.InvalidTokenError:
            raise HTTPException(401, "Please sign in")


app = FastAPI(title="Ascend", dependencies=[Depends(authorize)])
app.add_middleware(TrustedHostMiddleware, allowed_hosts=hosts)
if origin:
    app.add_middleware(CORSMiddleware, allow_origins=[origin], allow_methods=["*"], allow_headers=["*"])
app.include_router(router, prefix="/api")


@app.exception_handler(IntegrityError)
@app.exception_handler(StaleDataError)
def conflict(request, exc):
    return JSONResponse({"detail": "Data changed. Refresh and retry."}, 409)


class Login(BaseModel):
    email: str
    password: str = Field(max_length=72)


@app.post("/api/login")
def login(body: Login):
    password = body.password.encode()
    if not ADMIN or len(password) > 72 or not bcrypt.checkpw(password, HASH.encode()) or body.email != ADMIN:
        raise HTTPException(401, "Invalid credentials")
    return {"token": jwt.encode({"sub": ADMIN, "exp": now()+timedelta(hours=12)}, SECRET, algorithm="HS256")}


class Form(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, str_max_length=10000)


class Profile(Form):
    name: str = Field(min_length=1, max_length=48)
    freeze: bool


class TaskForm(Form):
    title: str = Field(min_length=1, max_length=180)
    category: str = Field(min_length=1, max_length=40)
    minutes: int = Field(ge=1, le=1440)


class ChangeTask(Form):
    title: str | None = Field(None, min_length=1, max_length=180)
    category: str | None = Field(None, min_length=1, max_length=40)
    minutes: int | None = Field(None, ge=1, le=1440)
    done: bool | None = None


class NoteForm(Form):
    date: date
    topic: str = Field(min_length=1, max_length=180)
    minutes: int = Field(ge=1, le=1440)
    notes: str
    tags: str = ""


class DriveForm(Form):
    company: str = Field(min_length=1, max_length=100)
    role: str = Field(min_length=1, max_length=100)
    status: Literal["Applied", "OA", "Technical", "HR", "Offer", "Rejected"]
    applied_on: date
    oa_date: date | None = None
    interview_date: date | None = None
    package: str = ""
    notes: str = ""


def streak(days, freeze):
    submitted = {d.date for d in days if d.submitted_at}
    used, frozen = set(), []
    current = date.fromisoformat(today())
    one = timedelta(days=1)
    if str(current) not in submitted:
        current -= one
    count = 0
    while True:
        week = current.isocalendar()[:2]
        if str(current) in submitted:
            count += 1
        elif freeze and week not in used and str(current-one) in submitted:
            used.add(week)
            frozen.append(str(current))
        else:
            break
        current -= one
    return {"count": count, "frozen": frozen}


@app.get("/api/state")
def state(s: Session = Depends(db)):
    user = s.get(User, 1)
    days = s.query(Day).all()
    result = {"today": today(), "user": data(user), "login": bool(ADMIN),
              "ai": bool(KEY), "streak": streak(days, user.freeze),
              "storage": engine.dialect.name, "days": list(map(data, days))}
    for table in [Task, Learning, Drive, Event, Mock, Message, Feedback]:
        q = s.query(table)
        if hasattr(table, "archived"):
            q = q.filter_by(archived=False)
        result[table.__tablename__] = [data(x) for x in q.order_by(*table.__table__.primary_key)]
    return result


@app.get("/api/stats/streak")
def current_streak(s: Session = Depends(db)):
    return streak(s.query(Day).all(), s.get(User, 1).freeze)


@app.get("/api/stats/heatmap")
def calendar(s: Session = Depends(db)):
    return [data(d) for d in s.query(Day).filter(Day.date >= today(-365))]


@app.get("/api/days/today")
def tasks(s: Session = Depends(db)):
    return [data(x) for x in s.query(Task).filter_by(date=today(), archived=False)]


@app.patch("/api/profile")
def profile(body: Profile, s: Session = Depends(db)):
    user = s.get(User, 1)
    user.name, user.freeze = body.name, body.freeze
    s.commit()


def editable(s, day):
    if day < today() or day > today(1):
        raise HTTPException(409, "Only today and tomorrow can be edited")
    record = ensure_day(s, day)
    if record.submitted_at:
        raise HTTPException(409, "This day is already submitted")


def find(s, model, ident):
    row = s.get(model, ident)
    if not row or row.archived:
        raise HTTPException(404, "Record not found")
    return row


def save(s, obj):
    s.add(obj)
    s.commit()
    return data(obj)


@app.post("/api/tasks")
def add_task(body: TaskForm, day: date | None = None, s: Session = Depends(db)):
    target = str(day) if day else today()
    editable(s, target)
    return save(s, Task(date=target, **body.model_dump()))


@app.patch("/api/tasks/{ident}")
def update_task(ident: int, body: ChangeTask, s: Session = Depends(db)):
    row = find(s, Task, ident)
    editable(s, row.date)
    for key, value in body.model_dump(exclude_none=True).items():
        setattr(row, key, value)
    if body.done is not None:
        row.done_at = now().isoformat() if body.done else None
    return save(s, row)


@app.post("/api/days/{day}/submit")
def submit(day: date, s: Session = Depends(db)):
    if str(day) != today():
        raise HTTPException(400, "Only today can be submitted")
    record = ensure_day(s, today())
    if record.submitted_at:
        return data(record)
    rows = tasks(s)
    done = sum(t["done"] for t in rows)
    if not rows or done * 5 < len(rows) * 3:
        raise HTTPException(400, "Complete at least 60% of tasks first")
    record.submitted_at = now().isoformat()
    record.completion = round(done * 100 / len(rows))
    return save(s, record)


@app.post("/api/learnings")
@app.put("/api/learnings/{ident}")
def note(body: NoteForm, ident: int | None = None, s: Session = Depends(db)):
    if str(body.date) > today():
        raise HTTPException(400, "Choose today or a past date")
    ensure_day(s, str(body.date))
    row = find(s, Learning, ident) if ident is not None else Learning()
    for k, v in body.model_dump(mode="json").items():
        setattr(row, k, v)
    return save(s, row)


@app.post("/api/drives")
@app.put("/api/drives/{ident}")
def drive(body: DriveForm, ident: int | None = None, s: Session = Depends(db)):
    row = find(s, Drive, ident) if ident is not None else Drive()
    changed = row.status != body.status or row.notes != body.notes
    for k, v in body.model_dump(mode="json").items():
        setattr(row, k, v)
    s.add(row)
    s.flush()
    if changed:
        s.add(Event(drive_id=row.id, status=row.status, notes=row.notes, happened_on=now().isoformat()))
    return save(s, row)


@app.delete("/api/{table}/{ident}")
def archive(table: Literal["tasks", "learnings", "drives"], ident: int, s: Session = Depends(db)):
    row = find(s, {"tasks": Task, "learnings": Learning, "drives": Drive}[table], ident)
    if table == "tasks":
        editable(s, row.date)
    row.archived = True
    s.commit()


dist = Path(__file__).resolve().parents[1] / "frontend" / "dist"
if dist.is_dir():
    app.mount("/", StaticFiles(directory=dist, html=True))
