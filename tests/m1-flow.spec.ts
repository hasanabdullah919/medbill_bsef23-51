import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
const draft = (suffix: string) => ({ source: "manual", patientFirstName: `M1${suffix}`, patientLastName: "Synthetic", dateOfBirth: "1991-06-14", gender: "Female", address: "42 Demo Street", insuranceProvider: "Synthetic Plan", memberId: `DEMO-${suffix}`, groupNumber: "GRP-1", providerName: "Demo Provider", providerNpi: "1487654321", serviceDate: "2026-12-01", diagnosisCode: "M54.50", procedureCode: "99213", placeOfService: "11", chargeAmount: "125.00", clinicalNote: "Synthetic M1 acceptance fixture" });
async function login(request: APIRequestContext) {
  const response = await request.post("/api/auth/login", { data: { role: "biller", email: "biller@medbill.demo", password: "D1Demo2026!" } }); expect(response.ok()).toBeTruthy();
}
async function directory(page: Page, query: string) {
  await page.getByRole("button", { name: "Patients", exact: true }).click();
  await expect(page.getByText("Loading patients…")).toBeHidden();
  await page.getByLabel("Search patients", { exact: true }).fill(query);
  await page.getByRole("button", { name: "Search patients", exact: true }).click();
  await expect(page.getByText("Loading patients…")).toBeHidden();
}

test("reuses patient/policy, corrects directory, preserves claim snapshots and searches history", async ({ page, request }) => {
  await login(request);
  const input = draft(Date.now().toString());
  const initial = await request.post("/api/claims", { data: input }); expect(initial.status()).toBe(201);
  const first = (await initial.json()).claim;
  const found = await request.get(`/api/patients?q=${input.memberId}`); const patient = (await found.json()).patients[0];
  await page.context().addCookies((await request.storageState()).cookies);
  await page.goto("/"); await directory(page, input.memberId);
  await page.getByRole("button", { name: new RegExp(`${input.patientFirstName} Synthetic`) }).click();
  await page.getByRole("button", { name: "Use patient for claim" }).click();
  await expect(page.getByLabel("Member ID")).toHaveValue(input.memberId);
  await page.getByRole("button", { name: "Continue to claim" }).click();
  await page.getByLabel("Service date").fill("2026-12-02"); await page.getByLabel("Billing provider").fill(input.providerName);
  await page.getByLabel("ICD-10 diagnosis").fill(input.diagnosisCode); await page.getByLabel("CPT / HCPCS procedure").fill(input.procedureCode); await page.getByLabel("Charge amount").fill("150");
  await page.getByRole("button", { name: "Review claim" }).click(); await page.getByRole("button", { name: "Validate and save draft" }).click();
  await expect(page.getByText(/is stored in PostgreSQL/)).toBeVisible();
  const after = await request.get(`/api/patients?q=${input.memberId}`); const reused = (await after.json()).patients;
  expect(reused).toHaveLength(1); expect(reused[0].id).toBe(patient.id); expect(reused[0].insurances).toHaveLength(1);
  const linkedClaims = (await (await request.get(`/api/claims?q=${input.patientFirstName}`)).json()).claims;
  expect(linkedClaims).toHaveLength(2); expect(linkedClaims.every((c: {patientId: string; insuranceId: string}) => c.patientId === patient.id && c.insuranceId === patient.insurances[0].id)).toBeTruthy();
  await directory(page, input.memberId); await page.getByRole("button", { name: new RegExp(`${input.patientFirstName} Synthetic`) }).click();
  await page.getByRole("button", { name: "Edit patient details" }).click();
  await page.getByLabel("Last name").fill("Corrected"); await page.getByLabel("Member ID").fill(`${input.memberId}-2`);
  await page.getByRole("button", { name: "Save patient details" }).click(); await expect(page.getByText(/Patient and policy updated/)).toBeVisible();
  const stale = await request.patch(`/api/patients/${patient.id}`, { data: { ...input, insuranceId: patient.insurances[0].id, updatedAt: patient.updatedAt, policyUpdatedAt: patient.insurances[0].updatedAt } }); expect(stale.status()).toBe(409);
  const saved = (await (await request.get(`/api/claims?q=${first.claimNumber}`)).json()).claims[0]; expect(saved.patientLastName).toBe("Synthetic"); expect(saved.memberId).toBe(input.memberId);
  await page.getByRole("button", { name: "Claims", exact: true }).click(); await expect(page.getByText("Loading claims…")).toBeHidden();
  await page.getByLabel("Search claims", { exact: true }).fill(first.claimNumber); await page.getByRole("button", { name: "Search claims", exact: true }).click();
  await page.getByRole("button", { name: `Open claim ${first.claimNumber}`, exact: true }).click();
  await expect(page.getByLabel("CMS-1500-style claim preview")).toContainText("Synthetic"); await expect(page.getByLabel("CMS-1500-style claim preview")).toContainText(input.memberId);
  await directory(page, `${input.memberId}-2`); await page.getByRole("button", { name: new RegExp(`${input.patientFirstName} Corrected`) }).click(); await page.getByRole("button", { name: "Use patient for claim" }).click(); await expect(page.getByLabel("Last name")).toHaveValue("Corrected");
});

