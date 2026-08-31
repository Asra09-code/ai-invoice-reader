/*
  Warnings:

  - You are about to drop the column `createdAt` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `amount` on the `InvoiceItem` table. All the data in the column will be lost.
  - You are about to drop the column `createdAt` on the `InvoiceItem` table. All the data in the column will be lost.
  - You are about to drop the column `name` on the `InvoiceItem` table. All the data in the column will be lost.
  - You are about to drop the column `rate` on the `InvoiceItem` table. All the data in the column will be lost.
  - Made the column `filePath` on table `Invoice` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "Invoice" DROP COLUMN "createdAt",
DROP COLUMN "updatedAt",
ALTER COLUMN "filePath" SET NOT NULL;

-- AlterTable
ALTER TABLE "InvoiceItem" DROP COLUMN "amount",
DROP COLUMN "createdAt",
DROP COLUMN "name",
DROP COLUMN "rate",
ADD COLUMN     "currency" TEXT,
ADD COLUMN     "description" TEXT,
ADD COLUMN     "discountAmountPerItem" DOUBLE PRECISION,
ADD COLUMN     "discountPercentage" DOUBLE PRECISION,
ADD COLUMN     "itemName" TEXT,
ADD COLUMN     "ratePerUnit" DOUBLE PRECISION,
ADD COLUMN     "sNo" INTEGER,
ADD COLUMN     "taxAmountPerItem" DOUBLE PRECISION,
ADD COLUMN     "taxPercentage" DOUBLE PRECISION,
ADD COLUMN     "totalDiscount" DOUBLE PRECISION,
ADD COLUMN     "totalFinalAmount" DOUBLE PRECISION,
ADD COLUMN     "totalRate" DOUBLE PRECISION,
ADD COLUMN     "totalTax" DOUBLE PRECISION,
ADD COLUMN     "unit" TEXT;
