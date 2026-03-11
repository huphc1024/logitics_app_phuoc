# Frontend - Logistics Inventory Management

Frontend cho ứng dụng quản lý xuất nhập hàng logistics, được xây dựng với React + Vite + TypeScript + Tailwind CSS.

## Công nghệ sử dụng

- **React 18** - UI framework
- **Vite** - Build tool nhanh
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **React Router** - Routing
- **React Query** - Data fetching & caching
- **React Hook Form** - Form handling
- **Axios** - HTTP client
- **Lucide React** - Icons

## Cài đặt

```bash
cd frontend
npm install
# hoặc
yarn install
```

## Chạy ứng dụng

```bash
npm run dev
# hoặc
yarn dev
```

Ứng dụng sẽ chạy tại: `http://localhost:3000`

## Build production

```bash
npm run build
# hoặc
yarn build
```

## Cấu trúc thư mục

```
frontend/
├── src/
│   ├── api/              # API clients
│   │   ├── client.ts     # Axios instance
│   │   ├── products.ts
│   │   ├── transactions.ts
│   │   ├── warehouses.ts
│   │   └── reports.ts
│   ├── components/       # React components
│   │   ├── Layout.tsx
│   │   ├── ProductModal.tsx
│   │   ├── TransactionModal.tsx
│   │   └── WarehouseModal.tsx
│   ├── pages/            # Page components
│   │   ├── Dashboard.tsx
│   │   ├── Products.tsx
│   │   ├── Transactions.tsx
│   │   ├── Warehouses.tsx
│   │   └── Reports.tsx
│   ├── App.tsx           # Main app component
│   ├── main.tsx          # Entry point
│   └── index.css         # Global styles
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── tailwind.config.js
```

## Tính năng

### Dashboard
- Tổng quan số liệu
- Giao dịch gần đây
- Cảnh báo tồn kho

### Quản lý Sản phẩm
- Danh sách sản phẩm
- Thêm/Sửa/Xóa sản phẩm
- Tìm kiếm sản phẩm
- Hiển thị trạng thái tồn kho

### Quản lý Xuất Nhập
- Tạo giao dịch nhập kho
- Tạo giao dịch xuất kho
- Lịch sử giao dịch
- Tự động tính thành tiền

### Quản lý Kho hàng
- Danh sách kho
- Thêm kho mới
- Thông tin chi tiết kho

### Báo cáo
- Báo cáo tồn kho
- Phân loại theo trạng thái
- Cảnh báo tồn kho thấp/hết

## Cấu hình

Tạo file `.env` để cấu hình API URL:

```env
VITE_API_URL=http://localhost:8000
```

## Lưu ý

- Đảm bảo backend API đang chạy tại port 8000
- CORS đã được cấu hình trong backend để cho phép frontend kết nối
