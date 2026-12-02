ALTER TABLE "payments"
ADD COLUMN "receipt_email_claimed_at" TIMESTAMPTZ(6),
ADD COLUMN "receipt_email_sent_at" TIMESTAMPTZ(6);

CREATE TABLE "download_link_tokens" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "digital_download_id" UUID NOT NULL,
  "token_hash" VARCHAR(128) NOT NULL,
  "expires_at" TIMESTAMPTZ(6) NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "download_link_tokens_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "download_link_tokens_token_hash_key"
ON "download_link_tokens"("token_hash");
CREATE INDEX "download_link_tokens_digital_download_id_idx"
ON "download_link_tokens"("digital_download_id");
CREATE INDEX "download_link_tokens_expires_at_idx"
ON "download_link_tokens"("expires_at");

ALTER TABLE "download_link_tokens"
ADD CONSTRAINT "download_link_tokens_digital_download_id_fkey"
FOREIGN KEY ("digital_download_id") REFERENCES "digital_downloads"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
