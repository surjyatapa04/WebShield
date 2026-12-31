
from types import SimpleNamespace
from unittest.mock import MagicMock

from backend.main import create_scan


def test_successful_scan_creation():

    # Simulate an already verified website
    website = SimpleNamespace(
        id=123,
        user_id=1,
        verification_status="verified"
    )

    # Simulate the database
    db = MagicMock()

    # Call the scan creation function
    result = create_scan(
        website_id=123,
        verified_website=website,
        db=db
    )

    # Check the scan record
    saved_scan = db.add.call_args.args[0]

    assert saved_scan.website_id == 123
    assert saved_scan.user_id == 1
    assert saved_scan.status == "pending"

    # Check database operations
    db.add.assert_called_once()
    db.commit.assert_called_once()
    db.refresh.assert_called_once_with(saved_scan)

    print("SUCCESS: Scan creation test passed!")
    print("Website ID:", saved_scan.website_id)
    print("User ID:", saved_scan.user_id)
    print("Scan status:", saved_scan.status)


if __name__ == "__main__":
    test_successful_scan_creation()
