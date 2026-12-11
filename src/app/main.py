from fastapi import FastAPI,HTTPException, Response,Depends 
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from contextlib import asynccontextmanager

import json
from pathlib import Path 
from datetime import date 
from decimal import Decimal,InvalidOperation

from sqlalchemy.orm import Session 

from .database import (Base,engine,get_db,SessionLocal)
from . import models,schemas

BASE_DIR = Path(__file__).resolve().parents[2]
DATA_FILE = BASE_DIR / "data" / "healthcare_dataset.json"
FRONTEND_DIR = BASE_DIR / "template"






def import_patient_data():
    """This function is used to geerate the patient data which is in json format"""
    db = SessionLocal()
    
    try:
        if db.query(models.Patient).first():
            print("Patient records already exist. Import skipped.")
            return
        
        if not DATA_FILE.exists():
            print("patients.json file not found.")
            return
        
        with open(DATA_FILE,"r",encodeng="utf-8") as file:
            records = json.load(file)
            
        if isinstance(records,dict):
            records = [records]
            
        if not isinstance(records,list):
            raise ValueError("JSON must contain a patient object or array.")
        
        imported = 0
        
        for record in records:
            try:
                patient = models.Patient(
                    name = record["name"],
                    age = int(record["Age"]),
                    gender = record.get("Gender"),
                    blood_type = record.get("Blood Type"),
                    medical_condition = record.get("Medical Condition"),
                    
                    date_of_admission=(
                        date.fromisoformat(record["Date of Admission"])
                        if record.get("Date of Admission")
                        else None    
                    ),
                    
                    doctor = record.get("Doctor"),
                    hospital = record.get("Hospital"),
                    
                    insurance_provider = record.get("Insurance Provider"),
                    billing_amount = (
                        Decimal(str(record["Billing Amount"]))
                        if record.get("Billing Amount") is not None
                        else None
                    ),
                    
                    room_number=(
                        int(record["Room Number"])
                        if record.get("Room Number") is not None
                        else None
                    ),
                    
                    admission_type=record.get("Admission Type"),
                    
                    discharge_date = (
                        date.fromisoformat(record["Discharge Date"])
                        if record.get("Discharge Date")
                        else None
                    ),
                        
                    medication = record.get("Medication"),
                    test_results = record.get("Test Results")
                )             
            except(KeyError,ValueError,TypeError,InvalidOperation,) as error:
                print("Skipping invalid patient record:",error)
                
            db.commit()
            print(f"Successfully imported {imported} patient records.")
            
    except Exception as error:
        db.rollback()
        print("Patient import Failed:",error)
    finally:
        db.close()
        
@asynccontextmanager
async def lifespan(app:FastAPI):
    print("Starting Patient Record Management APi....")
    Base.metadata.create_all(bind=engine)
    import_patient_data()
    print("Patient API started Successfully.")
    yield
    print("Shutting down Patient Record Management API...")
    

            
app = FastAPI( title = "Patient Record Management",
            description = "API for managing Patient Records",
            version="1.0.0",
            lifespan=lifespan
            )
  
app.mount(
    "/template",
    StaticFiles(directory=FRONTEND_DIR),
    name="static"
) 

@app.get("/", include_in_schema=False)
def home():

    return FileResponse(FRONTEND_DIR / "index.html")   


@app.get("/api/health")
def health_check():

    return {
        "status": "success",
        "message": "Patient API is running"
    }

@app.get("/api/patients", response_model=list[schemas.PatientOut])
def get_all_patients(db: Session = Depends(get_db)):

    return (
        db.query(models.Patient)
        .order_by(models.Patient.id)
        .all()
    )

@app.get("/api/patients/{patient_id}", response_model=schemas.PatientOut)
def get_patient(
    patient_id: int,
    db: Session = Depends(get_db)
):

    patient = db.query(models.Patient).filter(
        models.Patient.id == patient_id
    ).first()

    if not patient:
        raise HTTPException(
            status_code=404,
            detail="Patient not found"
        )

    return patient


@app.post(
    "/api/patients",
    response_model=schemas.PatientOut,
    status_code=201
)
def create_patient(
    patient_data: schemas.PatientCreate,
    db: Session = Depends(get_db)
):

    new_patient = models.Patient(
        **patient_data.model_dump()
    )

    db.add(new_patient)
    db.commit()
    db.refresh(new_patient)

    return new_patient

@app.put(
    "/api/patients/{patient_id}",
    response_model=schemas.PatientOut
)
def update_patient(
    patient_id: int,
    patient_data: schemas.PatientUpdate,
    db: Session = Depends(get_db)
):

    patient = db.query(models.Patient).filter(
        models.Patient.id == patient_id
    ).first()

    if not patient:
        raise HTTPException(
            status_code=404,
            detail="Patient not found"
        )

    for key, value in patient_data.model_dump().items():
        setattr(patient, key, value)

    db.commit()
    db.refresh(patient)

    return patient

@app.delete("/api/patients/{patient_id}", status_code=204)
def delete_patient(
    patient_id: int,
    db: Session = Depends(get_db)
):

    patient = db.query(models.Patient).filter(
        models.Patient.id == patient_id
    ).first()

    if not patient:
        raise HTTPException(
            status_code=404,
            detail="Patient not found"
        )

    db.delete(patient)
    db.commit()

    return Response(status_code=204)




