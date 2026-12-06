import assert from "node:assert/strict";
import fs from "node:fs/promises";
import pg from "pg";
const connection = process.env.M1_TEST_DATABASE_URL;
if (!connection || !["127.0.0.1", "localhost", "[::1]"].includes(new URL(connection).hostname)) throw new Error("Use an isolated loopback database through M1_TEST_DATABASE_URL.");
const client = new pg.Client({ connectionString: connection });
await client.connect();
try {
 await client.query("BEGIN");
 const row = (await client.query('SELECT c.id, c."patientId", p."lastName", i."memberId" FROM "Claim" c JOIN "Patient" p ON p.id=c."patientId" JOIN "Insurance" i ON i.id=c."insuranceId" LIMIT 1')).rows[0];
 assert.ok(row, "Seed a synthetic claim before verifying backfill");
 await client.query('UPDATE "Claim" SET "patientSnapshot" = NULL WHERE id=$1', [row.id]);
 const migration = await fs.readFile("prisma/migrations/202612060001_m1_patient_snapshots/migration.sql", "utf8");
 await client.query(migration.slice(migration.indexOf('UPDATE "Claim"')));
 await client.query('UPDATE "Patient" SET "lastName"=$1 WHERE id=$2', ["MigrationCorrection", row.patientId]);
 const snapshot = (await client.query('SELECT "patientSnapshot" FROM "Claim" WHERE id=$1', [row.id])).rows[0].patientSnapshot;
 assert.equal(snapshot.patientLastName, row.lastName); assert.equal(snapshot.memberId, row.memberId);
 console.log("PASS: migration backfills legacy claim details and directory corrections preserve the snapshot. Transaction rolled back.");
} finally { await client.query("ROLLBACK"); await client.end(); }
