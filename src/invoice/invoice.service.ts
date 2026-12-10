import { Injectable } from '@nestjs/common';

import { AiService } from '../ai/ai.service';

@Injectable()
export class InvoiceService {

  constructor(
    private readonly aiService: AiService,
  ) {}

  async processInvoice(file: any) {

    const filePath =
      file.path;

    console.log(
      'Processing:',
      filePath,
    );

    // Send the uploaded file to AI service
    const result =
      await this.aiService.extractInvoice(
        filePath,
      );

    return result;
  }
}