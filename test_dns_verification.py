
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from backend.main import verify_website_ownership


def test_successful_dns_verification():

    # Simulate a website registered by user 1
    website = SimpleNamespace(
        id=123,
        user_id=1,
        url="https://example.net",
        verification_status="pending",
        verification_token="webshield-test-token"
    )

    # Simulate the database
    db = MagicMock()
    db.scalar.return_value = website

    # Simulate the logged-in user
    current_user = SimpleNamespace(id=1)

    # Simulate a DNS TXT record containing the correct token
    fake_dns_record = SimpleNamespace(
        strings=[b"webshield-test-token"]
    )

    with patch(
        "backend.main.dns.resolver.resolve",
        return_value=[fake_dns_record]
    ):
        result = verify_website_ownership(
            website_id=123,
            current_user=current_user,
            db=db
        )

    # Check the result
    assert result["success"] is True
    assert result["verification_status"] == "verified"
    assert website.verification_status == "verified"

    # Check that the database was updated
    db.commit.assert_called_once()

    print("SUCCESS: DNS ownership verification test passed!")
    print("Website status:", website.verification_status)


if __name__ == "__main__":
    test_successful_dns_verification()
