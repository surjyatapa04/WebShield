import dns.resolver
import secrets
import os
from datetime import datetime, timedelta, timezone

import jwt
from pwdlib import PasswordHash

from fastapi import (
    FastAPI,
    Depends,
    HTTPException,
    status,
    BackgroundTasks
)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import StreamingResponse
from sqlalchemy import text, select
from urllib.parse import urlsplit
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from sqlalchemy import func
from backend.database import engine, Base, get_db, SessionLocal
from backend import models, schemas
from backend.scanner_service import (
    run_security_scan,
    calculate_security_score
)
from backend.assistant_service import generate_security_explanation
from backend.gemini_service import generate_ai_response
from backend.pdf_service import generate_scan_pdf
app = FastAPI(
    title="WebShield API",
    description="Web application security assessment platform",
    version="1.0.0"
)

CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
# Password hashing
password_hash = PasswordHash.recommended()


# JWT configuration
JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(
    os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30")
)

if not JWT_SECRET_KEY:
    raise RuntimeError("JWT_SECRET_KEY is missing from .env")


# Read Bearer tokens from API requests
bearer_scheme = HTTPBearer(auto_error=False)


# Create database tables
@app.on_event("startup")
def create_database_tables():
    Base.metadata.create_all(bind=engine)


# Homepage
@app.get("/")
def home():
    return {
        "message": "Welcome to WebShield API"
    }


# Database health check
@app.get("/api/health")
def health():
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))

    return {
        "success": True,
        "project": "WebShield",
        "server": "Online",
        "database": "Connected"
    }


# User registration
@app.post(
    "/api/auth/register",
    response_model=schemas.UserResponse,
    status_code=status.HTTP_201_CREATED
)
def register_user(
    user: schemas.UserCreate,
    db: Session = Depends(get_db)
):

    normalized_email = str(user.email).strip().lower()

    existing_user = db.scalar(
        select(models.User).where(
            models.User.email == normalized_email
        )
    )

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email is already registered"
        )

    hashed_password = password_hash.hash(user.password)

    new_user = models.User(
        full_name=user.full_name.strip(),
        email=normalized_email,
        password_hash=hashed_password
    )

    db.add(new_user)

    try:
        db.commit()
        db.refresh(new_user)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email is already registered"
        )

    return new_user


# Generate JWT access token
def create_access_token(user_id: int):

    expire_time = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": str(user_id),
        "exp": expire_time
    }

    token = jwt.encode(
        payload,
        JWT_SECRET_KEY,
        algorithm=JWT_ALGORITHM
    )

    return token


# User login
@app.post(
    "/api/auth/login",
    response_model=schemas.TokenResponse
)
def login_user(
    user: schemas.UserLogin,
    db: Session = Depends(get_db)
):

    normalized_email = str(user.email).strip().lower()

    existing_user = db.scalar(
        select(models.User).where(
            models.User.email == normalized_email
        )
    )

    if not existing_user or not password_hash.verify(
        user.password,
        existing_user.password_hash
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"}
        )

    if not existing_user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is inactive"
        )

    access_token = create_access_token(existing_user.id)

    return {
        "access_token": access_token,
        "token_type": "bearer"
    }


# Verify JWT and identify logged-in user
def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db)
):

    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
            headers={"WWW-Authenticate": "Bearer"}
        )

    try:
        payload = jwt.decode(
            credentials.credentials,
            JWT_SECRET_KEY,
            algorithms=[JWT_ALGORITHM]
        )

        user_id = int(payload["sub"])

    except (jwt.InvalidTokenError, KeyError, TypeError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"}
        )

    current_user = db.get(models.User, user_id)

    if not current_user or not current_user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or inactive"
        )

    return current_user


# Protected user profile API
@app.get("/api/auth/me", response_model=schemas.UserResponse)
def get_my_profile(current_user: models.User = Depends(get_current_user)):
    return current_user


@app.patch("/api/auth/me", response_model=schemas.UserResponse)
def update_my_profile(
    profile: schemas.UserProfileUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    normalized_email = str(profile.email).strip().lower()

    existing_user = db.scalar(
        select(models.User).where(
            models.User.email == normalized_email,
            models.User.id != current_user.id
        )
    )

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="Email address is already in use"
        )

    current_user.full_name = profile.full_name.strip()
    current_user.email = normalized_email

    try:
        db.commit()
        db.refresh(current_user)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Email address is already in use"
        )

    return current_user


