-- CreateEnum
CREATE TYPE "Era" AS ENUM ('PRECAMBRICO', 'PALEOZOICO', 'MESOZOICO', 'CENOZOICO');

-- AlterTable
ALTER TABLE "FossilRecord" ADD COLUMN     "era" "Era";
