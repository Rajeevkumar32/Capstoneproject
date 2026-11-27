from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import User
from ..schemas import UserSignup, UserLogin, Token
from ..auth import hash_password, verify_password, create_access_token
from ..services.logger import log_activity

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/signup", response_model=Token)
def signup(data: UserSignup, request: Request, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == data.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    if data.role not in ("citizen", "admin", "analyst"):
        data.role = "citizen"

    user = User(
        name=data.name,
        email=data.email,
        password_hash=hash_password(data.password),
        role=data.role,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token({"sub": str(user.id), "role": user.role})

    log_activity(
        db,
        user_id=user.id,
        action="signup",
        details=f"New {user.role} signed up: {user.email}",
        ip_address=request.client.host if request.client else None,
    )

    return {"access_token": token, "token_type": "bearer", "user": user}


@router.post("/login", response_model=Token)
def login(data: UserLogin, request: Request, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email).first()
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    token = create_access_token({"sub": str(user.id), "role": user.role})

    log_activity(
        db,
        user_id=user.id,
        action="login",
        details=f"{user.role} logged in: {user.email}",
        ip_address=request.client.host if request.client else None,
    )

    return {"access_token": token, "token_type": "bearer", "user": user}


@router.post("/login/form", response_model=Token, include_in_schema=False)
def login_form(
    form_data: OAuth2PasswordRequestForm = Depends(),
    request: Request = None,
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.email == form_data.username).first()
    if not user or not verify_password(form_data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    token = create_access_token({"sub": str(user.id), "role": user.role})

    log_activity(
        db,
        user_id=user.id,
        action="login",
        details=f"{user.role} logged in (Swagger): {user.email}",
        ip_address=request.client.host if request and request.client else None,
    )

    return {"access_token": token, "token_type": "bearer", "user": user}