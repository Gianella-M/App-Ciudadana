-- CreateTable
CREATE TABLE "ExpertObservation" (
    "id" TEXT NOT NULL,
    "fossilId" TEXT NOT NULL,
    "expertId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "isPublic" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExpertObservation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ExpertObservation_fossilId_idx" ON "ExpertObservation"("fossilId");

-- CreateIndex
CREATE INDEX "ExpertObservation_expertId_idx" ON "ExpertObservation"("expertId");

-- AddForeignKey
ALTER TABLE "ExpertObservation" ADD CONSTRAINT "ExpertObservation_fossilId_fkey" FOREIGN KEY ("fossilId") REFERENCES "FossilRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExpertObservation" ADD CONSTRAINT "ExpertObservation_expertId_fkey" FOREIGN KEY ("expertId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
