from alembic import op
import sqlalchemy as sa

revision = "0001"
down_revision = None


def upgrade():
    op.create_table("days",
        sa.Column("date", sa.String(), primary_key=True),
        sa.Column("submitted_at", sa.String()),
        sa.Column("completion", sa.Integer()),
        sa.Column("summary", sa.String()),
    )
    op.create_table("drives",
        sa.Column("company", sa.String()),
        sa.Column("role", sa.String()),
        sa.Column("status", sa.String()),
        sa.Column("applied_on", sa.String()),
        sa.Column("oa_date", sa.String()),
        sa.Column("interview_date", sa.String()),
        sa.Column("package", sa.String()),
        sa.Column("notes", sa.String()),
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("archived", sa.Boolean()),
    )
    op.create_table("mock_sessions",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("started_at", sa.String()),
        sa.Column("kind", sa.String()),
        sa.Column("role", sa.String()),
        sa.Column("difficulty", sa.String()),
        sa.Column("context", sa.String()),
        sa.Column("ai", sa.Boolean()),
        sa.Column("revision", sa.Integer(), nullable=False),
    )
    op.create_table("users",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String()),
        sa.Column("freeze", sa.Boolean()),
    )
    op.create_table("drive_events",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("drive_id", sa.Integer(), sa.ForeignKey("drives.id")),
        sa.Column("status", sa.String()),
        sa.Column("happened_on", sa.String()),
        sa.Column("notes", sa.String()),
    )
    op.create_index("ix_drive_events_drive_id", "drive_events", ['drive_id'])
    op.create_table("learnings",
        sa.Column("date", sa.String(), sa.ForeignKey("days.date")),
        sa.Column("topic", sa.String()),
        sa.Column("notes", sa.String()),
        sa.Column("minutes", sa.Integer()),
        sa.Column("tags", sa.String()),
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("archived", sa.Boolean()),
    )
    op.create_index("ix_learnings_date", "learnings", ['date'])
    op.create_table("mock_feedback",
        sa.Column("session_id", sa.Integer(), sa.ForeignKey("mock_sessions.id"), primary_key=True),
        sa.Column("report", sa.JSON()),
    )
    op.create_table("mock_messages",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("session_id", sa.Integer(), sa.ForeignKey("mock_sessions.id")),
        sa.Column("role", sa.String()),
        sa.Column("content", sa.String()),
    )
    op.create_index("ix_mock_messages_session_id", "mock_messages", ['session_id'])
    op.create_table("tasks",
        sa.Column("date", sa.String(), sa.ForeignKey("days.date")),
        sa.Column("title", sa.String()),
        sa.Column("category", sa.String()),
        sa.Column("minutes", sa.Integer()),
        sa.Column("done", sa.Boolean()),
        sa.Column("done_at", sa.String()),
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("archived", sa.Boolean()),
    )
    op.create_index("ix_tasks_date", "tasks", ['date'])
    if op.get_bind().dialect.name == "postgresql":
        # Only a server-side owner should be able to access these tables.
        op.execute("ALTER TABLE days ENABLE ROW LEVEL SECURITY")
        op.execute("ALTER TABLE drives ENABLE ROW LEVEL SECURITY")
        op.execute("ALTER TABLE mock_sessions ENABLE ROW LEVEL SECURITY")
        op.execute("ALTER TABLE users ENABLE ROW LEVEL SECURITY")
        op.execute("ALTER TABLE drive_events ENABLE ROW LEVEL SECURITY")
        op.execute("ALTER TABLE learnings ENABLE ROW LEVEL SECURITY")
        op.execute("ALTER TABLE mock_feedback ENABLE ROW LEVEL SECURITY")
        op.execute("ALTER TABLE mock_messages ENABLE ROW LEVEL SECURITY")
        op.execute("ALTER TABLE tasks ENABLE ROW LEVEL SECURITY")


def downgrade():
    op.drop_table("tasks")
    op.drop_table("mock_messages")
    op.drop_table("mock_feedback")
    op.drop_table("learnings")
    op.drop_table("drive_events")
    op.drop_table("users")
    op.drop_table("mock_sessions")
    op.drop_table("drives")
    op.drop_table("days")
