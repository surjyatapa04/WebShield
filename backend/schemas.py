from pydantic import AnyHttpUrl
from pydantic import BaseModel, EmailStr, Field, ConfigDict
from datetime import datetime

class UserCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserResponse(BaseModel):
    id: int
    full_name: str
    email: EmailStr
    role: str
    is_active: bool

    model_config = ConfigDict(from_attributes=True)
class UserProfileUpdate(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: EmailStr


class PasswordChange(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)

class TokenResponse(BaseModel):
    access_token: str
    token_type: str

class WebsiteCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    url: AnyHttpUrl


class WebsiteResponse(BaseModel):
    id: int
    user_id: int
    name: str
    url: str
    verification_status: str

    model_config = ConfigDict(from_attributes=True)
class ScanResponse(BaseModel):
    id: int
    website_id: int
    user_id: int
    status: str
    progress: int
    current_stage: str
    security_score: int | None = None
    created_at: datetime
    started_at: datetime | None
    completed_at: datetime | None

    model_config = ConfigDict(from_attributes=True)
class FindingResponse(BaseModel):
    id: int
    scan_id: int
    header: str
    status: str
    severity: str
    description: str
    recommendation: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
class DashboardStatsResponse(BaseModel):
    total_websites: int
    total_scans: int
    completed_scans: int
    failed_scans: int
    total_findings: int

# Chat API schemas

class ChatConversationCreate(BaseModel):
    scan_id: int | None = None
    title: str = Field(
        default="New conversation",
        min_length=1,
        max_length=150
    )


class ChatMessageCreate(BaseModel):
    message: str = Field(
        min_length=1,
        max_length=2000
    )


class ChatConversationResponse(BaseModel):
    id: int
    user_id: int
    scan_id: int | None
    title: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ChatMessageResponse(BaseModel):
    id: int
    conversation_id: int
    role: str
    content: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
