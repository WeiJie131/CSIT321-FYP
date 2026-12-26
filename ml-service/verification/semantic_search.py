
import json
from pathlib import Path
from functools import lru_cache

BASE_DIR = Path(__file__).resolve().parent

# Automatically generated knowledge sources
REFERENCE_FILES = [
    "wikipedia_reference_data.json",
    "trefle_reference_data.json",
    "heritage_reference_data.json"
]

references = []

# Load all knowledge sources
for filename in REFERENCE_FILES:

    file_path = BASE_DIR / filename

    with open(file_path, encoding="utf-8") as f:
        source_records = json.load(f)

    references.extend(source_records)

    print(f"{filename}: {len(source_records)} records")

print("Total references loaded:", len(references))


@lru_cache(maxsize=1)
def get_model():
    from sentence_transformers import SentenceTransformer

    return SentenceTransformer("all-MiniLM-L6-v2")


@lru_cache(maxsize=1)
def get_embeddings():

    contextual_texts = []

    for ref in references:

        title = ref.get("source_title", "")
        section = ref.get("section_name", "")
        text = ref["text"]

        contextual_text = (
            f"{title}. "
            f"Section: {section}. "
            f"{text}"
        )

        contextual_texts.append(contextual_text)

    return get_model().encode(
        contextual_texts,
        normalize_embeddings=True
    )


def search_references(class_code, section_name, proposed_text):

    # Search all sections belonging to the same class
    candidates = [
        (index, ref)
        for index, ref in enumerate(references)
        if ref["class_code"] == class_code
    ]

    print("Class code:", class_code)
    print("Requested section:", section_name)
    print("Candidate references:", len(candidates))

    if not candidates:
        return []

    query_embedding = get_model().encode(
        proposed_text,
        normalize_embeddings=True
    )

    embeddings = get_embeddings()
    results = []

    for index, reference in candidates:

        score = float(
            embeddings[index] @ query_embedding
        )

        results.append({
            **reference,
            "similarity": score
        })

    results.sort(
        key=lambda item: item["similarity"],
        reverse=True
    )

    # Return the three most relevant references
    top_results = results[:3]

    print("\nTop retrieved references:")

    for result in top_results:
        print(
            result["source"],
            "| Similarity:",
            round(result["similarity"], 3)
        )

    return top_results
