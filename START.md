# Hướng dẫn chạy ứng dụng Logistics

## Cấu trúc dự án

```
logistics_app/
├── backend/          # Python FastAPI backend
│   ├── main.py
│   ├── requirements.txt
│   └── ...
└── frontend/         # React + Vite frontend
    ├── package.json
    └── ...
```

## Bước 1: Chạy Backend

### Terminal 1 - Backend

```bash
cd logistics_app

# Cài đặt dependencies
pip install -r requirements.txt

# Khởi tạo database (tùy chọn - tạo dữ liệu mẫu)
python init_db.py

# Chạy backend
python main.py
```

Backend sẽ chạy tại: `http://localhost:8000`
- API Docs: http://localhost:8000/docs

## Bước 2: Chạy Frontend

### Terminal 2 - Frontend

```bash
cd logistics_app/frontend

# Cài đặt dependencies
npm install
# hoặc
yarn install

# Chạy frontend
npm run dev
# hoặc
yarn dev
```

Frontend sẽ chạy tại: `http://localhost:3000`

## Sử dụng

1. Mở trình duyệt và truy cập: `http://localhost:3000`
2. Bạn sẽ thấy giao diện quản lý xuất nhập hàng
3. Các tính năng:
   - **Dashboard**: Tổng quan hệ thống
   - **Sản phẩm**: Quản lý hàng hóa
   - **Xuất Nhập**: Tạo giao dịch nhập/xuất kho
   - **Kho hàng**: Quản lý kho
   - **Báo cáo**: Xem báo cáo tồn kho

## Troubleshooting

### Backend không chạy được
- Kiểm tra Python version (>= 3.8)
- Kiểm tra đã cài đặt dependencies: `pip install -r requirements.txt`
- Kiểm tra port 8000 có bị chiếm không

### Frontend không kết nối được Backend
- Đảm bảo backend đang chạy tại port 8000
- Kiểm tra file `.env` trong frontend có cấu hình đúng `VITE_API_URL`
- Kiểm tra CORS trong backend (đã được cấu hình sẵn)

### Lỗi database
- Xóa file `logistics.db` (nếu dùng SQLite) và chạy lại `python init_db.py`
- Hoặc kiểm tra cấu hình database trong `.env`

## Production Build

### Backend
```bash
# Sử dụng uvicorn với production settings
uvicorn main:app --host 0.0.0.0 --port 8000
```

### Frontend
```bash
cd frontend
npm run build
# Files sẽ được build vào thư mục dist/
```

## Lưu ý

- Backend và Frontend cần chạy đồng thời
- Backend chạy trên port 8000
- Frontend chạy trên port 3000 và proxy API requests đến backend
