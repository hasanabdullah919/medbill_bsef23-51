import { InputError } from "@/lib/request-validation";
import { patientDetails } from "@/lib/patient-validation";
import { randomUUID } from "node:crypto";
import { getPrisma } from "@/lib/prisma";
import { validateClaim } from "@/lib/claim-validation";
import type { ClaimFormData, ClaimRecord } from "@/types/claim";
import type { Claim, Insurance, Patient } from "@/generated/prisma/client";

function dateValue(value: Date | null) {
  return value ? value.toISOString().slice(0, 10) : "";
}

function claimRecord(row: Claim & { patient: Patient; insurance: Insurance }): ClaimRecord {
  const form: ClaimFormData = {
    source: row.source as ClaimFormData["source"],
    sourceDocumentId: row.sourceDocumentId,
    patientId: row.patientId, insuranceId: row.insuranceId,
    patientFirstName: row.patient.firstName,
    patientLastName: row.patient.lastName,
    dateOfBirth: dateValue(row.patient.dateOfBirth),
    gender: row.patient.gender || "",
    address: row.patient.address || "",
    insuranceProvider: row.insurance.providerName,
    memberId: row.insurance.memberId,
    groupNumber: row.insurance.groupNumber || "",
    providerName: row.providerName,
    providerNpi: row.providerNpi || "",
    serviceDate: dateValue(row.serviceDate),
    diagnosisCode: row.diagnosisCode,
    procedureCode: row.procedureCode,
    placeOfService: row.placeOfService || "",
    chargeAmount: row.chargeAmount.toString(),
    clinicalNote: row.clinicalNote || "",
  };
  if (row.patientSnapshot && typeof row.patientSnapshot === "object" && !Array.isArray(row.patientSnapshot)) {
    for (const key of ["patientFirstName", "patientLastName", "dateOfBirth", "gender", "address", "insuranceProvider", "memberId", "groupNumber"] as const) {
      const value = row.patientSnapshot[key];
      if (typeof value === "string") form[key] = value;
    }
  }
  return {
    ...form,
    id: row.id,
    claimNumber: row.claimNumber,
    status: row.status as ClaimRecord["status"],
    validationReasons: row.validationReasons,
    checks: validateClaim(form).checks,
    createdBy: row.createdBy,
    validatedAt: row.validatedAt?.toISOString() || null,
    createdAt: row.createdAt.toISOString(),
  };
}

const include = { patient: true, insurance: true } as const;

export async function searchClaims(query = "", status = "", page = 1) {
  const terms = query.split(/\s+/).filter(Boolean);
  const where = {
    ...(status ? { status } : {}),
    ...(terms.length ? { AND: terms.map(term => ({ OR: [
      { claimNumber: { contains: term, mode: "insensitive" as const } },
      { patient: { firstName: { contains: term, mode: "insensitive" as const } } },
      { patient: { lastName: { contains: term, mode: "insensitive" as const } } },
      { patientSnapshot: { path: ["patientFirstName"], string_contains: term, mode: "insensitive" as const } },
      { patientSnapshot: { path: ["patientLastName"], string_contains: term, mode: "insensitive" as const } },
    ] })) } : {}),
  };
  const rows = await getPrisma().claim.findMany({ where, include, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (page - 1) * 20, take: 21 });
  return { claims: rows.slice(0, 20).map(claimRecord), hasMore: rows.length > 20, page };
}
export async function listClaims() { return (await searchClaims()).claims; }

export async function createValidatedClaim(value: ClaimFormData, createdBy: string) {
  const validation = validateClaim(value);
  const reasons = [...validation.errors, ...validation.warnings].map((item) => item.detail);
  const claimNumber = `MB-${Date.now().toString(36).toUpperCase()}-${randomUUID().slice(0, 4).toUpperCase()}`;
  const row = await getPrisma().$transaction(async (tx) => {
    const existing = value.patientId ? await tx.patient.findUnique({ where: { id: value.patientId }, include: { insurances: true } }) : null;
    if (value.patientId && !existing) throw new InputError("Patient no longer exists. Select the patient again.", 422);
    const policy = existing?.insurances.find(i => i.id === value.insuranceId);
    if (existing && !policy) throw new InputError("Select a policy belonging to this patient.", 422);
    const snapshot = patientDetails(value as unknown as Record<string, unknown>);
    const patient = existing || await tx.patient.create({ data: {
      firstName: snapshot.patientFirstName, lastName: snapshot.patientLastName,
      dateOfBirth: new Date(`${snapshot.dateOfBirth}T00:00:00.000Z`),
      gender: snapshot.gender || null, address: snapshot.address || null,
    } });
    const insurance = policy || await tx.insurance.create({ data: {
      patientId: patient.id, providerName: snapshot.insuranceProvider, memberId: snapshot.memberId, groupNumber: snapshot.groupNumber || null,
    } });
    return tx.claim.create({ data: {
      patientSnapshot: snapshot, claimNumber, patientId: patient.id, insuranceId: insurance.id,
      sourceDocumentId: value.sourceDocumentId || null, source: value.source,
      status: validation.status, providerName: value.providerName.trim(), providerNpi: value.providerNpi.trim() || null,
      serviceDate: value.serviceDate ? new Date(`${value.serviceDate}T00:00:00.000Z`) : null,
      diagnosisCode: value.diagnosisCode.trim().toUpperCase(), procedureCode: value.procedureCode.trim().toUpperCase(),
      placeOfService: value.placeOfService.trim() || null, chargeAmount: value.chargeAmount || "0",
      clinicalNote: value.clinicalNote.trim() || null, validationReasons: reasons, createdBy,
      validatedAt: new Date(),
    }, include });
  });
  return claimRecord(row);
}
