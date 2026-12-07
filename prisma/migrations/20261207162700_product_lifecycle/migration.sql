CREATE TYPE "ProductStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

ALTER TABLE "products"
ADD COLUMN "status" "ProductStatus",
ADD COLUMN "archived_from_status" "ProductStatus";

UPDATE "products"
SET "status" = CASE
  WHEN "is_active" THEN 'PUBLISHED'::"ProductStatus"
  ELSE 'DRAFT'::"ProductStatus"
END;

ALTER TABLE "products"
ALTER COLUMN "status" SET DEFAULT 'DRAFT',
ALTER COLUMN "status" SET NOT NULL;

DROP INDEX IF EXISTS "products_is_active_product_type_idx";
ALTER TABLE "products" DROP COLUMN "is_active";

CREATE INDEX "products_status_product_type_idx"
ON "products"("status", "product_type");
