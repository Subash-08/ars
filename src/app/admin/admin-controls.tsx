"use client";

import Image from "next/image";
import { signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Download, LogOut, Pencil, Plus } from "lucide-react";
import type { AdminContentItem, AdminLead, ContentSection } from "./admin-types";
import styles from "./admin.module.css";

type Field = { key: string; label: string; type?: "text" | "area" | "number" | "check" | "optional" };
const fields: Record<ContentSection, Field[]> = {
  products: [
    { key: "name", label: "Vehicle name" }, { key: "slug", label: "URL slug" }, { key: "category", label: "Category" },
    { key: "price", label: "Listed price" }, { key: "range", label: "Listed range" }, { key: "speed", label: "Top speed" },
    { key: "payload", label: "Payload" }, { key: "battery", label: "Battery" }, { key: "motor", label: "Motor" },
    { key: "warranty", label: "Warranty" }, { key: "description", label: "Description", type: "area" },
    { key: "order", label: "Display order", type: "number" }, { key: "isPublished", label: "Published", type: "check" },
  ],
  offers: [
    { key: "title", label: "Title" }, { key: "badge", label: "Badge" }, { key: "discount", label: "Benefit" },
    { key: "validTill", label: "Validity" }, { key: "description", label: "Description", type: "area" },
    { key: "terms", label: "Terms", type: "area" }, { key: "order", label: "Display order", type: "number" },
    { key: "isActive", label: "Published", type: "check" },
  ],
  banners: [
    { key: "headline", label: "Headline" }, { key: "subheadline", label: "Supporting text", type: "area" },
    { key: "ctaText", label: "Button label" }, { key: "ctaLink", label: "Website path" },
    { key: "tag1", label: "Badge", type: "optional" }, { key: "tag2", label: "Secondary tag", type: "optional" },
    { key: "order", label: "Display order", type: "number" }, { key: "isActive", label: "Published", type: "check" },
  ],
  categories: [
    { key: "name", label: "Category name" }, { key: "slug", label: "URL slug" },
    { key: "description", label: "Description", type: "area" }, { key: "order", label: "Display order", type: "number" },
    { key: "isActive", label: "Active", type: "check" },
  ],
};
const titleKey = { products: "name", offers: "title", banners: "headline", categories: "name" };
const singular = { products: "vehicle", offers: "offer", banners: "banner", categories: "category" };
const statuses = { NEW: "New", CONTACTED: "Contacted", TEST_DRIVE_SCHEDULED: "Test ride scheduled", CONVERTED: "Converted", LOST: "Lost" };
const branches = ["Seelanaickenpatti", "Madathur"];

export function SignOut() {
  return <button type="button" className={styles.button} onClick={() => void signOut({ redirectTo: "/admin/login" })}><LogOut size={15} aria-hidden="true"/> Sign out</button>;
}

async function mutation(url: string, method: string, body?: object | FormData) {
  const multipart = body instanceof FormData;
  const response = await fetch(url, {
    method,
    ...(body && { body: multipart ? body : JSON.stringify(body) }),
    ...(!multipart && { headers: { "Content-Type": "application/json" } }),
  });
  if (response.status === 401) {
    window.location.assign("/admin/login?expired=1");
    throw new Error("Your session ended.");
  }
  if (!response.ok) {
    const result = await response.json().catch(() => null);
    throw new Error(result?.error || "Could not save the changes.");
  }
}

function Feedback({ message, error }: { message: string; error: string }) {
  return <>{message && <p role="status" className={styles.notice}>{message}</p>}{error && <p role="alert" className={styles.error}>{error}</p>}</>;
}

