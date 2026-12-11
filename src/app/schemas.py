
from datetime import date
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class PatientBase(BaseModel):

    name: str = Field(min_length=1, max_length=150)
    age: int = Field(ge=0, le=130)
    gender: str | None = None

    blood_type: str | None = None
    medical_condition: str | None = None

    date_of_admission: date | None = None
    doctor: str | None = None
    hospital: str | None = None

    insurance_provider: str | None = None
    billing_amount: Decimal | None = None
    room_number: int | None = None

    admission_type: str | None = None
    discharge_date: date | None = None

    medication: str | None = None
    test_results: str | None = None


class PatientCreate(PatientBase):
    pass


class PatientUpdate(PatientBase):
    pass


class PatientOut(PatientBase):

    id: int

    model_config = ConfigDict(from_attributes=True)
