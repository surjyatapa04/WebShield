from unittest.mock import patch
from backend.scanner_service import run_security_scan


def test_scanner_service():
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
        result = run_security_scan("https://example.com")

    assert result["success"] is True
    assert result["status_code"] == 200
    assert isinstance(result["findings"], list)

    print("Scanner service test passed!")


if __name__ == "__main__":
    test_scanner_service()