export function ContentTable({ section, items }: { section: ContentSection; items: AdminContentItem[] }) {
  const router = useRouter();
  const [editor, setEditor] = useState<AdminContentItem | "new" | null>(null);
  const [removal, setRemoval] = useState<AdminContentItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const entry = editor && editor !== "new" ? editor : null;
  const upload = section === "products" || section === "banners";
  const endpoint = `/api/admin/${section}`;
  const label = singular[section];

  function open(item: AdminContentItem | "new") {
    setEditor(item); setRemoval(null); setError(""); setMessage("");
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const data: Record<string, unknown> = entry ? { id: entry.id } : {};
    for (const spec of fields[section]) {
      const value = String(form.get(spec.key) ?? "");
      data[spec.key] = spec.type === "check" ? form.has(spec.key) : spec.type === "number" ? Number(value) : spec.type === "optional" ? value || null : value;
    }
    const image = form.get("image");
    let body: object | FormData = data;
    if (image && typeof image !== "string" && image.size) {
      const uploadForm = new FormData();
      uploadForm.set("data", JSON.stringify(data));
      uploadForm.set("image", image);
      body = uploadForm;
    }
    await apply(entry ? "PUT" : "POST", body);
  }

  async function apply(method: "PUT" | "POST" | "DELETE", body?: object) {
    if (busy) return;
    setBusy(true); setError(""); setMessage("");
    try {
      await mutation(endpoint + (method === "DELETE" && removal ? "?id=" + encodeURIComponent(removal.id) : ""), method, body);
      setEditor(null); setRemoval(null); setMessage(method === "DELETE" ? "Record deleted." : "Changes saved.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the changes.");
    } finally { setBusy(false); }
  }

  return <div className={styles.stack}>
    <section className={styles.surface}>
      <div className={styles.toolbar}><h2>{items.length} {items.length === 1 ? "record" : "records"}</h2><button className={styles.primary} type="button" onClick={() => open("new")} disabled={busy}><Plus size={16}/> Add {label}</button></div>
      <div className={styles.scrollTable}><table>
        <thead><tr><th scope="col">Name</th><th scope="col">Status</th><th scope="col">Order</th><th scope="col">Actions</th></tr></thead>
        <tbody>{items.map(item => <tr key={item.id}>
          <th scope="row">{String(item[titleKey[section]])}</th>
          <td><span className={styles.status} data-positive={Boolean(item.isPublished ?? item.isActive)}>{(item.isPublished ?? item.isActive) ? section === "categories" ? "Active" : "Published" : "Hidden"}</span></td>
          <td>{String(item.order)}</td>
          <td><div className={styles.actions}><button className={styles.button} type="button" onClick={() => open(item)} disabled={busy}><Pencil size={14}/> Edit</button><button className={styles.quiet} type="button" disabled={busy} onClick={() => { setRemoval(item); setEditor(null); setError(""); }}>Delete</button></div></td>
        </tr>)}</tbody>
      </table></div>
      {!items.length && <p className={styles.empty}>No {section} yet.</p>}
    </section>
    <Feedback message={message} error={error}/>
    {removal && <section className={styles.surface + " " + styles.formPanel} aria-label="Confirm deletion">
      <h2>Delete {String(removal[titleKey[section]])}?</h2>
      <div className={styles.actions}><button className={styles.danger} type="button" disabled={busy} onClick={() => void apply("DELETE")}>Delete {label}</button>
        <button className={styles.button} type="button" onClick={() => setRemoval(null)}>Cancel</button></div>
    </section>}
    {editor && <form key={entry?.id || "new"} className={styles.surface + " " + styles.formPanel} onSubmit={save}>
      <h2>{entry ? "Edit" : "Add"} {label}</h2>
      <div className={styles.formGrid}>
        {fields[section].map(spec => <label key={spec.key} className={spec.type === "area" ? styles.wideField : undefined}>
          {spec.type === "check" ? <span className={styles.checkbox}><input type="checkbox" name={spec.key} defaultChecked={Boolean(entry?.[spec.key])}/>{spec.label}</span> : <>{spec.label}
            {spec.type === "area"
              ? <textarea name={spec.key} rows={3} maxLength={4000} defaultValue={String(entry?.[spec.key] ?? "")}/>
              : <input name={spec.key} type={spec.type === "number" ? "number" : "text"} min={0} max={100000}
                  maxLength={spec.key === "ctaLink" ? 300 : 200} required={spec.type !== "optional"}
                  defaultValue={String(entry?.[spec.key] ?? (spec.type === "number" ? 0 : ""))}/>}</>}
        </label>)}
        {upload && <div className={styles.wideField + " " + styles.mediaField}>
          {typeof entry?.image === "string" && (entry.image.startsWith("/assets/") || entry.image.startsWith("https://res.cloudinary.com/")) &&
            <Image src={entry.image} alt="Current image" width={96} height={72}/>}
          <label>{entry ? "Replace image" : "Image"}<input name="image" type="file" accept="image/jpeg,image/png,image/webp" required={!entry || !entry.image}/><small>JPEG, PNG or WebP, up to 3 MB.</small></label>
        </div>}
      </div>
      <div className={styles.actions}><button type="submit" className={styles.primary} disabled={busy}>{busy ? "Saving…" : "Save changes"}</button><button type="button" className={styles.button} onClick={() => setEditor(null)}>Cancel</button></div>
    </form>}
  </div>;
}

function statusName(value: string) { return statuses[value as keyof typeof statuses] || value; }

