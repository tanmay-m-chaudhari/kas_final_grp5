from fastapi import APIRouter, HTTPException, status, Depends
from app.models.schemas import (
    RegisterRequest,
    LoginRequest,
    RefreshRequest,
    TokenResponse,
    AccessTokenResponse,
)
from app.services.user_store import create_user, find_by_email, verify_password
from app.services.token import sign_access_token, sign_refresh_token, verify_refresh_token
from app.middleware.auth import get_current_user

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(body: RegisterRequest):
    try:
        user = create_user(body.email, body.password, body.role)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    return TokenResponse(
        access_token=sign_access_token(user.id, user.email, user.role),
        refresh_token=sign_refresh_token(user.id, user.email, user.role),
        user={"id": user.id, "email": user.email, "role": user.role},
    )


@router.post("/login", response_model=TokenResponse)
def login(body: LoginRequest):
    user = find_by_email(body.email)
    if not user or not verify_password(user, body.password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    return TokenResponse(
        access_token=sign_access_token(user.id, user.email, user.role),
        refresh_token=sign_refresh_token(user.id, user.email, user.role),
        user={"id": user.id, "email": user.email, "role": user.role},
    )


@router.post("/refresh", response_model=AccessTokenResponse)
def refresh(body: RefreshRequest):
    try:
        payload = verify_refresh_token(body.refresh_token)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(exc)) from exc
    return AccessTokenResponse(
        access_token=sign_access_token(payload["sub"], payload["email"], payload["role"])
    )


@router.get("/me")
def me(current_user: dict = Depends(get_current_user)):
    return {"user": current_user}
