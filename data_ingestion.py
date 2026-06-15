from sqlalchemy import (
    create_engine, Column, Integer, String, Float
)
from sqlalchemy.orm import declarative_base

Base = declarative_base()

class Player(Base):
    __tablename__ = "players"
    id = Column(Integer, primary_key=True, autoincrement=True)
    PlayerID = Column(Integer)
    Age = Column(Integer)
    Gender = Column(String(20))
    Location = Column(String(50))
    GameGenre = Column(String(50))
    PlayTimeHours = Column(Float)
    InGamePurchases = Column(Integer)
    GameDifficulty = Column(String(20))
    SessionsPerWeek = Column(Integer)
    AvgSessionDurationMinutes = Column(Integer)
    PlayerLevel = Column(Integer)
    AchievementsUnlocked = Column(Integer)
    EngagementLevel = Column(String(20))

DB_URL = "postgresql+psycopg2://admin:admin@localhost:5432/demo_kafka_db"
engine = create_engine(DB_URL, echo=True)
Base.metadata.create_all(engine)

import pandas as pd

df = pd.read_csv("data/online_gaming_behavior_dataset.csv")

df.to_sql(
    name="players",
    con=engine,
    if_exists="append",
    index=False,
    method="multi",
    chunksize=1000
)