test("protects APIs and rejects malformed, invalid and foreign-policy updates", async ({ request }) => {
  expect((await request.get("/api/patients")).status()).toBe(401);
  expect((await request.patch("/api/patients/invalid", { data: {} })).status()).toBe(401);
  await login(request);
  expect((await request.get("/api/claims?status=submitted")).status()).toBe(400);
  expect((await request.get("/api/patients?page=0")).status()).toBe(400);
  expect((await request.get(`/api/patients?q=${"a".repeat(101)}`)).status()).toBe(400);
  expect((await request.post("/api/claims", { data: {} })).status()).toBe(422);
  const input = draft(`${Date.now()}21`); const initial = await request.post("/api/claims", { data: input }); expect(initial.status()).toBe(201);
  const first = (await initial.json()).claim;
  const patient = (await (await request.get(`/api/patients?q=${input.memberId}`)).json()).patients[0];
  const edit = { ...input, insuranceId: patient.insurances[0].id, updatedAt: patient.updatedAt, policyUpdatedAt: patient.insurances[0].updatedAt };
  expect((await request.patch(`/api/patients/${patient.id}`, { data: { ...edit, dateOfBirth: "2026-02-30" } })).status()).toBe(422);
  expect((await request.patch(`/api/patients/${patient.id}`, { data: { ...edit, insuranceId: "00000000-0000-0000-0000-000000000001" } })).status()).toBe(422);
  expect((await request.post("/api/claims", { data: { ...input, patientId: first.patientId, insuranceId: "00000000-0000-0000-0000-000000000001" } })).status()).toBe(422);
});

test("filters server results, handles empty search, pagination and narrow screens", async ({ page, request }) => {
  await login(request);
  await page.context().addCookies((await request.storageState()).cookies);
  await page.goto("/"); await page.getByRole("button", { name: "Claims", exact: true }).click(); await expect(page.getByText("Loading claims…")).toBeHidden();
  await page.getByLabel("Search claims", { exact: true }).fill("no-such-M1-record-xyz"); await page.getByRole("button", { name: "Search claims", exact: true }).click(); await expect(page.getByText("No matching claims")).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click(); await page.getByLabel("Claim status").selectOption("needs_review"); await expect(page.getByText("No matching claims")).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 }); await directory(page, "no-such-M1-record-xyz"); await expect(page.getByText("No patients found")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
});

test("searches beyond the first page and returns stable patient and claim pages", async ({ request }) => {
  await login(request);
  const suffix = Date.now().toString();
  for (let index = 0; index < 21; index++) {
    const response = await request.post("/api/claims", { data: { ...draft(`${suffix}${index}`), patientLastName: `Paging${suffix}` } });
    expect(response.status()).toBe(201);
  }
  for (const endpoint of ["claims", "patients"]) {
    const first = await (await request.get(`/api/${endpoint}?q=Paging${suffix}&page=1`)).json();
    const second = await (await request.get(`/api/${endpoint}?q=Paging${suffix}&page=2`)).json();
    expect(first[endpoint]).toHaveLength(20); expect(first.hasMore).toBe(true);
    expect(second[endpoint]).toHaveLength(1); expect(second.hasMore).toBe(false);
    expect(first[endpoint].some((row: {id: string}) => row.id === second[endpoint][0].id)).toBe(false);
  }
});
