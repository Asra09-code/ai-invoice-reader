import { Module } from '@nestjs/common';

import { InvoiceController } from './invoice.controller';
import { InvoiceService } from './invoice.service';

import { AiModule } from '../ai/ai.module';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [
    AiModule,
    PrismaModule,
  ],

  controllers: [
    InvoiceController,
  ],

  providers: [
    InvoiceService,
  ],
})
export class InvoiceModule {}