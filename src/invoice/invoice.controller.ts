import {
  Controller,
  Get,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
} from '@nestjs/common';

import { FileInterceptor } from '@nestjs/platform-express';

import { diskStorage } from 'multer';
import { extname } from 'path';

import { InvoiceService } from './invoice.service';

@Controller('invoice')
export class InvoiceController {
  constructor(
    private readonly invoiceService: InvoiceService,
  ) {}

  // =====================================================
  // GET /invoice
  // Open invoice upload page
  // =====================================================
// ==========================================
// SEARCH INVOICE PAGE
// ==========================================

@Get('search')
searchPage() {

  return `
    <!DOCTYPE html>

    <html>

    <head>

      <title>Search Invoice</title>

      <style>

        body {
          font-family: Arial, sans-serif;
          background: #f4f6f8;
          padding: 50px;
        }

        .container {
          max-width: 600px;
          margin: auto;
          background: white;
          padding: 30px;
          border-radius: 10px;
          box-shadow: 0 4px 15px rgba(0,0,0,0.1);
        }

        h1 {
          text-align: center;
        }

        input {
          width: 100%;
          padding: 12px;
          margin-top: 15px;
          box-sizing: border-box;
        }

        button {
          margin-top: 20px;
          padding: 12px 20px;
          background: #007bff;
          color: white;
          border: none;
          border-radius: 5px;
          cursor: pointer;
        }

      </style>

    </head>

    <body>

      <div class="container">

        <h1>Search Invoice</h1>

        <form
          action="/invoice/search"
          method="GET"
        >

          <label>
            Enter Tax ID / GSTIN
          </label>

          <input
            type="text"
            name="taxId"
            placeholder="Enter GSTIN / Tax ID"
            required
          />

          <button type="submit">
            Search Invoice
          </button>

        </form>

      </div>

    </body>

    </html>
  `;
}
// ==========================================
// SEARCH INVOICE BY TAX ID
// ==========================================

@Get('search-result')
async searchInvoice(
  @Query('taxId') taxId: string,
) {

  if (!taxId) {

    throw new BadRequestException(
      'Tax ID is required',
    );

  }

  const invoice =
    await this.invoiceService.searchInvoiceByTaxId(
      taxId,
    );

  return `
    <!DOCTYPE html>

    <html>

    <head>

      <title>Invoice Details</title>

      <style>

        body {
          font-family: Arial, sans-serif;
          background: #f4f6f8;
          padding: 40px;
        }

        .container {
          max-width: 1000px;
          margin: auto;
          background: white;
          padding: 30px;
          border-radius: 10px;
          box-shadow: 0 4px 15px rgba(0,0,0,0.1);
        }

        .section {
          margin-top: 25px;
          padding: 20px;
          background: #f5f5f5;
          border-radius: 8px;
        }

        .row {
          margin: 10px 0;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 15px;
        }

        th, td {
          border: 1px solid #ddd;
          padding: 10px;
          text-align: left;
        }

        th {
          background: #eee;
        }

        a {
          display: inline-block;
          margin-top: 20px;
          padding: 10px 15px;
          background: #007bff;
          color: white;
          text-decoration: none;
          border-radius: 5px;
        }

      </style>

    </head>

    <body>

      <div class="container">

        <h1>Invoice Details</h1>

        <div class="section">

          <h2>Company Information</h2>

          <div class="row">
            <strong>Company Name:</strong>
            ${invoice.companyName}
          </div>

          <div class="row">
            <strong>GSTIN / Tax ID:</strong>
            ${invoice.gstin}
          </div>

          <div class="row">
            <strong>Address:</strong>
            ${invoice.address}
          </div>

          <div class="row">
            <strong>Sold By Party:</strong>
            ${invoice.soldByParty}
          </div>

          <div class="row">
            <strong>Ship By Party:</strong>
            ${invoice.shipByParty}
          </div>

        </div>

        <div class="section">

          <h2>Invoice Information</h2>

          <div class="row">
            <strong>Invoice Number:</strong>
            ${invoice.invoiceNumber}
          </div>

          <div class="row">
            <strong>Invoice Date:</strong>
            ${invoice.invoiceDate}
          </div>

          <div class="row">
            <strong>Due Date:</strong>
            ${invoice.dueDate}
          </div>

          <div class="row">
            <strong>Bill To:</strong>
            ${invoice.billTo}
          </div>

        </div>

        <div class="section">

          <h2>Items</h2>

          <table>

            <tr>
              <th>Item</th>
              <th>Quantity</th>
              <th>Rate</th>
              <th>Amount</th>
            </tr>

            ${invoice.items.map((item: any) => `

              <tr>

                <td>
                  ${item.name}
                </td>

                <td>
                  ${item.quantity}
                </td>

                <td>
                  ${item.rate}
                </td>

                <td>
                  ${item.amount}
                </td>

              </tr>

            `).join('')}

          </table>

        </div>

        <div class="section">

          <h2>Tax & Amount</h2>

          <div class="row">
            <strong>Subtotal:</strong>
            ${invoice.subtotal}
          </div>

          <div class="row">
            <strong>CGST:</strong>
            ${invoice.cgst}
          </div>

          <div class="row">
            <strong>SGST:</strong>
            ${invoice.sgst}
          </div>

          <div class="row">
            <strong>IGST:</strong>
            ${invoice.igst}
          </div>

          <div class="row">
            <strong>Grand Total:</strong>
            ${invoice.grandTotal}
          </div>

          <div class="row">
            <strong>Currency:</strong>
            ${invoice.currency}
          </div>

        </div>

        <div class="section">

          <h2>Payment Terms</h2>

          <p>
            ${invoice.paymentTerms}
          </p>

        </div>

        <a href="/invoice/search">
          Search Another Invoice
        </a>

      </div>

    </body>

    </html>
  `;
}
  @Get()
  uploadPage() {
    return `
      <!DOCTYPE html>

      <html>

      <head>

        <title>AI Invoice Reader</title>

        <style>

          * {
            box-sizing: border-box;
          }

          body {
            font-family: Arial, sans-serif;
            background: #f4f6f8;
            padding: 40px;
            margin: 0;
          }

          .container {
            max-width: 900px;
            margin: auto;
            background: white;
            padding: 30px;
            border-radius: 10px;
            box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
          }

          h1 {
            text-align: center;
            color: #222;
          }

          h2 {
            margin-top: 30px;
            color: #333;
            border-bottom: 2px solid #007bff;
            padding-bottom: 8px;
          }

          p {
            color: #555;
          }

          input {
            margin-top: 20px;
            width: 100%;
            padding: 10px;
          }

          button {
            margin-top: 20px;
            padding: 12px 20px;
            background: #007bff;
            color: white;
            border: none;
            border-radius: 5px;
            cursor: pointer;
            font-size: 16px;
          }

          button:hover {
            background: #0056b3;
          }

        </style>

      </head>

      <body>

        <div class="container">

          <h1>AI Invoice Reader</h1>

          <p>
            Select your invoice PDF:
          </p>

          <form
            action="/invoice/upload"
            method="POST"
            enctype="multipart/form-data"
          >

            <input
  type="file"
  name="file"
  accept=".pdf,.png,.jpeg,.jpg,.webp,.docx,.doc"
  required
/>

            <button type="submit">
              Upload Invoice
            </button>

          </form>

        </div>

      </body>

      </html>
    `;
  }

