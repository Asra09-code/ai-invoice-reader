import {
  BadRequestException,
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';

import { FileInterceptor } from '@nestjs/platform-express';

import { diskStorage } from 'multer';

import { InvoiceService } from './invoice.service';

@Controller('invoice')
export class InvoiceController {

  constructor(
    private readonly invoiceService: InvoiceService,
  ) {}

  @Post('extract')

  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './uploads',

        filename: (req, file, cb) => {
          cb(null, file.originalname);
        },
      }),
    }),
  )

  async extractInvoice(
  @UploadedFile() file: any,
) {
  console.log('Received file:', file);

  if (!file) {
    throw new BadRequestException(
      'No invoice file uploaded',
    );
  }

  console.log('Uploaded file:', file.originalname);

  const result =
    await this.invoiceService.processInvoice(file);

  return {
    success: true,
    extractedData: result,
  };
}
}