import os
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

from dotenv import load_dotenv
from sqlalchemy import Column, String, Integer, Boolean, JSON, ForeignKey, create_engine
from sqlalchemy.orm import declarative_base, Session

load_dotenv()
url = os.getenv("DATABASE_URL", "sqlite:///./ascend.db").replace("postgresql://", "postgresql+psycopg://", 1)
engine = create_engine(url, pool_pre_ping=True)
Base = declarative_base()


def now():
    return datetime.now(ZoneInfo("Asia/Kolkata"))


def today(offset=0):
    return (now().date() + timedelta(days=offset)).isoformat()


def db():
    with Session(engine, expire_on_commit=False) as session:
        yield session


def data(obj):
    return {c.name: getattr(obj, c.name) for c in obj.__table__.columns}


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True)
    name = Column(String, default="Surya Prakash")
    freeze = Column(Boolean, default=False)


class Day(Base):
    __tablename__ = "days"
    date = Column(String, primary_key=True)
    submitted_at = Column(String)
    completion = Column(Integer, default=0)
    summary = Column(String, default="")


class Entry:
    id = Column(Integer, primary_key=True)
    archived = Column(Boolean, default=False)


class Task(Entry, Base):
    __tablename__ = "tasks"
    date = Column(String, ForeignKey("days.date"), index=True)
    title = Column(String)
    category = Column(String)
    minutes = Column(Integer)
    done = Column(Boolean, default=False)
    done_at = Column(String)


class Learning(Entry, Base):
    __tablename__ = "learnings"
    date = Column(String, ForeignKey("days.date"), index=True)
    topic = Column(String)
    notes = Column(String)
    minutes = Column(Integer)
    tags = Column(String)


class Drive(Entry, Base):
    __tablename__ = "drives"
    company = Column(String)
    role = Column(String)
    status = Column(String)
    applied_on = Column(String)
    oa_date = Column(String)
    interview_date = Column(String)
    package = Column(String)
    notes = Column(String)


class Event(Base):
    __tablename__ = "drive_events"
    id = Column(Integer, primary_key=True)
    drive_id = Column(Integer, ForeignKey("drives.id"), index=True)
    status = Column(String)
    happened_on = Column(String)
    notes = Column(String)


class Mock(Base):
    __tablename__ = "mock_sessions"
    id = Column(Integer, primary_key=True)
    started_at = Column(String)
    kind = Column(String)
    role = Column(String)
    difficulty = Column(String)
    context = Column(String)
    ai = Column(Boolean)
    revision = Column(Integer, nullable=False, default=1)
    __mapper_args__ = {"version_id_col": revision}


class Message(Base):
    __tablename__ = "mock_messages"
    id = Column(Integer, primary_key=True)
    session_id = Column(Integer, ForeignKey("mock_sessions.id"), index=True)
    role = Column(String)
    content = Column(String)


class Feedback(Base):
    __tablename__ = "mock_feedback"
    session_id = Column(Integer, ForeignKey("mock_sessions.id"), primary_key=True)
    report = Column(JSON)


def ensure_day(session, date):
    record = session.get(Day, date)
    if record is None:
        record = Day(date=date)
        session.add(record)
        session.flush()
    return record


def initialize():
    if engine.dialect.name == "sqlite":
        Base.metadata.create_all(engine)
    with Session(engine) as s:
        if s.get(User, 1) is None:
            s.add(User(id=1))
            ensure_day(s, today())
            for title, category, minutes in [
                ("Solve two sliding window problems", "DSA", 45),
                ("Design a URL shortener", "System Design", 40),
                ("Revise SQL joins and indexing", "DBMS", 30),
                ("Practice a project walkthrough", "Interview", 20),
                ("Review FastAPI dependencies", "Backend", 25),
            ]:
                s.add(Task(date=today(), title=title, category=category, minutes=minutes))
            s.commit()
