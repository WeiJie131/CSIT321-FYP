import re


def validate_submission(proposed_text, reference):

    checks = []

    facts = reference.get("facts", {})

    expected_year = facts.get("national_flower_year")

    if expected_year:
        years = re.findall(
            r"\b(?:18|19|20)\d{2}\b",
            proposed_text
        )

        # Only compare a simple, unambiguous
        # national flower selection claim.
        relevant = re.search(
            r"national flower",
            proposed_text,
            re.IGNORECASE
        )

        if relevant and len(years) == 1:

            submitted_year = int(years[0])

            checks.append({
                "field": "National flower selection year",
                "submitted": submitted_year,
                "expected": expected_year,
                "status": (
                    "match"
                    if submitted_year == expected_year
                    else "discrepancy"
                )
            })

        else:
            checks.append({
                "field": "National flower selection year",
                "status": "manual_review"
            })

    return checks