import { authError, requireSession } from "@/lib/auth";
import { searchPatients } from "@/lib/patient-repository";
import { inputError, searchParams } from "@/lib/request-validation";
export const runtime = "nodejs";
export async function GET(request: Request) {
  try {
    await requireSession();
    const { query, page } = searchParams(request);
    return Response.json(await searchPatients(query, page));
  } catch (error) { return authError(error) || inputError(error) || Response.json({ error: "Could not load patients. Please try again." }, { status: 500 }); }
}
