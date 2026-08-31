/*
  Warnings:

  - Added the required column `updatedAt` to the `Invoice` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Invoice" ADD COLUMN     "address" TEXT,
ADD COLUMN     "aiResponse" TEXT,
ADD COLUMN     "billTo" TEXT,
ADD COLUMN     "cgst" DOUBLE PRECISION,
ADD COLUMN     "companyName" TEXT,
ADD COLUMN     "currency" TEXT,
ADD COLUMN     "dueDate" TEXT,
ADD COLUMN     "extractedText" TEXT,
ADD COLUMN     "filePath" TEXT,
ADD COLUMN     "grandTotal" DOUBLE PRECISION,
ADD COLUMN     "gstin" TEXT,
ADD COLUMN     "igst" DOUBLE PRECISION,
ADD COLUMN     "invoiceDate" TEXT,
ADD COLUMN     "invoiceNumber" TEXT,
ADD COLUMN     "paymentTerms" TEXT,
ADD COLUMN     "sgst" DOUBLE PRECISION,
ADD COLUMN     "shipByParty" TEXT,
ADD COLUMN     "soldByParty" TEXT,
ADD COLUMN     "subtotal" DOUBLE PRECISION,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- CreateTable
CREATE TABLE "InvoiceItem" (
    "id" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "name" TEXT,
    "quantity" DOUBLE PRECISION,
    "rate" DOUBLE PRECISION,
    "amount" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InvoiceItem_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "InvoiceItem" ADD CONSTRAINT "InvoiceItem_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE CASCADE ON UPDATE CASCADE;
