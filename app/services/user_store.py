import uuid
from datetime import datetime, timezone
from dataclasses import dataclass, field
from passlib.context import CryptContext

pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")

_store: dict[str, "User"] = {}


@dataclass
class User:
    id: str
    email: str
    hashed_password: str
    role: str
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))


def create_user(email: str, password: str, role: str = "user") -> User:
    if email in _store:
        raise ValueError("Email already registered")
    user = User(
        id=str(uuid.uuid4()),
        email=email,
        hashed_password=pwd_ctx.hash(password),
        role=role,
    )
    _store[email] = user
    return user


def find_by_email(email: str) -> "User | None":
    return _store.get(email)


def verify_password(user: User, password: str) -> bool:
    return pwd_ctx.verify(password, user.hashed_password)
