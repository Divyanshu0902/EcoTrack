-- CreateEnum
CREATE TYPE "HazardLevel" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- CreateEnum
CREATE TYPE "ReviewStatus" AS ENUM ('DRAFT_PLACEHOLDER', 'SOURCE_LINKED', 'HUMAN_REVIEWED');

-- CreateEnum
CREATE TYPE "ItemCondition" AS ENUM ('WORKING', 'REPAIRABLE', 'NON_WORKING', 'DAMAGED');

-- CreateEnum
CREATE TYPE "SourceType" AS ENUM ('INDIVIDUAL', 'ORGANIZATION', 'COMPANY');

-- CreateEnum
CREATE TYPE "IntakeMethod" AS ENUM ('DROP_OFF', 'PICKUP');

-- CreateEnum
CREATE TYPE "RequestStatus" AS ENUM ('SUBMITTED', 'SCHEDULED', 'COLLECTED', 'AT_FACILITY', 'RECYCLED', 'REUSED', 'CANCELLED', 'REJECTED');

-- CreateEnum
CREATE TYPE "VerificationLevel" AS ENUM ('SELF_REPORTED', 'OPERATOR_LOGGED', 'FACILITY_CONFIRMED', 'DEMO_SIMULATED');

-- CreateEnum
CREATE TYPE "CancelRejectReason" AS ENUM ('REQUESTER_CANCELLED', 'OUT_OF_SERVICE_AREA', 'NO_SHOW', 'UNACCEPTED_ITEM', 'UNSAFE_CONDITION', 'DUPLICATE_REQUEST', 'OTHER');

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'OPERATOR');

-- CreateTable
CREATE TABLE "item_types" (
    "id" SERIAL NOT NULL,
    "slug" VARCHAR(60) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "short_description" VARCHAR(240) NOT NULL,
    "hazard_level" "HazardLevel" NOT NULL,
    "requires_data_wipe" BOOLEAN NOT NULL DEFAULT false,
    "prep_instructions" TEXT NOT NULL,
    "hazard_warning" TEXT,
    "source_name" VARCHAR(200) NOT NULL,
    "source_url" VARCHAR(500),
    "region_applicability" VARCHAR(120) NOT NULL,
    "last_reviewed_at" TIMESTAMPTZ(3),
    "review_status" "ReviewStatus" NOT NULL DEFAULT 'DRAFT_PLACEHOLDER',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "item_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "drop_off_hubs" (
    "id" SERIAL NOT NULL,
    "slug" VARCHAR(60) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "city_area" VARCHAR(120) NOT NULL,
    "address" VARCHAR(240) NOT NULL,
    "opening_hours" VARCHAR(120) NOT NULL,
    "accepted_notes" TEXT,
    "is_demo" BOOLEAN NOT NULL DEFAULT true,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "drop_off_hubs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ewaste_requests" (
    "id" SERIAL NOT NULL,
    "reference_code" VARCHAR(24) NOT NULL,
    "tracking_token_hash" CHAR(64) NOT NULL,
    "item_type_id" INTEGER NOT NULL,
    "custom_label" VARCHAR(120),
    "condition" "ItemCondition" NOT NULL,
    "quantity" INTEGER NOT NULL,
    "source_type" "SourceType" NOT NULL,
    "intake_method" "IntakeMethod" NOT NULL,
    "hub_id" INTEGER,
    "hazard_acknowledged" BOOLEAN NOT NULL DEFAULT false,
    "status" "RequestStatus" NOT NULL DEFAULT 'SUBMITTED',
    "verification_level" "VerificationLevel" NOT NULL DEFAULT 'SELF_REPORTED',
    "outcome_evidence_ref" VARCHAR(160),
    "destination_facility" VARCHAR(160),
    "close_reason_code" "CancelRejectReason",
    "public_close_reason" VARCHAR(240),
    "actual_weight_kg" DECIMAL(8,2),
    "scheduled_window" VARCHAR(120),
    "submitter_name" VARCHAR(100) NOT NULL,
    "submitter_email" VARCHAR(254),
    "contact_phone" VARCHAR(30),
    "pickup_area" VARCHAR(200),
    "submitter_notes" TEXT,
    "is_demo" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ewaste_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "custody_events" (
    "id" SERIAL NOT NULL,
    "request_id" INTEGER NOT NULL,
    "from_status" "RequestStatus",
    "to_status" "RequestStatus" NOT NULL,
    "verification_level" "VerificationLevel" NOT NULL,
    "hub_or_facility" VARCHAR(160),
    "evidence_ref" VARCHAR(160),
    "reason_code" "CancelRejectReason",
    "public_note" VARCHAR(240),
    "internal_note" TEXT,
    "actor_user_id" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "custody_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'ADMIN',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_sessions" (
    "sid" VARCHAR(255) NOT NULL,
    "sess" JSON NOT NULL,
    "expire" TIMESTAMP(6) NOT NULL,

    CONSTRAINT "user_sessions_pkey" PRIMARY KEY ("sid")
);

-- CreateIndex
CREATE UNIQUE INDEX "item_types_slug_key" ON "item_types"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "drop_off_hubs_slug_key" ON "drop_off_hubs"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "ewaste_requests_reference_code_key" ON "ewaste_requests"("reference_code");

-- CreateIndex
CREATE UNIQUE INDEX "ewaste_requests_tracking_token_hash_key" ON "ewaste_requests"("tracking_token_hash");

-- CreateIndex
CREATE INDEX "ewaste_requests_status_idx" ON "ewaste_requests"("status");

-- CreateIndex
CREATE INDEX "ewaste_requests_intake_method_idx" ON "ewaste_requests"("intake_method");

-- CreateIndex
CREATE INDEX "ewaste_requests_item_type_id_idx" ON "ewaste_requests"("item_type_id");

-- CreateIndex
CREATE INDEX "ewaste_requests_created_at_idx" ON "ewaste_requests"("created_at");

-- CreateIndex
CREATE INDEX "custody_events_request_id_created_at_idx" ON "custody_events"("request_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "IDX_session_expire" ON "user_sessions"("expire");

-- AddForeignKey
ALTER TABLE "ewaste_requests" ADD CONSTRAINT "ewaste_requests_item_type_id_fkey" FOREIGN KEY ("item_type_id") REFERENCES "item_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ewaste_requests" ADD CONSTRAINT "ewaste_requests_hub_id_fkey" FOREIGN KEY ("hub_id") REFERENCES "drop_off_hubs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "custody_events" ADD CONSTRAINT "custody_events_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "ewaste_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "custody_events" ADD CONSTRAINT "custody_events_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Enforce positive quantities at the PostgreSQL database level.
ALTER TABLE "ewaste_requests" ADD CONSTRAINT "ewaste_requests_quantity_check" CHECK ("quantity" >= 1);

