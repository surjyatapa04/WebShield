from backend import main, models
from backend.database import SessionLocal


# Create a controlled test scan
db = SessionLocal()

try:
    website = db.get(models.Website, 5)

    if not website:
        raise Exception("Test website ID 5 was not found.")

    test_scan = models.Scan(
        website_id=website.id,
        user_id=website.user_id,
        status="pending"
    )

    db.add(test_scan)
    db.commit()
    db.refresh(test_scan)

    scan_id = test_scan.id

finally:
    db.close()


# Replace the real scanner with a mock.
# No external website will be contacted.
def mock_security_scan(website_url):
    return {
        "success": True,
        "status_code": 200,
        "findings": []
    }


main.run_security_scan = mock_security_scan


# Execute the background task
main.run_scan_in_background(
    scan_id,
    "https://mocked-test.invalid"
)


# Check the final database status
db = SessionLocal()

try:
    scan = db.get(models.Scan, scan_id)

    print("\n===== BACKGROUND SCAN TEST =====")
    print("Scan ID:", scan.id)
    print("Final status:", scan.status)
    print("Progress:", scan.progress, "%")
    print("Current stage:", scan.current_stage)
    print("Security score:", scan.security_score)
    print("Started at:", scan.started_at)
    print("Completed at:", scan.completed_at)

    assert scan.status == "completed"
    assert scan.security_score == 100

    print("\nDAY 22 BACKGROUND SCORE TEST PASSED!")
finally:
    db.close()