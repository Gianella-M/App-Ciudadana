-- Migration: Replace enum-based catalogs with database-backed catalog tables
-- This migration replaces FossilType, MaterialType, PlaceType enums with database-backed catalog tables
-- It creates the catalog tables, migrates existing data, and drops the old enum fields

-- ============================================================================
-- STEP 1: Create catalog tables
-- ============================================================================

-- Create FossilTypeModel table
CREATE TABLE "FossilTypeModel" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FossilTypeModel_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "FossilTypeModel_name_key" ON "FossilTypeModel"("name");

-- Create MaterialTypeModel table
CREATE TABLE "MaterialTypeModel" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MaterialTypeModel_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "MaterialTypeModel_name_key" ON "MaterialTypeModel"("name");

-- Create PlaceTypeModel table
CREATE TABLE "PlaceTypeModel" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlaceTypeModel_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PlaceTypeModel_name_key" ON "PlaceTypeModel"("name");

-- ============================================================================
-- STEP 2: Insert initial catalog data
-- ============================================================================

-- Insert FossilTypeModel data
INSERT INTO "FossilTypeModel" (id, name, description, "isActive", "createdAt", "updatedAt") VALUES
    ('e0c4cb24-13cc-4a9f-bae3-3acc7d0f2827', 'Molusco', 'Restos de moluscos', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('600da678-f4ae-4687-ac2f-3b68742f8acf', 'Vegetal', 'Restos vegetales', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('70fd7c6b-69a0-4318-bc54-e7d0f8243b3b', 'Vertebrado', 'Restos de vertebrados', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('536049aa-767d-404a-a2f0-2462cea9f502', 'Invertebrado', 'Restos de invertebrados', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('b4b253ad-793a-4f99-9fbf-0a800dc20c8e', 'Otro', 'Otros tipos de fósiles', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('1917d837-7edc-4d34-8d42-a0b310bacf0f', 'Desconocido', 'Tipo de fósil desconocido', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Insert MaterialTypeModel data
INSERT INTO "MaterialTypeModel" (id, name, description, "isActive", "createdAt", "updatedAt") VALUES
    ('4dd50750-926c-4dd2-9be5-b62d23a1e419', 'Caliza', 'Roca caliza', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('78c8f681-39e3-468d-9557-ac39dd881698', 'Arcilla', 'Arcilla', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('686fc8b6-ebd8-42c4-a53c-0cfbd269828e', 'Sílice', 'Sílice', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('52d45986-00fa-41ae-8460-a80d0058daa8', 'Hueso', 'Hueso', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('5e834224-8adc-4e7c-b2b0-de3cad8d3a93', 'Madera', 'Madera', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('32006b35-664e-4e80-9b60-05483073d7be', 'Otro', 'Otros materiales', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Insert PlaceTypeModel data
INSERT INTO "PlaceTypeModel" (id, name, description, "isActive", "createdAt", "updatedAt") VALUES
    ('5be80896-e12c-48f5-97c9-e480d0211456', 'Parque', 'Parque', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('03bfbaf1-f341-48cf-ac68-11aa8aa2d780', 'Calle', 'Calle', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('70ef416a-7327-4d11-b16e-a3836ee3d55e', 'Plaza', 'Plaza', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('4fcc61a2-ba74-4ad1-9634-e65d5fdbde73', 'Otro', 'Otros lugares', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('1c129b25-a186-45bc-a2ee-fe048e30933c', 'Construcción', 'Construcción', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('ed648384-8d2f-445b-b877-637e212e9ef5', 'Edificio', 'Edificio', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- ============================================================================
-- STEP 3: Add catalog ID columns to FossilRecord (nullable first for data migration)
-- ============================================================================

ALTER TABLE "FossilRecord" ADD COLUMN "fossilTypeId" TEXT;
ALTER TABLE "FossilRecord" ADD COLUMN "materialTypeId" TEXT;
ALTER TABLE "FossilRecord" ADD COLUMN "placeTypeId" TEXT;

-- ============================================================================
-- STEP 4: Create foreign key constraints
-- ============================================================================

ALTER TABLE "FossilRecord" ADD CONSTRAINT "FossilRecord_fossilTypeId_fkey"
    FOREIGN KEY ("fossilTypeId") REFERENCES "FossilTypeModel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "FossilRecord" ADD CONSTRAINT "FossilRecord_materialTypeId_fkey"
    FOREIGN KEY ("materialTypeId") REFERENCES "MaterialTypeModel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "FossilRecord" ADD CONSTRAINT "FossilRecord_placeTypeId_fkey"
    FOREIGN KEY ("placeTypeId") REFERENCES "PlaceTypeModel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ============================================================================
-- STEP 5: Migrate existing data from enum values to catalog IDs
-- ============================================================================

-- Map FossilType enum to FossilTypeModel IDs
UPDATE "FossilRecord" SET "fossilTypeId" = 'e0c4cb24-13cc-4a9f-bae3-3acc7d0f2827' WHERE "fossilType" = 'MOLUSCO';
UPDATE "FossilRecord" SET "fossilTypeId" = '600da678-f4ae-4687-ac2f-3b68742f8acf' WHERE "fossilType" = 'VEGETAL';
UPDATE "FossilRecord" SET "fossilTypeId" = '70fd7c6b-69a0-4318-bc54-e7d0f8243b3b' WHERE "fossilType" = 'VERTEBRADO';
UPDATE "FossilRecord" SET "fossilTypeId" = '536049aa-767d-404a-a2f0-2462cea9f502' WHERE "fossilType" = 'INVERTEBRADO';
UPDATE "FossilRecord" SET "fossilTypeId" = 'b4b253ad-793a-4f99-9fbf-0a800dc20c8e' WHERE "fossilType" = 'OTRO';
UPDATE "FossilRecord" SET "fossilTypeId" = '1917d837-7edc-4d34-8d42-a0b310bacf0f' WHERE "fossilType" = 'DESCONOCIDO';

-- Map MaterialType enum to MaterialTypeModel IDs
UPDATE "FossilRecord" SET "materialTypeId" = '4dd50750-926c-4dd2-9be5-b62d23a1e419' WHERE "materialType" = 'CALIZA';
UPDATE "FossilRecord" SET "materialTypeId" = '78c8f681-39e3-468d-9557-ac39dd881698' WHERE "materialType" = 'ARCILLA';
UPDATE "FossilRecord" SET "materialTypeId" = '686fc8b6-ebd8-42c4-a53c-0cfbd269828e' WHERE "materialType" = 'SILICE';
UPDATE "FossilRecord" SET "materialTypeId" = '52d45986-00fa-41ae-8460-a80d0058daa8' WHERE "materialType" = 'HUESO';
UPDATE "FossilRecord" SET "materialTypeId" = '5e834224-8adc-4e7c-b2b0-de3cad8d3a93' WHERE "materialType" = 'MADERA';
UPDATE "FossilRecord" SET "materialTypeId" = '32006b35-664e-4e80-9b60-05483073d7be' WHERE "materialType" = 'OTRO';

-- Map PlaceType enum to PlaceTypeModel IDs
UPDATE "FossilRecord" SET "placeTypeId" = '5be80896-e12c-48f5-97c9-e480d0211456' WHERE "placeType" = 'PARQUE';
UPDATE "FossilRecord" SET "placeTypeId" = '03bfbaf1-f341-48cf-ac68-11aa8aa2d780' WHERE "placeType" = 'CALLE';
UPDATE "FossilRecord" SET "placeTypeId" = '70ef416a-7327-4d11-b16e-a3836ee3d55e' WHERE "placeType" = 'PLAZA';
UPDATE "FossilRecord" SET "placeTypeId" = '4fcc61a2-ba74-4ad1-9634-e65d5fdbde73' WHERE "placeType" = 'OTRO';
UPDATE "FossilRecord" SET "placeTypeId" = '1c129b25-a186-45bc-a2ee-fe048e30933c' WHERE "placeType" = 'CONSTRUCCION';
UPDATE "FossilRecord" SET "placeTypeId" = 'ed648384-8d2f-445b-b877-637e212e9ef5' WHERE "placeType" = 'EDIFICIO';

-- ============================================================================
-- STEP 6: Make catalog ID columns required after data migration
-- ============================================================================

ALTER TABLE "FossilRecord" ALTER COLUMN "fossilTypeId" SET NOT NULL;
ALTER TABLE "FossilRecord" ALTER COLUMN "materialTypeId" SET NOT NULL;
ALTER TABLE "FossilRecord" ALTER COLUMN "placeTypeId" SET NOT NULL;

-- ============================================================================
-- STEP 7: Drop old enum columns from FossilRecord
-- ============================================================================

ALTER TABLE "FossilRecord" DROP COLUMN "fossilType";
ALTER TABLE "FossilRecord" DROP COLUMN "materialType";
ALTER TABLE "FossilRecord" DROP COLUMN "placeType";

-- ============================================================================
-- STEP 8: Drop old enum types
-- ============================================================================

DROP TYPE "FossilType";
DROP TYPE "MaterialType";
DROP TYPE "PlaceType";