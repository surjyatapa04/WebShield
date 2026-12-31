
from backend.database import SessionLocal
from backend import models
from backend.main import save_scan_findings


def test_save_findings():

    db = SessionLocal()

    try:
        # Find an existing website for our local test
        website = db.query(models.Website).filter(
            models.Website.id == 1
        ).first()

        if not website:
            print("ERROR: Website ID 1 not found.")
            return

        # Create a test scan directly in the database.
        # This does not call the scanning API.
        test_scan = models.Scan(
            website_id=website.id,
            user_id=website.user_id,
            status="pending"
        )

        db.add(test_scan)
        db.commit()
        db.refresh(test_scan)

        print("SUCCESS: Test scan created!")
        print("Scan ID:", test_scan.id)

        # Simulated security findings
        sample_findings = [
            {
                "header": "content-security-policy",
                "status": "missing",
                "severity": "medium",
                "description": "Helps prevent certain cross-site scripting attacks.",
                "recommendation": "Configure a Content-Security-Policy header."
            },
            {
                "header": "x-content-type-options",
                "status": "missing",
                "severity": "low",
                "description": "Helps prevent MIME-type sniffing.",
                "recommendation": "Add X-Content-Type-Options: nosniff."
            }
        ]

        saved = save_scan_findings(
            scan_id=test_scan.id,
            findings=sample_findings,
            db=db
        )

        print("SUCCESS: Findings saved successfully!")

        for finding in saved:
            print(
                finding.id,
                finding.header,
                finding.severity
            )

    finally:
        db.close()


if __name__ == "__main__":
    test_save_findings()
