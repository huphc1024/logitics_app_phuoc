"""
Script khởi tạo database và tạo dữ liệu mẫu
"""
from database import engine, Base, SessionLocal
from models import Product, Warehouse, Transaction, TransactionType

# Tạo tất cả tables
Base.metadata.create_all(bind=engine)

# Tạo dữ liệu mẫu
db = SessionLocal()

try:
    def get_or_create_warehouse(data: dict) -> Warehouse:
        existing = db.query(Warehouse).filter(Warehouse.code == data["code"]).first()
        if existing:
            return existing
        obj = Warehouse(**data)
        db.add(obj)
        db.flush()  # get id without full commit
        return obj

    def get_or_create_product(data: dict) -> Product:
        existing = db.query(Product).filter(Product.code == data["code"]).first()
        if existing:
            return existing
        obj = Product(**data)
        db.add(obj)
        db.flush()
        return obj

    def transaction_exists(reference_number: str | None) -> bool:
        if not reference_number:
            return False
        return db.query(Transaction).filter(Transaction.reference_number == reference_number).first() is not None

    # Tạo kho hàng mẫu (idempotent)
    warehouse1 = get_or_create_warehouse(
        {
            "code": "KHO01",
            "name": "Kho chính",
            "address": "123 Đường ABC, Quận 1, TP.HCM",
            "manager": "Nguyễn Văn A",
            "phone": "0901234567",
        }
    )
    warehouse2 = get_or_create_warehouse(
        {
            "code": "KHO02",
            "name": "Kho phụ",
            "address": "456 Đường XYZ, Quận 2, TP.HCM",
            "manager": "Trần Thị B",
            "phone": "0907654321",
        }
    )
    db.commit()
    print("✓ Đã tạo/đã có kho hàng mẫu")

    # Tạo sản phẩm mẫu
    products_data = [
        {
            "code": "SP001",
            "name": "Laptop Dell XPS 15",
            "description": "Laptop cao cấp Dell XPS 15",
            "unit": "cái",
            "category": "Điện tử",
            "min_stock": 5,
            "max_stock": 100,
            "unit_price": 25000000
        },
        {
            "code": "SP002",
            "name": "iPhone 15 Pro",
            "description": "Điện thoại iPhone 15 Pro 256GB",
            "unit": "cái",
            "category": "Điện thoại",
            "min_stock": 10,
            "max_stock": 200,
            "unit_price": 30000000
        },
        {
            "code": "SP003",
            "name": "Bàn phím cơ",
            "description": "Bàn phím cơ RGB",
            "unit": "cái",
            "category": "Phụ kiện",
            "min_stock": 20,
            "max_stock": 500,
            "unit_price": 2000000
        }
    ]

    created_products = []
    for prod_data in products_data:
        product = get_or_create_product(prod_data)
        created_products.append(product)
    
    db.commit()
    print("✓ Đã tạo/đã có sản phẩm mẫu")

    # Tạo giao dịch nhập kho mẫu
    import_transactions = [
        {
            "product_id": created_products[0].id,
            "transaction_type": TransactionType.IMPORT,
            "quantity": 50,
            "unit_price": 25000000,
            "reference_number": "PN001",
            "notes": "Nhập hàng từ nhà cung cấp Dell",
            "created_by": "admin"
        },
        {
            "product_id": created_products[1].id,
            "transaction_type": TransactionType.IMPORT,
            "quantity": 100,
            "unit_price": 30000000,
            "reference_number": "PN002",
            "notes": "Nhập hàng từ nhà cung cấp Apple",
            "created_by": "admin"
        },
        {
            "product_id": created_products[2].id,
            "transaction_type": TransactionType.IMPORT,
            "quantity": 200,
            "unit_price": 2000000,
            "reference_number": "PN003",
            "notes": "Nhập hàng từ nhà cung cấp phụ kiện",
            "created_by": "admin"
        }
    ]

    for trans_data in import_transactions:
        if transaction_exists(trans_data.get("reference_number")):
            continue
        total_amount = trans_data["quantity"] * trans_data["unit_price"]
        transaction = Transaction(
            **trans_data,
            total_amount=total_amount
        )
        db.add(transaction)
        
        # Cập nhật tồn kho
        product = db.query(Product).filter(Product.id == trans_data["product_id"]).first()
        product.current_stock += trans_data["quantity"]
    
    db.commit()
    print("✓ Đã tạo/đã có giao dịch nhập kho mẫu")

    # Tạo giao dịch xuất kho mẫu
    export_transactions = [
        {
            "product_id": created_products[0].id,
            "transaction_type": TransactionType.EXPORT,
            "quantity": 10,
            "unit_price": 28000000,
            "reference_number": "PX001",
            "notes": "Xuất hàng cho khách hàng A",
            "created_by": "admin"
        },
        {
            "product_id": created_products[1].id,
            "transaction_type": TransactionType.EXPORT,
            "quantity": 20,
            "unit_price": 32000000,
            "reference_number": "PX002",
            "notes": "Xuất hàng cho khách hàng B",
            "created_by": "admin"
        }
    ]

    for trans_data in export_transactions:
        if transaction_exists(trans_data.get("reference_number")):
            continue
        total_amount = trans_data["quantity"] * trans_data["unit_price"]
        transaction = Transaction(
            **trans_data,
            total_amount=total_amount
        )
        db.add(transaction)
        
        # Cập nhật tồn kho
        product = db.query(Product).filter(Product.id == trans_data["product_id"]).first()
        product.current_stock -= trans_data["quantity"]
    
    db.commit()
    print("✓ Đã tạo/đã có giao dịch xuất kho mẫu")

    print("\n✅ Khởi tạo database thành công!")
    print(f"   - Đã tạo {len(created_products)} sản phẩm")
    print(f"   - Đã tạo 2 kho hàng")
    print(f"   - Đã tạo {len(import_transactions)} giao dịch nhập kho")
    print(f"   - Đã tạo {len(export_transactions)} giao dịch xuất kho")

except Exception as e:
    db.rollback()
    print(f"❌ Lỗi khi khởi tạo database: {e}")
finally:
    db.close()
