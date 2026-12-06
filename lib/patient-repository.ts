import { getPrisma } from "@/lib/prisma";
import { InputError } from "@/lib/request-validation";
import type { PatientDetails, PatientRecord } from "@/types/patient";
import type { Patient, Insurance } from "@/generated/prisma/client";
export function patientRecord(row: Patient & { insurances: Insurance[] }): PatientRecord {
  return { id: row.id, firstName: row.firstName, lastName: row.lastName, dateOfBirth: row.dateOfBirth?.toISOString().slice(0, 10) || "", gender: row.gender || "", address: row.address || "", updatedAt: row.updatedAt.toISOString(), insurances: row.insurances.map(i => ({ id: i.id, providerName: i.providerName, memberId: i.memberId, groupNumber: i.groupNumber || "", updatedAt: i.updatedAt.toISOString() })) };
}
export async function searchPatients(query: string, page: number) {
  const terms = query.split(/\s+/).filter(Boolean);
  const where = terms.length ? { AND: terms.map(term => ({ OR: [
    { firstName: { contains: term, mode: "insensitive" as const } },
    { lastName: { contains: term, mode: "insensitive" as const } },
    { insurances: { some: { memberId: { contains: term, mode: "insensitive" as const } } } },
  ] })) } : {};
  const rows = await getPrisma().patient.findMany({ where, include: { insurances: { orderBy: { createdAt: "asc" } } }, orderBy: [{ lastName: "asc" }, { firstName: "asc" }, { id: "asc" }], skip: (page - 1) * 20, take: 21 });
  return { patients: rows.slice(0, 20).map(patientRecord), hasMore: rows.length > 20, page };
}
export async function updatePatient(id: string, insuranceId: string, value: PatientDetails, updatedAt: string, policyUpdatedAt: string) {
  return getPrisma().$transaction(async tx => {
    const current = await tx.patient.findUnique({ where: { id }, include: { insurances: true } });
    if (!current) throw new InputError("Patient was not found.", 404);
    const policy = current.insurances.find(i => i.id === insuranceId);
    if (!policy) throw new InputError("This policy does not belong to the selected patient.", 422);
    // Conditional writes prevent a stale editor from overwriting a newer correction.
    const patient = await tx.patient.updateMany({ where: { id, updatedAt: new Date(updatedAt) }, data: { firstName: value.patientFirstName, lastName: value.patientLastName, dateOfBirth: new Date(`${value.dateOfBirth}T00:00:00.000Z`), gender: value.gender || null, address: value.address || null } });
    if (!patient.count) throw new InputError("This patient changed. Reopen the record before saving.", 409);
    const insurance = await tx.insurance.updateMany({ where: { id: insuranceId, patientId: id, updatedAt: new Date(policyUpdatedAt) }, data: { providerName: value.insuranceProvider, memberId: value.memberId, groupNumber: value.groupNumber || null } });
    if (!insurance.count) throw new InputError("This policy changed. Reopen the record before saving.", 409);
    return patientRecord(await tx.patient.findUniqueOrThrow({ where: { id }, include: { insurances: true } }));
  });
}
