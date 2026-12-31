
from unittest.mock import patch

from fastapi.testclient import TestClient

from backend.main import app, get_current_user
from backend.database import SessionLocal, get_db
from backend import models


def test_scan_api():

    db = SessionLocal()

    website_id = None
    scan_id = None

    try:
        # 1. Find an existing user
        user = db.query(models.User).first()
        assert user is not None, "No test user found"

        # 2. Create a unique mock verified website
        import secrets

        unique_url = (
            f"https://api-test-{secrets.token_hex(8)}.example.com"
        )

        website = models.Website(
            user_id=user.id,
            name="API Scan Test Website",
            url=unique_url,
            verification_status="verified",
            verification_token="mock-token"
        )

        db.add(website)
        db.commit()
        db.refresh(website)

        website_id = website.id

        # 3. Override database and logged-in user dependencies
        def override_get_db():
            yield db

        def override_get_current_user():
            return user

        app.dependency_overrides[get_db] = override_get_db
        app.dependency_overrides[get_current_user] = (
            override_get_current_user
        )

        # 4. Mock the HTTP response
        fake_response = {
            "status_code": 200,
            "reason": "OK",
            "headers": {
                "Content-Type": "text/html"
            },
            "body": b"<html></html>"
        }

        # 5. Call the actual API endpoint
        with patch(
            "backend.scanner_service.safe_http_get",
            return_value=fake_response
        ):
            with TestClient(app) as client:

                response = client.post(
                    f"/api/websites/{website_id}/scans"
                )

                print("API response:", response.status_code)
                print("Response data:", response.json())

                assert response.status_code == 201

                data = response.json()

                assert data["status"] == "completed"

                scan_id = data["id"]

                # 6. Retrieve findings through the API
                findings_response = client.get(
                    f"/api/scans/{scan_id}/findings"
                )

                assert findings_response.status_code == 200

                print(
                    "Findings retrieved:",
                    len(findings_response.json())
                )

        print("Scan API test passed!")

    finally:
        # 7. Remove test records
        app.dependency_overrides.clear()

        db.rollback()

        if scan_id is not None:
            db.query(models.Finding).filter(
                models.Finding.scan_id == scan_id
            ).delete(synchronize_session=False)

            scan = db.get(models.Scan, scan_id)

            if scan:
                db.delete(scan)

        if website_id is not None:
            website = db.get(models.Website, website_id)

            if website:
                db.delete(website)

        db.commit()
        db.close()


if __name__ == "__main__":
    test_scan_api()
