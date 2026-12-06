import { chromium, expect } from "@playwright/test";
import path from "node:path";
import fs from "node:fs/promises";
const url = process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000";
const output = path.resolve("docs/m1-evidence");
await fs.mkdir(output, { recursive: true });
const browser = await chromium.launch();
try {
 const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
 await page.goto(`${url}/login`); await page.getByLabel("Email").fill("biller@medbill.demo"); await page.getByLabel("Password").fill("D1Demo2026!"); await page.getByRole("button", { name: "Open workspace" }).click();
 await expect(page.getByRole("heading", { name: "Create a claim from a form or a PDF." })).toBeVisible();
 await page.addStyleTag({ content: "nextjs-portal { display:none !important; }" });
 await page.screenshot({ path: path.join(output, "01-workspace.png"), fullPage: true });
 await page.getByRole("button", { name: "Patients", exact: true }).click(); await expect(page.getByText("Loading patients…")).toBeHidden();
 await page.getByLabel("Search patients").fill("Amina Shah"); await page.getByRole("button", { name: "Search patients", exact: true }).click(); await expect(page.getByText("Loading patients…")).toBeHidden();
 await page.getByRole("button", { name: /Amina Shah Born/ }).first().click();
 await page.screenshot({ path: path.join(output, "02-patients.png"), fullPage: true });
 await page.getByRole("button", { name: "Edit patient details" }).click(); await page.screenshot({ path: path.join(output, "03-edit-patient.png"), fullPage: true });
 await page.getByRole("button", { name: "Cancel editing" }).click(); await page.getByRole("button", { name: "Use patient for claim" }).click();
 await expect(page.getByLabel("Member ID")).toHaveValue("BCX-771204"); await page.screenshot({ path: path.join(output, "04-reuse.png"), fullPage: true });
 await page.getByRole("button", { name: "Claims", exact: true }).click(); await expect(page.getByText("Loading claims…")).toBeHidden();
 await page.getByLabel("Search claims").fill("Amina Shah"); await page.getByRole("button", { name: "Search claims", exact: true }).click(); await expect(page.getByText("Loading claims…")).toBeHidden();
 await page.screenshot({ path: path.join(output, "05-claims.png"), fullPage: true });
 await page.getByRole("button", { name: /^Open claim/ }).first().click(); await page.screenshot({ path: path.join(output, "06-preview.png"), fullPage: true });
 console.log("Saved six M1 evidence screenshots using synthetic records.");
} finally { await browser.close(); }
