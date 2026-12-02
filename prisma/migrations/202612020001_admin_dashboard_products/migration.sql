ALTER TYPE "SkillLevel" ADD VALUE 'BASIC';
ALTER TYPE "SkillLevel" ADD VALUE 'INTERMEDIATE';
ALTER TYPE "SkillLevel" ADD VALUE 'ADVANCED';

ALTER TABLE "products"
ADD COLUMN "category" VARCHAR(80) NOT NULL DEFAULT 'Other',
ADD COLUMN "original_price" NUMERIC(10, 2) NOT NULL DEFAULT 0;

UPDATE "products"
SET "original_price" = "price";