@app.post("/api/auth/change-password")
def change_my_password(
    data: schemas.PasswordChange,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    if not password_hash.verify(
        data.current_password,
        current_user.password_hash
    ):
        raise HTTPException(
            status_code=400,
            detail="Current password is incorrect"
        )

    if password_hash.verify(
        data.new_password,
        current_user.password_hash
    ):
        raise HTTPException(
            status_code=400,
            detail="New password must be different from current password"
        )

    current_user.password_hash = password_hash.hash(data.new_password)

    db.commit()

    return {"message": "Password updated successfully"}

@app.post(
    "/api/websites",
    response_model=schemas.WebsiteResponse,
    status_code=status.HTTP_201_CREATED
)
def register_website(
    website: schemas.WebsiteCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    website_url = str(website.url).strip()

    parsed_url = urlsplit(website_url)

    if parsed_url.scheme not in ("http", "https"):
        raise HTTPException(
            status_code=400,
            detail="Only HTTP and HTTPS URLs are allowed"
        )

    if not parsed_url.hostname or parsed_url.username or parsed_url.password:
        raise HTTPException(
            status_code=400,
            detail="Invalid website URL"
        )

    existing_website = db.scalar(
        select(models.Website).where(
            models.Website.user_id == current_user.id,
            models.Website.url == website_url
        )
    )

    if existing_website:
        raise HTTPException(
            status_code=409,
            detail="Website already registered"
        )

    new_website = models.Website(
        user_id=current_user.id,
        name=website.name.strip(),
        url=website_url,
        verification_status="pending",
        verification_token=secrets.token_urlsafe(32)
    )

    db.add(new_website)

    try:
        db.commit()
        db.refresh(new_website)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Website already registered"
        )

    return new_website

@app.get(
    "/api/websites",
    response_model=list[schemas.WebsiteResponse]
)
def get_my_websites(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    websites = db.scalars(
        select(models.Website).where(
            models.Website.user_id == current_user.id
        )
    ).all()

    return websites

@app.get("/api/websites/{website_id}/verification-instructions")
def get_verification_instructions(
    website_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    website = db.scalar(
        select(models.Website).where(
            models.Website.id == website_id,
            models.Website.user_id == current_user.id
        )
    )

    if not website:
        raise HTTPException(
            status_code=404,
            detail="Website not found"
        )

    if website.verification_status == "verified":
        raise HTTPException(
            status_code=400,
            detail="Website is already verified"
        )

    hostname = urlsplit(website.url).hostname

    return {
        "website_id": website.id,
        "website": website.name,
        "verification_status": website.verification_status,
        "record_type": "TXT",
        "record_name": f"_webshield-verification.{hostname}",
        "record_value": website.verification_token,
        "instructions": "Add this TXT record to your domain's DNS settings. Then request verification in WebShield."
    }

@app.post("/api/websites/{website_id}/verify")
def verify_website_ownership(
    website_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    website = db.scalar(
        select(models.Website).where(
            models.Website.id == website_id,
            models.Website.user_id == current_user.id
        )
    )

    if not website:
        raise HTTPException(
            status_code=404,
            detail="Website not found"
        )

    if website.verification_status == "verified":
        return {
            "success": True,
            "message": "Website is already verified",
            "verification_status": "verified"
        }

    if not website.verification_token:
        raise HTTPException(
            status_code=400,
            detail="Verification token is missing"
        )

    hostname = urlsplit(website.url).hostname

    if not hostname:
        raise HTTPException(
            status_code=400,
            detail="Invalid website hostname"
        )

    record_name = f"_webshield-verification.{hostname}"

    try:
        answers = dns.resolver.resolve(
            record_name,
            "TXT",
            lifetime=5
        )

        found_token = False

        for record in answers:
            txt_value = b"".join(record.strings).decode("utf-8")
            if txt_value == website.verification_token:
                found_token = True
                break

        if not found_token:
            return {
                "success": False,
                "message": "Verification TXT record not found or token does not match",
                "verification_status": "pending"
            }

        website.verification_status = "verified"
        db.commit()
        db.refresh(website)

        return {
            "success": True,
            "message": "Website ownership verified successfully",
            "verification_status": "verified"
        }

    except (
        dns.resolver.NXDOMAIN,
        dns.resolver.NoAnswer,
        dns.resolver.NoNameservers,
        dns.exception.Timeout
    ):
        return {
            "success": False,
            "message": "DNS TXT record not found. Please check your DNS settings.",
            "verification_status": "pending"
        }

def get_verified_website(
    website_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    website = db.scalar(
        select(models.Website).where(
            models.Website.id == website_id,
            models.Website.user_id == current_user.id
        )
    )

    if not website:
        raise HTTPException(
            status_code=404,
            detail="Website not found"
        )

    if website.verification_status != "verified":
        raise HTTPException(
            status_code=403,
            detail="Website ownership must be verified before scanning"
        )

    return website

@app.post(
    "/api/websites/{website_id}/scans",
    response_model=schemas.ScanResponse,
    status_code=status.HTTP_201_CREATED
)
def create_scan(
    website_id: int,
    background_tasks: BackgroundTasks,
    verified_website: models.Website = Depends(get_verified_website),
    db: Session = Depends(get_db)
):
    # 1. Create a new pending scan
    new_scan = models.Scan(
        website_id=verified_website.id,
        user_id=verified_website.user_id,
        status="pending"
    )

    db.add(new_scan)
    db.commit()
    db.refresh(new_scan)

    # 2. Schedule the actual scan to run in the background
    background_tasks.add_task(
        run_scan_in_background,
        new_scan.id,
        verified_website.url
    )

    # 3. Return immediately without waiting for the scan
    return new_scan
def save_scan_findings(
    scan_id: int,
    findings: list,
    db: Session
):
    """
    Save security-header findings for a scan.
    """

    saved_findings = []

    for finding in findings:

        new_finding = models.Finding(
            scan_id=scan_id,
            header=finding["header"],
            status=finding["status"],
            severity=finding["severity"],
            description=finding["description"],
            recommendation=finding["recommendation"]
        )

        db.add(new_finding)
        saved_findings.append(new_finding)

    db.commit()

    for saved_finding in saved_findings:
        db.refresh(saved_finding)

    return saved_findings
def run_scan_in_background(
    scan_id: int,
    website_url: str
):
    """
    Execute a security scan and update its progress.
    """

    import logging

    db = SessionLocal()

    try:
        # 1. Retrieve the scan record
        scan = db.get(models.Scan, scan_id)

        if not scan:
            return

        # 2. Initialize scanning
        scan.status = "running"
        scan.progress = 10
        scan.current_stage = "Initializing scan"
        scan.started_at = datetime.now(timezone.utc)

        db.commit()

        # 3. Begin security assessment
        scan.progress = 30
        scan.current_stage = "Checking security headers"

        db.commit()

        # 4. Execute the existing security scanner
        scan_result = run_security_scan(website_url)

        # 5. Update progress before saving findings
        scan = db.get(models.Scan, scan_id)

        scan.progress = 80
        scan.current_stage = "Saving findings"

        db.commit()

        # 6. Save actual security findings
        save_scan_findings(
            scan_id,
            scan_result["findings"],
            db
        )

        # 7. Mark scan as completed

# 7. Mark scan as completed
        scan = db.get(models.Scan, scan_id)

        if scan:
    # Calculate and save the security score
            scan.security_score = calculate_security_score(
            scan_result["findings"]
            )

            scan.status = "completed"
            scan.progress = 100
            scan.current_stage = "Completed"
            scan.completed_at = datetime.now(timezone.utc)

            db.commit()


    except Exception:
        logging.exception(
            "Background scan failed for scan ID %s",
            scan_id
        )

        # 8. Mark scan as failed
        db.rollback()

        failed_scan = db.get(models.Scan, scan_id)

        if failed_scan:
            failed_scan.status = "failed"
            failed_scan.current_stage = "Scan failed"
            failed_scan.completed_at = datetime.now(timezone.utc)

            db.commit()

    finally:
        # 9. Close database session
        db.close()
@app.get(
    "/api/scans/{scan_id}/findings",
    response_model=list[schemas.FindingResponse]
)
def get_scan_findings(
    scan_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Check whether this scan belongs to the logged-in user
    scan = db.scalar(
        select(models.Scan).where(
            models.Scan.id == scan_id,
            models.Scan.user_id == current_user.id
        )
    )

    if not scan:
        raise HTTPException(
            status_code=404,
            detail="Scan not found"
        )

    # Retrieve findings belonging to this scan
    findings = db.scalars(
        select(models.Finding).where(
            models.Finding.scan_id == scan_id
        )
    ).all()

    return findings

@app.get("/api/scans/{scan_id}/report")
def download_scan_report(
    scan_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # 1. Verify scan ownership
    scan = db.scalar(
        select(models.Scan).where(
            models.Scan.id == scan_id,
            models.Scan.user_id == current_user.id
        )
    )

    if not scan:
        raise HTTPException(
            status_code=404,
            detail="Scan not found"
        )

    # 2. Only completed scans can generate reports
    if scan.status != "completed":
        raise HTTPException(
            status_code=400,
            detail="Reports are available only for completed scans."
        )

    # 3. Retrieve the website owned by this user
    website = db.scalar(
        select(models.Website).where(
            models.Website.id == scan.website_id,
            models.Website.user_id == current_user.id
        )
    )

    if not website:
        raise HTTPException(
            status_code=404,
            detail="Website not found"
        )

    # 4. Retrieve findings belonging to this scan
    findings = db.scalars(
        select(models.Finding).where(
            models.Finding.scan_id == scan_id
        )
    ).all()

    # 5. Generate PDF
    pdf_bytes = generate_scan_pdf(
        website=website,
        scan=scan,
        findings=findings,
        user=current_user
    )

    # 6. Return downloadable PDF
    return StreamingResponse(
        iter([pdf_bytes]),
        media_type="application/pdf",
        headers={
            "Content-Disposition": (
                f'attachment; filename="WebShield_Scan_Report_{scan_id}.pdf"'
            )
        }
    )

@app.get(
    "/api/websites/{website_id}/scans",
    response_model=list[schemas.ScanResponse]
)
def get_website_scan_history(
    website_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Check website ownership
    website = db.query(models.Website).filter(
        models.Website.id == website_id,
        models.Website.user_id == current_user.id
    ).first()

    if not website:
        raise HTTPException(
            status_code=404,
            detail="Website not found"
        )

    # Get the website's scan history
    scans = db.query(models.Scan).filter(
        models.Scan.website_id == website_id,
        models.Scan.user_id == current_user.id
    ).order_by(
        models.Scan.created_at.desc()
    ).all()

    return scans

@app.get(
    "/api/scans/{scan_id}",
    response_model=schemas.ScanResponse
)
def get_scan_details(
    scan_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    scan = db.query(models.Scan).filter(
        models.Scan.id == scan_id,
        models.Scan.user_id == current_user.id
    ).first()

    if not scan:
        raise HTTPException(
            status_code=404,
            detail="Scan not found"
        )

    return scan
@app.get(
    "/api/dashboard/stats",
    response_model=schemas.DashboardStatsResponse
)
def get_dashboard_stats(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    total_websites = db.query(
        func.count(models.Website.id)
    ).filter(
        models.Website.user_id == current_user.id
    ).scalar() or 0

    total_scans = db.query(
        func.count(models.Scan.id)
    ).filter(
        models.Scan.user_id == current_user.id
    ).scalar() or 0

    completed_scans = db.query(
        func.count(models.Scan.id)
    ).filter(
        models.Scan.user_id == current_user.id,
        models.Scan.status == "completed"
    ).scalar() or 0

    failed_scans = db.query(
        func.count(models.Scan.id)
    ).filter(
        models.Scan.user_id == current_user.id,
        models.Scan.status == "failed"
    ).scalar() or 0

    total_findings = db.query(
        func.count(models.Finding.id)
    ).join(
        models.Scan,
        models.Finding.scan_id == models.Scan.id
    ).filter(
        models.Scan.user_id == current_user.id
    ).scalar() or 0

    return {
        "total_websites": total_websites,
        "total_scans": total_scans,
        "completed_scans": completed_scans,
        "failed_scans": failed_scans,
        "total_findings": total_findings
    }

@app.get("/api/scans/{scan_id}/assistant")
def get_scan_assistant(
    scan_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Verify scan ownership
    scan = db.query(models.Scan).filter(
        models.Scan.id == scan_id,
        models.Scan.user_id == current_user.id
    ).first()

    if not scan:
        raise HTTPException(
            status_code=404,
            detail="Scan not found"
        )

    # Only explain completed scans
    if scan.status != "completed":
        raise HTTPException(
            status_code=400,
            detail="Assistant is available only for completed scans."
        )

    # Retrieve all findings for this scan
    findings = db.query(models.Finding).filter(
        models.Finding.scan_id == scan_id
    ).all()

    # Generate evidence-based explanation
    explanation = generate_security_explanation(
        findings,
        scan.security_score
    )

    return explanation
# ==========================================
# WEBShield AI — CHAT CONVERSATIONS
# ==========================================

@app.post(
    "/api/chat/conversations",
    response_model=schemas.ChatConversationResponse,
    status_code=201
)
def create_chat_conversation(
    conversation_data: schemas.ChatConversationCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # If a scan is attached, verify ownership and completion.
    if conversation_data.scan_id is not None:

        scan = db.query(models.Scan).filter(
            models.Scan.id == conversation_data.scan_id,
            models.Scan.user_id == current_user.id
        ).first()

        if not scan:
            raise HTTPException(
                status_code=404,
                detail="Scan not found"
            )

        if scan.status != "completed":
            raise HTTPException(
                status_code=400,
                detail="Chat is available only for completed scans."
            )

    conversation = models.ChatConversation(
        user_id=current_user.id,
        scan_id=conversation_data.scan_id,
        title=conversation_data.title
    )

    db.add(conversation)
    db.commit()
    db.refresh(conversation)

    return conversation
@app.get(
    "/api/chat/conversations",
    response_model=list[schemas.ChatConversationResponse]
)
def get_chat_conversations(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    conversations = db.query(
        models.ChatConversation
    ).filter(
        models.ChatConversation.user_id == current_user.id
    ).order_by(
        models.ChatConversation.updated_at.desc()
    ).all()

    return conversations
@app.get(
    "/api/chat/conversations/{conversation_id}/messages",
    response_model=list[schemas.ChatMessageResponse]
)
def get_chat_messages(
    conversation_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    conversation = db.query(
        models.ChatConversation
    ).filter(
        models.ChatConversation.id == conversation_id,
        models.ChatConversation.user_id == current_user.id
    ).first()

    if not conversation:
        raise HTTPException(
            status_code=404,
            detail="Conversation not found"
        )

    messages = db.query(
        models.ChatMessage
    ).filter(
        models.ChatMessage.conversation_id == conversation_id
    ).order_by(
        models.ChatMessage.created_at.asc(),
        models.ChatMessage.id.asc()
    ).all()

    return messages

@app.post(
    "/api/chat/conversations/{conversation_id}/messages",
    response_model=schemas.ChatMessageResponse,
    status_code=201
)
def send_chat_message(
    conversation_id: int,
    message_data: schemas.ChatMessageCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # 1. Verify conversation ownership
    conversation = db.query(
        models.ChatConversation
    ).filter(
        models.ChatConversation.id == conversation_id,
        models.ChatConversation.user_id == current_user.id
    ).first()

    if not conversation:
        raise HTTPException(
            status_code=404,
            detail="Conversation not found"
        )

    # 2. Retrieve trusted scan evidence from the database
    scan_context = None

    if conversation.scan_id is not None:

        scan = db.query(models.Scan).filter(
            models.Scan.id == conversation.scan_id,
            models.Scan.user_id == current_user.id
        ).first()

        if not scan:
            raise HTTPException(
                status_code=404,
                detail="Scan not found"
            )

        if scan.status != "completed":
            raise HTTPException(
                status_code=400,
                detail="Assistant is available only for completed scans."
            )

        findings = db.query(models.Finding).filter(
            models.Finding.scan_id == scan.id
        ).all()

        scan_context = {
            "scan_available": True,
            "scan_id": scan.id,
            "security_score": scan.security_score,
            "findings": [
                {
                    "header": finding.header,
                    "status": finding.status,
                    "severity": finding.severity,
                    "description": finding.description,
                    "recommendation": finding.recommendation
                }
                for finding in findings
            ]
        }

    # 3. Retrieve the most recent 12 messages
    recent_messages = db.query(
        models.ChatMessage
    ).filter(
        models.ChatMessage.conversation_id == conversation_id
    ).order_by(
        models.ChatMessage.id.desc()
    ).limit(12).all()

    recent_messages.reverse()

    conversation_history = [
        {
            "role": item.role,
            "content": item.content
        }
        for item in recent_messages
    ]

    # 4. Generate the AI response
    try:
        ai_answer = generate_ai_response(
            message=message_data.message,
            conversation_history=conversation_history,
            scan_context=scan_context
        )

    except Exception as exc:
        db.rollback()

        print(
            f"Gemini API diagnostic: "
            f"{type(exc).__name__}: {exc}"
        )

        raise HTTPException(
            status_code=503,
            detail="The AI assistant is temporarily unavailable. Please try again."
        )
    # 5. Save the user's message and AI response
    try:
        user_message = models.ChatMessage(
            conversation_id=conversation_id,
            role="user",
            content=message_data.message
        )

        assistant_message = models.ChatMessage(
            conversation_id=conversation_id,
            role="assistant",
            content=ai_answer
        )

        db.add(user_message)
        db.add(assistant_message)

        # Automatically title the conversation from its first message
        if conversation.title == "New conversation":
            conversation.title = message_data.message[:150]

        db.commit()
        db.refresh(assistant_message)

        return assistant_message

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to save the conversation. Please try again."
        )
