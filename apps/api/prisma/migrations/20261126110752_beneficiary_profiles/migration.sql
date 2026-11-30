-- CreateEnum
CREATE TYPE "CareScope" AS ENUM ('VIEW', 'ORDER', 'BOOK', 'MANAGE');

-- CreateTable
CREATE TABLE "beneficiaries" (
    "id" UUID NOT NULL,
    "first_name" VARCHAR(80) NOT NULL,
    "last_name" VARCHAR(80) NOT NULL,
    "birth_date" DATE,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "beneficiaries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "care_relationships" (
    "id" UUID NOT NULL,
    "beneficiary_id" UUID NOT NULL,
    "caregiver_id" UUID NOT NULL,
    "scopes" "CareScope"[],
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMPTZ,

    CONSTRAINT "care_relationships_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "care_relationships_caregiver_id_idx" ON "care_relationships"("caregiver_id");

-- CreateIndex
CREATE UNIQUE INDEX "care_relationships_beneficiary_id_caregiver_id_key" ON "care_relationships"("beneficiary_id", "caregiver_id");

-- AddForeignKey
ALTER TABLE "care_relationships" ADD CONSTRAINT "care_relationships_beneficiary_id_fkey" FOREIGN KEY ("beneficiary_id") REFERENCES "beneficiaries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "care_relationships" ADD CONSTRAINT "care_relationships_caregiver_id_fkey" FOREIGN KEY ("caregiver_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
