import {
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';

import ollama from 'ollama';
import * as fs from 'fs';
import * as path from 'path';
import sharp from 'sharp';
import pdf from 'pdf-parse';
import { Agent, setGlobalDispatcher } from 'undici';

// Configure HTTP timeout for Ollama
setGlobalDispatcher(
  new Agent({
    headersTimeout: 600000,
    bodyTimeout: 600000,
  }),
);

@Injectable()
export class AiService {

  async extractInvoice(imagePath: string) {
    try {
      // Step 1: Check uploaded file
      if (!fs.existsSync(imagePath)) {
        throw new Error(`File not found: ${imagePath}`);
      }

      const fileExtension = path.extname(imagePath).toLowerCase();

      let messageContent = '';
      let imageBase64: string | undefined;

      // Step 2: Handle PDF files
      if (fileExtension === '.pdf') {
        console.log('PDF invoice detected');

        const pdfBuffer = fs.readFileSync(imagePath);

        const pdfData = await pdf(pdfBuffer);

       messageContent = pdfData.text.trim().slice(0, 6000);

        if (!messageContent || messageContent.length < 20) {
          throw new Error(
            'No readable text found in PDF. This may be a scanned PDF.',
          );
        }

        console.log('PDF text extracted successfully');

      }

      // Step 3: Handle JPG and PNG files
      else if (
        ['.jpg', '.jpeg', '.png'].includes(fileExtension)
      ) {
        console.log('Image invoice detected');

        const imageBuffer = fs.readFileSync(imagePath);

        const optimizedImage = await sharp(imageBuffer)
          .resize({
            width: 700,
            height: 900,
            fit: 'inside',
            withoutEnlargement: true,
          })
          .jpeg({ quality: 75 })
          .toBuffer();

        imageBase64 = optimizedImage.toString('base64');

        console.log('Image optimized successfully');
      }

      else {
        throw new Error('Unsupported file format. Upload PDF, JPG or PNG.');
      }

      // Step 4: Prepare prompt
     

const prompt = `
You are an expert invoice and purchase order data extraction system.

Identify the document as one of:
- Invoice
- Purchase Order
- Unknown

Extract ONLY the important business and financial information.

Return exactly this JSON structure:

{
  "documentType": null,
  "documentNumber": null,
  "documentDate": null,
  "vendorName": null,
  "buyerName": null,
  "currency": null,
  "deliveryDate": null,
  "paymentTerms": null,
  "subtotal": null,
  "tax": null,
  "total": null,
  "items": [
    {
      "description": null,
      "quantity": null,
      "unit": null,
      "unitPrice": null,
      "tax": null,
      "amount": null
    }
  ]
}

IMPORTANT RULES:

1. Use exactly the JSON structure above.
2. Do not create additional objects or fields.
3. Do not extract legal terms and conditions.
4. Ignore indemnities, liability clauses, warranties,
   termination clauses and other lengthy legal text.
5. Extract document details from the document's main
   information section and item table.
6. For Purchase Orders:
   - documentNumber = Purchase Order number.
   - documentDate = PO document date.
   - vendorName = Supplier name.
   - buyerName = Buyer/company issuing the PO.
7. For Invoices:
   - documentNumber = Invoice number.
   - documentDate = Invoice date.
8. Extract all item rows.
9. Do not confuse unit price, tax and line amount.
10. Do not guess missing values.
11. Use null for unavailable values.
12. Return numeric values for amounts and quantities
    wherever possible.
13. Preserve the original currency.
14. Return only valid JSON without Markdown.
`;


      // Step 5: Prepare message for Qwen
      const userMessage: {
        role: 'user';
        content: string;
        images?: string[];
      } = {
        role: 'user',
        content: fileExtension === '.pdf'
          ? `${prompt}\n\nInvoice text:\n${messageContent}`
          : prompt,
      };

      if (imageBase64) {
        userMessage.images = [imageBase64];
      }

      // Step 6: Send to Ollama
      console.log('Sending invoice to Qwen...');

      const response = await ollama.chat({
        model: 'qwen2.5vl:7b',
        format: 'json',
        options: {
          num_predict: 1024,
        },
        messages: [userMessage],
      });

      // Step 7: Get AI response
      const content = response.message.content.trim();

      console.log('Qwen response:');
      console.log(content);

      if (!content || content === 'null') {
        throw new Error('Qwen returned an empty response');
      }

      // Step 8: Clean response
      const cleanedResponse = content
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/, '')
        .trim();

      // Step 9: Convert response into JSON object
      const extractedData = JSON.parse(cleanedResponse);

      console.log('Invoice extraction completed successfully');

      return extractedData;

    } catch (error) {
      console.error('Invoice extraction failed:', error);

      throw new InternalServerErrorException(
        'Unable to extract invoice data. Please check the server logs.',
      );
    }
  }
}
