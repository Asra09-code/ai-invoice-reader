import {
  Injectable,
  BadRequestException,
} from '@nestjs/common';

import * as fs from 'fs';

import { PDFParse } from 'pdf-parse';

import { AiService } from '../ai/ai.service';

@Injectable()
export class InvoiceService {

  constructor(
    private readonly aiService: AiService,
  ) {}

  // ==========================================
  // EXTRACT TEXT FROM PDF
  // ==========================================

  async extractText(
    filePath: string,
  ): Promise<string> {

    if (!fs.existsSync(filePath)) {

      throw new BadRequestException(
        'Invoice file not found',
      );
    }

    const fileBuffer =
      fs.readFileSync(filePath);

    const parser =
      new PDFParse({
        data: fileBuffer,
      });

    const result =
      await parser.getText();

    await parser.destroy();

    return result.text;
  }

  // ==========================================
  // PROCESS INVOICE
  // ==========================================

  async processInvoice(
    filePath: string,
  ) {

    // Step 1: Extract PDF text
    const extractedText =
      await this.extractText(filePath);

    console.log(
      'Invoice text extracted successfully',
    );

    // Step 2: Send text to Ollama
    const invoiceData =
      await this.aiService.readInvoice(
        extractedText,
      );

    console.log(
      'Invoice fields mapped successfully',
    );

    return {

      extractedText,

      invoiceData,

      // Convert JSON object to readable text
      aiResult: JSON.stringify(
        invoiceData,
        null,
        2,
      ),
    };
  }
}