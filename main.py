from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from database import engine, Base
from config import settings
from routers import products, transactions, warehouses, reports, auth, attendance, settings as settings_router, dashboard, salary

# Tạo database tables
Base.metadata.create_all(bind=engine)

# Khởi tạo FastAPI app
app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="Hệ thống quản lý xuất nhập hàng logistics",
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS middleware - Allow tất cả origins (development only)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Cho phép tất cả origins
    allow_credentials=False,  # Phải False khi dùng allow_origins=["*"]
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
)

# Explicit OPTIONS handler for CORS preflight
@app.options("/{full_path:path}")
async def options_handler(request: Request, full_path: str):
    """Handle CORS preflight requests"""
    return Response(
        status_code=200,
        headers={
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS, PATCH",
            "Access-Control-Allow-Headers": "*",
            "Access-Control-Max-Age": "3600",
        }
    )

# Include routers
app.include_router(auth.router)
app.include_router(products.router)
app.include_router(transactions.router)
app.include_router(warehouses.router)
app.include_router(reports.router)
app.include_router(attendance.router)
app.include_router(settings_router.router)
app.include_router(dashboard.router)
app.include_router(salary.router)


@app.get("/")
def root():
    """Trang chủ API"""
    return {
        "message": "Chào mừng đến với hệ thống quản lý xuất nhập hàng logistics",
        "version": settings.app_version,
        "docs": "/docs"
    }


@app.get("/health")
def health_check():
    """Kiểm tra trạng thái hệ thống"""
    return {"status": "healthy"}


if __name__ == "__main__":
    import uvicorn
    import sys
    # Workaround for Windows signal handling
    if sys.platform == "win32":
        uvicorn.run(app, host="127.0.0.1", port=8000, reload=settings.debug, log_level="info")
    else:
        uvicorn.run(app, host="0.0.0.0", port=8000, reload=settings.debug)
