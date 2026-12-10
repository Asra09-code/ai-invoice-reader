from transformers import Qwen2_5_VLForConditionalGeneration, AutoProcessor

MODEL_ID = "sherif1313/Arabic-handwritten-OCR-4bit-Qwen2.5-VL-3B-v3"

print("Loading Arabic OCR model...")

model = Qwen2_5_VLForConditionalGeneration.from_pretrained(
    MODEL_ID,
    torch_dtype="auto",
    device_map="auto"
)

processor = AutoProcessor.from_pretrained(MODEL_ID)

print("Arabic OCR model loaded successfully!")