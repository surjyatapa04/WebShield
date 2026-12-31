from sqlalchemy import text
from backend.database import engine
from backend.database import engine

with engine.begin() as connection:
    connection.execute(text("""
        ALTER TABLE scans
        ADD COLUMN IF NOT EXISTS progress INTEGER NOT NULL DEFAULT 0
    """))

    connection.execute(text("""
        ALTER TABLE scans
        ADD COLUMN IF NOT EXISTS current_stage VARCHAR(100)
        NOT NULL DEFAULT 'Pending'
    """))

print("Scan progress columns added successfully!")
