
import requests
import json
from getpass import getpass

TOKEN = getpass("Enter your Trefle API token: ").strip()

if not TOKEN:
    print("Error: No API token entered.")
    raise SystemExit(1)

print("Token received successfully.")
print("Token length:", len(TOKEN))

BASE_URL = "https://trefle.io/api/v1"

PLANT_NAME = input("Enter scientific plant name: ").strip()


# Step 1: Search for the plant
response = requests.get(
    f"{BASE_URL}/species/search",
    params={
        "token": TOKEN,
        "q": PLANT_NAME
    },
    timeout=30
)

print("Search status:", response.status_code)

if response.status_code != 200:
    print("Search request failed.")
    print("Error details:", response.text.replace(TOKEN, "[REDACTED]"))
    raise SystemExit(1)

results = response.json().get("data", [])

# Find exact scientific name
plant = next(
    (
        item for item in results
        if item.get("scientific_name", "").lower()
        == PLANT_NAME.lower()
    ),
    None
)

if not plant:
    print("Exact species not found.")
    raise SystemExit(1)

species_id = plant["id"]

print("Plant found:", plant["scientific_name"])
print("Species ID:", species_id)


# Step 2: Retrieve detailed plant information
response = requests.get(
    f"{BASE_URL}/species/{species_id}",
    params={"token": TOKEN},
    timeout=30
)

print("Details status:", response.status_code)

if response.status_code != 200:
    print("Details request failed.")
    raise SystemExit(1)

data = response.json()["data"]


# Step 3: Display relevant botanical fields
fields = [
    "scientific_name",
    "common_name",
    "family",
    "flower",
    "foliage",
    "fruit_or_seed",
    "growth",
    "specifications",
    "sources"
]

for field in fields:

    print(f"\n--- {field.upper()} ---")

    print(
        json.dumps(
            data.get(field),
            indent=4,
            ensure_ascii=False
        )
    )
