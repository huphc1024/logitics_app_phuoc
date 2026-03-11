# Hướng dẫn nhanh

## Bước 1: Cài đặt

```bash
cd logistics_app
pip install -r requirements.txt
```

## Bước 2: Khởi tạo database (tùy chọn)

Chạy script để tạo database và dữ liệu mẫu:

```bash
python init_db.py
```

## Bước 3: Chạy ứng dụng

### Windows:
```bash
run.bat
```

### Linux/Mac:
```bash
chmod +x run.sh
./run.sh
```

### Hoặc chạy trực tiếp:
```bash
python main.py
```

## Bước 4: Truy cập API

- API Documentation: http://localhost:8000/docs
- Health check: http://localhost:8000/health

## Test nhanh với curl

### Tạo sản phẩm:
```bash
curl -X POST "http://localhost:8000/products/" -H "Content-Type: application/json" -d "{\"code\":\"SP001\",\"name\":\"Sản phẩm test\",\"unit\":\"cái\",\"unit_price\":100000}"
```

### Nhập kho:
```bash
curl -X POST "http://localhost:8000/transactions/import" -H "Content-Type: application/json" -d "{\"product_id\":1,\"transaction_type\":\"import\",\"quantity\":100,\"unit_price\":100000}"
```

### Xem tồn kho:
```bash
curl "http://localhost:8000/reports/stock"
```
