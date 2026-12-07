from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from app.core.config import settings

# [INTEGRAÇÃO BACK-END -> BANCO] Conecta o ORM SQLAlchemy ao PostgreSQL (URL definida em app/core/config.py)
# A SessionLocal é injetada nas rotas de labs.py via Depends(get_db) em app/core/deps.py
engine = create_engine(
    settings.DATABASE_URL,
    pool_pre_ping=True
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()
