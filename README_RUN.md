# Hướng dẫn chạy Backend

## ⚠️ Lỗi "Port 8000 đã được sử dụng"

Nếu gặp lỗi này, làm theo các bước sau:

### Bước 1: Tắt process đang dùng port 8000

**Cách 1: Dùng script tự động**
```bash
kill_port_8000.bat
```

**Cách 2: Tắt thủ công**
```bash
# Tìm process
netstat -ano | findstr :8000

# Tắt process (thay PID bằng số bạn tìm được)
taskkill /F /PID <PID>
```

### Bước 2: Chạy backend

```bash
run_simple.bat
```

Hoặc:
```bash
restart_backend.bat
```

## Các script có sẵn

1. **`quick_start.bat`** - Chạy lần đầu (tạo venv, cài deps, chạy server)
2. **`run_simple.bat`** - Chạy server đơn giản (không reload)
3. **`restart_backend.bat`** - Tắt process cũ và khởi động lại
4. **`kill_port_8000.bat`** - Chỉ tắt process trên port 8000

## Kiểm tra Backend

Sau khi chạy, mở trình duyệt:
- **API Docs**: http://localhost:8000/docs
- **Health Check**: http://localhost:8000/health

## Troubleshooting

### Port vẫn bị chiếm
1. Chạy `kill_port_8000.bat`
2. Đợi 3-5 giây
3. Chạy lại `run_simple.bat`

### Backend không phản hồi
1. Kiểm tra log trong terminal
2. Đảm bảo đã cài đủ dependencies: `install_deps.bat`
3. Kiểm tra database: `python init_db.py`

### Lỗi import module
1. Activate venv: `.venv\Scripts\activate`
2. Cài lại deps: `install_deps.bat`
