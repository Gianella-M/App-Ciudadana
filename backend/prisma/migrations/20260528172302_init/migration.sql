-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('SUPER_ADMIN', 'EXPERTO', 'OPERADOR', 'CIUDADANO');

-- CreateEnum
CREATE TYPE "ApprovalStatus" AS ENUM ('PENDIENTE', 'APROBADO', 'RECHAZADO');

-- CreateEnum
CREATE TYPE "FossilType" AS ENUM ('MOLUSCO', 'VEGETAL', 'VERTEBRADO', 'INVERTEBRADO', 'OTRO', 'DESCONOCIDO');

-- CreateEnum
CREATE TYPE "MaterialType" AS ENUM ('CALIZA', 'ARCILLA', 'SILICE', 'HUESO', 'MADERA', 'OTRO');

-- CreateEnum
CREATE TYPE "PlaceType" AS ENUM ('EDIFICIO', 'PARQUE', 'CALLE', 'PLAZA', 'CONSTRUCCION', 'OTRO');

-- CreateEnum
CREATE TYPE "AgeRange" AS ENUM ('UNDER_18', 'AGE_18_30', 'AGE_31_50', 'AGE_51_PLUS');

-- CreateEnum
CREATE TYPE "BuildingRelation" AS ENUM ('PROPIETARIO', 'INQUILINO', 'VECINO', 'TRANSEUNTE', 'OTRO');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'CIUDADANO',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FossilRecord" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "contact" TEXT,
    "ageRange" "AgeRange" NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "placeType" "PlaceType" NOT NULL,
    "buildingRelation" "BuildingRelation" NOT NULL,
    "fossilType" "FossilType" NOT NULL,
    "materialType" "MaterialType" NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "address" TEXT NOT NULL,
    "city" TEXT,
    "province" TEXT,
    "internetConsultation" BOOLEAN NOT NULL DEFAULT false,
    "consultedSite" TEXT,
    "comments" TEXT,
    "consent" BOOLEAN NOT NULL,
    "status" "ApprovalStatus" NOT NULL DEFAULT 'PENDIENTE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FossilRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FossilImage" (
    "id" TEXT NOT NULL,
    "imagePath" TEXT NOT NULL,
    "fossilId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FossilImage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Validation" (
    "id" TEXT NOT NULL,
    "fossilId" TEXT NOT NULL,
    "expertId" TEXT NOT NULL,
    "status" "ApprovalStatus" NOT NULL,
    "comment" TEXT,
    "validatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Validation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- AddForeignKey
ALTER TABLE "FossilRecord" ADD CONSTRAINT "FossilRecord_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FossilImage" ADD CONSTRAINT "FossilImage_fossilId_fkey" FOREIGN KEY ("fossilId") REFERENCES "FossilRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Validation" ADD CONSTRAINT "Validation_fossilId_fkey" FOREIGN KEY ("fossilId") REFERENCES "FossilRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Validation" ADD CONSTRAINT "Validation_expertId_fkey" FOREIGN KEY ("expertId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
