"""
Database connection utilities.

Provides centralized PostgreSQL connection handling for the backend.
Database connections should be obtained through this module rather than
created directly inside route handlers.
"""

from contextlib import contextmanager
from contextvars import ContextVar
from typing import Generator

import psycopg
from psycopg import Connection

from app.config import get_settings


def get_db_connection() -> Connection:
    """
    Create and return a PostgreSQL database connection.

    The connection URL is read from centralized application settings.
    """
    settings = get_settings()
    return psycopg.connect(settings.database_url)


def get_db() -> Generator[Connection, None, None]:
    """
    FastAPI dependency that provides a database connection.

    The connection is committed after successful request handling.
    If request handling raises an exception, the transaction is rolled back.
    The connection is always closed.
    """
    connection = get_db_connection()

    try:
        yield connection
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()

_active_transaction: ContextVar[Connection | None] = ContextVar("active_transaction", default=None)


@contextmanager
def repository_connection():
    """Join the current service transaction, or commit this repository call on success."""
    shared = _active_transaction.get()
    if shared is not None:
        yield shared
    else:
        with get_db_connection() as connection:
            yield connection


@contextmanager
def service_transaction():
    with repository_connection() as connection:
        token = _active_transaction.set(connection)
        try:
            yield connection
        finally:
            _active_transaction.reset(token)
