
from io import BytesIO
from datetime import datetime, timezone
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    KeepTogether,
)


def generate_scan_pdf(website, scan, findings, user):
    """Generate a PDF security report for a completed WebShield scan."""

    buffer = BytesIO()

    document = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=18 * mm,
        leftMargin=18 * mm,
        topMargin=20 * mm,
        bottomMargin=20 * mm,
        title=f"WebShield Security Report - Scan {scan.id}",
        author="WebShield",
    )

    styles = getSampleStyleSheet()

    styles.add(ParagraphStyle(
        name="WebShieldTitle",
        parent=styles["Title"],
        fontSize=25,
        leading=30,
        textColor=colors.HexColor("#00B8D9"),
        alignment=TA_LEFT,
        spaceAfter=8,
    ))

    styles.add(ParagraphStyle(
        name="SectionHeading",
        parent=styles["Heading2"],
        fontSize=13,
        leading=17,
        textColor=colors.HexColor("#087E96"),
        spaceBefore=14,
        spaceAfter=8,
    ))

    styles.add(ParagraphStyle(
        name="ReportBody",
        parent=styles["BodyText"],
        fontSize=9,
        leading=13,
        textColor=colors.HexColor("#263238"),
    ))

    styles.add(ParagraphStyle(
        name="SmallReportText",
        parent=styles["BodyText"],
        fontSize=8,
        leading=11,
        textColor=colors.HexColor("#54616A"),
    ))

    styles.add(ParagraphStyle(
        name="FindingTitle",
        parent=styles["BodyText"],
        fontSize=10,
        leading=14,
        textColor=colors.HexColor("#12343B"),
    ))

    def safe_text(value):
        return escape(str(value if value is not None else "Not available"))

    def paragraph(value, style="ReportBody"):
        return Paragraph(safe_text(value).replace("\n", "<br/>"), styles[style])

    def format_date(value):
        if not value:
            return "Not available"

        return value.strftime("%d %b %Y, %I:%M %p")

    story = []

    # Report heading
    story.append(Paragraph("WEBSHIELD", styles["WebShieldTitle"]))
    story.append(Paragraph(
        "AI-Powered Web Application Security Assessment",
        styles["ReportBody"]
    ))
    story.append(Spacer(1, 5 * mm))

    story.append(Paragraph(
        "SECURITY ASSESSMENT REPORT",
        styles["Heading1"]
    ))

    story.append(Paragraph(
        f"Report generated: {datetime.now(timezone.utc).strftime('%d %b %Y, %H:%M UTC')}",
        styles["SmallReportText"]
    ))

    story.append(Spacer(1, 6 * mm))

    # Website information
    story.append(Paragraph("Website Information", styles["SectionHeading"]))

    website_data = [
        ["Website Name", safe_text(website.name)],
        ["Website URL", safe_text(website.url)],
        ["Verification Status", safe_text(website.verification_status)],
        ["Scan ID", str(scan.id)],
        ["Scan Status", safe_text(scan.status)],
        ["Report Owner", safe_text(user.full_name)],
    ]

    website_table = Table(website_data, colWidths=[48 * mm, 115 * mm])
    website_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#EAF6F8")),
        ("TEXTCOLOR", (0, 0), (0, -1), colors.HexColor("#087E96")),
        ("FONTNAME", (0, 0), (-1, -1), "Helvetica"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#D5E3E7")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 9),
        ("RIGHTPADDING", (0, 0), (-1, -1), 9),
        ("TOPPADDING", (0, 0), (-1, -1), 8),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
    ]))

    story.append(website_table)

    # Security score
    story.append(Paragraph("Security Overview", styles["SectionHeading"]))

    score = scan.security_score
    score_text = f"{score}/100" if score is not None else "Not available"

    overview_data = [
        ["Security Score", score_text],
        ["Total Findings", str(len(findings))],
        ["Scan Started", format_date(scan.started_at)],
        ["Scan Completed", format_date(scan.completed_at)],
    ]

    overview_table = Table(overview_data, colWidths=[48 * mm, 115 * mm])
    overview_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#F2F8FA")),
        ("FONTNAME", (0, 0), (-1, -1), "Helvetica"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#D5E3E7")),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 9),
        ("TOPPADDING", (0, 0), (-1, -1), 8),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
    ]))

    story.append(overview_table)

    # Severity breakdown
    story.append(Paragraph("Severity Breakdown", styles["SectionHeading"]))

    severity_counts = {"High": 0, "Medium": 0, "Low": 0, "Other": 0}

    for finding in findings:
        severity = (finding.severity or "").strip().lower()

        if severity == "high":
            severity_counts["High"] += 1
        elif severity == "medium":
            severity_counts["Medium"] += 1
        elif severity == "low":
            severity_counts["Low"] += 1
        else:
            severity_counts["Other"] += 1

    severity_data = [
        ["High", "Medium", "Low", "Other"],
        [
            str(severity_counts["High"]),
            str(severity_counts["Medium"]),
            str(severity_counts["Low"]),
            str(severity_counts["Other"]),
        ],
    ]

    severity_table = Table(
        severity_data,
        colWidths=[40.75 * mm] * 4,
    )

    severity_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (0, 0), colors.HexColor("#FCE8E6")),
        ("BACKGROUND", (1, 0), (1, 0), colors.HexColor("#FFF3D6")),
        ("BACKGROUND", (2, 0), (2, 0), colors.HexColor("#E5F4EA")),
        ("BACKGROUND", (3, 0), (3, 0), colors.HexColor("#EAF0F3")),
        ("TEXTCOLOR", (0, 0), (-1, -1), colors.HexColor("#263238")),
        ("FONTNAME", (0, 0), (-1, -1), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 10),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.white),
        ("TOPPADDING", (0, 0), (-1, -1), 10),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
    ]))

    story.append(severity_table)

    # Findings and recommendations
    story.append(Paragraph("Detailed Security Findings", styles["SectionHeading"]))

    if not findings:
        story.append(paragraph("No findings were recorded for this scan."))
    else:
        for index, finding in enumerate(findings, start=1):
            finding_content = [
                Paragraph(
                    f"{index}. {safe_text(finding.header)}",
                    styles["FindingTitle"]
                ),
                Spacer(1, 2 * mm),
                paragraph(f"Severity: {finding.severity}"),
                paragraph(f"Status: {finding.status}"),
                paragraph(f"Description: {finding.description}"),
                paragraph(f"Recommendation: {finding.recommendation}"),
                Spacer(1, 4 * mm),
            ]

            story.append(KeepTogether(finding_content))

    # Clearly identify simulated reports
    is_simulated = (
        "simulated" in str(scan.current_stage or "").lower()
        or any(
            "[simulated]" in str(f.description or "").lower()
            for f in findings
        )
    )

    if is_simulated:
        story.append(Spacer(1, 4 * mm))
        story.append(paragraph(
            "DEMO NOTICE: This report contains simulated test data. "
            "It is not evidence of a real-world security assessment.",
            "SmallReportText"
        ))

    # Footer
    def add_footer(canvas, doc):
        canvas.saveState()
        canvas.setStrokeColor(colors.HexColor("#D5E3E7"))
        canvas.line(18 * mm, 14 * mm, A4[0] - 18 * mm, 14 * mm)
        canvas.setFont("Helvetica", 8)
        canvas.setFillColor(colors.HexColor("#607D8B"))
        canvas.drawString(18 * mm, 9 * mm, "WebShield | Security Assessment Report")
        canvas.drawRightString(
            A4[0] - 18 * mm,
            9 * mm,
            f"Page {doc.page}"
        )
        canvas.restoreState()

    document.build(
        story,
        onFirstPage=add_footer,
        onLaterPages=add_footer,
    )

    buffer.seek(0)
    return buffer.getvalue()
