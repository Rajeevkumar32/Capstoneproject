from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime

# ---------- AUTH ----------
class UserSignup(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: Optional[str] = "citizen"
    security_question: Optional[str] = None
    security_answer: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserOut(BaseModel):
    id: int
    name: str
    email: EmailStr
    role: str
    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserOut
# ---------- COMPLAINT ----------
class ComplaintCreate(BaseModel):
    category: str
    description: str
    location: Optional[str] = None

class ComplaintOut(BaseModel):
    id: int
    user_id: int
    category: str
    description: str
    location: Optional[str]
    photo_url: Optional[str]
    voice_note_url: Optional[str]
    status: str
    created_at: datetime
    class Config:
        from_attributes = True

class ComplaintStatusUpdate(BaseModel):
    status: str
# ---------- PASSWORD RESET ----------
class ForgotPasswordRequest(BaseModel):
    email: EmailStr

class ForgotPasswordVerify(BaseModel):
    email: EmailStr
    answer: str

class ForgotPasswordReset(BaseModel):
    email: EmailStr
    answer: str
    new_password: str