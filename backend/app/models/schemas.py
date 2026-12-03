from pydantic import BaseModel, Field, StringConstraints
from typing import Annotated, List, Optional, Dict, Any

# Shared input constraints. Whitespace is stripped before the length checks,
# so "   " is rejected as empty. Lengths match the database columns.
Name255 = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=255)]
OptionalText100 = Annotated[str, StringConstraints(strip_whitespace=True, max_length=100)]
StudentIdText = Annotated[str, StringConstraints(strip_whitespace=True, max_length=50)]

MAX_ITEMS = 500
MAX_CHOICES = 10
CHOICE_LABELS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"]


class TemplateCreate(BaseModel):
    name: Name255
    examType: OptionalText100 = "Quiz"
    numItems: int = Field(ge=1, le=MAX_ITEMS)
    numChoices: int = Field(ge=2, le=MAX_CHOICES)
    classroom_id: int
    layout_data: Optional[Dict[str, Any]] = None

class AnswerKeyUpdate(BaseModel):
    answer_key: List[str] = Field(max_length=MAX_ITEMS)
    confirmed: bool = False
    regrade: bool = False
    
class TemplateResponse(BaseModel):
    id: int
    name: str
    exam_type: Optional[str]
    num_items: int
    num_choices: int
    layout_blueprint: Optional[Dict[str, Any]] = None 
    answer_key: List[str] = []

    class Config:
        from_attributes = True

class QuotaMetrics(BaseModel):
    current: int
    limit: int
    remaining: int
    percent_used: float

class StorageUsageResponse(BaseModel):
    scans: QuotaMetrics
    records: QuotaMetrics

    class Config:
        from_attributes = True