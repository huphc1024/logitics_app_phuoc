from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import date
from database import get_db
from models import Product, User, UserRole
from schemas import StockReport
from auth import get_current_active_user, require_role

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.get("/stock", response_model=List[StockReport])
def get_stock_report(
    low_stock_only: bool = Query(False, description="Chỉ hiển thị hàng tồn kho thấp"),
    out_of_stock_only: bool = Query(False, description="Chỉ hiển thị hàng hết"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SYSTEM, UserRole.MANAGEMENT]))
):
    """Báo cáo tồn kho"""
    query = db.query(Product)
    
    products = query.all()
    reports = []
    
    for product in products:
        # Xác định trạng thái tồn kho
        if product.current_stock <= 0:
            status = "OUT"  # Hết hàng
        elif product.min_stock > 0 and product.current_stock < product.min_stock:
            status = "LOW"  # Tồn kho thấp
        elif product.max_stock > 0 and product.current_stock > product.max_stock:
            status = "OVER"  # Vượt tồn kho tối đa
        else:
            status = "OK"  # Bình thường
        
        # Lọc theo điều kiện
        if low_stock_only and status != "LOW":
            continue
        if out_of_stock_only and status != "OUT":
            continue
        
        report = StockReport(
            product_id=product.id,
            product_code=product.code,
            product_name=product.name,
            current_stock=product.current_stock,
            unit=product.unit,
            min_stock=product.min_stock,
            max_stock=product.max_stock,
            status=status
        )
        reports.append(report)
    
    return reports


@router.get("/stock/{product_id}", response_model=StockReport)
def get_product_stock_report(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SYSTEM, UserRole.MANAGEMENT]))
):
    """Báo cáo tồn kho cho một sản phẩm"""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Không tìm thấy sản phẩm")
    
    # Xác định trạng thái
    if product.current_stock <= 0:
        status = "OUT"
    elif product.min_stock > 0 and product.current_stock < product.min_stock:
        status = "LOW"
    elif product.max_stock > 0 and product.current_stock > product.max_stock:
        status = "OVER"
    else:
        status = "OK"
    
    return StockReport(
        product_id=product.id,
        product_code=product.code,
        product_name=product.name,
        current_stock=product.current_stock,
        unit=product.unit,
        min_stock=product.min_stock,
        max_stock=product.max_stock,
        status=status
    )
