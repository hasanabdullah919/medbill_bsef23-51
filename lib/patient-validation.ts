import { InputError } from "@/lib/request-validation";
import type { PatientDetails } from "@/types/patient";
const keys = ["patientFirstName", "patientLastName", "dateOfBirth", "gender", "address", "insuranceProvider", "memberId", "groupNumber"] as const;
export function patientDetails(body: Record<string, unknown>): PatientDetails {
  const result = {} as PatientDetails;
  for (const key of keys) {
    if (typeof body[key] !== "string" || body[key].length > (key === "address" ? 500 : 120)) throw new InputError(`Enter a valid ${key}.`, 422);
    result[key] = body[key].trim();
  }
  if (!result.patientFirstName || !result.patientLastName || !result.insuranceProvider || !/^[a-z0-9-]*\d[a-z0-9-]*$/i.test(result.memberId)) throw new InputError("First name, last name, insurance provider and a valid member ID are required.", 422);
  const dob = new Date(`${result.dateOfBirth}T00:00:00.000Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(result.dateOfBirth) || !Number.isFinite(dob.getTime()) || dob.toISOString().slice(0, 10) !== result.dateOfBirth || dob > new Date()) throw new InputError("Enter a valid date of birth that is not in the future.", 422);
  return result;
}
