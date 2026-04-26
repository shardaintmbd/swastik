from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI(title="Swastik Emporium Bill Generator")
api_router = APIRouter(prefix="/api")


# ---------- Models ----------

class MenuItem(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    category: str
    price: float
    unit: str = "pcs"
    hsn: Optional[str] = None
    image_url: Optional[str] = None
    active: bool = True
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class MenuItemCreate(BaseModel):
    name: str
    category: str
    price: float
    unit: str = "pcs"
    hsn: Optional[str] = None
    image_url: Optional[str] = None
    active: bool = True


class MenuItemUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    price: Optional[float] = None
    unit: Optional[str] = None
    hsn: Optional[str] = None
    image_url: Optional[str] = None
    active: Optional[bool] = None


class BillLine(BaseModel):
    item_id: str
    name: str
    price: float
    quantity: float
    unit: str = "pcs"
    hsn: Optional[str] = None
    line_total: float


class BillCreate(BaseModel):
    customer_name: str
    customer_phone: Optional[str] = None
    customer_address: Optional[str] = None
    items: List[BillLine]
    discount: float = 0.0
    cgst_rate: float = 0.0
    sgst_rate: float = 0.0
    payment_mode: str = "Cash"
    notes: Optional[str] = None


class Bill(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    invoice_no: str
    customer_name: str
    customer_phone: Optional[str] = None
    customer_address: Optional[str] = None
    items: List[BillLine]
    subtotal: float
    discount: float = 0.0
    taxable_amount: float
    cgst_rate: float = 0.0
    sgst_rate: float = 0.0
    cgst_amount: float = 0.0
    sgst_amount: float = 0.0
    grand_total: float
    payment_mode: str = "Cash"
    notes: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


# ---------- Helpers ----------

DEFAULT_MENU = [
    # Agarbatti & Dhoop
    {"name": "Agarbatti (Sandal)", "category": "Agarbatti & Dhoop", "price": 40, "unit": "pkt", "hsn": "3307"},
    {"name": "Agarbatti (Rose)", "category": "Agarbatti & Dhoop", "price": 40, "unit": "pkt", "hsn": "3307"},
    {"name": "Loban Dhoop", "category": "Agarbatti & Dhoop", "price": 60, "unit": "pkt", "hsn": "3307"},
    {"name": "Sambrani Cups", "category": "Agarbatti & Dhoop", "price": 80, "unit": "pkt", "hsn": "3307"},
    {"name": "Camphor (Kapoor) 100g", "category": "Agarbatti & Dhoop", "price": 150, "unit": "pkt", "hsn": "2914"},
    # Diya & Wicks
    {"name": "Mitti Diya (Small)", "category": "Diya & Batti", "price": 10, "unit": "dz", "hsn": "6914"},
    {"name": "Mitti Diya (Large)", "category": "Diya & Batti", "price": 20, "unit": "dz", "hsn": "6914"},
    {"name": "Brass Diya", "category": "Diya & Batti", "price": 250, "unit": "pcs", "hsn": "7418"},
    {"name": "Cotton Batti (Long)", "category": "Diya & Batti", "price": 30, "unit": "pkt", "hsn": "5208"},
    {"name": "Cotton Batti (Round)", "category": "Diya & Batti", "price": 25, "unit": "pkt", "hsn": "5208"},
    # Roli, Kumkum, Chandan
    {"name": "Roli", "category": "Roli & Kumkum", "price": 20, "unit": "pkt", "hsn": "3304"},
    {"name": "Kumkum", "category": "Roli & Kumkum", "price": 30, "unit": "pkt", "hsn": "3304"},
    {"name": "Haldi Powder (Pooja)", "category": "Roli & Kumkum", "price": 25, "unit": "pkt", "hsn": "0910"},
    {"name": "Chandan Powder", "category": "Roli & Kumkum", "price": 90, "unit": "pkt", "hsn": "3303"},
    {"name": "Ashtagandh", "category": "Roli & Kumkum", "price": 70, "unit": "pkt", "hsn": "3303"},
    # Brass / Puja Vessels
    {"name": "Brass Kalash", "category": "Puja Vessels", "price": 450, "unit": "pcs", "hsn": "7418"},
    {"name": "Brass Thali Set", "category": "Puja Vessels", "price": 850, "unit": "set", "hsn": "7418"},
    {"name": "Brass Ghanti (Bell)", "category": "Puja Vessels", "price": 220, "unit": "pcs", "hsn": "7418"},
    {"name": "Steel Panchpatra", "category": "Puja Vessels", "price": 180, "unit": "pcs", "hsn": "7323"},
    {"name": "Copper Lota", "category": "Puja Vessels", "price": 320, "unit": "pcs", "hsn": "7418"},
    # Idols & Photos
    {"name": "Ganesh Idol (Small)", "category": "Idols & Photos", "price": 350, "unit": "pcs", "hsn": "9703"},
    {"name": "Lakshmi Idol (Small)", "category": "Idols & Photos", "price": 350, "unit": "pcs", "hsn": "9703"},
    {"name": "Shivling (Marble)", "category": "Idols & Photos", "price": 280, "unit": "pcs", "hsn": "9703"},
    {"name": "Hanuman Photo Frame", "category": "Idols & Photos", "price": 180, "unit": "pcs", "hsn": "9703"},
    # Mala / Rudraksh
    {"name": "Tulsi Mala", "category": "Mala & Rudraksh", "price": 120, "unit": "pcs", "hsn": "7117"},
    {"name": "Rudraksh Mala (5 Mukhi)", "category": "Mala & Rudraksh", "price": 450, "unit": "pcs", "hsn": "7117"},
    {"name": "Sphatik Mala", "category": "Mala & Rudraksh", "price": 380, "unit": "pcs", "hsn": "7103"},
    # Havan Samagri
    {"name": "Havan Samagri", "category": "Havan & Yagya", "price": 120, "unit": "pkt", "hsn": "1404"},
    {"name": "Mango Wood Samidha", "category": "Havan & Yagya", "price": 80, "unit": "pkt", "hsn": "4401"},
    {"name": "Ghee (Pooja) 200ml", "category": "Havan & Yagya", "price": 220, "unit": "btl", "hsn": "0405"},
    # Misc
    {"name": "Janeu (Sacred Thread)", "category": "Misc", "price": 30, "unit": "pcs", "hsn": "5607"},
    {"name": "Kalawa (Mauli)", "category": "Misc", "price": 15, "unit": "pcs", "hsn": "5208"},
    {"name": "Akshat (Rice)", "category": "Misc", "price": 20, "unit": "pkt", "hsn": "1006"},
    {"name": "Gangajal Bottle", "category": "Misc", "price": 40, "unit": "btl", "hsn": "2201"},
    {"name": "Supari (Betel Nut)", "category": "Misc", "price": 35, "unit": "pkt", "hsn": "0802"},
]


async def seed_menu_if_empty():
    count = await db.menu_items.count_documents({})
    if count == 0:
        docs = []
        for it in DEFAULT_MENU:
            obj = MenuItem(**it)
            docs.append(obj.model_dump())
        if docs:
            await db.menu_items.insert_many(docs)
        logging.info(f"Seeded {len(docs)} default pooja items")


async def next_invoice_no() -> str:
    now = datetime.now(timezone.utc)
    prefix = f"SE/{now.year}/"
    # Count bills this year
    count = await db.bills.count_documents({"invoice_no": {"$regex": f"^{prefix}"}})
    return f"{prefix}{count + 1:05d}"


# ---------- Routes ----------

@api_router.get("/")
async def root():
    return {"message": "Swastik Emporium Bill Generator API"}


@api_router.get("/menu", response_model=List[MenuItem])
async def list_menu(category: Optional[str] = None, q: Optional[str] = None, active_only: bool = True):
    query = {}
    if active_only:
        query["active"] = True
    if category and category != "All":
        query["category"] = category
    if q:
        query["name"] = {"$regex": q, "$options": "i"}
    items = await db.menu_items.find(query, {"_id": 0}).sort("name", 1).to_list(2000)
    return items


@api_router.post("/menu", response_model=MenuItem)
async def create_menu(payload: MenuItemCreate):
    obj = MenuItem(**payload.model_dump())
    await db.menu_items.insert_one(obj.model_dump())
    return obj


@api_router.put("/menu/{item_id}", response_model=MenuItem)
async def update_menu(item_id: str, payload: MenuItemUpdate):
    update = {k: v for k, v in payload.model_dump().items() if v is not None}
    if not update:
        raise HTTPException(status_code=400, detail="No fields to update")
    res = await db.menu_items.update_one({"id": item_id}, {"$set": update})
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Item not found")
    item = await db.menu_items.find_one({"id": item_id}, {"_id": 0})
    return item


@api_router.delete("/menu/{item_id}")
async def delete_menu(item_id: str):
    res = await db.menu_items.delete_one({"id": item_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Item not found")
    return {"ok": True}


@api_router.get("/categories")
async def list_categories():
    cats = await db.menu_items.distinct("category", {"active": True})
    return sorted(cats)


@api_router.post("/bills", response_model=Bill)
async def create_bill(payload: BillCreate):
    if not payload.items:
        raise HTTPException(status_code=400, detail="Bill must have at least one item")

    # Recompute line totals from price * qty
    items: List[BillLine] = []
    for li in payload.items:
        line_total = round(li.price * li.quantity, 2)
        items.append(BillLine(
            item_id=li.item_id,
            name=li.name,
            price=li.price,
            quantity=li.quantity,
            unit=li.unit,
            hsn=li.hsn,
            line_total=line_total,
        ))

    subtotal = round(sum(i.line_total for i in items), 2)
    discount = round(payload.discount or 0.0, 2)
    taxable = max(round(subtotal - discount, 2), 0.0)
    cgst_amt = round(taxable * (payload.cgst_rate or 0) / 100, 2)
    sgst_amt = round(taxable * (payload.sgst_rate or 0) / 100, 2)
    grand_total = round(taxable + cgst_amt + sgst_amt, 2)

    invoice_no = await next_invoice_no()
    bill = Bill(
        invoice_no=invoice_no,
        customer_name=payload.customer_name,
        customer_phone=payload.customer_phone,
        customer_address=payload.customer_address,
        items=items,
        subtotal=subtotal,
        discount=discount,
        taxable_amount=taxable,
        cgst_rate=payload.cgst_rate or 0,
        sgst_rate=payload.sgst_rate or 0,
        cgst_amount=cgst_amt,
        sgst_amount=sgst_amt,
        grand_total=grand_total,
        payment_mode=payload.payment_mode,
        notes=payload.notes,
    )
    await db.bills.insert_one(bill.model_dump())
    return bill


@api_router.get("/bills", response_model=List[Bill])
async def list_bills(q: Optional[str] = None, limit: int = 200):
    query = {}
    if q:
        query["$or"] = [
            {"customer_name": {"$regex": q, "$options": "i"}},
            {"customer_phone": {"$regex": q, "$options": "i"}},
            {"invoice_no": {"$regex": q, "$options": "i"}},
        ]
    bills = await db.bills.find(query, {"_id": 0}).sort("created_at", -1).to_list(limit)
    return bills


@api_router.get("/bills/{bill_id}", response_model=Bill)
async def get_bill(bill_id: str):
    bill = await db.bills.find_one({"id": bill_id}, {"_id": 0})
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found")
    return bill


@api_router.delete("/bills/{bill_id}")
async def delete_bill(bill_id: str):
    res = await db.bills.delete_one({"id": bill_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Bill not found")
    return {"ok": True}


@api_router.get("/stats")
async def stats():
    total_bills = await db.bills.count_documents({})
    total_items = await db.menu_items.count_documents({"active": True})
    # Sum revenue
    pipeline = [{"$group": {"_id": None, "total": {"$sum": "$grand_total"}}}]
    cur = db.bills.aggregate(pipeline)
    total_revenue = 0.0
    async for doc in cur:
        total_revenue = float(doc.get("total", 0) or 0)
    return {
        "total_bills": total_bills,
        "active_items": total_items,
        "total_revenue": round(total_revenue, 2),
    }


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@app.on_event("startup")
async def on_startup():
    await seed_menu_if_empty()


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
