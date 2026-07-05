from sqlalchemy.orm import Session
from app.models.user import User
from app.schemas.user import UserCreate
from app.utils.security import get_password_hash

def get_user_by_email(db: Session, email: str) -> User | None:
    return db.query(User).filter(User.email == email).first()

def create_user(db: Session, user: UserCreate) -> User:
    db_user = User(
        email=user.email,
        hashed_password=get_password_hash(user.password),
        role=user.role,
        worker_id=user.worker_id,
        is_active=user.is_active
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

def seed_demo_users(db: Session):
    demo_users = [
        {"email": "manager@garmentos.com", "role": "manager", "password": "Admin@123"},
        {"email": "hr@garmentos.com", "role": "hr_officer", "password": "Admin@123"},
        {"email": "supervisor@garmentos.com", "role": "supervisor", "password": "Admin@123"},
        {"email": "storekeeper@garmentos.com", "role": "store_keeper", "password": "Admin@123"}
    ]
    
    print("Checking and seeding demo users...")
    for user_data in demo_users:
        existing = get_user_by_email(db, email=user_data["email"])
        if not existing:
            try:
                db_user = User(
                    email=user_data["email"],
                    hashed_password=get_password_hash(user_data["password"]),
                    role=user_data["role"],
                    is_active=True
                )
                db.add(db_user)
                db.commit()
                print(f"Seeded user: {user_data['email']} (role: {user_data['role']})")
            except Exception as e:
                db.rollback()
                print(f"Error seeding user {user_data['email']}: {e}")
        else:
            print(f"User already exists: {user_data['email']}")
