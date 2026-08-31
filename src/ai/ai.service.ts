import {
  Injectable,
  BadRequestException,
} from '@nestjs/common';

import ollama from 'ollama';

@Injectable()
export class AiService {

  async readInvoice(invoiceText: string): Promise<any> {

    // =====================================================
    // 1. VALIDATE OCR TEXT
    // =====================================================

    if (!invoiceText || invoiceText.trim().length === 0) {
      throw new BadRequestException(
        'No invoice text was extracted.',
      );
    }

    console.log('=================================');
    console.log('Sending invoice text to Ollama...');
    console.log('Invoice text length:', invoiceText.length);
    console.log('=================================');

    // =====================================================
    // 2. PROMPT
    // =====================================================

    const prompt = `
You are an AI invoice extraction system.

Read the invoice text carefully and extract all available invoice information.

IMPORTANT:
Return ONLY valid JSON.
Do not use markdown.
Do not add explanations.
Do not invent information.

You MUST use exactly these field names:

{
  "companyName": "",
  "gstin": "",
  "address": "",
  "soldByParty": "",
  "shipByParty": "",
  "invoiceNumber": "",
  "invoiceDate": "",
  "dueDate": "",
  "billTo": "",
  "shipTo": "",
  "terms": "",
  "currency": "",
  "items": [],
  "subtotal": 0,
  "totalDiscount": 0,
  "taxPercentage": 0,
  "totalTax": 0,
  "grandTotal": 0,
  "balanceDue": 0
}

Each item MUST use exactly these field names:

{
  "sNo": 0,
  "itemName": "",
  "description": "",
  "quantity": 0,
  "unit": "",
  "ratePerUnit": 0,
  "totalRate": 0,
  "currency": "",
  "discountPercentage": 0,
  "discountAmountPerItem": 0,
  "totalDiscount": 0,
  "taxPercentage": 0,
  "taxAmountPerItem": 0,
  "totalTax": 0,
  "totalFinalAmount": 0
}

RULES:

1. Extract every invoice item.
2. Do not skip any invoice item.
3. Do not invent information.
4. If a text value is unavailable, use "Not available".
5. If a numeric value is unavailable, use 0.
6. Keep the original currency.
7. quantity must be a number.
8. ratePerUnit must be a number.
9. totalRate must be a number.
10. taxPercentage must be a number.
11. taxAmountPerItem must be a number.
12. totalTax must be a number.
13. totalFinalAmount must be a number.
14. subtotal must be a number.
15. grandTotal must be a number.
16. balanceDue must be a number.
17. Never return "$", "₹", "%", or other symbols inside numeric fields.
18. Return ONLY JSON.

INVOICE TEXT:

${invoiceText}
`;

    // =====================================================
    // 3. CALL MISTRAL
    // =====================================================

    try {

      console.log('Calling Ollama...');

      const response = await ollama.chat({

        // KEEP THIS MODEL
        model: 'mistral:latest',

        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],

        stream: false,

        keep_alive: '5m',

        options: {
          temperature: 0,
          num_ctx: 8192,
        },
      });

      console.log('Ollama response received');

      // =====================================================
      // 4. GET OLLAMA RESPONSE
      // =====================================================

      let content =
        response?.message?.content?.trim();

      if (!content) {
        throw new Error(
          'Ollama returned an empty response.',
        );
      }

      console.log('Raw Ollama response:');
      console.log(content);

      // =====================================================
      // 5. REMOVE MARKDOWN
      // =====================================================

      content = content
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      // =====================================================
      // 6. FIND JSON
      // =====================================================

      const firstBrace =
        content.indexOf('{');

      const lastBrace =
        content.lastIndexOf('}');

      if (
        firstBrace === -1 ||
        lastBrace === -1
      ) {
        throw new Error(
          'Ollama did not return a valid JSON object.',
        );
      }

      content =
        content.substring(
          firstBrace,
          lastBrace + 1,
        );

      // =====================================================
      // 7. PARSE JSON
      // =====================================================

      let invoiceData: any;

      try {

        invoiceData =
          JSON.parse(content);

      } catch (error) {

        console.error(
          'JSON parsing failed:',
          content,
        );

        throw new Error(
          'Ollama returned invalid JSON.',
        );
      }

      console.log(
        'Invoice JSON parsed successfully',
      );

      // =====================================================
      // 8. HELPER FOR NUMBERS
      // =====================================================

      const toNumber = (value: any): number => {

        if (
          value === null ||
          value === undefined
        ) {
          return 0;
        }

        if (typeof value === 'number') {
          return value;
        }

        if (typeof value === 'string') {

          const cleaned =
            value.replace(/[^0-9.-]/g, '');

          return Number(cleaned) || 0;
        }

        return 0;
      };

      // =====================================================
      // 9. COMPANY INFORMATION
      // =====================================================

      const companyName =
        invoiceData.companyName ||
        invoiceData.Seller?.Name ||
        'Not available';

      let address =
        invoiceData.address;

      if (
        !address &&
        invoiceData.Seller?.Address
      ) {

        const sellerAddress =
          invoiceData.Seller.Address;

        address = [
          sellerAddress.StreetAddress,
          sellerAddress.City,
          sellerAddress.State,
          sellerAddress.PostalCode,
          sellerAddress.Country,
        ]
          .filter(Boolean)
          .join(', ');
      }

      address =
        address || 'Not available';

      // =====================================================
      // 10. INVOICE DETAILS
      // =====================================================

      const invoiceNumber =
        invoiceData.invoiceNumber ||
        invoiceData.InvoiceNumber ||
        invoiceData.BillTo?.InvoiceNumber ||
        'Not available';

      const invoiceDate =
        invoiceData.invoiceDate ||
        invoiceData.InvoiceDate ||
        'Not available';

      const dueDate =
        invoiceData.dueDate ||
        invoiceData.DueDate ||
        'Not available';

      // =====================================================
      // 11. BILL TO
      // =====================================================

      let billTo = '';

      if (invoiceData.billTo) {

        if (
          typeof invoiceData.billTo === 'string'
        ) {

          billTo =
            invoiceData.billTo;

        } else {

          billTo =
            JSON.stringify(
              invoiceData.billTo,
            );
        }

      } else if (invoiceData.BillTo) {

        const customer =
          invoiceData.BillTo;

        const customerAddress =
          customer.Address;

        billTo = [
          customer.Name,
          customerAddress?.StreetAddress,
          customerAddress?.City,
          customerAddress?.State,
          customerAddress?.PostalCode,
          customerAddress?.Country,
        ]
          .filter(Boolean)
          .join(', ');
      }

      billTo =
        billTo || 'Not available';

      // =====================================================
      // 12. SHIP TO
      // =====================================================

      let shipTo = '';

      if (invoiceData.shipTo) {

        if (
          typeof invoiceData.shipTo === 'string'
        ) {

          shipTo =
            invoiceData.shipTo;

        } else {

          shipTo =
            JSON.stringify(
              invoiceData.shipTo,
            );
        }

      } else if (invoiceData.ShipTo) {

        const shipping =
          invoiceData.ShipTo;

        const shippingAddress =
          shipping.Address;

        shipTo = [
          shippingAddress?.StreetAddress,
          shippingAddress?.City,
          shippingAddress?.State,
          shippingAddress?.PostalCode,
          shippingAddress?.Country,
        ]
          .filter(Boolean)
          .join(', ');
      }

      shipTo =
        shipTo || 'Not available';

      // =====================================================
      // 13. TERMS
      // =====================================================

      const terms =
        invoiceData.terms ||
        invoiceData.TermsAndConditions ||
        'Not available';

      // =====================================================
      // 14. CURRENCY
      // =====================================================

      const currency =
        invoiceData.currency ||
        'USD';

      // =====================================================
      // 15. ITEMS
      // =====================================================

      const rawItems =
        Array.isArray(invoiceData.items)
          ? invoiceData.items
          : Array.isArray(invoiceData.Items)
            ? invoiceData.Items
            : [];

      const taxPercentage =
        toNumber(
          invoiceData.taxPercentage,
        ) ||
        toNumber(
          String(
            invoiceData.TaxRate || '',
          ).replace('%', ''),
        );

      const items =
        rawItems.map(
          (item: any, index: number) => {

            const quantity =
              toNumber(
                item.quantity ??
                item.Quantity,
              );

            const ratePerUnit =
              toNumber(
                item.ratePerUnit ??
                item.SellingPrice ??
                item.UnitPrice,
              );

            const totalRate =
              toNumber(
                item.totalRate ??
                item.TotalPrice,
              ) ||
              quantity * ratePerUnit;

            const itemTaxPercentage =
              toNumber(
                item.taxPercentage,
              ) ||
              taxPercentage;

            const taxAmountPerItem =
              toNumber(
                item.taxAmountPerItem,
              ) ||
              (
                totalRate *
                itemTaxPercentage /
                100
              );

            const totalTax =
              toNumber(
                item.totalTax,
              ) ||
              taxAmountPerItem;

            const totalFinalAmount =
              toNumber(
                item.totalFinalAmount,
              ) ||
              (
                totalRate +
                totalTax
              );

            return {

              sNo:
                toNumber(
                  item.sNo ??
                  item.ItemNumber,
                ) ||
                index + 1,

              itemName:
                item.itemName ||
                item.ItemName ||
                (
                  item.Description
                    ? item.Description
                        .replace(
                          /^\d+\s*/,
                          '',
                        )
                    : 'Not available'
                ),

              description:
                item.description ||
                item.Details ||
                item.Description ||
                'Not available',

              quantity,

              unit:
                item.unit ||
                'Piece',

              ratePerUnit,

              totalRate,

              currency:
                item.currency ||
                currency,

              discountPercentage:
                toNumber(
                  item.discountPercentage,
                ),

              discountAmountPerItem:
                toNumber(
                  item.discountAmountPerItem,
                ),

              totalDiscount:
                toNumber(
                  item.totalDiscount,
                ),

              taxPercentage:
                itemTaxPercentage,

              taxAmountPerItem,

              totalTax,

              totalFinalAmount,
            };
          },
        );

      // =====================================================
      // 16. TOTALS
      // =====================================================

      const subtotal =
        toNumber(
          invoiceData.subtotal ??
          invoiceData.SubTotal,
        );

      const totalDiscount =
        toNumber(
          invoiceData.totalDiscount ??
          invoiceData.TotalDiscount,
        );

      const totalTax =
        toNumber(
          invoiceData.totalTax ??
          invoiceData.TotalTax,
        ) ||
        items.reduce(
          (
            sum: number,
            item: any,
          ) =>
            sum +
            toNumber(item.totalTax),
          0,
        );

      const grandTotal =
        toNumber(
          invoiceData.grandTotal ??
          invoiceData.Total,
        );

      const balanceDue =
        toNumber(
          invoiceData.balanceDue ??
          invoiceData.BalanceDue,
        ) ||
        grandTotal;

      // =====================================================
      // 17. FINAL STANDARD FORMAT
      // =====================================================

      const finalInvoice = {

        companyName,

        gstin:
          invoiceData.gstin ||
          'Not available',

        address,

        soldByParty:
          invoiceData.soldByParty ||
          invoiceData.Seller?.Name ||
          'Not available',

        shipByParty:
          invoiceData.shipByParty ||
          'Not available',

        invoiceNumber,

        invoiceDate,

        dueDate,

        billTo,

        shipTo,

        terms,

        currency,

        items,

        subtotal,

        totalDiscount,

        taxPercentage,

        totalTax,

        grandTotal,

        balanceDue,
      };

      // =====================================================
      // 18. FINAL LOG
      // =====================================================

      console.log('=================================');
      console.log(
        'Invoice fields mapped successfully',
      );

      console.log(
        'Number of items:',
        finalInvoice.items.length,
      );

      console.log(
        'Invoice Number:',
        finalInvoice.invoiceNumber,
      );

      console.log(
        'Company:',
        finalInvoice.companyName,
      );

      console.log(
        'Subtotal:',
        finalInvoice.subtotal,
      );

      console.log(
        'Tax:',
        finalInvoice.totalTax,
      );

      console.log(
        'Grand Total:',
        finalInvoice.grandTotal,
      );

      console.log(
        '=================================');

      // =====================================================
      // 19. RETURN
      // =====================================================

      return finalInvoice;

    } catch (error) {

      console.error(
        '=================================',
      );

      console.error(
        'Ollama invoice processing failed',
      );

      console.error(error);

      console.error(
        '=================================',
      );

      throw new BadRequestException(
        'Unable to process invoice with Ollama. Make sure Ollama is running and mistral:latest is available.',
      );
    }
  }
}