  // =====================================================
  // POST /invoice/upload
  // Upload invoice
  // =====================================================

  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './uploads',

        filename: (req, file, callback) => {
          const uniqueName =
            `${Date.now()}-${Math.round(Math.random() * 1e9)}` +
            extname(file.originalname);

          callback(null, uniqueName);
        },
      }),

      // =================================================
      // File validation
      // =================================================

      fileFilter: (req, file, callback) => {
        const allowedExtensions = [
  '.pdf',
  '.png',
  '.jpeg',
  '.jpg',
  '.webp',
  '.docx',
  '.doc',
];

        const extension = extname(
          file.originalname,
        ).toLowerCase();

        if (!allowedExtensions.includes(extension)) {
          return callback(
            new BadRequestException(
              'Only PDF, PNG, JPG and JPEG files are allowed',
            ),
            false,
          );
        }

        callback(null, true);
      },

      // =================================================
      // Maximum file size: 10 MB
      // =================================================

      limits: {
        fileSize: 10 * 1024 * 1024,
      },
    }),
  )
  async uploadInvoice(
    @UploadedFile() file: Express.Multer.File,
  ) {
    // ===================================================
    // Check file
    // ===================================================

    if (!file) {
      throw new BadRequestException(
        'Invoice file is required',
      );
    }

    // ===================================================
    // Process invoice
    // ===================================================

    console.log('=================================');
    console.log('Invoice uploaded');
    console.log('File:', file.originalname);
    console.log('Path:', file.path);
    console.log('=================================');

    const result =
      await this.invoiceService.processInvoice(
        file.path,
      );

    console.log('Invoice processing completed');

    // ===================================================
    // Browser response
    // ===================================================

    return `
      <!DOCTYPE html>

      <html>

      <head>

        <title>Invoice Result</title>

        <style>

          * {
            box-sizing: border-box;
          }

          body {
            font-family: Arial, sans-serif;
            background: #f4f6f8;
            padding: 40px;
            margin: 0;
          }

          .container {
            max-width: 1000px;
            margin: auto;
            background: white;
            padding: 30px;
            border-radius: 10px;
            box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
          }

          h1 {
            color: #222;
            text-align: center;
          }

          h2 {
            margin-top: 35px;
            color: #333;
            border-bottom: 2px solid #007bff;
            padding-bottom: 8px;
          }

          .success {
            color: green;
            font-weight: bold;
            text-align: center;
          }

          .file-info {
            background: #f1f1f1;
            padding: 15px;
            border-radius: 8px;
            margin-top: 20px;
          }

          .file-info p {
            margin: 8px 0;
          }

          .section {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            margin-top: 15px;
          }

          .field {
            display: flex;
            justify-content: space-between;
            gap: 20px;
            padding: 12px 0;
            border-bottom: 1px solid #ddd;
          }

          .field:last-child {
            border-bottom: none;
          }

          .field strong {
            color: #333;
          }

          .field span {
            color: #555;
            text-align: right;
          }

          .total {
            font-size: 20px;
            font-weight: bold;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 10px;
          }

          th,
          td {
            border: 1px solid #ddd;
            padding: 12px;
            text-align: left;
          }

          th {
            background: #e9ecef;
          }
            .table-container {
  width: 100%;
  overflow-x: auto;
  margin-top: 20px;
}

table {
  width: 100%;
  min-width: 1800px;
  border-collapse: collapse;
  background: white;
}

th {
  background: #e9ecef;
  color: #111;
  font-weight: bold;
  padding: 12px;
  border: 1px solid #ccc;
  text-align: left;
  white-space: nowrap;
}

td {
  padding: 12px;
  border: 1px solid #ccc;
  white-space: nowrap;
}

tr:nth-child(even) {
  background: #f8f9fa;
}

          .ai-result {
          
            background: #eef6ff;
            padding: 20px;
            border-radius: 8px;
            white-space: pre-wrap;
            line-height: 1.6;
          }

          .extracted-text {
            background: #f1f1f1;
            padding: 20px;
            white-space: pre-wrap;
            word-wrap: break-word;
            border-radius: 8px;
            line-height: 1.6;
          }

          .back-button {
            display: inline-block;
            margin-top: 25px;
            text-decoration: none;
            background: #007bff;
            color: white;
            padding: 12px 18px;
            border-radius: 5px;
          }

          .back-button:hover {
            background: #0056b3;
          }

        </style>

      </head>

      <body>

        <div class="container">

          <h1>AI Invoice Reader</h1>

          <p class="success">
            Invoice uploaded successfully!
          </p>

          <!-- =========================================
               FILE INFORMATION
          ========================================== -->

          <h2>File Information</h2>

          <div class="file-info">

            <p>
              <strong>Original File:</strong>
              ${file.originalname}
            </p>

            <p>
              <strong>Saved File:</strong>
              ${file.filename}
            </p>

            <p>
              <strong>File Size:</strong>
              ${file.size} bytes
            </p>

            <p>
              <strong>File Type:</strong>
              ${file.mimetype}
            </p>

          </div>


          <!-- =========================================
               COMPANY INFORMATION
          ========================================== -->

          <h2>Company Information</h2>

          <div class="section">

            <div class="field">
              <strong>Company Name</strong>

              <span>
                ${result.invoiceData.companyName}
              </span>
            </div>

            <div class="field">
              <strong>GSTIN</strong>

              <span>
                ${result.invoiceData.gstin}
              </span>
            </div>

            <div class="field">
              <strong>Address</strong>

              <span>
                ${result.invoiceData.address}
              </span>
            </div>

          </div>


          <!-- =========================================
               INVOICE DETAILS
          ========================================== -->

          <h2>Invoice Details</h2>

          <div class="section">

            <div class="field">
              <strong>Invoice Number</strong>

              <span>
                ${result.invoiceData.invoiceNumber}
              </span>
            </div>

            <div class="field">
              <strong>Invoice Date</strong>

              <span>
                ${result.invoiceData.invoiceDate}
              </span>
            </div>

            <div class="field">
              <strong>Due Date</strong>

              <span>
                ${result.invoiceData.dueDate}
              </span>
            </div>
            <div class="field">
    <strong>Sold By Party</strong>

    <span>
      ${result.invoiceData.soldByParty}
    </span>
  </div>

  <div class="field">
    <strong>Ship By Party</strong>

    <span>
      ${result.invoiceData.shipByParty}
    </span>
  </div>

          </div>


          <!-- =========================================
               CUSTOMER INFORMATION
          ========================================== -->

          <h2>Customer Information</h2>

          <div class="section">

            <div class="field">
              <strong>Customer Name</strong>

              <span>
                ${result.invoiceData.billTo}
              </span>
            </div>

          </div>


         <!-- =========================================
     INVOICE ITEMS
========================================== -->

<h2>Invoice Items</h2>

<div class="table-container">

  <table>

    <thead>
      <tr>
        <th>S.No</th>
        <th>Item Name</th>
        <th>Description</th>
        <th>Quantity</th>
        <th>Unit</th>
        <th>Rate per Unit</th>
        <th>Total Rate</th>
        <th>Currency</th>
        <th>Discount %</th>
        <th>Discount Amount per Item</th>
        <th>Total Discount</th>
        <th>Tax %</th>
        <th>Tax Amount per Item</th>
        <th>Total Tax</th>
        <th>Total Final Amount</th>
      </tr>
    </thead>

    <tbody>

      ${
        result.invoiceData.items
          ?.map(
            (item: any, index: number) => {

              const quantity =
                item.quantity ??
                item.qty ??
                0;

              const rate =
                item.ratePerUnit ??
                item.rate ??
                0;

              const amount =
                item.totalRate ??
                item.amount ??
                0;

              const discountPercentage =
                item.discountPercentage ??
                item.discountPercent ??
                0;

              const discountAmount =
                item.discountAmountPerItem ??
                item.discountAmount ??
                0;

              const totalDiscount =
                item.totalDiscount ??
                0;

              const taxPercentage =
                item.taxPercentage ??
                item.taxPercent ??
                0;

              const taxAmount =
                item.taxAmountPerItem ??
                item.taxAmount ??
                0;

              const totalTax =
                item.totalTax ??
                0;

              const finalAmount =
                item.totalFinalAmount ??
                amount;

              const itemName =
                item.itemName ??
                item.name ??
                'Not available';

              const description =
                item.description ??
                item.itemDescription ??
                'Not available';

              const unit =
                item.unit ??
                'Not available';

              const currency =
                item.currency ??
                result.invoiceData.currency ??
                'Not available';

              return `
                <tr>

                  <td>
                    ${index + 1}
                  </td>

                  <td>
                    ${itemName}
                  </td>

                  <td>
                    ${description}
                  </td>

                  <td>
                    ${quantity}
                  </td>

                  <td>
                    ${unit}
                  </td>

                  <td>
                    ${rate}
                  </td>

                  <td>
                    ${amount}
                  </td>

                  <td>
                    ${currency}
                  </td>

                  <td>
                    ${discountPercentage}%
                  </td>

                  <td>
                    ${discountAmount}
                  </td>

                  <td>
                    ${totalDiscount}
                  </td>

                  <td>
                    ${taxPercentage}%
                  </td>

                  <td>
                    ${taxAmount}
                  </td>

                  <td>
                    ${totalTax}
                  </td>

                  <td>
                    ${finalAmount}
                  </td>

                </tr>
              `;
            },
          )
          .join('') || ''
      }

    </tbody>

  </table>

</div>

         

          <!-- =========================================
               PAYMENT SUMMARY
          ========================================== -->

          <h2>Payment Summary</h2>

          <div class="section">

            <div class="field">

              <strong>Subtotal</strong>

              <span>
                ₹${result.invoiceData.subtotal}
              </span>

            </div>

            <div class="field">

              <strong>CGST</strong>

              <span>
                ₹${result.invoiceData.cgst}
              </span>

            </div>

            <div class="field">

              <strong>SGST</strong>

              <span>
                ₹${result.invoiceData.sgst}
              </span>

            </div>

            <div class="field total">

              <strong>Grand Total</strong>

              <span>
                ₹${result.invoiceData.grandTotal}
              </span>

            </div>

          </div>


          <!-- =========================================
               PAYMENT TERMS
          ========================================== -->

          <h2>Payment Terms</h2>

          <div class="section">

            <p>
              ${result.invoiceData.paymentTerms}
            </p>

          </div>


          <!-- =========================================
               AI ANALYSIS
          ========================================== -->

          <h2>AI Analysis - Mistral</h2>

          <div class="ai-result">
            ${result.aiResult}
          </div>


          <!-- =========================================
               ORIGINAL EXTRACTED TEXT
          ========================================== -->

          <h2>Original Extracted Invoice Text</h2>

          <div class="extracted-text">
            ${result.extractedText}
          </div>


          <!-- =========================================
               UPLOAD ANOTHER
          ========================================== -->

          <a
            class="back-button"
            href="/invoice"
          >
            Upload Another Invoice
          </a>

        </div>

      </body>

      </html>
    `;
  }
}