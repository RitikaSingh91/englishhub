CREATE TABLE "workbook_files" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "product_id" UUID,
  "file_key" VARCHAR(255) NOT NULL,
  "file_name" VARCHAR(255) NOT NULL,
  "mime_type" VARCHAR(100) NOT NULL DEFAULT 'application/pdf',
  "file_size" INTEGER NOT NULL,
  "file_data" BYTEA NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "workbook_files_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "workbook_files_file_key_key" UNIQUE ("file_key"),
  CONSTRAINT "workbook_files_file_size_check"
    CHECK ("file_size" > 0 AND "file_size" <= 4194304),
  CONSTRAINT "workbook_files_file_data_size_check"
    CHECK ("file_size" = octet_length("file_data")),
  CONSTRAINT "workbook_files_mime_type_check"
    CHECK ("mime_type" = 'application/pdf'),
  CONSTRAINT "workbook_files_product_id_fkey"
    FOREIGN KEY ("product_id") REFERENCES "products"("id")
    ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "workbook_files_product_id_created_at_idx"
  ON "workbook_files"("product_id", "created_at");

CREATE INDEX "products_pdf_file_key_idx"
  ON "products"("pdf_file_key");

CREATE INDEX "digital_downloads_download_url_key_idx"
  ON "digital_downloads"("download_url_key");
