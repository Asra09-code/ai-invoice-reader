from transformers import Qwen2_5_VLForConditionalGeneration, AutoProcessor
from PIL import Image
import torch
import sys

MODEL_ID = "sherif1313/Arabic-handwritten-OCR-4bit-Qwen2.5-VL-3B-v3"


def extract_arabic_text(image_path):

    print("Loading Arabic OCR model...")

    model = Qwen2_5_VLForConditionalGeneration.from_pretrained(
        MODEL_ID,
        torch_dtype="auto",
        device_map="auto"
    )

    processor = AutoProcessor.from_pretrained(MODEL_ID)

    print("Model loaded!")
    print("Reading image:", image_path)

    image = Image.open(image_path).convert("RGB")

    messages = [
        {
            "role": "user",
            "content": [
                {
                    "type": "image",
                    "image": image,
                },
                {
                    "type": "text",
                    "text": """
Read this Arabic handwritten invoice carefully.

Extract all visible text exactly as it appears.

The invoice may contain:
- Arabic handwritten text
- Arabic printed text
- English text
- Numbers
- Invoice numbers
- Dates
- Company names
- Customer names
- Prices
- Quantities
- VAT
- Total amounts

Do not guess missing information.

Return only the text found in the invoice.
""",
                },
            ],
        }
    ]

    text = processor.apply_chat_template(
        messages,
        tokenize=False,
        add_generation_prompt=True
    )

    inputs = processor(
        text=[text],
        images=[image],
        padding=True,
        return_tensors="pt"
    )

    inputs = inputs.to(model.device)

    print("Extracting Arabic text...")

    generated_ids = model.generate(
        **inputs,
        max_new_tokens=2048
    )

    generated_ids_trimmed = [
        out_ids[len(in_ids):]
        for in_ids, out_ids in zip(
            inputs.input_ids,
            generated_ids
        )
    ]

    output_text = processor.batch_decode(
        generated_ids_trimmed,
        skip_special_tokens=True,
        clean_up_tokenization_spaces=False
    )[0]

    return output_text


if __name__ == "__main__":

    if len(sys.argv) < 2:
        print("Please provide an invoice image path.")
        print("Example:")
        print("python python/arabic_ocr.py uploads/arabic-invoice.jpg")
        sys.exit(1)

    image_path = sys.argv[1]

    result = extract_arabic_text(image_path)

    print("\n")
    print("=" * 60)
    print("ARABIC OCR RESULT")
    print("=" * 60)
    print(result)
    print("=" * 60)