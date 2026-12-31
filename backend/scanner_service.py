from backend.safe_http import safe_http_get
from backend.security_headers import (
    analyze_security_headers,
    analyze_cookie_security
)
def calculate_security_score(findings: list) -> int:
    """
    Calculate an assessment score from detected findings.
    """

    score = 100

    deductions = {
        "high": 20,
        "medium": 10,
        "low": 5,
        "info": 0
    }

    for finding in findings:
        severity = finding.get("severity", "").lower()
        score -= deductions.get(severity, 0)

    return max(0, score)

def run_security_scan(website_url: str) -> dict:
    """
    Execute a safe HTTP security assessment.
    """

    # Fetch the website response safely.
    response = safe_http_get(website_url)

    # Analyze HTTP security headers.
    findings = analyze_security_headers(
        response["headers"],
        scheme=website_url.split(":")[0]
    )

    # Analyze cookie security attributes.
    cookie_findings = analyze_cookie_security(
        response.get("set_cookie_headers", [])
    )

    # Combine all findings.
    findings.extend(cookie_findings)
        # Detect HTTP redirects without following them.
    if response["status_code"] in (301, 302, 303, 307, 308):
        findings.append({
            "header": "redirect",
            "status": "detected",
            "description": "The website returned an HTTP redirect response.",
            "severity": "info",
            "recommendation": (
                "Review the redirect destination and ensure it points "
                "to an intended, trusted HTTPS destination."
            )
        })
    return {
        "success": True,
        "status_code": response["status_code"],
        "findings": findings
    }