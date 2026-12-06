import { authError, requireSession } from "@/lib/auth";
import { updatePatient } from "@/lib/patient-repository";
import { patientDetails } from "@/lib/patient-validation";
import { InputError, inputError, isUuid, readObject } from "@/lib/request-validation";
export const runtime = "nodejs";
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await requireSession();
    const { id } = await context.params;
    const body = await readObject(request);
    if (!isUuid(id) || !isUuid(body.insuranceId)) throw new InputError("Choose a valid patient and policy.");
    for (const key of ["updatedAt", "policyUpdatedAt"]) if (typeof body[key] !== "string" || !Number.isFinite(Date.parse(body[key] as string))) throw new InputError("Reopen the record before saving.");
    const patient = await updatePatient(id, body.insuranceId, patientDetails(body), body.updatedAt as string, body.policyUpdatedAt as string);
    return Response.json({ patient });
  } catch (error) { return authError(error) || inputError(error) || Response.json({ error: "Could not save patient. Please try again." }, { status: 500 }); }
}
