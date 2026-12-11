from sqlalchemy import (Column,Integer,String,Date,Numeric)

from .database import Base

class Patient(Base):
    
    __tablename__ = "patients"
    
    id = Column(Integer,primary_key=True, index=True)
    
    name = Column(String(150),nullable=False)
    age = Column(Integer,nullable=False)
    gender = Column(String(20))
    
    blood_type = Column(String(10))
    medical_condition = Column(String(150))
    
    date_of_admission = Column(Date)
    doctor = Column(String(150))
    hospital = Column(String(200))
    
    insurance_provider = Column(String(150))
    billing_amount = Column(Numeric(12,2))
    room_number = Column(Integer)
    
    admission_type = Column(String(50))
    discharge_date = Column(Date)
    
    medication = Column(String(150))
    test_results = Column(String(150))
    
    