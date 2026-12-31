
def generate_security_explanation(findings, security_score):
    """
    Generate an evidence-based explanation of all scan findings.
    Uses existing scan evidence without external AI services.
    """

    severity_counts = {
        "high": 0,
        "medium": 0,
        "low": 0,
        "info": 0
    }

    explained_findings = []

    for finding in findings:
        severity = (finding.severity or "info").lower()

        if severity in severity_counts:
            severity_counts[severity] += 1

        explained_findings.append({
            "header": finding.header,
            "severity": severity,
            "what_happened": finding.description,
            "why_it_matters": (
                f"This finding is classified as {severity} severity. "
                "Review the detected issue and its potential security impact."
            ),
            "how_to_fix": finding.recommendation
        })

    total_findings = len(findings)

    if total_findings == 0:
        summary = (
            "No findings were detected by the security checks "
            "performed during this scan."
        )
    else:
        summary = (
            f"WebShield detected {total_findings} findings. "
            f"There are {severity_counts['high']} high, "
            f"{severity_counts['medium']} medium, "
            f"{severity_counts['low']} low and "
            f"{severity_counts['info']} informational findings."
        )

    return {
        "security_score": security_score,
        "total_findings": total_findings,
        "summary": summary,
        "severity_breakdown": severity_counts,
        "findings": explained_findings
    }
