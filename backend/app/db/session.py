"""SQLite engine/session setup. demo.db lives at the repo root so the
Makefile and reset script can find it without importing the app."""

from __future__ import annotations

import os
from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

REPO_ROOT = Path(__file__).resolve().parents[3]
DB_PATH = Path(os.environ.get("KAL_AANA_DB_PATH", str(REPO_ROOT / "demo.db")))


def make_engine(db_path: Path = DB_PATH):
    return create_engine(f"sqlite:///{db_path}", connect_args={"check_same_thread": False})


_engine = make_engine()
SessionLocal = sessionmaker(bind=_engine, expire_on_commit=False)


def get_session() -> Session:
    return SessionLocal()


def get_db():
    """FastAPI dependency: yields a session, always closed after the request."""
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()
