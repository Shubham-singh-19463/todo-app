from fastapi import Depends, HTTPException, Header
from pydantic import BaseModel, ConfigDict, EmailStr, Field
from datetime import datetime, timedelta, timezone
from jose import jwt
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pwdlib import PasswordHash
import os
from dotenv import load_dotenv

load_dotenv()
SECRET_KEY = os.getenv("SECRET_KEY")

ALGORITHM = "HS256"

# ALL Models Here ---->>
class TodoModel(BaseModel):
    message: str | None = None
    completed: bool | None = None

class SignUpModel(BaseModel):
    firstname : str
    lastname : str
    username : str
    password : str
    email : EmailStr


class LoginModel(BaseModel):
    username : str
    password : str


def create_token(data : dict):
    exp= datetime.now(timezone.utc) + timedelta(minutes=30)
    data.update({"exp":exp})
    token = jwt.encode(data, SECRET_KEY, ALGORITHM)

    return token

security = HTTPBearer()

def decode_token(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    try:
        token = credentials.credentials

        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        return int(payload["sub"])

    except Exception:
        raise HTTPException(
            status_code=401,
            detail="Unauthorized user"
        )


password_hash = PasswordHash.recommended()

def hash_password(password: str):
    return password_hash.hash(password)

def verify_password(plain_password: str, hashed_password: str):
    return password_hash.verify(plain_password, hashed_password)

class UserResponse(BaseModel):
    id: int
    username: str

    model_config = ConfigDict(from_attributes=True)