-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "MaintenanceStatus" ADD VALUE 'UNDER_INSPECTION';
ALTER TYPE "MaintenanceStatus" ADD VALUE 'NOT_REPAIRABLE';

-- AlterTable
ALTER TABLE "goods_receipts" ADD COLUMN     "payment_method" TEXT DEFAULT 'Bank Transfer';

-- AlterTable
ALTER TABLE "inventory_items" ADD COLUMN     "model" TEXT,
ADD COLUMN     "purchase_date" DATE,
ADD COLUMN     "serial_number" TEXT,
ADD COLUMN     "warranty_expiry" DATE;

-- AlterTable
ALTER TABLE "item_issues" ADD COLUMN     "purpose" TEXT NOT NULL DEFAULT 'Office Work';

-- AlterTable
ALTER TABLE "stock_movements" ADD COLUMN     "previous_stock" DECIMAL(12,3) NOT NULL DEFAULT 0;

