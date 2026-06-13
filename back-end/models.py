from sqlalchemy import Column, ForeignKey, Integer, String, ARRAY, DateTime
from datetime import datetime, timezone
from database import Base


class Users(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    username = Column(String, unique=True, index=True, nullable=False)
    password = Column(String, nullable=False)
    friends = Column(ARRAY(Integer))


class Messages(Base):
    __tablename__ = "messages"

    id = Column(Integer, primary_key=True)
    sender_id = Column(Integer, ForeignKey("users.id"), index=True)
    receiver_id = Column(Integer, ForeignKey("users.id"), index=True)
    content = Column(String)
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc))


class Requests(Base):
    __tablename__ = "requests"

    id = Column(Integer, primary_key=True)
    from_id = Column(Integer, ForeignKey("users.id"), index=True)
    to_id = Column(Integer, ForeignKey("users.id"), index=True)
