-- Address shown in appointment emails and tracking for the 24h reminder.
ALTER TABLE "Appointment" ADD COLUMN "address" TEXT;
ALTER TABLE "Appointment" ADD COLUMN "reminderSentAt" TIMESTAMP(3);
