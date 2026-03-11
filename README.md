# Hệ thống Quản lý Xuất Nhập Hàng Logistics

Ứng dụng quản lý xuất nhập hàng logistics được xây dựng bằng Python và FastAPI.

## Tính năng

- ✅ Quản lý sản phẩm/hàng hóa
- ✅ Quản lý xuất nhập kho (Import/Export)
- ✅ Quản lý kho hàng
- ✅ Báo cáo tồn kho
- ✅ Tự động cập nhật tồn kho khi xuất nhập
- ✅ API RESTful đầy đủ với Swagger documentation

## Cài đặt

### 1. Cài đặt dependencies

```bash
pip install -r requirements.txt
```

### 2. Cấu hình database

Tạo file `.env` từ `.env.example`:

```bash
# Sử dụng SQLite (mặc định, không cần cài đặt thêm)
DATABASE_URL=sqlite:///./logistics.db

# Hoặc sử dụng PostgreSQL
DATABASE_URL=postgresql://user:password@localhost:5432/logistics_db
```

### 3. Chạy ứng dụng

```bash
# Chạy với uvicorn
uvicorn main:app --reload

# Hoặc chạy trực tiếp
python main.py
```

Ứng dụng sẽ chạy tại: `http://localhost:8000`

## API Documentation

Sau khi chạy ứng dụng, truy cập:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Cấu trúc dự án

```
logistics_app/
├── main.py              # File chính của ứng dụng
├── config.py            # Cấu hình
├── database.py          # Kết nối database
├── models.py            # Database models
├── schemas.py           # Pydantic schemas
├── requirements.txt     # Dependencies
├── routers/             # API routes
│   ├── __init__.py
│   ├── products.py      # Quản lý sản phẩm
│   ├── transactions.py  # Quản lý xuất nhập
│   ├── warehouses.py    # Quản lý kho
│   └── reports.py       # Báo cáo
└── README.md
```

## API Endpoints

### Sản phẩm (Products)
- `GET /products/` - Lấy danh sách sản phẩm
- `GET /products/{id}` - Lấy chi tiết sản phẩm
- `POST /products/` - Tạo sản phẩm mới
- `PUT /products/{id}` - Cập nhật sản phẩm
- `DELETE /products/{id}` - Xóa sản phẩm

### Giao dịch (Transactions)
- `POST /transactions/import` - Tạo giao dịch nhập kho
- `POST /transactions/export` - Tạo giao dịch xuất kho
- `GET /transactions/` - Lấy danh sách giao dịch
- `GET /transactions/{id}` - Lấy chi tiết giao dịch
- `GET /transactions/reports/summary` - Báo cáo tổng hợp

### Kho hàng (Warehouses)
- `GET /warehouses/` - Lấy danh sách kho
- `GET /warehouses/{id}` - Lấy chi tiết kho
- `POST /warehouses/` - Tạo kho mới

### Báo cáo (Reports)
- `GET /reports/stock` - Báo cáo tồn kho
- `GET /reports/stock/{product_id}` - Báo cáo tồn kho sản phẩm

## Ví dụ sử dụng

### 1. Tạo sản phẩm mới

```bash
curl -X POST "http://localhost:8000/products/" \
  -H "Content-Type: application/json" \
  -d '{
    "code": "SP001",
    "name": "Sản phẩm 1",
    "unit": "cái",
    "category": "Điện tử",
    "unit_price": 100000,
    "min_stock": 10,
    "max_stock": 1000
  }'
```

### 2. Nhập kho

```bash
curl -X POST "http://localhost:8000/transactions/import" \
  -H "Content-Type: application/json" \
  -d '{
    "product_id": 1,
    "transaction_type": "import",
    "quantity": 100,
    "unit_price": 100000,
    "reference_number": "PN001",
    "notes": "Nhập hàng từ nhà cung cấp A",
    "created_by": "admin"
  }'
```

### 3. Xuất kho

```bash
curl -X POST "http://localhost:8000/transactions/export" \
  -H "Content-Type: application/json" \
  -d '{
    "product_id": 1,
    "transaction_type": "export",
    "quantity": 50,
    "unit_price": 120000,
    "reference_number": "PX001",
    "notes": "Xuất hàng cho khách hàng B",
    "created_by": "admin"
  }'
```

### 4. Xem báo cáo tồn kho

```bash
curl "http://localhost:8000/reports/stock?low_stock_only=true"
```

## Lưu ý

- Khi xuất kho, hệ thống sẽ tự động kiểm tra tồn kho có đủ không
- Tồn kho sẽ tự động cập nhật khi có giao dịch xuất nhập
- Sử dụng SQLite cho development, PostgreSQL cho production

## Phát triển thêm

Có thể mở rộng thêm các tính năng:
- Authentication & Authorization
- Phân quyền người dùng
- Export báo cáo ra Excel/PDF
- Quản lý nhà cung cấp
- Quản lý đơn hàng
- Dashboard với biểu đồ thống kê
