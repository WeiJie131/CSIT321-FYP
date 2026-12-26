
import json
from pathlib import Path
from datetime import datetime, timezone

BASE_DIR = Path(__file__).resolve().parent.parent

INPUT_PATH = BASE_DIR / "datasets" / "HeritageTrees.geojson"

OUTPUT_PATH = BASE_DIR / "heritage_reference_data.json"

# Match scientific names to Garden Lens classes
CLASS_MAPPING = {
    "Z1.2": "Cyrtophyllum fragrans",
    "Z1.5": "Couroupita guianensis"
}

DATASET_URL = (
    "https://data.gov.sg/datasets/"
    "d_644ff187b6d14d6316f47284a4a6c81f/view"
)

# Load the downloaded dataset
with open(INPUT_PATH, encoding="utf-8") as file:
    dataset = json.load(file)

reference_records = []

print("Total dataset records:", len(dataset["features"]))

# Process each heritage tree
for feature in dataset["features"]:

    properties = feature["properties"]

    scientific_name = properties.get("NAME") or ""
    description = properties.get("DESCRIPTION") or ""
    heritage_id = properties.get("HT") or ""
    source_url = properties.get("HYPERLINK") or ""

    # Only include Singapore Botanic Gardens trees
    if "singapore botanic gardens" not in description.lower():
        continue

    # Match scientific name
    for class_code, species in CLASS_MAPPING.items():

        if not scientific_name.lower().startswith(species.lower()):
            continue

        # Convert dataset fields into searchable text
        text = (
            f"Scientific name: {scientific_name}. "
            f"{description.rstrip('.')}. "
            f"Heritage Tree ID: {heritage_id}."
        )

        record = {
            "id": f"heritage-{heritage_id.lower().replace(' ', '-')}",
            "class_code": class_code,
            "section_name": "overview",
            "text": text,
            "source": "NParks Heritage Trees",
            "source_title": scientific_name,
            "source_url": source_url,
            "dataset_url": DATASET_URL,
            "heritage_tree_id": heritage_id,
            "retrieved_at": datetime.now(
                timezone.utc
            ).isoformat(),
            "facts": {}
        }

        reference_records.append(record)

        print("\nMatched class:", class_code)
        print("Scientific name:", scientific_name)
        print("Description:", description)
        print("Heritage Tree ID:", heritage_id)

# Avoid overwriting existing data with empty results
if not reference_records:
    raise SystemExit("No matching heritage trees found.")

# Save the generated knowledge base
with open(OUTPUT_PATH, "w", encoding="utf-8") as file:

    json.dump(
        reference_records,
        file,
        indent=4,
        ensure_ascii=False
    )

print("\nHeritage Trees ingestion completed!")

for class_code in CLASS_MAPPING:

    count = sum(
        1 for record in reference_records
        if record["class_code"] == class_code
    )

    print(f"{class_code}: {count} records")

print("Total records:", len(reference_records))
print("Saved to:", OUTPUT_PATH)
