from sqlalchemy import Boolean, Column, DateTime, Integer, String, create_engine
from sqlalchemy.orm import Mapped, mapped_column, sessionmaker, DeclarativeBase
from datetime import datetime, timezone
import os
from dotenv import load_dotenv

load_dotenv()
DATABASE_URL = os.getenv("DATABASE_URL")

engine = create_engine(url=DATABASE_URL,
    connect_args={"check_same_thread": False})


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
    firstname = Column(String)
    lastname = Column(String)
    username = Column(String, unique=True)
    password = Column(String)
    email = Column(String)
    acc_created = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )
    profile_image = mapped_column(
        String,
        nullable=True
    )

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

