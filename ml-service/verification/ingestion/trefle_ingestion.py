
import requests
import json
from pathlib import Path
from datetime import datetime, timezone
from getpass import getpass

TOKEN = getpass("Enter your Trefle API token: ").strip()

if not TOKEN:
    raise SystemExit("No API token entered.")

BASE_URL = "https://trefle.io/api/v1"

BASE_DIR = Path(__file__).resolve().parent.parent
OUTPUT_PATH = BASE_DIR / "trefle_reference_data.json"

CLASS_MAPPING = {
    "Z1.2": [
        "Cyrtophyllum fragrans",
        "Fagraea fragrans"
    ],
    "Z1.4": ["Plumeria rubra"],
    "Z1.5": ["Couroupita guianensis"],
    "Z1.6": [
        "Papilionanthe Miss Joaquim",
        "Vanda Miss Joaquim"
    ]
}

reference_records = []
failed_classes = []


# Retrieve API data
def fetch_data(endpoint, params=None):

    query = {"token": TOKEN}

    if params:
        query.update(params)

    response = requests.get(
        f"{BASE_URL}/{endpoint}",
        params=query,
        timeout=30
    )

    if response.status_code != 200:
        raise ValueError(
            f"API returned HTTP {response.status_code}"
        )

    return response.json().get("data")


# Search for an exact species match
def find_species(names):

    for name in names:

        results = fetch_data(
            "species/search",
            {"q": name}
        )

        for plant in results or []:

            scientific_name = plant.get(
                "scientific_name", ""
            )

            if scientific_name.lower() == name.lower():
                return fetch_data(
                    f"species/{plant['id']}"
                )

    return None


# Remove empty values, including nested null fields
def extract_fields(data, prefix=""):

    results = []

    for key, value in data.items():

        label = key.replace("_", " ")

        if prefix:
            label = f"{prefix} {label}"

        if isinstance(value, dict):
            results.extend(
                extract_fields(value, label)
            )

        elif isinstance(value, list):

            valid = [
                str(item) for item in value
                if item is not None and item != ""
            ]

            if valid:
                results.append(
                    f"{label}: {', '.join(valid)}"
                )

        elif value is not None and value != "":
            results.append(f"{label}: {value}")

    return results


# Create a searchable reference record
def add_record(class_code, plant, section, fields):

    if not fields:
        return

    name = plant["scientific_name"]
    species_id = plant["id"]

    text = (
        f"{name}. "
        + ". ".join(fields)
        + "."
    )

    record = {
        "id": f"trefle-{class_code.lower()}-{section}",
        "class_code": class_code,
        "section_name": section,
        "text": text,
        "source": "Trefle",
        "source_title": name,
        "source_url": (
            f"https://trefle.io/plants/{plant['slug']}"
            if plant.get("slug")
            else "https://trefle.io/"
        ),
        "species_id": species_id,
        "original_sources": plant.get("sources", []),
        "retrieved_at": datetime.now(
            timezone.utc
        ).isoformat(),
        "facts": {}
    }

    reference_records.append(record)


# Process each Garden Lens plant class
for class_code, names in CLASS_MAPPING.items():

    print(f"\nProcessing: {class_code}")

    try:

        plant = find_species(names)

        if not plant:
            print("No exact species match found.")
            continue

        print("Plant found:", plant["scientific_name"])

        # Overview and taxonomy
        overview = extract_fields({
            "common_name": plant.get("common_name"),
            "family": plant.get("family"),
            "genus": plant.get("genus")
        })

        # General botanical specifications
        specifications = extract_fields(
            plant.get("specifications") or {}
        )

        add_record(
            class_code,
            plant,
            "overview",
            overview + specifications
        )

        # Botanical categories
        section_mapping = {
            "flowers": "flower",
            "foliage": "foliage",
            "fruit": "fruit_or_seed",
            "growth": "growth"
        }

        for section, api_field in section_mapping.items():

            fields = extract_fields(
                plant.get(api_field) or {}
            )

            add_record(
                class_code,
                plant,
                section,
                fields
            )

        count = sum(
            1 for record in reference_records
            if record["class_code"] == class_code
        )

        print("Records generated:", count)

    except Exception as error:

        failed_classes.append(class_code)

        # Avoid printing request URLs containing tokens
        print("Ingestion failed:", type(error).__name__)

        if isinstance(error, ValueError):
            print(str(error).replace(TOKEN, "[REDACTED]"))


# Preserve existing output if API requests failed
if failed_classes:

    print("\nFailed classes:", failed_classes)
    print("Existing JSON file preserved.")

    raise SystemExit(1)


# Save generated records
with open(OUTPUT_PATH, "w", encoding="utf-8") as file:

    json.dump(
        reference_records,
        file,
        indent=4,
        ensure_ascii=False
    )

print("\nTrefle ingestion completed!")

for class_code in CLASS_MAPPING:

    count = sum(
        1 for record in reference_records
        if record["class_code"] == class_code
    )

    print(f"{class_code}: {count} records")

print("Total records:", len(reference_records))
print("Saved to:", OUTPUT_PATH)
