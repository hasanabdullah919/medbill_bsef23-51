-- Preserve the patient/policy information visible on existing claims before enabling corrections.
ALTER TABLE "Claim" ADD COLUMN "patientSnapshot" JSONB;
UPDATE "Claim" AS c SET "patientSnapshot" = jsonb_build_object(
  'patientFirstName', p."firstName", 'patientLastName', p."lastName",
  'dateOfBirth', COALESCE(to_char(p."dateOfBirth", 'YYYY-MM-DD'), ''),
  'gender', COALESCE(p.gender, ''), 'address', COALESCE(p.address, ''),
  'insuranceProvider', i."providerName", 'memberId', i."memberId", 'groupNumber', COALESCE(i."groupNumber", '')
) FROM "Patient" AS p, "Insurance" AS i WHERE c."patientId" = p.id AND c."insuranceId" = i.id;