function downloadLeads(leads: AdminLead[]) {
  const keys = ["id", "name", "phone", "email", "assignedBranch", "inquiryType", "status", "source", "message", "notes", "createdAt",
    "preferredDate", "preferredTime", "useCase", "cityArea", "preferredColor", "exchangeBrand", "utmSource", "utmMedium", "utmCampaign"] as const;
  const cell = (value: unknown) => {
    const text = String(value ?? "");
    return '"' + (/^\s*[=+@-]/.test(text) || /^[\t\r\n]/.test(text) ? "'" : "") + text.replaceAll('"', '""') + '"';
  };
  const csv = [keys.join(","), ...leads.map(row => keys.map(key => cell(row[key])).join(","))].join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url; link.download = "ars-enquiries.csv"; link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function LeadTable({ leads }: { leads: AdminLead[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [branch, setBranch] = useState("");
  const [selected, setSelected] = useState<AdminLead | null>(null);
  const [removing, setRemoving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const filtered = leads.filter(lead => (!status || lead.status === status) && (!branch || lead.assignedBranch === branch)
    && [lead.name, lead.phone, lead.email, lead.source, lead.inquiryType].join(" ").toLowerCase().includes(query.trim().toLowerCase()));

  async function update(method: "PATCH" | "DELETE", body?: object) {
    if (!selected || busy) return;
    setBusy(true); setError(""); setMessage("");
    try {
      await mutation(`/api/leads/${encodeURIComponent(selected.id)}`, method, body);
      setSelected(null); setRemoving(false); setMessage(method === "DELETE" ? "Enquiry deleted." : "Enquiry updated.");
      router.refresh();
    } catch (err) { setError(err instanceof Error ? err.message : "Could not update the enquiry."); }
    finally { setBusy(false); }
  }

  return <div className={styles.stack}>
    <div className={styles.metrics}><div>Total enquiries<strong>{leads.length}</strong></div><div>New enquiries<strong>{leads.filter(lead => lead.status === "NEW").length}</strong></div><div>Test rides scheduled<strong>{leads.filter(lead => lead.status === "TEST_DRIVE_SCHEDULED").length}</strong></div></div>
    <section className={styles.surface}>
      <div className={styles.toolbar}>
        <div className={styles.filters}>
          <input type="search" aria-label="Search enquiries" placeholder="Search name or phone" value={query} onChange={e => setQuery(e.target.value)}/>
          <select aria-label="Filter by status" value={status} onChange={e => setStatus(e.target.value)}><option value="">All statuses</option>{Object.entries(statuses).map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select>
          <select aria-label="Filter by branch" value={branch} onChange={e => setBranch(e.target.value)}><option value="">All branches</option>{branches.map(value => <option key={value}>{value}</option>)}</select>
        </div>
        <button type="button" className={styles.button} onClick={() => downloadLeads(filtered)} disabled={!filtered.length}><Download size={16}/> Export CSV</button>
      </div>
      <div className={styles.scrollTable}><table>
        <thead><tr><th scope="col">Customer</th><th scope="col">Enquiry</th><th scope="col">Showroom</th><th scope="col">Status</th><th scope="col">Received</th><th scope="col">Actions</th></tr></thead>
        <tbody>{filtered.map(lead => <tr key={lead.id}>
          <th scope="row">{lead.name}<small>{lead.phone}</small></th><td>{lead.inquiryType}<small>{lead.source}</small></td>
          <td>{lead.assignedBranch}</td><td><span className={styles.status} data-positive={lead.status === "NEW"}>{statusName(lead.status)}</span></td>
          <td>{new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" }).format(new Date(lead.createdAt))}</td>
          <td><button type="button" className={styles.button} onClick={() => { setSelected(lead); setRemoving(false); setError(""); setMessage(""); }}>View details</button></td>
        </tr>)}</tbody>
      </table></div>
      {!filtered.length && <p className={styles.empty}>No enquiries match your filters.</p>}
    </section>
    <Feedback message={message} error={error}/>
    {selected && <form key={selected.id} className={styles.surface + " " + styles.formPanel} onSubmit={event => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const changedStatus = form.get("status");
      void update("PATCH", {
        ...(changedStatus === selected.status ? {} : { status: changedStatus }),
        assignedBranch: form.get("assignedBranch"), notes: form.get("notes"),
      });
    }}>
      <h2>{selected.name}</h2>
      <div className={styles.actions}><a className={styles.backLink} href={"tel:" + selected.phone}>{selected.phone}</a>{selected.email && <a className={styles.backLink} href={"mailto:" + selected.email}>{selected.email}</a>}</div>
      <dl className={styles.leadFacts}>
        {Object.entries({ Enquiry: selected.inquiryType, Source: selected.source, Message: selected.message, Area: selected.cityArea,
          "Use case": selected.useCase, Colour: selected.preferredColor, Exchange: selected.exchangeBrand, Date: selected.preferredDate,
          Time: selected.preferredTime, Campaign: selected.utmCampaign, Medium: selected.utmMedium, Attribution: selected.utmSource,
        }).filter(([, value]) => value).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
      <div className={styles.formGrid}>
        <label>Status<select name="status" defaultValue={selected.status}>{!(selected.status in statuses) && <option value={selected.status}>{selected.status}</option>}{Object.entries(statuses).map(([id, value]) => <option key={id} value={id}>{value}</option>)}</select></label>
        <label>Showroom<select name="assignedBranch" defaultValue={selected.assignedBranch}>{branches.map(value => <option key={value}>{value}</option>)}</select></label>
        <label className={styles.wideField}>Follow-up notes<textarea name="notes" rows={4} maxLength={4000} defaultValue={selected.notes || ""}/></label>
      </div>
      <div className={styles.actions}><button type="submit" className={styles.primary} disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
        <button type="button" className={styles.button} onClick={() => setSelected(null)}>Close</button>
        <button type="button" className={styles.quiet} onClick={() => setRemoving(true)}>Delete enquiry</button></div>
      {removing && <div className={styles.error}><p>Delete this enquiry?</p><div className={styles.actions}><button type="button" className={styles.danger} disabled={busy} onClick={() => void update("DELETE")}>Delete enquiry</button><button type="button" className={styles.button} onClick={() => setRemoving(false)}>Cancel</button></div></div>}
    </form>}
  </div>;
}
