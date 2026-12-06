export type PatientDetails = {
  patientFirstName: string; patientLastName: string; dateOfBirth: string;
  gender: string; address: string; insuranceProvider: string; memberId: string; groupNumber: string;
};
export type PatientRecord = {
  id: string; firstName: string; lastName: string; dateOfBirth: string;
  gender: string; address: string; updatedAt: string;
  insurances: { id: string; providerName: string; memberId: string; groupNumber: string; updatedAt: string }[];
};
