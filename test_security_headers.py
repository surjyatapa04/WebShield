
from backend.security_headers import analyze_security_headers


def test_missing_security_headers():

    # Simulated website response
    sample_headers = {
        "Content-Type": "text/html",
        "Server": "Example Server",
        "X-Content-Type-Options": "nosniff"
    }

    findings = analyze_security_headers(
        sample_headers,
        scheme="https"
    )

    missing_headers = [
        finding["header"] for finding in findings
    ]

    # Check that missing headers are detected
    assert "content-security-policy" in missing_headers
    assert "strict-transport-security" in missing_headers
    assert "x-frame-options" in missing_headers
    assert "referrer-policy" in missing_headers
    assert "permissions-policy" in missing_headers

    # This header is present, so it should not be reported
    assert "x-content-type-options" not in missing_headers

    print("SUCCESS: Security header detection test passed!")
    print("Missing headers:", missing_headers)


def test_http_does_not_require_hsts():

    findings = analyze_security_headers(
        {},
        scheme="http"
    )

    missing_headers = [
        finding["header"] for finding in findings
    ]

    assert "strict-transport-security" not in missing_headers

    print("SUCCESS: HTTP HSTS test passed!")


def test_findings_include_severity_and_recommendation():

    findings = analyze_security_headers(
        {},
        scheme="https"
    )

    for finding in findings:

        assert "severity" in finding
        assert "recommendation" in finding

        assert finding["severity"] in [
            "low",
            "medium",
            "high"
        ]

        assert finding["recommendation"] != ""

    print("SUCCESS: Severity and recommendation test passed!")


# Run all tests
if __name__ == "__main__":

    test_missing_security_headers()

    test_http_does_not_require_hsts()

    test_findings_include_severity_and_recommendation()
