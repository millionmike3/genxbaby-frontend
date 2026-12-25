-- Add nullable underwriter assignment
ALTER TABLE "Application"
ADD COLUMN "underwriterId" INTEGER;

-- Add lookup index
CREATE INDEX "Application_underwriterId_idx"
ON "Application"("underwriterId");

-- Link assignment to User
ALTER TABLE "Application"
ADD CONSTRAINT "Application_underwriterId_fkey"
FOREIGN KEY ("underwriterId")
REFERENCES "User"("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
