
import secrets
from datetime import datetime, timezone
from unittest.mock import patch

from backend.database import SessionLocal
from backend import models
from backend.scanner_service import run_security_scan
from backend.main import save_scan_findings


def test_full_scan_workflow():

    db = SessionLocal()

    website_id = None
    scan_id = None

    try:
        # 1. Find an existing test user
        user = db.query(models.User).first()
        assert user is not None, "No test user found"

        # 2. Generate a unique mock URL for every test run
        unique_url = (
            f"https://workflow-{secrets.token_hex(8)}.example.com"
        )

        # 3. Create a mock verified website
        website = models.Website(
            user_id=user.id,
            name="Full Scan Workflow Test",
            url=unique_url,
            verification_status="verified",
            verification_token="mock-token"
        )

        db.add(website)
        db.commit()
        db.refresh(website)

        website_id = website.id

        # 4. Create a pending scan
        scan = models.Scan(
            website_id=website.id,
            user_id=user.id,
            status="pending"
        )

        db.add(scan)
        db.commit()
        db.refresh(scan)

        scan_id = scan.id

        # 5. Mark scan as running
        scan.status = "running"
        scan.started_at = datetime.now(timezone.utc)
        db.commit()

        # 6. Mock the HTTP response
        fake_response = {
            "status_code": 200,
            "reason": "OK",
            "headers": {
                "Content-Type": "text/html"
            },
            "body": b"<html></html>"
        }

        with patch(
            "backend.scanner_service.safe_http_get",
            return_value=fake_response
        ):
            result = run_security_scan(unique_url)

        # 7. Save findings
        save_scan_findings(
            scan_id,
            result["findings"],
            db
        )

        # 8. Mark scan as completed
        scan = db.get(models.Scan, scan_id)
        scan.status = "completed"
        scan.completed_at = datetime.now(timezone.utc)

        db.commit()
        db.refresh(scan)

        # 9. Verify the results
        stored_findings = db.query(models.Finding).filter(
            models.Finding.scan_id == scan_id
        ).all()

        assert scan.status == "completed"
        assert scan.started_at is not None
        assert scan.completed_at is not None
        assert len(stored_findings) == len(result["findings"])

        print("Full scan workflow test passed!")
        print("Scan status:", scan.status)
        print("Findings saved:", len(stored_findings))

    finally:
        # 10. Clean up test records safely
        db.rollback()

        if scan_id is not None:
            db.query(models.Finding).filter(
                models.Finding.scan_id == scan_id
            ).delete(synchronize_session=False)

            scan_record = db.get(models.Scan, scan_id)

            if scan_record:
                db.delete(scan_record)

        if website_id is not None:
            website_record = db.get(models.Website, website_id)

            if website_record:
                db.delete(website_record)

        db.commit()
        db.close()


if __name__ == "__main__":
    test_full_scan_workflow()
