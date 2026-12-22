-- Migration: Add BuildingRelationModel catalog table
-- This migration adds the BuildingRelationModel catalog table to complete the catalog implementation
-- It creates the table, inserts initial data, adds the buildingRelationId column to FossilRecord,
-- creates the foreign key, migrates existing data from the enum, and drops the old enum

-- ============================================================================
-- STEP 1: Create BuildingRelationModel table
-- ============================================================================

CREATE TABLE "BuildingRelationModel" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BuildingRelationModel_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "BuildingRelationModel_name_key" ON "BuildingRelationModel"("name");

-- ============================================================================
-- STEP 2: Insert initial catalog data
-- ============================================================================

INSERT INTO "BuildingRelationModel" (id, name, description, "isActive", "createdAt", "updatedAt") VALUES
    ('49a5863f-7f59-48e7-a56d-134c6cddc8d7', 'Propietario', 'Es propietario del edificio', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('39ddcf46-b07c-49ff-829e-5677c6e41b63', 'Vecino', 'Es vecino del edificio', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('c7174297-abc1-4a83-9421-ce5f9cf8039d', 'Transeúnte', 'Es transeúnte', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('29fa69cf-1849-48c8-a0fe-e470dfea7881', 'Otro', 'Otra relación', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('6ea8e744-04b3-4938-85d0-7267cfb73d68', 'Inquilino', 'Es inquilino del edificio', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- ============================================================================
-- STEP 3: Add buildingRelationId column to FossilRecord (nullable first for data migration)
-- ============================================================================

ALTER TABLE "FossilRecord" ADD COLUMN "buildingRelationId" TEXT;

-- ============================================================================
-- STEP 4: Create foreign key constraint
-- ============================================================================

ALTER TABLE "FossilRecord" ADD CONSTRAINT "FossilRecord_buildingRelationId_fkey"
    FOREIGN KEY ("buildingRelationId") REFERENCES "BuildingRelationModel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ============================================================================
-- STEP 5: Migrate existing data from BuildingRelation enum to catalog IDs
-- ============================================================================

UPDATE "FossilRecord" SET "buildingRelationId" = '49a5863f-7f59-48e7-a56d-134c6cddc8d7' WHERE "buildingRelation" = 'PROPIETARIO';
UPDATE "FossilRecord" SET "buildingRelationId" = '6ea8e744-04b3-4938-85d0-7267cfb73d68' WHERE "buildingRelation" = 'INQUILINO';
UPDATE "FossilRecord" SET "buildingRelationId" = '39ddcf46-b07c-49ff-829e-5677c6e41b63' WHERE "buildingRelation" = 'VECINO';
UPDATE "FossilRecord" SET "buildingRelationId" = 'c7174297-abc1-4a83-9421-ce5f9cf8039d' WHERE "buildingRelation" = 'TRANSEUNTE';
UPDATE "FossilRecord" SET "buildingRelationId" = '29fa69cf-1849-48c8-a0fe-e470dfea7881' WHERE "buildingRelation" = 'OTRO';

-- ============================================================================
-- STEP 6: Make buildingRelationId required after data migration
-- ============================================================================

ALTER TABLE "FossilRecord" ALTER COLUMN "buildingRelationId" SET NOT NULL;

-- ============================================================================
-- STEP 7: Drop old enum column from FossilRecord
-- ============================================================================

ALTER TABLE "FossilRecord" DROP COLUMN "buildingRelation";

-- ============================================================================
-- STEP 8: Drop old BuildingRelation enum type
-- ============================================================================

DROP TYPE "BuildingRelation";
