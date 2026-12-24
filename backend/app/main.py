from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .generator import generate_password, generate_passphrase
from .analyzer import audit_password_strength
from .hibp_client import check_pwned_k_anonymity

app = FastAPI(
    title="KeyGuard Security & Credential Audit API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class PasswordGenerateRequest(BaseModel):
    length: int = Field(default=16, ge=6, le=128)
    use_upper: bool = True
    use_lower: bool = True
    use_digits: bool = True
    use_symbols: bool = True
    exclude_ambiguous: bool = False


class PassphraseGenerateRequest(BaseModel):
    word_count: int = Field(default=5, ge=3, le=12)
    separator: str = Field(default="-", max_length=3)
    capitalize: bool = True
    include_number: bool = True


class AuditRequest(BaseModel):
    password: str = Field(default="", max_length=256)
    check_breach: bool = True


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "KeyGuard API"}


@app.post("/api/generate/password")
def create_password(req: PasswordGenerateRequest):
    try:
        pwd, pool_size = generate_password(
            length=req.length,
            use_upper=req.use_upper,
            use_lower=req.use_lower,
            use_digits=req.use_digits,
            use_symbols=req.use_symbols,
            exclude_ambiguous=req.exclude_ambiguous,
        )
        audit = audit_password_strength(pwd)
        return {"credential": pwd, "pool_size": pool_size, "audit": audit}
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err))


@app.post("/api/generate/passphrase")
def create_passphrase(req: PassphraseGenerateRequest):
    try:
        phrase, word_pool = generate_passphrase(
            word_count=req.word_count,
            separator=req.separator,
            capitalize=req.capitalize,
            include_number=req.include_number,
        )
        audit = audit_password_strength(phrase)
        return {"credential": phrase, "pool_size": word_pool, "audit": audit}
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err))


@app.post("/api/audit")
async def audit_credential(req: AuditRequest):
    strength = audit_password_strength(req.password)
    breach = (
        await check_pwned_k_anonymity(req.password)
        if req.check_breach and req.password
        else {"checked": False, "breached": False, "count": 0, "error": None}
    )
    return {"strength": strength, "breach": breach}
