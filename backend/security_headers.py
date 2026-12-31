
def analyze_security_headers(headers, scheme="https"):
    """
    Analyze HTTP response headers and identify missing
    security headers with severity and recommendations.
    """

    normalized_headers = {
        key.lower(): value
        for key, value in headers.items()
    }

    required_headers = {
        "content-security-policy": {
            "description": "Helps prevent certain cross-site scripting attacks.",
            "severity": "medium",
            "recommendation": (
                "Configure a Content-Security-Policy header "
                "to control which resources the browser can load."
            )
        },

        "x-content-type-options": {
            "description": "Helps prevent MIME-type sniffing.",
            "severity": "low",
            "recommendation": (
                "Add X-Content-Type-Options: nosniff "
                "to prevent browsers from guessing content types."
            )
        },

        "x-frame-options": {
            "description": "Helps protect against clickjacking.",
            "severity": "medium",
            "recommendation": (
                "Add X-Frame-Options: DENY or SAMEORIGIN, "
                "or use CSP frame-ancestors."
            )
        },

        "referrer-policy": {
            "description": "Controls referrer information sharing.",
            "severity": "low",
            "recommendation": (
                "Configure a Referrer-Policy such as "
                "strict-origin-when-cross-origin."
            )
        },

        "permissions-policy": {
            "description": "Controls access to browser features.",
            "severity": "low",
            "recommendation": (
                "Configure Permissions-Policy to restrict "
                "unnecessary browser features."
            )
        }
    }

    if scheme.lower() == "https":
        required_headers["strict-transport-security"] = {
            "description": "Helps browsers enforce HTTPS connections.",
            "severity": "medium",
            "recommendation": (
                "Configure Strict-Transport-Security with an "
                "appropriate max-age after confirming HTTPS works."
            )
        }
    findings = []
        # Check for server information disclosure.
    disclosure_headers = {
            "server": "Server header exposes server information.",
            "x-powered-by": "X-Powered-By header exposes technology information."
    }

    for header, description in disclosure_headers.items():
        if header in normalized_headers:
            findings.append({
                "header": header,
                "status": "exposed",
                "description": description,
                "severity": "low",
                "recommendation": (
                    f"Consider removing the {header} header "
                    "to reduce unnecessary technology disclosure."
                )
            })


    for header, details in required_headers.items():

        if header not in normalized_headers:

            findings.append({
                "header": header,
                "status": "missing",
                "description": details["description"],
                "severity": details["severity"],
                "recommendation": details["recommendation"]
            })

    return findings
def analyze_cookie_security(set_cookie_headers):
    """
    Check security attributes of cookies returned by a website.
    Cookie values are never stored in findings.
    """

    findings = []

    for cookie in set_cookie_headers:

        parts = cookie.split(";")

        # Extract only the cookie name, never its value.
        cookie_name = parts[0].split("=", 1)[0].strip()

        if not cookie_name or "=" not in parts[0]:
            continue

        attributes = {
            part.strip().partition("=")[0].lower()
            for part in parts[1:]
        }

        checks = {
            "secure": {
                "severity": "medium",
                "description": "Cookie is missing the Secure attribute.",
                "recommendation": "Add the Secure attribute so the cookie is only sent over HTTPS."
            },
            "httponly": {
                "severity": "medium",
                "description": "Cookie is missing the HttpOnly attribute.",
                "recommendation": "Add the HttpOnly attribute to prevent JavaScript access where the cookie does not need it."
            },
            "samesite": {
                "severity": "low",
                "description": "Cookie is missing the SameSite attribute.",
                "recommendation": "Configure an appropriate SameSite value such as Lax or Strict."
            }
        }

        for attribute, details in checks.items():

            if attribute not in attributes:
                findings.append({
                    "header": f"cookie:{cookie_name[:70]}",
                    "status": "missing",
                    "description": details["description"],
                    "severity": details["severity"],
                    "recommendation": details["recommendation"]
                })

    return findings