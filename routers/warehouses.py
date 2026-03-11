from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from database import get_db
from models import Warehouse, User, UserRole
from schemas import WarehouseCreate, WarehouseResponse
from sqlalchemy.exc import IntegrityError
from auth import get_current_active_user, require_role

router = APIRouter(prefix="/warehouses", tags=["Warehouses"])


@router.post("/", response_model=WarehouseResponse, status_code=201)
def create_warehouse(
    warehouse: WarehouseCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SYSTEM, UserRole.MANAGEMENT]))
):
    """Tạo mới kho hàng"""
    try:
        db_warehouse = Warehouse(**warehouse.dict())
        db.add(db_warehouse)
        db.commit()
        db.refresh(db_warehouse)
        return db_warehouse
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=400, detail="Mã kho đã tồn tại")


@router.get("/", response_model=List[WarehouseResponse])
def get_warehouses(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Lấy danh sách kho hàng"""
    warehouses = db.query(Warehouse).all()
    return warehouses


@router.get("/{warehouse_id}", response_model=WarehouseResponse)
def get_warehouse(
    warehouse_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Lấy thông tin chi tiết kho hàng"""
    warehouse = db.query(Warehouse).filter(Warehouse.id == warehouse_id).first()
    if not warehouse:
        raise HTTPException(status_code=404, detail="Không tìm thấy kho hàng")
    return warehouse
