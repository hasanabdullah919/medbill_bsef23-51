import { InputError, inputError, isUuid, readObject, searchParams } from "@/lib/request-validation";
import { authError, requireSession } from "@/lib/auth";
import { createValidatedClaim, searchClaims } from "@/lib/claim-repository";
import { validateClaim } from "@/lib/claim-validation";
import type { ClaimFormData } from "@/types/claim";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";


export async function GET(request: Request) {
  try {
    await requireSession();
    const { query, page } = searchParams(request);
    const status = new URL(request.url).searchParams.get("status") || "";
    if (status && !["validated", "needs_review"].includes(status)) throw new InputError("Choose a supported claim status.");
    return Response.json(await searchClaims(query, status, page));
  } catch (error) {
    return authError(error) || inputError(error) || Response.json({ error: "Could not load claims. Please try again." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireSession();
    const raw = await readObject(request);
    const fields = ["patientFirstName", "patientLastName", "dateOfBirth", "gender", "address", "insuranceProvider", "memberId", "groupNumber", "providerName", "providerNpi", "serviceDate", "diagnosisCode", "procedureCode", "placeOfService", "chargeAmount", "clinicalNote"];
    if (fields.some(key => typeof raw[key] !== "string" || (raw[key] as string).length > 5000)) throw new InputError("Enter valid claim fields.", 422);
    if ((raw.patientId && !isUuid(raw.patientId)) || (raw.insuranceId && !isUuid(raw.insuranceId)) || Boolean(raw.patientId) !== Boolean(raw.insuranceId)) throw new InputError("Select a valid patient and policy.", 422);
    const body = raw as ClaimFormData;
    if (!body || !["manual", "pdf"].includes(body.source)) return Response.json({ error: "Choose a valid claim source" }, { status: 400 });
    const validation = validateClaim(body);
    if (validation.errors.length) {
      return Response.json({ error: "Fix the required claim fields before saving", checks: validation.checks }, { status: 422 });
    }
    const claim = await createValidatedClaim(body, user.email);
    return Response.json({ claim }, { status: 201 });
  } catch (error) {
    return authError(error) || inputError(error) || Response.json({ error: "Could not save claim. Please try again." }, { status: 500 });
  }
}
