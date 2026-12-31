
from types import SimpleNamespace
from unittest.mock import MagicMock

from fastapi import HTTPException

from backend.main import get_verified_website, create_scan


def test_user_cannot_access_another_users_website():

    # Simulate user 2 trying to access user 1's website
    current_user = SimpleNamespace(id=2)

    # The database finds no website belonging to user 2
    db = MagicMock()
    db.scalar.return_value = None

    try:
        get_verified_website(
            website_id=123,
            current_user=current_user,
            db=db
        )
        assert False, "Expected HTTPException was not raised"

    except HTTPException as error:
        assert error.status_code == 404

    print("SUCCESS: User isolation test passed!")


def test_new_scan_lifecycle():

    website = SimpleNamespace(
        id=123,
        user_id=1,
        verification_status="verified"
    )

    db = MagicMock()

    create_scan(
        website_id=123,
        verified_website=website,
        db=db
    )

    saved_scan = db.add.call_args.args[0]

    assert saved_scan.status == "pending"
    assert saved_scan.started_at is None
    assert saved_scan.completed_at is None

    print("SUCCESS: Scan lifecycle test passed!")
    print("Initial status:", saved_scan.status)
    print("Started at:", saved_scan.started_at)
    print("Completed at:", saved_scan.completed_at)


if __name__ == "__main__":
    test_user_cannot_access_another_users_website()
    test_new_scan_lifecycle()
