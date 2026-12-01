import os
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker


def get_database_url() -> str:
    url = os.getenv("DATABASE_URL")
    if not url:
        host = os.getenv("SQL_HOST", "localhost")
        port = os.getenv("SQL_PORT", "5432")
        name = os.getenv("SQL_DB_NAME", "sj_group_db")
        user = os.getenv("SQL_USER", "sj_app_user")
        password = os.getenv("SQL_PASSWORD", "")
        return f"postgresql+psycopg://{user}:{password}@{host}:{port}/{name}"
    return url


class Base(DeclarativeBase):
    pass


engine = create_engine(get_database_url(), pool_pre_ping=True, future=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
