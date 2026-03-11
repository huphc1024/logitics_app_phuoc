from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from datetime import timedelta
from database import get_db
from models import User, UserRole
from schemas import UserCreate, UserResponse, Token, LoginRequest, UserUpdate
from auth import (
    verify_password,
    get_password_hash,
    create_access_token,
    get_current_active_user,
    require_role,
    ACCESS_TOKEN_EXPIRE_MINUTES
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=UserResponse, status_code=201)
def register(
    user_data: UserCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SYSTEM]))
):
    """Đăng ký user mới (chỉ system admin)"""
    # Kiểm tra username đã tồn tại (chỉ kiểm tra user chưa bị xóa)
    existing_user = db.query(User).filter(User.username == user_data.username, User.is_deleted == False).first()
    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="Username already registered"
        )
    
    # Kiểm tra email đã tồn tại (chỉ kiểm tra user chưa bị xóa)
    existing_email = db.query(User).filter(User.email == user_data.email, User.is_deleted == False).first()
    if existing_email:
        raise HTTPException(
            status_code=400,
            detail="Email already registered"
        )
    
    # Tạo user mới
    hashed_password = get_password_hash(user_data.password)
    db_user = User(
        username=user_data.username,
        email=user_data.email,
        hashed_password=hashed_password,
        full_name=user_data.full_name,
        role=user_data.role
    )
    
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user


@router.post("/login", response_model=Token)
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):
    """Đăng nhập"""
    user = db.query(User).filter(User.username == form_data.username, User.is_deleted == False).first()
    
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User is inactive"
        )
    
    # Tạo access token
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.username, "role": user.role.value},
        expires_delta=access_token_expires
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }


@router.post("/login-json", response_model=Token)
def login_json(
    login_data: LoginRequest,
    db: Session = Depends(get_db)
):
    """Đăng nhập bằng JSON (cho frontend)"""
    user = db.query(User).filter(User.username == login_data.username, User.is_deleted == False).first()
    
    if not user or not verify_password(login_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User is inactive"
        )
    
    # Tạo access token
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.username, "role": user.role.value},
        expires_delta=access_token_expires
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }


@router.get("/me", response_model=UserResponse)
def get_current_user_info(
    current_user: User = Depends(get_current_active_user)
):
    """Lấy thông tin user hiện tại"""
    return current_user


@router.get("/users", response_model=list[UserResponse])
def get_all_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SYSTEM, UserRole.MANAGEMENT]))
):
    """
    Lấy danh sách users theo role:
    - SYSTEM: thấy tất cả users
    - MANAGEMENT: chỉ thấy EMPLOYEE
    """
    query = db.query(User).filter(User.is_deleted == False)

    if current_user.role == UserRole.SYSTEM:
        # System admin thấy tất cả
        return query.all()
    elif current_user.role == UserRole.MANAGEMENT:
        # Manager chỉ thấy nhân viên
        return query.filter(User.role == UserRole.EMPLOYEE).all()
    else:
        # Trường hợp khác (phòng hờ) không được phép
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions to view users"
        )


@router.post("/users", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_user(
    user_data: UserCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SYSTEM, UserRole.MANAGEMENT]))
):
    """
    Tạo user mới:
    - SYSTEM: tạo được MANAGER, EMPLOYEE (không tạo SYSTEM)
    - MANAGEMENT: chỉ tạo được EMPLOYEE
    """
    # Kiểm tra role được phép tạo
    if current_user.role == UserRole.SYSTEM:
        if user_data.role == UserRole.SYSTEM:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="SYSTEM cannot create another SYSTEM user"
            )
    elif current_user.role == UserRole.MANAGEMENT:
        if user_data.role != UserRole.EMPLOYEE:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="MANAGEMENT can only create EMPLOYEE users"
            )

    # Kiểm tra trùng username / email (chỉ kiểm tra user chưa bị xóa)
    existing_username = db.query(User).filter(
        User.username == user_data.username,
        User.is_deleted == False
    ).first()
    if existing_username:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username đã tồn tại"
        )
    
    existing_email = db.query(User).filter(
        User.email == user_data.email,
        User.is_deleted == False
    ).first()
    if existing_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email đã tồn tại"
        )

    hashed_password = get_password_hash(user_data.password)
    # Lấy base_salary từ user_data nếu có
    base_salary = getattr(user_data, 'base_salary', None)
    if base_salary is None:
        base_salary = 0.0
    
    new_user = User(
        username=user_data.username,
        email=user_data.email,
        full_name=user_data.full_name,
        role=user_data.role,
        hashed_password=hashed_password,
        is_active=True,
        base_salary=base_salary,  # Lương cơ bản
        created_by=current_user.username,  # Lưu người tạo
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user


@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(
    user_id: int,
    user_update: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SYSTEM, UserRole.MANAGEMENT]))
):
    """
    Cập nhật thông tin user:
    - SYSTEM: được sửa tất cả (system / management / employee)
    - MANAGEMENT: chỉ được sửa EMPLOYEE
    """
    user = db.query(User).filter(User.id == user_id, User.is_deleted == False).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Kiểm tra quyền theo role
    if current_user.role == UserRole.MANAGEMENT:
        if user.role != UserRole.EMPLOYEE:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Managers can only manage employees"
            )
        # Manager không được đổi role thành system/management
        if user_update.role and user_update.role != UserRole.EMPLOYEE:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Managers cannot change role to system or management"
            )

    # Kiểm tra email trùng (nếu đổi email)
    if user_update.email is not None and user_update.email != user.email:
        existing_email = db.query(User).filter(
            User.email == user_update.email,
            User.id != user_id,
            User.is_deleted == False
        ).first()
        if existing_email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email đã tồn tại"
            )
    
    # Kiểm tra username trùng (nếu đổi username - nhưng username thường không đổi được)
    # Note: Username thường không cho phép đổi, nhưng nếu có field username trong UserUpdate thì check

    # Cập nhật các field cho phép
    if user_update.email is not None:
        user.email = user_update.email
    if user_update.full_name is not None:
        user.full_name = user_update.full_name
    if user_update.role is not None:
        user.role = user_update.role
    if user_update.is_active is not None:
        user.is_active = user_update.is_active
    if user_update.base_salary is not None:
        user.base_salary = user_update.base_salary
    # Chỉ update password nếu có nhập mới (không bắt buộc khi edit)
    if user_update.password and user_update.password.strip():
        user.hashed_password = get_password_hash(user_update.password)

    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.delete("/users/{user_id}", status_code=204)
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SYSTEM, UserRole.MANAGEMENT]))
):
    """
    Soft delete user (set is_deleted = True):
    - SYSTEM: có thể xóa manager & employee
    - MANAGEMENT: chỉ có thể xóa employee
    (Không cho xóa chính mình để tránh tự khóa)
    """
    user = db.query(User).filter(User.id == user_id, User.is_deleted == False).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Không cho xóa chính mình
    if user.id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete current user"
        )

    # Kiểm tra quyền theo role
    if current_user.role == UserRole.SYSTEM:
        # System không nên xóa system khác (phòng hờ)
        if user.role == UserRole.SYSTEM:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Cannot delete system admin user"
            )
    elif current_user.role == UserRole.MANAGEMENT:
        # Manager chỉ được xóa employee
        if user.role != UserRole.EMPLOYEE:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Managers can only delete employees"
            )

    # Soft delete: set is_deleted = True
    user.is_deleted = True
    db.add(user)
    db.commit()
    return None
