import {
  Injectable,
  BadRequestException,
} from '@nestjs/common';

import * as fs from 'fs';
import * as path from 'path';

import { PDFParse } from 'pdf-parse';
import * as mammoth from 'mammoth';
import { createWorker } from 'tesseract.js';

import { AiService } from '../ai/ai.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class InvoiceService {

  constructor(
    private readonly aiService: AiService,
    private readonly prisma: PrismaService,
  ) {}

  // =====================================================
  // EXTRACT TEXT FROM PDF / DOCX / IMAGE
  // =====================================================

  async extractText(filePath: string): Promise<string> {

    if (!fs.existsSync(filePath)) {
      throw new BadRequestException(
        'Invoice file not found',
      );
    }

    const extension = path
      .extname(filePath)
      .toLowerCase();

    // =====================================================
    // PDF
    // =====================================================

    if (extension === '.pdf') {

      try {

        const fileBuffer =
          fs.readFileSync(filePath);

        const parser = new PDFParse({
          data: fileBuffer,
        });

        const result =
          await parser.getText();

        await parser.destroy();

        return result.text;

      } catch (error) {

        console.error(
          'PDF text extraction failed:',
          error,
        );

        throw new BadRequestException(
          'Unable to read this PDF invoice.',
        );
      }
    }

    // =====================================================
    // DOCX
    // =====================================================

    if (extension === '.docx') {

      try {

        const result =
          await mammoth.extractRawText({
            path: filePath,
          });

        return result.value;

      } catch (error) {

        console.error(
          'DOCX extraction failed:',
          error,
        );

        throw new BadRequestException(
          'Unable to read this DOCX invoice.',
        );
      }
    }

    // =====================================================
    // JPG / JPEG / PNG / WEBP
    // =====================================================

    if (
      extension === '.jpg' ||
      extension === '.jpeg' ||
      extension === '.png' ||
      extension === '.webp'
    ) {

      try {

        console.log(
          'Starting OCR for image invoice...',
        );

        const worker =
          await createWorker('eng');

        const result =
          await worker.recognize(filePath);

        await worker.terminate();

        console.log(
          'OCR completed successfully',
        );

        return result.data.text;

      } catch (error) {

        console.error(
          'OCR failed:',
          error,
        );

        throw new BadRequestException(
          'Unable to read this image invoice.',
        );
      }
    }

    // =====================================================
    // UNSUPPORTED FILE
    // =====================================================

    throw new BadRequestException(
      `File type ${extension} is not supported. Supported formats: PDF, DOCX, JPG, JPEG, PNG and WEBP.`,
    );
  }

  // =====================================================
  // PROCESS INVOICE
  // =====================================================

  async processInvoice(filePath: string) {

    // =====================================================
    // 1. EXTRACT TEXT
    // =====================================================

    const extractedText =
      await this.extractText(filePath);

    console.log(
      'Invoice text extracted successfully',
    );

    // =====================================================
    // 2. SEND TEXT TO OLLAMA
    // =====================================================

    console.log(
      'Sending invoice to Ollama...',
    );

    const invoiceData =
      await this.aiService.readInvoice(
        extractedText,
      );

    console.log(
      'Ollama response received',
    );

    console.log(
      'Raw Ollama response:',
      invoiceData,
    );

    // =====================================================
    // 3. NORMALIZE BILL TO
    // =====================================================

    let billTo: string | null = null;

    if (typeof invoiceData.billTo === 'string') {

      billTo = invoiceData.billTo;

    } else if (
      invoiceData.billTo &&
      typeof invoiceData.billTo === 'object'
    ) {

      billTo = [
        invoiceData.billTo.name,
        invoiceData.billTo.address,
      ]
        .filter(Boolean)
        .join(', ');
    }

    // =====================================================
    // 4. NORMALIZE SHIP TO
    // =====================================================

    let shipTo: string | null = null;

    if (typeof invoiceData.shipTo === 'string') {

      shipTo = invoiceData.shipTo;

    } else if (
      invoiceData.shipTo &&
      typeof invoiceData.shipTo === 'object'
    ) {

      shipTo = [
        invoiceData.shipTo.name,
        invoiceData.shipTo.address,
      ]
        .filter(Boolean)
        .join(', ');
    }

    // =====================================================
    // 5. NORMALIZE PAYMENT TERMS
    // =====================================================

    const paymentTerms =
      invoiceData.paymentTerms ||
      invoiceData.terms ||
      null;

    // =====================================================
    // 6. SAVE INVOICE TO POSTGRESQL
    // =====================================================

    const invoice =
      await this.prisma.invoice.create({

        data: {

          // -------------------------------------------------
          // FILE INFORMATION
          // -------------------------------------------------

          fileName:
            path.basename(filePath),

          filePath,

          // -------------------------------------------------
          // COMPANY INFORMATION
          // -------------------------------------------------

          companyName:
            invoiceData.companyName || null,

          gstin:
            invoiceData.gstin || null,

          address:
            invoiceData.address || null,

          soldByParty:
            invoiceData.soldByParty || null,

          shipByParty:
            invoiceData.shipByParty || null,

          // -------------------------------------------------
          // INVOICE INFORMATION
          // -------------------------------------------------

          invoiceNumber:
            invoiceData.invoiceNumber || null,

          invoiceDate:
            invoiceData.invoiceDate || null,

          dueDate:
            invoiceData.dueDate || null,

          billTo,

          // -------------------------------------------------
          // AMOUNTS
          // -------------------------------------------------

          subtotal:
            invoiceData.subtotal ?? null,

          cgst:
            invoiceData.cgst ?? null,

          sgst:
            invoiceData.sgst ?? null,

          igst:
            invoiceData.igst ?? null,

          grandTotal:
            invoiceData.grandTotal ?? null,

          currency:
            invoiceData.currency || null,

          paymentTerms,

          // -------------------------------------------------
          // EXTRACTED TEXT
          // -------------------------------------------------

          extractedText,

          // -------------------------------------------------
          // AI RESPONSE
          // -------------------------------------------------

          aiResponse:
            JSON.stringify(invoiceData),

          // -------------------------------------------------
          // ITEMS
          // -------------------------------------------------

          items: {

            create:

              invoiceData.items?.map(
                (item: any, index: number) => ({

                  // IMPORTANT:
                  // Do NOT add sNo here unless
                  // your Prisma InvoiceItem model
                  // contains an sNo field.

                  itemName:
                    item.itemName ||
                    item.name ||
                    null,

                  description:
                    item.description || null,

                  quantity:
                    item.quantity ??
                    item.qty ??
                    0,

                  unit:
                    item.unit || null,

                  ratePerUnit:
                    item.ratePerUnit ??
                    item.rate ??
                    0,

                  totalRate:
                    item.totalRate ??
                    item.amount ??
                    0,

                  currency:
                    item.currency ||
                    invoiceData.currency ||
                    null,

                  discountPercentage:
                    typeof item.discountPercentage === 'number'
                      ? item.discountPercentage
                      : null,

                  discountAmountPerItem:
                    item.discountAmountPerItem ?? 0,

                  totalDiscount:
                    item.totalDiscount ?? 0,

                  taxPercentage:
                    item.taxPercentage ?? 0,

                  taxAmountPerItem:
                    item.taxAmountPerItem ?? 0,

                  totalTax:
                    item.totalTax ?? 0,

                  totalFinalAmount:
                    item.totalFinalAmount ??
                    item.amount ??
                    0,
                }),
              ) || [],
          },
        },
      });

    // =====================================================
    // 7. SUCCESS LOG
    // =====================================================

    console.log(
      '=================================',
    );

    console.log(
      'Invoice saved successfully',
    );

    console.log(
      'Invoice ID:',
      invoice.id,
    );

    console.log(
      'GSTIN:',
      invoice.gstin,
    );

    console.log(
      'Invoice Number:',
      invoice.invoiceNumber,
    );

    console.log(
      '=================================',
    );

    // =====================================================
    // 8. RETURN RESULT TO CONTROLLER
    // =====================================================

    return {

      invoiceData,

      invoice,

      extractedText,

      aiResult: invoiceData,

    };
  }

  // =====================================================
  // SEARCH INVOICE BY GSTIN / TAX ID
  // =====================================================

  async searchInvoiceByTaxId(
    taxId: string,
  ) {

    if (!taxId || !taxId.trim()) {

      throw new BadRequestException(
        'Tax ID / GSTIN is required',
      );
    }

    const invoice =
      await this.prisma.invoice.findFirst({

        where: {
          gstin: taxId.trim(),
        },

        include: {
          items: true,
        },
      });

    if (!invoice) {

      throw new BadRequestException(
        `Invoice not found for Tax ID: ${taxId}`,
      );
    }

    return invoice;
  }
}