"use client";
import { useEffect, useState } from "react";
import type { PatientDetails, PatientRecord } from "@/types/patient";
const labels: Record<keyof PatientDetails, string> = { patientFirstName: "First name", patientLastName: "Last name", dateOfBirth: "Date of birth", gender: "Gender", address: "Address", insuranceProvider: "Insurance provider", memberId: "Member ID", groupNumber: "Group number" };
export function PatientWorkspace({ onSelect, onCancel }: { onSelect: (patient: PatientRecord, policyId: string) => void; onCancel?: () => void }) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState({ query: "", page: 1, version: 0 });
  const [result, setResult] = useState<{ patients: PatientRecord[]; hasMore: boolean }>({ patients: [], hasMore: false });
  const [busy, setBusy] = useState(true), [error, setError] = useState(""), [notice, setNotice] = useState("");
  const [selected, setSelected] = useState<PatientRecord | null>(null), [policyId, setPolicyId] = useState("");
  const [editing, setEditing] = useState(false), [saving, setSaving] = useState(false);
  const [form, setForm] = useState<PatientDetails | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setBusy(true); setError("");
      try {
        const response = await fetch(`/api/patients?q=${encodeURIComponent(search.query)}&page=${search.page}`, { signal: controller.signal });
        const payload = await response.json(); if (!response.ok) throw new Error(payload.error || "Could not load patients."); setResult(payload);
      } catch (reason) { if (!controller.signal.aborted) setError((reason as Error).message); }
      finally { if (!controller.signal.aborted) setBusy(false); }
    }
    void load(); return () => controller.abort();
  }, [search]);
  function select(patient: PatientRecord, id = patient.insurances[0]?.id || "") {
    setSelected(patient); setPolicyId(id); setEditing(false); setError("");
    const policy = patient.insurances.find(i => i.id === id);
    setForm({ patientFirstName: patient.firstName, patientLastName: patient.lastName, dateOfBirth: patient.dateOfBirth, gender: patient.gender, address: patient.address, insuranceProvider: policy?.providerName || "", memberId: policy?.memberId || "", groupNumber: policy?.groupNumber || "" });
  }
  async function save(event: React.FormEvent) {
    event.preventDefault(); if (!selected || !form) return; setSaving(true); setError("");
    try {
      const response = await fetch(`/api/patients/${selected.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, insuranceId: policyId, updatedAt: selected.updatedAt, policyUpdatedAt: selected.insurances.find(i => i.id === policyId)?.updatedAt }) });
      const payload = await response.json(); if (!response.ok) throw new Error(payload.error || "Could not save patient.");
      select(payload.patient, policyId); setNotice("Patient and policy updated. Previously saved claims keep their original details."); setSearch(c => ({ ...c, version: c.version + 1 }));
    } catch (reason) { setError((reason as Error).message); } finally { setSaving(false); }
  }
  return <section className="d1-card" aria-label="Patient directory">
    <div className="d1-title-actions"><div><span className="d1-eyebrow">PATIENT DIRECTORY</span><h1>{onCancel ? "Find an existing patient" : "Patients"}</h1><p className="d1-lead">Find a patient, check their policy, and prepare their next claim.</p></div>{onCancel && <button className="d1-secondary" onClick={onCancel}>Back to new patient</button>}</div>
    <form className="m1-search" onSubmit={e => { e.preventDefault(); setSearch({ query, page: 1, version: search.version + 1 }); setSelected(null); setNotice(""); }}><label className="d1-field"><span>Search patients</span><input type="search" maxLength={100} placeholder="Name or member ID" value={query} onChange={e => setQuery(e.target.value)} /></label><button className="d1-primary" disabled={busy}>Search patients</button></form>
    {error && <div className="d1-alert error" role="alert">{error}<button className="d1-text-button" onClick={() => setSearch(c => ({ ...c, version: c.version + 1 }))}>Try again</button></div>}{notice && <p className="m1-notice" role="status">{notice}</p>}
    <div className="m1-directory-layout"><div aria-busy={busy}>{busy ? <p role="status" className="d1-empty">Loading patients…</p> : error ? null : result.patients.length ? <><div className="m1-patient-list">{result.patients.map(patient => <button key={patient.id} aria-pressed={selected?.id === patient.id} disabled={saving} onClick={() => { select(patient); setNotice(""); }}><span className="m1-avatar" aria-hidden="true">{patient.firstName[0]}{patient.lastName[0]}</span><span><b>{patient.firstName} {patient.lastName}</b><small>Born {patient.dateOfBirth || "not recorded"} · {patient.insurances.length} {patient.insurances.length === 1 ? "policy" : "policies"}</small></span><span aria-hidden="true">→</span></button>)}</div><div className="m1-pagination"><button className="d1-secondary" disabled={search.page === 1 || busy || saving} onClick={() => setSearch(c => ({ ...c, page: c.page - 1 }))}>Previous</button><span>Page {search.page}</span><button className="d1-secondary" disabled={!result.hasMore || busy || saving} onClick={() => setSearch(c => ({ ...c, page: c.page + 1 }))}>Next</button></div></> : <div className="d1-empty"><b>No patients found</b><p>{search.query ? "Try a different name or member ID." : "Patients appear after their first claim is saved."}</p></div>}</div>
    {selected && form ? <div className="m1-patient-detail"><span className="d1-eyebrow">PATIENT DETAILS</span><h2>{selected.firstName} {selected.lastName}</h2><label className="d1-field"><span>Insurance policy</span><select value={policyId} disabled={editing || saving} onChange={e => select(selected, e.target.value)}>{selected.insurances.map(i => <option key={i.id} value={i.id}>{i.providerName} · {i.memberId}</option>)}</select></label>
    {editing ? <form onSubmit={save}><div className="d1-form-grid">{(Object.keys(labels) as (keyof PatientDetails)[]).map(key => <label className={`d1-field ${key === "address" ? "full" : ""}`} key={key}><span>{labels[key]}</span><input type={key === "dateOfBirth" ? "date" : "text"} maxLength={key === "address" ? 500 : 120} value={form[key]} required={["patientFirstName", "patientLastName", "dateOfBirth", "insuranceProvider", "memberId"].includes(key)} onChange={e => setForm({ ...form, [key]: e.target.value })} /></label>)}</div><p className="m1-caption">Corrections apply to the directory. Saved claim previews retain the details captured when saved.</p><div className="d1-actions"><button type="button" className="d1-secondary" disabled={saving} onClick={() => select(selected, policyId)}>Cancel editing</button><button className="d1-primary" disabled={saving}>{saving ? "Saving…" : "Save patient details"}</button></div></form> : <><dl className="m1-details"><div><dt>Date of birth</dt><dd>{selected.dateOfBirth || "Not recorded"}</dd></div><div><dt>Address</dt><dd>{selected.address || "Not recorded"}</dd></div><div><dt>Group number</dt><dd>{form.groupNumber || "Not recorded"}</dd></div></dl><div className="d1-actions"><button className="d1-secondary" disabled={!policyId} onClick={() => setEditing(true)}>Edit patient details</button><button className="d1-primary" disabled={!policyId} onClick={() => onSelect(selected, policyId)}>Use patient for claim</button></div></>}
    </div> : <div className="m1-patient-detail m1-placeholder"><span aria-hidden="true">↖</span><h2>Select a patient</h2><p>Review their details and choose an insurance policy.</p></div>}</div>
  </section>;
}
