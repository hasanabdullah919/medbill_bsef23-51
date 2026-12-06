"use client";
import { useEffect, useState } from "react";
import type { ClaimRecord } from "@/types/claim";
export function ClaimHistory({ onOpen, onNew }: { onOpen: (claim: ClaimRecord) => void; onNew: () => void }) {
  const [query, setQuery] = useState(""), [status, setStatus] = useState("");
  const [search, setSearch] = useState({ query: "", status: "", page: 1, version: 0 });
  const [result, setResult] = useState<{ claims: ClaimRecord[]; hasMore: boolean }>({ claims: [], hasMore: false });
  const [busy, setBusy] = useState(true), [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setBusy(true); setError("");
      try {
        const response = await fetch(`/api/claims?q=${encodeURIComponent(search.query)}&status=${search.status}&page=${search.page}`, { signal: controller.signal });
        const payload = await response.json(); if (!response.ok) throw new Error(payload.error || "Could not load claims."); setResult(payload);
      } catch (reason) { if (!controller.signal.aborted) setError((reason as Error).message); } finally { if (!controller.signal.aborted) setBusy(false); }
    }
    void load(); return () => controller.abort();
  }, [search]);
  return <section className="d1-card"><div className="d1-title-actions"><div><span className="d1-eyebrow">CLAIM REGISTER</span><h1>Saved claims</h1><p className="d1-lead">Find a draft and open the details captured when saved.</p></div><button className="d1-primary" onClick={onNew}>New claim</button></div>
    <form className="m1-search" onSubmit={e => { e.preventDefault(); setSearch({ query, status, page: 1, version: search.version + 1 }); }}><label className="d1-field"><span>Search claims</span><input type="search" maxLength={100} placeholder="Claim number or patient name" value={query} onChange={e => setQuery(e.target.value)} /></label><label className="d1-field"><span>Claim status</span><select value={status} onChange={e => { setStatus(e.target.value); setSearch({ query, status: e.target.value, page: 1, version: search.version + 1 }); }}><option value="">All statuses</option><option value="validated">Validated</option><option value="needs_review">Needs review</option></select></label><button className="d1-primary" disabled={busy}>Search claims</button><button type="button" className="d1-text-button" onClick={() => { setQuery(""); setStatus(""); setSearch(c => ({ query: "", status: "", page: 1, version: c.version + 1 })); }}>Clear filters</button></form>
    {error && <div className="d1-alert error" role="alert">{error}<button className="d1-text-button" onClick={() => setSearch(c => ({ ...c, version: c.version + 1 }))}>Try again</button></div>}
    <div aria-busy={busy}>{busy ? <p className="d1-empty" role="status">Loading claims…</p> : error ? null : result.claims.length ? <><div className="m1-table-wrap"><table className="m1-table"><thead><tr><th>Claim</th><th>Patient</th><th>Source</th><th>Status</th><th><span className="m1-sr-only">Action</span></th></tr></thead><tbody>{result.claims.map(claim => <tr key={claim.id}><td><b>{claim.claimNumber}</b><small>{new Date(claim.createdAt).toLocaleDateString("en-GB")}</small></td><td>{claim.patientFirstName} {claim.patientLastName}</td><td>{claim.source === "pdf" ? "PDF" : "Manual"}</td><td><span className={`d1-chip ${claim.status === "validated" ? "success" : "warning"}`}>{claim.status === "validated" ? "Validated" : "Needs review"}</span></td><td><button className="d1-text-button" aria-label={`Open claim ${claim.claimNumber}`} onClick={() => onOpen(claim)}>Open →</button></td></tr>)}</tbody></table></div><div className="m1-pagination"><button className="d1-secondary" disabled={search.page === 1 || busy} onClick={() => setSearch(c => ({ ...c, page: c.page - 1 }))}>Previous</button><span>Page {search.page}</span><button className="d1-secondary" disabled={!result.hasMore || busy} onClick={() => setSearch(c => ({ ...c, page: c.page + 1 }))}>Next</button></div></> : <div className="d1-empty"><b>No matching claims</b><p>Clear the filters or try another patient name or claim number.</p></div>}</div>
  </section>;
}
