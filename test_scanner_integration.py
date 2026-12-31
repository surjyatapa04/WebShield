from unittest.mock import patch

from backend.database import SessionLocal
from backend import models
from backend.scanner_service import run_security_scan


def test_scanner_integration():

    db = SessionLocal()

    try:
        # Find an existing test user
        user = db.query(models.User).first()
        assert user is not None, "No test user found"

        # Create a mock verified website
        website = models.Website(
            user_id=user.id,
            name="WebShield Mock Test",
            url="https://example.com",
            verification_status="verified",
            verification_token="mock-test-token"
        )

        db.add(website)
        db.commit()
        db.refresh(website)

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
            result = run_security_scan(website.url)

        assert result["success"] is True
        assert result["status_code"] == 200
        assert isinstance(result["findings"], list)

        print("Scanner integration test passed!")

    finally:
        db.rollback()
        db.close()


if __name__ == "__main__":
    test_scanner_integration()