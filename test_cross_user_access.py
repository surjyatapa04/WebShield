from backend.database import SessionLocal
from backend import models

db = SessionLocal()

try:
    # Find User 2
    user = db.query(models.User).filter(
        models.User.email == "webshield_test_2026_02@example.com"
    ).first()

    if not user:
        print("ERROR: User 2 not found.")
        raise SystemExit

    # Find User 2's website
    website = db.query(models.Website).filter(
        models.Website.user_id == user.id,
        models.Website.name == "User Two Test Website"
    ).first()

    if not website:
        print("ERROR: User 2's website not found.")
        raise SystemExit

    # Create a local test scan
    scan = models.Scan(
        website_id=website.id,
        user_id=user.id,
        status="completed"
    )

    db.add(scan)
    db.commit()
    db.refresh(scan)

    # Add one simulated finding
    finding = models.Finding(
        scan_id=scan.id,
        header="content-security-policy",
        status="missing",
        severity="medium",
        description="Test finding for cross-user access testing.",
        recommendation="Configure a suitable Content-Security-Policy header."
    )

    db.add(finding)
    db.commit()
    db.refresh(finding)

    print("SUCCESS: User 2 test scan created!")
    print("User ID:", user.id)
    print("Website ID:", website.id)
    print("Scan ID:", scan.id)
    print("Finding ID:", finding.id)

except Exception as error:
    db.rollback()
    print("ERROR:", error)

finally:
    db.close()