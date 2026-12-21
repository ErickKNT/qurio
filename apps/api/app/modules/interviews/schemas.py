from datetime import datetime
from typing import List, Literal, Optional
from pydantic import BaseModel, Field

from app.modules.runner.schemas import EvaluationResponse, ExecutionResult

InterviewStatus = Literal["in_progress", "completed", "expired"]
InterviewSeniority = Literal["Junior", "Mid", "Senior"]


class InterviewTemplateSummary(BaseModel):
    id: str
    title: str
    seniority: InterviewSeniority
    description: str
    duration_minutes: int
    duration_seconds: int
    challenge_count: int
    pool_size: int = 3
    skills: List[str]


class InterviewChallengePublic(BaseModel):
    id: str
    order: int
    title: str
    prompt: str
    skill_tag: str
    expected_columns: List[str]
    check_order: bool = True
    passed: bool = False
    attempts_count: int = 0
    failed_attempts: int = 0
    last_sql: str = ""
    seconds_to_pass: Optional[int] = None
    feedback_note: Optional[str] = None
    reference_solution: Optional[str] = None
    explanation: Optional[str] = None
    quality_notes: List[str] = Field(default_factory=list)
    recommended_track_slug: Optional[str] = None
    recommended_module_label: Optional[str] = None


class InterviewSessionSummary(BaseModel):
    id: str
    template_id: str
    template_title: str
    seniority: InterviewSeniority
    status: InterviewStatus
    started_at: datetime
    expires_at: datetime
    finished_at: Optional[datetime] = None
    duration_seconds: int
    elapsed_seconds: int
    remaining_seconds: int
    score: int = Field(ge=0, le=100)
    passed_count: int
    total_challenges: int


class InterviewSessionDetail(InterviewSessionSummary):
    time_feedback: Optional[str] = None
    overall_feedback: Optional[str] = None
    challenges: List[InterviewChallengePublic]


class StartSessionRequest(BaseModel):
    template_id: str = Field(..., min_length=1, max_length=64)


class InterviewQueryRequest(BaseModel):
    challenge_id: str = Field(..., min_length=1, max_length=64)
    sql: str = Field(..., min_length=1, max_length=10000)


class InterviewRunResponse(BaseModel):
    execution: ExecutionResult
    remaining_seconds: int


class InterviewSubmitResponse(BaseModel):
    evaluation: EvaluationResponse
    challenge_passed: bool
    attempts_count: int
    failed_attempts: int
    session_completed: bool
    remaining_seconds: int
    session: Optional[InterviewSessionDetail] = None
