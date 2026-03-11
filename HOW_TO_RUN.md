# Hướng dẫn chạy Backend

## Cách 1: Dùng script tự động (Khuyên dùng)

### Windows:
```bash
# Chạy file này - nó sẽ tự động:
# 1. Tạo venv nếu chưa có
# 2. Cài đặt dependencies
# 3. Khởi tạo database
# 4. Chạy server
quick_start.bat
```

Hoặc double-click vào file `quick_start.bat` trong Windows Explorer.

## Cách 2: Chạy thủ công

### Bước 1: Tạo và kích hoạt virtual environment
```bash
cd logistics_app
py -m venv .venv
.venv\Scripts\activate
```

### Bước 2: Cài đặt dependencies
```bash
# Cách 1: Cài tất cả cùng lúc (có thể bị treo)
pip install -r requirements.txt

# Cách 2: Dùng script cài từng package (an toàn hơn)
install_deps.bat
```

### Bước 3: Khởi tạo database
```bash
python init_db.py
python init_users.py
```

### Bước 4: Chạy server
```bash
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

## Kiểm tra Backend đã chạy

Mở trình duyệt và truy cập:
- **API**: http://localhost:8000
- **Docs**: http://localhost:8000/docs
- **Health**: http://localhost:8000/health

## Tài khoản mặc định

Sau khi chạy `init_users.py`, bạn có thể đăng nhập với:
- **System Admin**: `admin` / `admin123`
- **Management**: `manager` / `manager123`
- **Employee**: `employee` / `employee123`

## Troubleshooting

### Lỗi "Preparing metadata" bị treo
- Dùng `install_deps.bat` thay vì `pip install -r requirements.txt`
- Script này cài từng package một để tránh lỗi build

### Lỗi "Module not found"
- Đảm bảo đã activate venv: `.venv\Scripts\activate`
- Chạy lại: `install_deps.bat`

### Port 8000 đã được sử dụng
- Đổi port: `uvicorn main:app --reload --host 127.0.0.1 --port 8001`
- Hoặc tắt ứng dụng đang dùng port 8000

### Lỗi database
- Xóa file `logistics.db` và chạy lại `init_db.py`
