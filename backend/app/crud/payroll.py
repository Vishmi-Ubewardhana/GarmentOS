from sqlalchemy.orm import Session
from typing import List, Optional
from uuid import UUID
from datetime import date

from app.models.payroll import Payroll
from app.schemas.payroll import PayrollCreate, PayrollUpdate

def calculate_payroll_fields(basic: float, incentive: float, overtime_pay: float):
    gross = basic + incentive + overtime_pay
    epf_employee = round(basic * 0.08, 2)
    epf_employer = round(basic * 0.12, 2)
    etf = round(basic * 0.03, 2)
    net = round(gross - epf_employee, 2)
    return gross, epf_employee, epf_employer, etf, net

def create_payroll(db: Session, schema: PayrollCreate) -> Payroll:
    gross, epf_emp, epf_empr, etf, net = calculate_payroll_fields(
        schema.basic, schema.incentive, schema.overtime_pay
    )
    
    db_payroll = Payroll(
        worker_id=schema.worker_id,
        month=schema.month,
        basic=schema.basic,
        incentive=schema.incentive,
        overtime_pay=schema.overtime_pay,
        epf_employee=schema.epf_employee if schema.epf_employee is not None else epf_emp,
        epf_employer=schema.epf_employer if schema.epf_employer is not None else epf_empr,
        etf=schema.etf if schema.etf is not None else etf,
        gross=schema.gross if schema.gross is not None else gross,
        net=schema.net if schema.net is not None else net,
        status=schema.status,
        paid_date=schema.paid_date
    )
    db.add(db_payroll)
    db.commit()
    db.refresh(db_payroll)
    return db_payroll

def get_payrolls(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    month: Optional[str] = None,
    worker_id: Optional[int] = None,
    status: Optional[str] = None
) -> List[Payroll]:
    query = db.query(Payroll)
    if month:
        query = query.filter(Payroll.month == month)
    if worker_id:
        query = query.filter(Payroll.worker_id == worker_id)
    if status:
        query = query.filter(Payroll.status == status)
    return query.order_by(Payroll.month.desc()).offset(skip).limit(limit).all()

def get_payroll(db: Session, payroll_id: UUID) -> Optional[Payroll]:
    return db.query(Payroll).filter(Payroll.id == payroll_id).first()

def update_payroll(db: Session, payroll_id: UUID, schema: PayrollUpdate) -> Optional[Payroll]:
    db_payroll = get_payroll(db, payroll_id)
    if not db_payroll:
        return None
    
    update_data = schema.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_payroll, key, value)
    
    # Recalculate financial fields if basic/incentive/overtime changed
    basic = float(db_payroll.basic)
    incentive = float(db_payroll.incentive)
    overtime_pay = float(db_payroll.overtime_pay)
    gross, epf_emp, epf_empr, etf, net = calculate_payroll_fields(basic, incentive, overtime_pay)
    
    db_payroll.gross = gross
    db_payroll.epf_employee = epf_emp
    db_payroll.epf_employer = epf_empr
    db_payroll.etf = etf
    db_payroll.net = net

    db.commit()
    db.refresh(db_payroll)
    return db_payroll

def delete_payroll(db: Session, payroll_id: UUID) -> bool:
    db_payroll = get_payroll(db, payroll_id)
    if not db_payroll:
        return False
    db.delete(db_payroll)
    db.commit()
    return True
