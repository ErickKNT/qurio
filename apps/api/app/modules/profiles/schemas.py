from typing import List, Optional
from pydantic import BaseModel, Field

from app.modules.certificates.schemas import CertificateDTO


class ProfileSharingSettingsDTO(BaseModel):
    is_public_profile: bool = False
    public_slug: Optional[str] = None
    public_url: Optional[str] = None
    suggested_slug: str


class ProfileSharingUpdateRequest(BaseModel):
    is_public_profile: bool
    public_slug: Optional[str] = Field(default=None, max_length=60)


class PublicTrackProgressDTO(BaseModel):
    track_id: str
    title: str
    slug: str
    completed_exercises: int
    total_exercises: int
    progress_percent: int


class PublicAchievementDTO(BaseModel):
    id: str
    name: str
    description: str
    icon: str
    category: str
    unlocked_at: Optional[str] = None


class PublicDailyActivityDTO(BaseModel):
    activity_date: str
    exercises_solved: int
    xp_earned: int


class PublicProfileDTO(BaseModel):
    """
    DTO público estrictamente acotado para /u/:slug.
    INVARIANTE DE SEGURIDAD: No incluir email, id/user_id, username (derivado de correo),
    role ni submitted_sql.
    """

    public_slug: str
    display_name: str
    avatar_url: Optional[str] = None
    bio: Optional[str] = None
    level: int = 1
    xp: int = 0
    current_streak_days: int = 0
    max_streak_days: int = 0
    member_since: str
    completed_exercises: int = 0
    total_exercises: int = 88
    tracks: List[PublicTrackProgressDTO] = Field(default_factory=list)
    certificates: List[CertificateDTO] = Field(default_factory=list)
    achievements: List[PublicAchievementDTO] = Field(default_factory=list)
    daily_activity: List[PublicDailyActivityDTO] = Field(default_factory=list)
