from fastapi import FastAPI, APIRouter, HTTPException, Depends
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timedelta
import hashlib
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'money_flow_db')]

# LLM API Key
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

# Create the main app
app = FastAPI(title="Money Flow API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ==================== MODELS ====================

# Money Buckets
BUCKETS = ["khana", "ghar", "safar", "zarurat", "bachaav"]
BUCKET_NAMES = {
    "khana": "Khana (Food)",
    "ghar": "Ghar (Home)",
    "safar": "Safar (Travel)",
    "zarurat": "Zarurat (Needs)",
    "bachaav": "Bachaav (Savings)"
}

# User Model
class UserCreate(BaseModel):
    name: str
    pin: str  # 4-6 digit PIN

class UserLogin(BaseModel):
    user_id: str
    pin: str

class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    pin_hash: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
    monthly_income: float = 0
    one_number_mode: bool = False
    language: str = "en"  # en or hi

class UserResponse(BaseModel):
    id: str
    name: str
    monthly_income: float
    one_number_mode: bool
    language: str

# Transaction Models
class TransactionCreate(BaseModel):
    user_id: str
    amount: float
    type: str  # "in" or "out"
    bucket: Optional[str] = None  # Only for "out" type
    description: Optional[str] = ""
    value_type: Optional[str] = "zarurat"  # zarurat, value, waste

class Transaction(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    amount: float
    type: str  # "in" or "out"
    bucket: Optional[str] = None
    description: str = ""
    value_type: str = "zarurat"
    created_at: datetime = Field(default_factory=datetime.utcnow)
    is_first_loss: bool = False  # First unnecessary spend of the day

class TransactionResponse(BaseModel):
    id: str
    amount: float
    type: str
    bucket: Optional[str]
    description: str
    value_type: str
    created_at: datetime
    is_first_loss: bool

# Borrow/Lend Model
class BorrowLendCreate(BaseModel):
    user_id: str
    person_name: str
    amount: float
    type: str  # "borrow" or "lend"
    description: Optional[str] = ""

class BorrowLend(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    person_name: str
    amount: float
    type: str  # "borrow" (you owe) or "lend" (they owe you)
    description: str = ""
    settled: bool = False
    created_at: datetime = Field(default_factory=datetime.utcnow)

# Khata (Ledger) Model with Interest Calculator
class KhataCreate(BaseModel):
    user_id: str
    person_name: str
    principal_amount: float
    interest_rate: float  # Annual interest rate percentage
    type: str  # "given" (you gave) or "taken" (you took)
    description: Optional[str] = ""
    start_date: Optional[datetime] = None

class Khata(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    person_name: str
    principal_amount: float
    interest_rate: float  # Annual percentage
    type: str  # "given" or "taken"
    description: str = ""
    start_date: datetime = Field(default_factory=datetime.utcnow)
    settled: bool = False
    created_at: datetime = Field(default_factory=datetime.utcnow)

# Split Expense Model
class SplitExpenseCreate(BaseModel):
    user_id: str
    title: str
    total_amount: float
    participants: List[dict]  # [{name, phone, amount, paid}]
    description: Optional[str] = ""

class SplitExpense(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    title: str
    total_amount: float
    participants: List[dict]
    description: str = ""
    settled: bool = False
    created_at: datetime = Field(default_factory=datetime.utcnow)

# Shared Wallet Model
class SharedWalletCreate(BaseModel):
    user_id: str
    name: str
    members: List[dict]  # [{name, phone, contribution}]
    target_amount: Optional[float] = 0

class SharedWallet(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    name: str
    members: List[dict]
    target_amount: float = 0
    current_amount: float = 0
    created_at: datetime = Field(default_factory=datetime.utcnow)

# Goal Model
class GoalCreate(BaseModel):
    user_id: str
    name: str
    target_amount: float
    deadline: Optional[datetime] = None
    description: Optional[str] = ""

class Goal(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    name: str
    target_amount: float
    current_amount: float = 0
    deadline: Optional[datetime] = None
    description: str = ""
    completed: bool = False
    created_at: datetime = Field(default_factory=datetime.utcnow)

# Loan Details Model
class LoanCreate(BaseModel):
    user_id: str
    lender_name: str
    principal_amount: float
    interest_rate: float
    tenure_months: int
    start_date: Optional[datetime] = None
    emi_amount: Optional[float] = None
    description: Optional[str] = ""

class Loan(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    lender_name: str
    principal_amount: float
    interest_rate: float
    tenure_months: int
    start_date: datetime = Field(default_factory=datetime.utcnow)
    emi_amount: float = 0
    paid_emis: int = 0
    description: str = ""
    completed: bool = False
    created_at: datetime = Field(default_factory=datetime.utcnow)

# Analytics Response Models
class MoneyFlowResponse(BaseModel):
    money_in: float
    money_out: float
    money_left: float
    period: str  # "day", "week", "month"

class BucketStatus(BaseModel):
    bucket: str
    name: str
    spent: float
    percentage: float

class MoneyIntelligence(BaseModel):
    # Money Leak Detector
    leak_amount: float
    leak_message: str
    leak_items: List[dict]
    
    # Money Speed
    speed_message: str
    days_to_empty: float
    
    # Money Pressure
    pressure_level: str  # "calm", "medium", "high"
    pressure_message: str
    
    # Time vs Money
    time_money_message: str
    
    # Best/Worst Day
    best_day: dict
    worst_day: dict
    
    # Money Age
    money_age_days: float
    money_age_message: str
    
    # Waste vs Value Split
    waste_split: dict
    
    # First Loss Effect
    first_loss_today: dict
    
    # Future Snapshot
    future_snapshot: str
    
    # Daily Truth Card
    daily_truth: str
    
    # Control Score
    control_score: int
    control_message: str
    
    # Money Weather
    weather: str  # "sunny", "cloudy", "storm"
    weather_message: str
    
    # Money Temperature
    temperature: str  # "cold", "warm", "hot"
    temperature_message: str
    
    # Money Direction
    direction: str  # "up", "same", "down"
    direction_message: str

# ==================== HELPER FUNCTIONS ====================

def hash_pin(pin: str) -> str:
    return hashlib.sha256(pin.encode()).hexdigest()

async def get_user_transactions(user_id: str, days: int = 30) -> List[dict]:
    start_date = datetime.utcnow() - timedelta(days=days)
    transactions = await db.transactions.find({
        "user_id": user_id,
        "created_at": {"$gte": start_date}
    }).sort("created_at", -1).to_list(1000)
    return transactions

async def calculate_money_flow(user_id: str, period: str = "month") -> dict:
    days_map = {"day": 1, "week": 7, "month": 30}
    days = days_map.get(period, 30)
    
    transactions = await get_user_transactions(user_id, days)
    
    money_in = sum(t["amount"] for t in transactions if t["type"] == "in")
    money_out = sum(t["amount"] for t in transactions if t["type"] == "out")
    money_left = money_in - money_out
    
    return {
        "money_in": money_in,
        "money_out": money_out,
        "money_left": money_left,
        "period": period
    }

async def detect_leaks(user_id: str) -> dict:
    """Detect small repeated spends"""
    transactions = await get_user_transactions(user_id, 30)
    out_transactions = [t for t in transactions if t["type"] == "out"]
    
    # Find small transactions (under ₹200)
    small_spends = [t for t in out_transactions if t["amount"] < 200]
    leak_amount = sum(t["amount"] for t in small_spends)
    
    # Group by description
    leak_groups = {}
    for t in small_spends:
        desc = t.get("description", "Other")[:20] or "Small expense"
        if desc not in leak_groups:
            leak_groups[desc] = {"count": 0, "total": 0}
        leak_groups[desc]["count"] += 1
        leak_groups[desc]["total"] += t["amount"]
    
    leak_items = [
        {"name": k, "count": v["count"], "total": v["total"]}
        for k, v in sorted(leak_groups.items(), key=lambda x: -x[1]["total"])[:5]
    ]
    
    return {
        "leak_amount": leak_amount,
        "leak_message": f"Chhote kharch milkar ₹{leak_amount:.0f} ho gaye" if leak_amount > 0 else "No small leaks detected",
        "leak_items": leak_items
    }

async def calculate_money_speed(user_id: str) -> dict:
    """Calculate how fast money is disappearing"""
    flow = await calculate_money_flow(user_id, "week")
    
    if flow["money_out"] > 0:
        days_active = 7
        daily_burn = flow["money_out"] / days_active
        
        if flow["money_left"] > 0 and daily_burn > 0:
            days_to_empty = flow["money_left"] / daily_burn
        else:
            days_to_empty = 0
        
        message = f"₹{flow['money_out']:.0f} paisa {days_active} din me khatam ho gaya"
    else:
        days_to_empty = 999
        message = "No spending this week"
    
    return {
        "speed_message": message,
        "days_to_empty": days_to_empty
    }

async def calculate_pressure(user_id: str) -> dict:
    """Calculate money pressure level"""
    flow = await calculate_money_flow(user_id, "month")
    speed = await calculate_money_speed(user_id)
    
    # Calculate pressure based on multiple factors
    if flow["money_left"] <= 0:
        level = "high"
        message = "Money pressure is high - spending exceeds income"
    elif speed["days_to_empty"] < 10:
        level = "high"
        message = "Money moving too fast - be careful"
    elif speed["days_to_empty"] < 20:
        level = "medium"
        message = "Moderate spending pace"
    else:
        level = "calm"
        message = "Money flow is stable"
    
    return {"pressure_level": level, "pressure_message": message}

async def get_best_worst_days(user_id: str) -> dict:
    """Get best and worst spending days"""
    transactions = await get_user_transactions(user_id, 30)
    
    # Group by day
    daily_spend = {}
    for t in transactions:
        if t["type"] == "out":
            day = t["created_at"].strftime("%Y-%m-%d")
            if day not in daily_spend:
                daily_spend[day] = 0
            daily_spend[day] += t["amount"]
    
    if not daily_spend:
        return {
            "best_day": {"date": "N/A", "amount": 0},
            "worst_day": {"date": "N/A", "amount": 0}
        }
    
    best = min(daily_spend.items(), key=lambda x: x[1])
    worst = max(daily_spend.items(), key=lambda x: x[1])
    
    return {
        "best_day": {"date": best[0], "amount": best[1]},
        "worst_day": {"date": worst[0], "amount": worst[1]}
    }

async def calculate_money_age(user_id: str) -> dict:
    """Calculate average money lifespan"""
    flow = await calculate_money_flow(user_id, "month")
    
    if flow["money_in"] > 0 and flow["money_out"] > 0:
        # Average days money stays before being spent
        daily_income = flow["money_in"] / 30
        daily_expense = flow["money_out"] / 30
        
        if daily_expense > 0:
            age = (flow["money_in"] / daily_expense)
        else:
            age = 30
        
        return {
            "money_age_days": min(age, 30),
            "money_age_message": f"Aapka paisa average {age:.0f} din jeeta hai"
        }
    
    return {
        "money_age_days": 0,
        "money_age_message": "Not enough data yet"
    }

async def calculate_waste_split(user_id: str) -> dict:
    """Split expenses into zarurat, value, waste"""
    transactions = await get_user_transactions(user_id, 30)
    out_transactions = [t for t in transactions if t["type"] == "out"]
    
    split = {"zarurat": 0, "value": 0, "waste": 0}
    total = 0
    
    for t in out_transactions:
        value_type = t.get("value_type", "zarurat")
        split[value_type] = split.get(value_type, 0) + t["amount"]
        total += t["amount"]
    
    if total > 0:
        percentages = {k: (v/total)*100 for k, v in split.items()}
    else:
        percentages = {"zarurat": 0, "value": 0, "waste": 0}
    
    return {
        "amounts": split,
        "percentages": percentages,
        "total": total
    }

async def get_first_loss_today(user_id: str) -> dict:
    """Get first unnecessary spend of the day"""
    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    
    transactions = await db.transactions.find({
        "user_id": user_id,
        "type": "out",
        "value_type": "waste",
        "created_at": {"$gte": today_start}
    }).sort("created_at", 1).to_list(1)
    
    if transactions:
        t = transactions[0]
        return {
            "exists": True,
            "amount": t["amount"],
            "description": t.get("description", ""),
            "message": f"Aaj pehli galti ₹{t['amount']:.0f} pe hui"
        }
    
    return {"exists": False, "amount": 0, "description": "", "message": "No waste spending today - great!"}

async def calculate_future_snapshot(user_id: str) -> str:
    """Predict end of month balance"""
    flow = await calculate_money_flow(user_id, "month")
    
    days_passed = datetime.utcnow().day
    days_left = 30 - days_passed
    
    if days_passed > 0:
        daily_expense_rate = flow["money_out"] / days_passed
        projected_expense = daily_expense_rate * days_left
        projected_balance = flow["money_left"] - projected_expense
        
        return f"Agar aisa hi chala, mahine ke ant me ₹{projected_balance:.0f} bachega"
    
    return "Not enough data for prediction"

async def get_daily_truth(user_id: str) -> str:
    """Get daily spending truth"""
    flow_today = await calculate_money_flow(user_id, "day")
    flow_week = await calculate_money_flow(user_id, "week")
    
    daily_avg = flow_week["money_out"] / 7 if flow_week["money_out"] > 0 else 0
    today_spend = flow_today["money_out"]
    
    if today_spend == 0:
        return "Aaj koi kharcha nahi - bahut badhiya!"
    elif today_spend < daily_avg * 0.7:
        return "Aaj ka kharcha kam tha - well done!"
    elif today_spend > daily_avg * 1.3:
        return "Aaj ka kharcha zyada tha - careful!"
    else:
        return "Aaj ka kharcha theek tha"

async def calculate_control_score(user_id: str) -> dict:
    """Calculate control score (not savings score)"""
    # Based on consistency, awareness, control - not income
    transactions = await get_user_transactions(user_id, 30)
    
    if len(transactions) < 5:
        return {"control_score": 50, "control_message": "Keep tracking to improve your score"}
    
    out_transactions = [t for t in transactions if t["type"] == "out"]
    
    # Factor 1: Consistency (regular tracking)
    unique_days = len(set(t["created_at"].strftime("%Y-%m-%d") for t in transactions))
    consistency_score = min(unique_days * 3, 30)  # Max 30 points
    
    # Factor 2: Waste control (less waste spending)
    waste_total = sum(t["amount"] for t in out_transactions if t.get("value_type") == "waste")
    total_out = sum(t["amount"] for t in out_transactions) or 1
    waste_ratio = waste_total / total_out
    waste_score = max(0, 35 - (waste_ratio * 70))  # Max 35 points
    
    # Factor 3: Money left ratio
    flow = await calculate_money_flow(user_id, "month")
    if flow["money_in"] > 0:
        left_ratio = flow["money_left"] / flow["money_in"]
        left_score = min(max(left_ratio * 70, 0), 35)  # Max 35 points
    else:
        left_score = 15
    
    total_score = int(consistency_score + waste_score + left_score)
    total_score = max(0, min(100, total_score))
    
    if total_score >= 80:
        message = "Excellent control over money!"
    elif total_score >= 60:
        message = "Good control - keep it up!"
    elif total_score >= 40:
        message = "Room for improvement"
    else:
        message = "Need more awareness and control"
    
    return {"control_score": total_score, "control_message": message}

async def get_money_weather(user_id: str) -> dict:
    """Get money weather (sunny/cloudy/storm)"""
    pressure = await calculate_pressure(user_id)
    flow = await calculate_money_flow(user_id, "week")
    
    if pressure["pressure_level"] == "calm" and flow["money_left"] > 0:
        return {"weather": "sunny", "weather_message": "Clear skies - money is stable"}
    elif pressure["pressure_level"] == "high" or flow["money_left"] < 0:
        return {"weather": "storm", "weather_message": "Storm warning - money stress detected"}
    else:
        return {"weather": "cloudy", "weather_message": "Partly cloudy - stay alert"}

async def get_money_temperature(user_id: str) -> dict:
    """Get money temperature (cold/warm/hot)"""
    speed = await calculate_money_speed(user_id)
    
    if speed["days_to_empty"] > 20:
        return {"temperature": "cold", "temperature_message": "Cool and controlled spending"}
    elif speed["days_to_empty"] > 10:
        return {"temperature": "warm", "temperature_message": "Normal spending pace"}
    else:
        return {"temperature": "hot", "temperature_message": "Hot! Impulsive spending detected"}

async def get_money_direction(user_id: str) -> dict:
    """Get money direction trend"""
    # Compare this week vs last week
    this_week = await calculate_money_flow(user_id, "week")
    
    # Get last week's data
    start_date = datetime.utcnow() - timedelta(days=14)
    end_date = datetime.utcnow() - timedelta(days=7)
    
    last_week_transactions = await db.transactions.find({
        "user_id": user_id,
        "created_at": {"$gte": start_date, "$lt": end_date}
    }).to_list(1000)
    
    last_week_out = sum(t["amount"] for t in last_week_transactions if t["type"] == "out")
    
    if last_week_out == 0:
        return {"direction": "same", "direction_message": "➡️ Maintaining pace"}
    
    change = (this_week["money_out"] - last_week_out) / last_week_out
    
    if change < -0.1:
        return {"direction": "up", "direction_message": "⬆️ Improving - spending less than last week"}
    elif change > 0.1:
        return {"direction": "down", "direction_message": "⬇️ Losing control - spending more than last week"}
    else:
        return {"direction": "same", "direction_message": "➡️ Same pace as last week"}

# ==================== API ROUTES ====================

# User Routes
@api_router.post("/users/register", response_model=UserResponse)
async def register_user(user_data: UserCreate):
    """Register a new user with PIN"""
    user = User(
        name=user_data.name,
        pin_hash=hash_pin(user_data.pin)
    )
    await db.users.insert_one(user.dict())
    return UserResponse(
        id=user.id,
        name=user.name,
        monthly_income=user.monthly_income,
        one_number_mode=user.one_number_mode,
        language=user.language
    )

@api_router.post("/users/login", response_model=UserResponse)
async def login_user(login_data: UserLogin):
    """Login with user ID and PIN"""
    user = await db.users.find_one({"id": login_data.user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if user["pin_hash"] != hash_pin(login_data.pin):
        raise HTTPException(status_code=401, detail="Invalid PIN")
    
    return UserResponse(
        id=user["id"],
        name=user["name"],
        monthly_income=user.get("monthly_income", 0),
        one_number_mode=user.get("one_number_mode", False),
        language=user.get("language", "en")
    )

@api_router.put("/users/{user_id}/settings")
async def update_user_settings(user_id: str, settings: dict):
    """Update user settings"""
    allowed_fields = ["monthly_income", "one_number_mode", "language", "name"]
    update_data = {k: v for k, v in settings.items() if k in allowed_fields}
    
    if update_data:
        await db.users.update_one({"id": user_id}, {"$set": update_data})
    
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return UserResponse(
        id=user["id"],
        name=user["name"],
        monthly_income=user.get("monthly_income", 0),
        one_number_mode=user.get("one_number_mode", False),
        language=user.get("language", "en")
    )

@api_router.get("/users/{user_id}", response_model=UserResponse)
async def get_user(user_id: str):
    """Get user details"""
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return UserResponse(
        id=user["id"],
        name=user["name"],
        monthly_income=user.get("monthly_income", 0),
        one_number_mode=user.get("one_number_mode", False),
        language=user.get("language", "en")
    )

# Transaction Routes
@api_router.post("/transactions", response_model=TransactionResponse)
async def create_transaction(tx_data: TransactionCreate):
    """Create a new transaction"""
    # Check for first loss of the day
    is_first_loss = False
    if tx_data.type == "out" and tx_data.value_type == "waste":
        first_loss = await get_first_loss_today(tx_data.user_id)
        is_first_loss = not first_loss["exists"]
    
    transaction = Transaction(
        user_id=tx_data.user_id,
        amount=tx_data.amount,
        type=tx_data.type,
        bucket=tx_data.bucket if tx_data.type == "out" else None,
        description=tx_data.description or "",
        value_type=tx_data.value_type if tx_data.type == "out" else "zarurat",
        is_first_loss=is_first_loss
    )
    
    await db.transactions.insert_one(transaction.dict())
    
    return TransactionResponse(
        id=transaction.id,
        amount=transaction.amount,
        type=transaction.type,
        bucket=transaction.bucket,
        description=transaction.description,
        value_type=transaction.value_type,
        created_at=transaction.created_at,
        is_first_loss=transaction.is_first_loss
    )

@api_router.get("/transactions/{user_id}", response_model=List[TransactionResponse])
async def get_transactions(user_id: str, days: int = 30):
    """Get user transactions"""
    transactions = await get_user_transactions(user_id, days)
    return [TransactionResponse(
        id=t["id"],
        amount=t["amount"],
        type=t["type"],
        bucket=t.get("bucket"),
        description=t.get("description", ""),
        value_type=t.get("value_type", "zarurat"),
        created_at=t["created_at"],
        is_first_loss=t.get("is_first_loss", False)
    ) for t in transactions]

@api_router.delete("/transactions/{transaction_id}")
async def delete_transaction(transaction_id: str):
    """Delete a transaction"""
    result = await db.transactions.delete_one({"id": transaction_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Transaction not found")
    return {"message": "Transaction deleted"}

# Money Flow Routes
@api_router.get("/flow/{user_id}", response_model=MoneyFlowResponse)
async def get_money_flow(user_id: str, period: str = "month"):
    """Get money flow (in/out/left)"""
    flow = await calculate_money_flow(user_id, period)
    return MoneyFlowResponse(**flow)

# Bucket Routes
@api_router.get("/buckets/{user_id}")
async def get_bucket_status(user_id: str):
    """Get bucket spending status"""
    transactions = await get_user_transactions(user_id, 30)
    out_transactions = [t for t in transactions if t["type"] == "out"]
    
    total_out = sum(t["amount"] for t in out_transactions) or 1
    
    bucket_totals = {b: 0 for b in BUCKETS}
    for t in out_transactions:
        bucket = t.get("bucket", "zarurat")
        if bucket in bucket_totals:
            bucket_totals[bucket] += t["amount"]
    
    return [
        BucketStatus(
            bucket=b,
            name=BUCKET_NAMES[b],
            spent=bucket_totals[b],
            percentage=(bucket_totals[b] / total_out) * 100
        ).dict()
        for b in BUCKETS
    ]

# Intelligence Routes
@api_router.get("/intelligence/{user_id}")
async def get_money_intelligence(user_id: str):
    """Get all money intelligence features"""
    leak = await detect_leaks(user_id)
    speed = await calculate_money_speed(user_id)
    pressure = await calculate_pressure(user_id)
    best_worst = await get_best_worst_days(user_id)
    age = await calculate_money_age(user_id)
    waste = await calculate_waste_split(user_id)
    first_loss = await get_first_loss_today(user_id)
    future = await calculate_future_snapshot(user_id)
    truth = await get_daily_truth(user_id)
    control = await calculate_control_score(user_id)
    weather = await get_money_weather(user_id)
    temp = await get_money_temperature(user_id)
    direction = await get_money_direction(user_id)
    
    # Time vs Money
    flow = await calculate_money_flow(user_id, "week")
    days_passed = min(7, datetime.utcnow().weekday() + 1)
    time_money = f"Is hafte ka ₹{flow['money_out']:.0f} {days_passed} din me khatam hua"
    
    return MoneyIntelligence(
        leak_amount=leak["leak_amount"],
        leak_message=leak["leak_message"],
        leak_items=leak["leak_items"],
        speed_message=speed["speed_message"],
        days_to_empty=speed["days_to_empty"],
        pressure_level=pressure["pressure_level"],
        pressure_message=pressure["pressure_message"],
        time_money_message=time_money,
        best_day=best_worst["best_day"],
        worst_day=best_worst["worst_day"],
        money_age_days=age["money_age_days"],
        money_age_message=age["money_age_message"],
        waste_split=waste,
        first_loss_today=first_loss,
        future_snapshot=future,
        daily_truth=truth,
        control_score=control["control_score"],
        control_message=control["control_message"],
        weather=weather["weather"],
        weather_message=weather["weather_message"],
        temperature=temp["temperature"],
        temperature_message=temp["temperature_message"],
        direction=direction["direction"],
        direction_message=direction["direction_message"]
    ).dict()

# Borrow/Lend Routes
@api_router.post("/borrow-lend")
async def create_borrow_lend(data: BorrowLendCreate):
    """Create a borrow/lend record"""
    record = BorrowLend(
        user_id=data.user_id,
        person_name=data.person_name,
        amount=data.amount,
        type=data.type,
        description=data.description or ""
    )
    await db.borrow_lend.insert_one(record.dict())
    return record.dict()

@api_router.get("/borrow-lend/{user_id}")
async def get_borrow_lend(user_id: str):
    """Get borrow/lend status"""
    records = await db.borrow_lend.find({
        "user_id": user_id,
        "settled": False
    }).to_list(100)
    
    to_receive = sum(r["amount"] for r in records if r["type"] == "lend")
    to_pay = sum(r["amount"] for r in records if r["type"] == "borrow")
    
    # Convert records to remove MongoDB ObjectId
    clean_records = []
    for r in records:
        clean_record = {k: v for k, v in r.items() if k != "_id"}
        clean_records.append(clean_record)
    
    return {
        "to_receive": to_receive,
        "to_receive_message": f"Tumhara paisa: ₹{to_receive:.0f}",
        "to_pay": to_pay,
        "to_pay_message": f"Unka paisa: ₹{to_pay:.0f}",
        "records": clean_records
    }

@api_router.put("/borrow-lend/{record_id}/settle")
async def settle_borrow_lend(record_id: str):
    """Mark a borrow/lend as settled"""
    await db.borrow_lend.update_one({"id": record_id}, {"$set": {"settled": True}})
    return {"message": "Settled successfully"}

# ==================== KHATA (LEDGER) ROUTES ====================

def calculate_interest(principal: float, rate: float, start_date: datetime) -> dict:
    """Calculate simple interest and total amount"""
    days_elapsed = (datetime.utcnow() - start_date).days
    years = days_elapsed / 365
    interest = principal * (rate / 100) * years
    total = principal + interest
    return {
        "principal": principal,
        "interest": round(interest, 2),
        "total": round(total, 2),
        "days_elapsed": days_elapsed,
        "rate": rate
    }

@api_router.post("/khata")
async def create_khata(data: KhataCreate):
    """Create a new khata (ledger) entry with interest"""
    khata = Khata(
        user_id=data.user_id,
        person_name=data.person_name,
        principal_amount=data.principal_amount,
        interest_rate=data.interest_rate,
        type=data.type,
        description=data.description or "",
        start_date=data.start_date or datetime.utcnow()
    )
    await db.khata.insert_one(khata.dict())
    return khata.dict()

@api_router.get("/khata/{user_id}")
async def get_khata(user_id: str):
    """Get all khata entries with calculated interest"""
    records = await db.khata.find({
        "user_id": user_id,
        "settled": False
    }).to_list(100)
    
    total_given = 0
    total_taken = 0
    total_given_with_interest = 0
    total_taken_with_interest = 0
    
    entries = []
    for r in records:
        interest_calc = calculate_interest(
            r["principal_amount"],
            r["interest_rate"],
            r["start_date"]
        )
        
        entry = {
            "id": r["id"],
            "person_name": r["person_name"],
            "principal": r["principal_amount"],
            "interest_rate": r["interest_rate"],
            "type": r["type"],
            "description": r.get("description", ""),
            "start_date": r["start_date"],
            "days_elapsed": interest_calc["days_elapsed"],
            "interest_earned": interest_calc["interest"],
            "total_amount": interest_calc["total"]
        }
        entries.append(entry)
        
        if r["type"] == "given":
            total_given += r["principal_amount"]
            total_given_with_interest += interest_calc["total"]
        else:
            total_taken += r["principal_amount"]
            total_taken_with_interest += interest_calc["total"]
    
    return {
        "entries": entries,
        "summary": {
            "total_given": total_given,
            "total_given_with_interest": round(total_given_with_interest, 2),
            "total_taken": total_taken,
            "total_taken_with_interest": round(total_taken_with_interest, 2),
            "net_position": round(total_given_with_interest - total_taken_with_interest, 2)
        },
        "message_given": f"Diya hua: ₹{total_given_with_interest:.0f} (with interest)",
        "message_taken": f"Liya hua: ₹{total_taken_with_interest:.0f} (with interest)"
    }

@api_router.put("/khata/{khata_id}/settle")
async def settle_khata(khata_id: str):
    """Mark a khata entry as settled"""
    await db.khata.update_one({"id": khata_id}, {"$set": {"settled": True}})
    return {"message": "Khata settled successfully"}

@api_router.delete("/khata/{khata_id}")
async def delete_khata(khata_id: str):
    """Delete a khata entry"""
    result = await db.khata.delete_one({"id": khata_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Khata entry not found")
    return {"message": "Khata entry deleted"}

# ==================== SPLIT EXPENSE ROUTES ====================

@api_router.post("/split-expense")
async def create_split_expense(data: SplitExpenseCreate):
    """Create a split expense with participants"""
    split = SplitExpense(
        user_id=data.user_id,
        title=data.title,
        total_amount=data.total_amount,
        participants=data.participants,
        description=data.description or ""
    )
    await db.split_expenses.insert_one(split.dict())
    return split.dict()

@api_router.get("/split-expense/{user_id}")
async def get_split_expenses(user_id: str):
    """Get all split expenses for a user"""
    records = await db.split_expenses.find({
        "user_id": user_id,
        "settled": False
    }).to_list(100)
    
    total_to_collect = 0
    total_to_pay = 0
    
    for r in records:
        for p in r.get("participants", []):
            if not p.get("paid", False):
                if p.get("is_me", False):
                    total_to_pay += p.get("amount", 0)
                else:
                    total_to_collect += p.get("amount", 0)
    
    return {
        "expenses": records,
        "to_collect": total_to_collect,
        "to_pay": total_to_pay
    }

@api_router.put("/split-expense/{expense_id}/settle")
async def settle_split_expense(expense_id: str):
    """Mark a split expense as settled"""
    await db.split_expenses.update_one({"id": expense_id}, {"$set": {"settled": True}})
    return {"message": "Split expense settled"}

@api_router.put("/split-expense/{expense_id}/participant/{participant_name}")
async def mark_participant_paid(expense_id: str, participant_name: str):
    """Mark a participant as paid"""
    expense = await db.split_expenses.find_one({"id": expense_id})
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    
    participants = expense.get("participants", [])
    for p in participants:
        if p.get("name") == participant_name:
            p["paid"] = True
    
    await db.split_expenses.update_one(
        {"id": expense_id}, 
        {"$set": {"participants": participants}}
    )
    return {"message": f"{participant_name} marked as paid"}

# ==================== SHARED WALLET ROUTES ====================

@api_router.post("/shared-wallet")
async def create_shared_wallet(data: SharedWalletCreate):
    """Create a shared wallet"""
    wallet = SharedWallet(
        user_id=data.user_id,
        name=data.name,
        members=data.members,
        target_amount=data.target_amount or 0
    )
    await db.shared_wallets.insert_one(wallet.dict())
    return wallet.dict()

@api_router.get("/shared-wallet/{user_id}")
async def get_shared_wallets(user_id: str):
    """Get all shared wallets for a user"""
    wallets = await db.shared_wallets.find({"user_id": user_id}).to_list(100)
    return {"wallets": wallets}

@api_router.put("/shared-wallet/{wallet_id}/contribute")
async def contribute_to_wallet(wallet_id: str, member_name: str, amount: float):
    """Add contribution to shared wallet"""
    wallet = await db.shared_wallets.find_one({"id": wallet_id})
    if not wallet:
        raise HTTPException(status_code=404, detail="Wallet not found")
    
    members = wallet.get("members", [])
    for m in members:
        if m.get("name") == member_name:
            m["contribution"] = m.get("contribution", 0) + amount
    
    new_total = sum(m.get("contribution", 0) for m in members)
    
    await db.shared_wallets.update_one(
        {"id": wallet_id},
        {"$set": {"members": members, "current_amount": new_total}}
    )
    return {"message": f"₹{amount} added by {member_name}", "new_total": new_total}

@api_router.delete("/shared-wallet/{wallet_id}")
async def delete_shared_wallet(wallet_id: str):
    """Delete a shared wallet"""
    await db.shared_wallets.delete_one({"id": wallet_id})
    return {"message": "Wallet deleted"}

# ==================== GOALS ROUTES ====================

@api_router.post("/goals")
async def create_goal(data: GoalCreate):
    """Create a savings goal"""
    goal = Goal(
        user_id=data.user_id,
        name=data.name,
        target_amount=data.target_amount,
        deadline=data.deadline,
        description=data.description or ""
    )
    await db.goals.insert_one(goal.dict())
    return goal.dict()

@api_router.get("/goals/{user_id}")
async def get_goals(user_id: str):
    """Get all goals for a user"""
    goals = await db.goals.find({
        "user_id": user_id,
        "completed": False
    }).to_list(100)
    
    for g in goals:
        g["progress"] = (g.get("current_amount", 0) / g.get("target_amount", 1)) * 100
        if g.get("deadline"):
            days_left = (g["deadline"] - datetime.utcnow()).days
            g["days_left"] = max(0, days_left)
    
    return {"goals": goals}

@api_router.put("/goals/{goal_id}/add")
async def add_to_goal(goal_id: str, amount: float):
    """Add money to a goal"""
    goal = await db.goals.find_one({"id": goal_id})
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    
    new_amount = goal.get("current_amount", 0) + amount
    completed = new_amount >= goal.get("target_amount", 0)
    
    await db.goals.update_one(
        {"id": goal_id},
        {"$set": {"current_amount": new_amount, "completed": completed}}
    )
    
    return {
        "message": f"₹{amount} added to goal",
        "current_amount": new_amount,
        "completed": completed
    }

@api_router.delete("/goals/{goal_id}")
async def delete_goal(goal_id: str):
    """Delete a goal"""
    await db.goals.delete_one({"id": goal_id})
    return {"message": "Goal deleted"}

# ==================== LOAN DETAILS ROUTES ====================

def calculate_emi(principal: float, rate: float, tenure_months: int) -> float:
    """Calculate EMI using standard formula"""
    if rate == 0:
        return principal / tenure_months
    monthly_rate = rate / 12 / 100
    emi = principal * monthly_rate * ((1 + monthly_rate) ** tenure_months) / (((1 + monthly_rate) ** tenure_months) - 1)
    return round(emi, 2)

@api_router.post("/loans")
async def create_loan(data: LoanCreate):
    """Create a loan entry"""
    emi = data.emi_amount or calculate_emi(data.principal_amount, data.interest_rate, data.tenure_months)
    
    loan = Loan(
        user_id=data.user_id,
        lender_name=data.lender_name,
        principal_amount=data.principal_amount,
        interest_rate=data.interest_rate,
        tenure_months=data.tenure_months,
        start_date=data.start_date or datetime.utcnow(),
        emi_amount=emi,
        description=data.description or ""
    )
    await db.loans.insert_one(loan.dict())
    return loan.dict()

@api_router.get("/loans/{user_id}")
async def get_loans(user_id: str):
    """Get all loans for a user"""
    loans = await db.loans.find({
        "user_id": user_id,
        "completed": False
    }).to_list(100)
    
    total_principal = 0
    total_emi = 0
    
    for l in loans:
        total_principal += l.get("principal_amount", 0)
        total_emi += l.get("emi_amount", 0)
        
        # Calculate remaining
        remaining_emis = l.get("tenure_months", 0) - l.get("paid_emis", 0)
        l["remaining_emis"] = remaining_emis
        l["remaining_amount"] = remaining_emis * l.get("emi_amount", 0)
        l["total_payable"] = l.get("emi_amount", 0) * l.get("tenure_months", 0)
        l["total_interest"] = l["total_payable"] - l.get("principal_amount", 0)
    
    return {
        "loans": loans,
        "summary": {
            "total_principal": total_principal,
            "monthly_emi": total_emi,
            "active_loans": len(loans)
        }
    }

@api_router.put("/loans/{loan_id}/pay-emi")
async def pay_loan_emi(loan_id: str):
    """Mark an EMI as paid"""
    loan = await db.loans.find_one({"id": loan_id})
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")
    
    paid_emis = loan.get("paid_emis", 0) + 1
    completed = paid_emis >= loan.get("tenure_months", 0)
    
    await db.loans.update_one(
        {"id": loan_id},
        {"$set": {"paid_emis": paid_emis, "completed": completed}}
    )
    
    return {
        "message": "EMI paid",
        "paid_emis": paid_emis,
        "remaining_emis": loan.get("tenure_months", 0) - paid_emis,
        "completed": completed
    }

@api_router.delete("/loans/{loan_id}")
async def delete_loan(loan_id: str):
    """Delete a loan"""
    await db.loans.delete_one({"id": loan_id})
    return {"message": "Loan deleted"}

# ==================== EXPENSE TARGETS (BUDGET) ROUTES ====================

class ExpenseTargetCreate(BaseModel):
    user_id: str
    bucket: str  # khana, ghar, safar, zarurat, bachaav
    target_amount: float
    period: str = "month"  # day, week, month

@api_router.post("/expense-targets")
async def create_expense_target(data: ExpenseTargetCreate):
    """Set spending target for a category"""
    # Update or insert
    await db.expense_targets.update_one(
        {"user_id": data.user_id, "bucket": data.bucket},
        {"$set": {
            "user_id": data.user_id,
            "bucket": data.bucket,
            "target_amount": data.target_amount,
            "period": data.period,
            "updated_at": datetime.utcnow()
        }},
        upsert=True
    )
    return {"message": f"Target set for {data.bucket}"}

@api_router.get("/expense-targets/{user_id}")
async def get_expense_targets(user_id: str):
    """Get all expense targets with current spending"""
    targets = await db.expense_targets.find({"user_id": user_id}).to_list(20)
    
    # Get current spending per bucket
    transactions = await get_user_transactions(user_id, 30)
    out_transactions = [t for t in transactions if t["type"] == "out"]
    
    bucket_spending = {}
    for t in out_transactions:
        bucket = t.get("bucket", "zarurat")
        bucket_spending[bucket] = bucket_spending.get(bucket, 0) + t["amount"]
    
    result = []
    for t in targets:
        bucket = t.get("bucket")
        spent = bucket_spending.get(bucket, 0)
        target = t.get("target_amount", 0)
        
        result.append({
            "bucket": bucket,
            "bucket_name": BUCKET_NAMES.get(bucket, bucket),
            "target": target,
            "spent": spent,
            "remaining": max(0, target - spent),
            "percentage": (spent / target * 100) if target > 0 else 0,
            "over_budget": spent > target
        })
    
    total_target = sum(t.get("target_amount", 0) for t in targets)
    total_spent = sum(bucket_spending.values())
    
    return {
        "targets": result,
        "summary": {
            "total_target": total_target,
            "total_spent": total_spent,
            "remaining": max(0, total_target - total_spent),
            "over_budget": total_spent > total_target if total_target > 0 else False
        }
    }

@api_router.delete("/expense-targets/{user_id}/{bucket}")
async def delete_expense_target(user_id: str, bucket: str):
    """Delete an expense target"""
    await db.expense_targets.delete_one({"user_id": user_id, "bucket": bucket})
    return {"message": "Target deleted"}

# Money Reset
@api_router.post("/reset/{user_id}")
async def money_reset(user_id: str, reset_type: str = "month"):
    """Reset money tracking without deleting history"""
    # We don't actually delete - just mark a reset point
    reset_record = {
        "user_id": user_id,
        "reset_type": reset_type,
        "reset_at": datetime.utcnow()
    }
    await db.resets.insert_one(reset_record)
    return {"message": f"{reset_type.capitalize()} reset successful"}

# AI Story Generation
@api_router.get("/story/{user_id}")
async def generate_money_story(user_id: str):
    """Generate end-of-month money story using AI"""
    try:
        # Gather data
        flow = await calculate_money_flow(user_id, "month")
        waste = await calculate_waste_split(user_id)
        best_worst = await get_best_worst_days(user_id)
        control = await calculate_control_score(user_id)
        buckets = await get_bucket_status(user_id)
        
        # Find top spending bucket
        top_bucket = max(buckets, key=lambda x: x["spent"]) if buckets else {"name": "Unknown", "spent": 0}
        
        # Create prompt
        prompt = f"""Generate a short 4-5 line money story in simple English for a user. 
        
Data:
- Total income this month: ₹{flow['money_in']:.0f}
- Total spent: ₹{flow['money_out']:.0f}
- Money left: ₹{flow['money_left']:.0f}
- Top spending category: {top_bucket['name']} (₹{top_bucket['spent']:.0f})
- Waste spending: ₹{waste['amounts'].get('waste', 0):.0f}
- Best day spent: ₹{best_worst['best_day']['amount']:.0f}
- Worst day spent: ₹{best_worst['worst_day']['amount']:.0f}
- Control score: {control['control_score']}/100

Write a friendly, honest story about their money this month. Be conversational, not preachy. Include specific amounts. Example tone: "Is mahine paisa tez chala... sabse zyada Khana pe gaya..."
"""
        
        if not EMERGENT_LLM_KEY:
            # Fallback to template-based story
            story = f"Is mahine ₹{flow['money_in']:.0f} aaya aur ₹{flow['money_out']:.0f} gaya. "
            story += f"Sabse zyada {top_bucket['name']} pe ₹{top_bucket['spent']:.0f} kharch hua. "
            if flow['money_left'] > 0:
                story += f"₹{flow['money_left']:.0f} bacha. "
            else:
                story += f"₹{abs(flow['money_left']):.0f} zyada kharch ho gaya. "
            story += f"Control score: {control['control_score']}/100."
            
            return {"story": story, "generated_by": "template"}
        
        # Use AI
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"story-{user_id}-{datetime.utcnow().strftime('%Y%m')}",
            system_message="You are a friendly money awareness assistant. Generate short, honest money stories."
        ).with_model("openai", "gpt-4o")
        
        response = await chat.send_message(UserMessage(text=prompt))
        
        return {"story": response, "generated_by": "ai"}
        
    except Exception as e:
        logger.error(f"Story generation error: {e}")
        # Fallback story
        return {
            "story": "Is mahine ka data abhi pura nahi hai. Thoda aur track karo!",
            "generated_by": "fallback"
        }

# Health check
@api_router.get("/")
async def root():
    return {"message": "Money Flow API is running", "version": "1.0"}

@api_router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Include router
app.include_router(api_router)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
