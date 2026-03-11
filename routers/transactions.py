from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, date
from database import get_db
from models import Transaction, Product, TransactionType, User, UserRole
from schemas import TransactionCreate, TransactionResponse
from auth import get_current_active_user, require_role

router = APIRouter(prefix="/transactions", tags=["Transactions"])


@router.post("/import", response_model=TransactionResponse, status_code=201)
def create_import_transaction(
    transaction: TransactionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SYSTEM, UserRole.MANAGEMENT, UserRole.EMPLOYEE]))
):
    """Tạo giao dịch nhập kho"""
    # Kiểm tra sản phẩm tồn tại
    product = db.query(Product).filter(Product.id == transaction.product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Không tìm thấy sản phẩm")
    
    # Tạo giao dịch nhập kho
    if transaction.transaction_type != TransactionType.IMPORT:
        raise HTTPException(status_code=400, detail="Loại giao dịch phải là import")
    
    total_amount = transaction.quantity * transaction.unit_price
    
    # Gán user hiện tại nếu chưa có
    created_by = transaction.created_by or current_user.username
    
    db_transaction = Transaction(
        product_id=transaction.product_id,
        transaction_type=TransactionType.IMPORT,
        quantity=transaction.quantity,
        unit_price=transaction.unit_price,
        total_amount=total_amount,
        reference_number=transaction.reference_number,
        notes=transaction.notes,
        created_by=created_by
    )
    
    # Cập nhật tồn kho
    product.current_stock += transaction.quantity
    product.updated_at = datetime.utcnow()
    
    db.add(db_transaction)
    db.commit()
    db.refresh(db_transaction)
    
    # Load product relationship
    db.refresh(product)
    db_transaction.product = product
    
    return db_transaction


@router.post("/export", response_model=TransactionResponse, status_code=201)
def create_export_transaction(
    transaction: TransactionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SYSTEM, UserRole.MANAGEMENT, UserRole.EMPLOYEE]))
):
    """Tạo giao dịch xuất kho"""
    # Kiểm tra sản phẩm tồn tại
    product = db.query(Product).filter(Product.id == transaction.product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Không tìm thấy sản phẩm")
    
    # Tạo giao dịch xuất kho
    if transaction.transaction_type != TransactionType.EXPORT:
        raise HTTPException(status_code=400, detail="Loại giao dịch phải là export")
    
    # Kiểm tra tồn kho đủ
    if product.current_stock < transaction.quantity:
        raise HTTPException(
            status_code=400,
            detail=f"Tồn kho không đủ. Tồn kho hiện tại: {product.current_stock} {product.unit}"
        )
    
    total_amount = transaction.quantity * transaction.unit_price
    
    # Gán user hiện tại nếu chưa có
    created_by = transaction.created_by or current_user.username
    
    db_transaction = Transaction(
        product_id=transaction.product_id,
        transaction_type=TransactionType.EXPORT,
        quantity=transaction.quantity,
        unit_price=transaction.unit_price,
        total_amount=total_amount,
        reference_number=transaction.reference_number,
        notes=transaction.notes,
        created_by=created_by
    )
    
    # Cập nhật tồn kho
    product.current_stock -= transaction.quantity
    product.updated_at = datetime.utcnow()
    
    db.add(db_transaction)
    db.commit()
    db.refresh(db_transaction)
    
    # Load product relationship
    db.refresh(product)
    db_transaction.product = product
    
    return db_transaction


@router.get("/", response_model=List[TransactionResponse])
def get_transactions(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    transaction_type: Optional[TransactionType] = None,
    product_id: Optional[int] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Lấy danh sách giao dịch xuất nhập"""
    query = db.query(Transaction)
    
    if transaction_type:
        query = query.filter(Transaction.transaction_type == transaction_type)
    
    if product_id:
        query = query.filter(Transaction.product_id == product_id)
    
    if start_date:
        query = query.filter(Transaction.created_at >= datetime.combine(start_date, datetime.min.time()))
    
    if end_date:
        query = query.filter(Transaction.created_at <= datetime.combine(end_date, datetime.max.time()))
    
    transactions = query.order_by(Transaction.created_at.desc()).offset(skip).limit(limit).all()
    
    # Load product relationships
    for transaction in transactions:
        transaction.product = db.query(Product).filter(Product.id == transaction.product_id).first()
    
    return transactions


@router.get("/{transaction_id}", response_model=TransactionResponse)
def get_transaction(transaction_id: int, db: Session = Depends(get_db)):
    """Lấy thông tin chi tiết giao dịch"""
    transaction = db.query(Transaction).filter(Transaction.id == transaction_id).first()
    if not transaction:
        raise HTTPException(status_code=404, detail="Không tìm thấy giao dịch")
    
    transaction.product = db.query(Product).filter(Product.id == transaction.product_id).first()
    return transaction


@router.get("/reports/summary", response_model=dict)
def get_transaction_summary(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SYSTEM, UserRole.MANAGEMENT]))
):
    """Báo cáo tổng hợp xuất nhập"""
    query = db.query(Transaction)
    
    if start_date:
        query = query.filter(Transaction.created_at >= datetime.combine(start_date, datetime.min.time()))
    
    if end_date:
        query = query.filter(Transaction.created_at <= datetime.combine(end_date, datetime.max.time()))
    
    import_transactions = query.filter(Transaction.transaction_type == TransactionType.IMPORT).all()
    export_transactions = query.filter(Transaction.transaction_type == TransactionType.EXPORT).all()
    
    total_import_quantity = sum(t.quantity for t in import_transactions)
    total_import_amount = sum(t.total_amount for t in import_transactions)
    total_export_quantity = sum(t.quantity for t in export_transactions)
    total_export_amount = sum(t.total_amount for t in export_transactions)
    
    return {
        "import": {
            "count": len(import_transactions),
            "total_quantity": total_import_quantity,
            "total_amount": total_import_amount
        },
        "export": {
            "count": len(export_transactions),
            "total_quantity": total_export_quantity,
            "total_amount": total_export_amount
        },
        "net": {
            "quantity": total_import_quantity - total_export_quantity,
            "amount": total_import_amount - total_export_amount
        }
    }
