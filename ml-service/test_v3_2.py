from pathlib import Path
import tensorflow as tf
import numpy as np
import json
from PIL import Image

BASE_DIR = Path(__file__).resolve().parent

MODEL_PATH = BASE_DIR / "models" / "garden_lens_model_v3_2.tflite"

CLASS_PATH = BASE_DIR / "models" / "classes_v3_2.json"

CONFIG_PATH = BASE_DIR / "models" / "v3_2_threshold_config.json"

# Load class names
with open(CLASS_PATH, encoding="utf-8") as f:
    class_names = json.load(f)

# Load threshold configuration
with open(CONFIG_PATH, encoding="utf-8") as f:
    config = json.load(f)

CONFIDENCE_THRESHOLD = config["confidence_threshold"]

# Load model
interpreter = tf.lite.Interpreter(
    model_path=str(MODEL_PATH)
)

interpreter.allocate_tensors()

input_details = interpreter.get_input_details()
output_details = interpreter.get_output_details()

assert len(class_names) == 25
assert output_details[0]["shape"][-1] == len(class_names)

print("Model loaded successfully!")
print("Number of classes:", len(class_names))
print("Confidence threshold:", CONFIDENCE_THRESHOLD)
print("Input shape:", input_details[0]["shape"])
print("Output shape:", output_details[0]["shape"])

# Load test image
image_path = BASE_DIR / "test_images"/ "IMG_2680_00469.jpg"

with Image.open(image_path) as img:
    image = img.convert("RGB")
    image = image.resize((224, 224))

image_array = np.array(image, dtype=np.float32)
image_array = np.expand_dims(image_array, axis=0)

# Run inference
interpreter.set_tensor(
    input_details[0]["index"],
    image_array
)

interpreter.invoke()

predictions = interpreter.get_tensor(
    output_details[0]["index"]
)[0]

# Display top 3 predictions
top_indices = np.argsort(predictions)[-3:][::-1]

print("\nTop 3 predictions:")

for index in top_indices:
    print(
        class_names[index],
        f"{predictions[index] * 100:.2f}%"
    )

# Apply confidence threshold
best_index = int(np.argmax(predictions))
best_class = class_names[best_index]
confidence = float(predictions[best_index])

print("\nFinal result:")

if best_class == "Others":
    print("Status: not_sure")

elif confidence < CONFIDENCE_THRESHOLD:
    print("Status: not_sure")

else:
    print("Status: ok")
    print("Recognised:", best_class)

print(f"Match score: {confidence * 100:.2f}%")