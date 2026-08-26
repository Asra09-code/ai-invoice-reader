import { Injectable, InternalServerErrorException } from '@nestjs/common';
import ollama from 'ollama';

@Injectable()
export class AiService {

  async readInvoice(invoiceText: string) {

    const prompt = `
You are an AI invoice extraction system.

Read the invoice text carefully and extract the information.

Return ONLY valid JSON.
Do NOT return markdown.
Do NOT return explanations.
Do NOT invent information.

If a value is not available in the invoice, return "N/A".

Use exactly this JSON structure:

{
  "companyName": "N/A",
  "gstin": "N/A",
  "address": "N/A",
  "soldByParty": "N/A",
  "shipByParty": "N/A",

  "invoiceNumber": "N/A",
  "invoiceDate": "N/A",
  "dueDate": "N/A",

  "billTo": "N/A",

  "items": [
    {
      "name": "N/A",
      "quantity": 0,
      "rate": 0,
      "amount": 0
    }
  ],

  "subtotal": 0,
  "cgst": 0,
  "sgst": 0,
  "igst": 0,
  "grandTotal": 0,

  "currency": "N/A",

  "paymentTerms": "N/A"
}

FIELD RULES:

companyName:
Name of the seller/vendor/company.

gstin:
GSTIN or tax number of the seller.

address:
Seller/company address.

soldByParty:
The party/company that sold the goods or services.
If not available, return "N/A".

shipByParty:
The party/company that ships/supplies the goods.
If not available, return "N/A".

invoiceNumber:
Invoice number.

invoiceDate:
Invoice date.

dueDate:
Due date.

billTo:
Customer/buyer/bill-to party.

items:
Extract EVERY invoice item.

quantity:
Quantity of each item.

rate:
Unit price of each item.

amount:
Total amount for each item.

subtotal:
Subtotal before tax.

cgst:
CGST amount.

sgst:
SGST amount.

igst:
IGST amount.

grandTotal:
Final invoice amount.

currency:
Currency used in invoice.

paymentTerms:
Payment terms mentioned in invoice.

INVOICE TEXT:

${invoiceText}
`;

    try {

      console.log('Sending invoice to Ollama...');

      const response = await ollama.chat({
        model: 'mistral:latest',

        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],

        stream: false,
      });

      const aiResponse =
        response.message.content.trim();

      console.log('Ollama response received');

      console.log('Raw Ollama response:');
      console.log(aiResponse);

      // Remove ```json if Mistral adds it
      const cleanedResponse =
        aiResponse
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim();

      let invoiceData;

      try {

        invoiceData =
          JSON.parse(cleanedResponse);

      } catch (error) {

        console.error(
          'Invalid JSON returned by Ollama',
        );

        console.error(cleanedResponse);

        throw new InternalServerErrorException(
          'Ollama returned invalid invoice JSON',
        );
      }

      console.log(
        'Invoice fields mapped successfully',
      );

      return invoiceData;

    } catch (error) {

      console.error(
        'Ollama invoice processing failed:',
        error,
      );

      throw new InternalServerErrorException(
        'Failed to process invoice using Ollama',
      );
    }
  }
}