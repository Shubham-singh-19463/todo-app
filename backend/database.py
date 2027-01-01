from sqlalchemy import Boolean, Column, DateTime, Integer, String, create_engine
from sqlalchemy.orm import Mapped, mapped_column, sessionmaker, DeclarativeBase
from datetime import datetime, timezone
import os
from dotenv import load_dotenv

load_dotenv()
DATABASE_URL = os.getenv("DATABASE_URL")

engine = create_engine(url=DATABASE_URL,
     pool_pre_ping=True)


class Base(DeclarativeBase):
    pass

class ToDo(Base):
    __tablename__ = "todo"
    id: Mapped[int] = mapped_column(
        Integer, primary_key=True, index=True
    )

    title: Mapped[str] = mapped_column(String(200))
    user_id : Mapped[int] = mapped_column(Integer)
    completed : Mapped[bool] = mapped_column(Boolean, default=False)
    

class User(Base):
    __tablename__ = "user"

    id = Column(Integer, primary_key=True, index=True)

    firstname = Column(String(50), nullable=False)
    lastname = Column(String(50), nullable=False)

    username = Column(String(30), unique=True, index=True, nullable=False)

    password = Column(String(255), nullable=False)

    email = Column(String(255), index=True, nullable=False)

    acc_created = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    profile_image = mapped_column(
        String(255),
        nullable=True
    )



SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

Base.metadata.create_all(bind=engine)

def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()