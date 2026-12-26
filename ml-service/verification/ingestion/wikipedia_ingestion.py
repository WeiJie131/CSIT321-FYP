
import requests
import json
from pathlib import Path
from datetime import datetime, timezone
from text_chunking import chunk_wikipedia_text

API_URL = "https://en.wikipedia.org/w/api.php"

HEADERS = {
    "User-Agent": "GardenLensFYP/1.0 (Educational project)"
}

# Garden Lens class mapping
CLASS_MAPPING = {
    "Z1.1": {
        "title": "Singapore Botanic Gardens",
        "keyword": "Tanglin Gate"
    },
    "Z1.2": {
        "title": "Cyrtophyllum fragrans",
        "keyword": None
    },
    "Z1.3": {
        "title": "Singapore Botanic Gardens",
        "keyword": "Holttum Hall"
    },
    "Z1.4": {
        "title": "Plumeria rubra",
        "keyword": None
    },
    "Z1.5": {
        "title": "Couroupita guianensis",
        "keyword": None
    },
    "Z1.6": {
        "title": "Vanda Miss Joaquim",
        "keyword": None
    }
}

BASE_DIR = Path(__file__).resolve().parent.parent

OUTPUT_PATH = BASE_DIR / "wikipedia_reference_data.json"

reference_records = []
article_cache = {}
failed_classes = []


# Retrieve Wikipedia article
def fetch_article(title):

    if title in article_cache:
        return article_cache[title]

    params = {
        "action": "query",
        "prop": "extracts|info",
        "inprop": "url",
        "explaintext": 1,
        "exsectionformat": "wiki",
        "titles": title,
        "redirects": 1,
        "format": "json"
    }

    response = requests.get(
        API_URL,
        params=params,
        headers=HEADERS,
        timeout=30
    )

    response.raise_for_status()

    data = response.json()

    if "error" in data:
        raise ValueError(data["error"])

    pages = data["query"]["pages"]

    page = next(iter(pages.values()))

    if "missing" in page or not page.get("extract"):
        raise ValueError(f"No article content: {title}")

    article_cache[title] = page

    return page


# Process all six classes
for class_code, config in CLASS_MAPPING.items():

    print("\nProcessing:", class_code)

    try:
        page = fetch_article(config["title"])

        article_title = page.get("title", "")
        article_text = page.get("extract", "")
        source_url = page.get("fullurl", "")
        revision_id = page.get("lastrevid")

        chunks = chunk_wikipedia_text(article_text)

        keyword = config["keyword"]

        # Filter landmark-specific information
        if keyword:
            chunks = [
                chunk for chunk in chunks
                if keyword.lower() in chunk["text"].lower()
            ]

        print("Article:", article_title)
        print("Relevant chunks:", len(chunks))

        if not chunks:
            print("Warning: No relevant reference found.")

        for index, chunk in enumerate(chunks, start=1):

            record = {
                "id": f"wiki-{class_code.lower()}-{index:03d}",
                "class_code": class_code,
                "section_name": chunk["section"],
                "text": chunk["text"],
                "source": "Wikipedia",
                "source_title": article_title,
                "source_url": source_url,
                "revision_id": revision_id,
                "license": "CC BY-SA 4.0",
                "retrieved_at": datetime.now(
                    timezone.utc
                ).isoformat(),
                "facts": {}
            }

            reference_records.append(record)

    except Exception as error:

        failed_classes.append(class_code)
        print("Error:", error)


# Prevent overwriting the knowledge base
# if any article request failed
if failed_classes:

    print("\nIngestion incomplete.")
    print("Failed classes:", failed_classes)
    print("Existing JSON file has been preserved.")

    raise SystemExit(1)


# Save all reference records
with open(OUTPUT_PATH, "w", encoding="utf-8") as file:

    json.dump(
        reference_records,
        file,
        indent=4,
        ensure_ascii=False
    )


# Display ingestion summary
print("\nJSON generation completed!")

for class_code in CLASS_MAPPING:

    count = sum(
        1 for record in reference_records
        if record["class_code"] == class_code
    )

    print(f"{class_code}: {count} records")

print("\nTotal records:", len(reference_records))
print("Saved to:", OUTPUT_PATH)
