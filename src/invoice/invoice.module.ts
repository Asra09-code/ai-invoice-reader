import { Module } from '@nestjs/common';

import { InvoiceController } from './invoice.controller';

import { InvoiceService } from './invoice.service';

import { AiService } from '../ai/ai.service';

@Module({

  controllers: [
    InvoiceController,
  ],

  providers: [
    InvoiceService,
    AiService,
  ],

})

export class InvoiceModule {}