"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, FileText, Plus, Printer, Trash2 } from "lucide-react";
import { isPreviewPeriodClosed, recordPreviewInvoice, recordPreviewReceipt } from "./preview-invoices";
import Link from "next/link";
import { useDraftGuard } from "./use-draft-guard";
import { DocumentWorkspace } from "./document-workspace";
import { printDocument } from "./print-document";
import { getCustomerDirectory } from "./customer-directory";
import { useRecordRoute } from "./record-route";
import { RecordTable } from "./record-table";
import styles from "./erp.module.css";

const models = ["E-Luna X3 Pro", "E-Luna X5 Pro", "E-Luna X3 Plus"];
const statuses = ["Checked in", "Awaiting approval", "In progress", "Ready for handover", "Completed", "Cancelled"];
const intake = ["Tool kit", "Left mirror", "Right mirror", "Mat", "Electricals", "Charger"];
const inspections = ["Electricals", "Cleaning", "Suspension", "Battery", "Wheel freeness", "Tyre pressure", "Brakes", "Speedometer", "Steering / fork"];
const format = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
const money = (n: number) => format.format(n);
const decimal = (n: number) => Math.round(n * 100) / 100;
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
const join = (...s: string[]) => s.join(" · ");

type Item = { id: string; name: string; code: string; kind: string; qty: number; rate: number; tax: number; free: boolean };
type Job = {
  extra?: Record<string, string>;
  id: string; name: string; phone: string; address: string; email: string; model: string; reg: string; vin: string; source: string;
  sale: string; odometer: string; previous: string; date: string; time: string; expected: string; type: string; condition: string;
  technician: string; supervisor: string; complaint: string; advice: string; remarks: string; status: string; battery: string;
  motor: string; colour: string; key: string; start: string; end: string; voltage: string; discharged: string; capacity: string;
  received: string[]; passed: string[]; approved: boolean; handover: boolean; periodic: boolean; lines: Item[];
};
type Receipt = { id: string; date: string; method: string; amount: number; ref: string };
type Bill = { id: string; job: string; name: string; address: string; phone: string; reg: string; date: string; gstin: string;
  gst: boolean; split: string; discount: number; round: boolean; issued: boolean; lines: Item[]; receipts: Receipt[] };
type Part = { code: string; name: string; fits: string; quantity: number; price: number; minimum: number };
type Movement = { id: string; code: string; kind: string; qty: number; ref: string; date: string };
type Order = { id: string; supplier: string; code: string; ordered: number; received: number; cost: number; closed: boolean };

const labour: Item = { id: "labour-01", name: "Periodic service", code: "LAB-SVC", kind: "Labour", qty: 1, rate: 550, tax: 0, free: false };
const blank: Job = {
  id: "", name: "", phone: "", address: "", email: "", model: models[0], reg: "", vin: "", source: "ARS Motors", sale: "",
  odometer: "", previous: "", date: "", time: "", expected: "", type: "Periodic service", condition: "", technician: "", supervisor: "",
  complaint: "", advice: "", remarks: "", status: "Checked in", battery: "", motor: "", colour: "", key: "", start: "", end: "",
  voltage: "", discharged: "", capacity: "", received: [], passed: [], approved: false, handover: false, periodic: true, lines: [],
};
const seedJobs: Job[] = [
  { ...blank, id: "JC-1048", name: "Priya Raman", phone: "9000000148", reg: "TN 30 AB 1048", vin: "DEMO-X3P-1048", sale: "2026-11-12", date: "2027-01-12", time: "09:30", expected: "15:30", odometer: "3100", previous: "0", status: "In progress", technician: "Karthik", complaint: "Periodic service and front brake inspection", advice: "Inspect brake cable and movement.", lines: [labour], approved: true, received: ["Charger", "Tool kit"] },
  { ...blank, id: "JC-1047", name: "Mohan Kumar", phone: "9000000147", model: models[2], reg: "TN 30 AD 1047", source: "Outside purchase", date: "2027-01-11", odometer: "8200", status: "Awaiting approval", complaint: "Charger cuts out", type: "Repair", periodic: false, lines: [{ ...labour, name: "Electrical diagnosis", rate: 350 }] },
  { ...blank, id: "JC-1046", name: "Naveen R", phone: "9000000146", model: models[1], reg: "TN 30 AF 1046", vin: "DEMO-X5P-1046", sale: "2026-07-12", date: "2027-01-11", odometer: "6100", previous: "3040", status: "Completed", complaint: "Second periodic service", technician: "Vinoth", approved: true, handover: true, passed: inspections, lines: [labour, { ...labour, id: "part-01", name: "Brake cable", code: "BRK-CAB", kind: "Part", rate: 285 }] },
];
const seedParts: Part[] = [
  { code: "BRK-CAB", name: "Brake cable", fits: "All models", quantity: 7, price: 285, minimum: 3 },
  { code: "DR-CHN-X3", name: "Drive chain", fits: models[0], quantity: 2, price: 520, minimum: 3 },
  { code: "CHG-X5", name: "Charger assembly", fits: models[1], quantity: 0, price: 3450, minimum: 1 },
  { code: "TYR-16", name: "Rear tyre", fits: "All models", quantity: 12, price: 1290, minimum: 4 },
];
const seedOrders: Order[] = [
  { id: "PO-020", supplier: "Kinetic Green", code: "DR-CHN-X3", ordered: 10, received: 4, cost: 390, closed: false },
  { id: "PO-021", supplier: "Kinetic Green", code: "CHG-X5", ordered: 4, received: 0, cost: 2900, closed: false },
];

function fromJob(job: Job): Bill {
  return { id: "", job: job.id, name: job.name, address: job.address, phone: job.phone, reg: job.reg, date: job.date,
    gstin: "", gst: false, split: "CGST + SGST", discount: 0, round: true, issued: false, lines: job.lines, receipts: [] };
}
const seedBills: Bill[] = [{ ...fromJob(seedJobs[2]), id: "SB-0086", issued: true,
  receipts: [{ id: "R-086", method: "UPI", date: "2027-01-11", amount: 500, ref: "DEMO-500" }] }];

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className={styles.field}><span>{label}</span>{children}</label>;
}
function Button({ children, click, main = false }: { children: ReactNode; click?: () => void; main?: boolean }) {
  return <button className={main ? styles.primary : styles.button} type={click ? "button" : "submit"} onClick={click}>{children}</button>;
}
function Badge({ children }: { children: string }) {
  const tone = /expired|cancelled|out of stock|unpaid/i.test(children) ? "red" : /review|low|part paid|awaiting/i.test(children) ? "amber" : "green";
  return <span className={styles.badge} data-tone={tone}>{children}</span>;
}
function Table({ headings, children }: { headings: string[]; children: ReactNode }) {
  return <RecordTable headers={headings}>{children}</RecordTable>;
}
function Checks({ title, options, values, set }: { title: string; options: string[]; values: string[]; set: (v: string[]) => void }) {
  return <fieldset className={styles.card}><legend>{title}</legend><div className={styles.grid}>{options.map(label => (
    <label key={label}><input type="checkbox" checked={values.includes(label)} onChange={e => set(e.target.checked ? [...values, label] : values.filter(value => value !== label))} /> {label}</label>
  ))}</div></fieldset>;
}
function Lines({ items, set, parts, editable = true, tax = false }: { items: Item[]; set: (v: Item[]) => void; parts: Part[]; editable?: boolean; tax?: boolean }) {
  function update(id: string, fields: Partial<Item>) {
    set(items.map(line => line.id === id ? { ...line, ...fields } : line));
  }
  return <div className={styles.stack}>
    {items.map((line, i) => <fieldset className={styles.card} key={line.id}><legend>Item {i + 1}</legend>
      <div className={styles.grid}>
        <Field label="Type"><select value={line.kind} disabled={!editable} onChange={e => update(line.id, { kind: e.target.value })}><option>Labour</option><option>Part</option></select></Field>
        {line.kind === "Part" && editable && <Field label="Find in inventory"><select value={parts.some(part => part.code === line.code) ? line.code : ""} onChange={e => {
          const part = parts.find(item => item.code === e.target.value);
          if (part) update(line.id, { name: part.name, code: part.code, rate: part.price });
        }}><option value="">Choose a part</option>{parts.map(part => <option key={part.code} value={part.code}>{part.name} ({part.quantity} available)</option>)}</select></Field>}
        <Field label="Description"><input required disabled={!editable} value={line.name} onChange={e => update(line.id, { name: e.target.value })} /></Field>
        <Field label={tax ? "HSN / SAC" : "Item code"}><input disabled={!editable} value={line.code} onChange={e => update(line.id, { code: e.target.value })} /></Field>
        <Field label="Quantity"><input required min="1" type="number" disabled={!editable} value={line.qty || ""} onChange={e => update(line.id, { qty: Number(e.target.value) })} /></Field>
        <Field label="Rate (₹)"><input required min="0" step=".01" type="number" disabled={!editable || line.free} value={line.rate} onChange={e => update(line.id, { rate: Number(e.target.value) })} /></Field>
        {tax && <Field label="GST rate (%)"><input type="number" min="0" max="100" step=".01" disabled={!editable || line.free} value={line.tax} onChange={e => update(line.id, { tax: Number(e.target.value) })} /></Field>}
      </div><div className={styles.row}>
        <label><input type="checkbox" checked={line.free} disabled={!editable} onChange={e => update(line.id, { free: e.target.checked })} /> Warranty / no charge</label>
        {editable && <Button click={() => set(items.filter(item => item.id !== line.id))}><Trash2 size={15} /> Remove item</Button>}
      </div></fieldset>)}
    {editable && <div><Button click={() => set([...items, { ...labour, id: crypto.randomUUID(), name: "", code: "", rate: 0 }])}><Plus size={16} /> Add item</Button></div>}
  </div>;
}

function lineTotal(line: Item) { return line.free ? 0 : decimal(line.qty * line.rate); }
function totals(bill: Bill) {
  const subtotal = decimal(bill.lines.reduce((sum, line) => sum + lineTotal(line), 0));
  const taxable = Math.max(0, decimal(subtotal - bill.discount));
  const ratio = subtotal ? taxable / subtotal : 0;
  const tax = bill.gst ? decimal(bill.lines.reduce((sum, line) => sum + decimal(lineTotal(line) * ratio * line.tax / 100), 0)) : 0;
  const beforeRound = decimal(taxable + tax);
  const total = bill.round ? Math.round(beforeRound) : beforeRound;
  const received = decimal(bill.receipts.reduce((sum, receipt) => sum + receipt.amount, 0));
  return { subtotal, taxable, tax, total, rounding: decimal(total - beforeRound), received, due: decimal(Math.max(0, total - received)) };
}

function BillSheet({ bill }: { bill: Bill }) {
  const t = totals(bill);
  const rows: [string, number][] = [["Subtotal", t.subtotal]];
  if (bill.discount) rows.push(["Discount", -bill.discount]);
  if (bill.gst) {
    rows.push(["Taxable value", t.taxable]);
    const central = decimal(t.tax / 2);
    if (bill.split === "IGST") rows.push(["IGST", t.tax]);
    else rows.push(["CGST", central], ["SGST", decimal(t.tax - central)]);
  }
  if (t.rounding) rows.push(["Round off", t.rounding]);
  return <article data-paper className={styles.documentPaper}>
    <div className={styles.documentHeader} data-print-row><div><img src="/assets/logo/ars-motors.png" width={170} alt="ARS Motors" /><h3>ARS Motors</h3><p>Seelanaickenpatti, Salem</p></div>
      <div><h2>{bill.gst ? "Tax invoice" : "Service bill"}</h2><p>{bill.id || "Draft preview"} · {bill.date}</p></div></div>
    <hr /><div data-print-row><div><strong>Billed to</strong><p>{bill.name}</p><p>{bill.address}</p><p>{bill.phone}</p>{bill.gst && bill.gstin && <p>GSTIN {bill.gstin}</p>}</div>
      <div><strong>Vehicle</strong><p>{bill.reg || "Registration pending"}</p><p>Job card {bill.job}</p></div></div>
    <table data-print-table><thead><tr><th>Part / service</th>{bill.gst && <th>HSN / SAC</th>}<th>Qty</th><th>Rate</th>{bill.gst && <th>GST</th>}<th>Amount</th></tr></thead><tbody>
      {bill.lines.map(line => <tr key={line.id}><td>{line.name || "Item"}{line.free && " · No charge"}</td>{bill.gst && <td>{line.code || "—"}</td>}<td>{line.qty}</td><td>{money(line.free ? 0 : line.rate)}</td>{bill.gst && <td>{line.free ? "—" : line.tax + "%"}</td>}<td>{money(lineTotal(line))}</td></tr>)}
    </tbody></table>
    <dl className={styles.documentTotals} data-print-totals>{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{money(value)}</dd></div>)}
      <div data-total><dt>Total payable</dt><dd>{money(t.total)}</dd></div><div><dt>Received</dt><dd>{money(t.received)}</dd></div><div><dt>Balance due</dt><dd>{money(t.due)}</dd></div>
    </dl><footer className={styles.documentFooter}><div><strong>Terms and conditions</strong><p>Parts and work as agreed with the customer.</p><p>Please retain this invoice for your service records.</p></div><div><strong>For ARS MOTORS</strong><p className={styles.signatureLine}>Authorised signatory</p></div></footer>
  </article>;
}

function JobSheets({ job }: { job: Job }) {
  const extra = job.extra || {};
  const value = (x: number, y: number, width: number, text: string, height = 14) => <span data-job-value style={{ left: `${x / 612 * 100}%`, top: `${y / 1008 * 100}%`, width: `${width / 612 * 100}%`, maxHeight: `${height / 1008 * 100}%` }}>{text}</span>;
  const check = (x: number, y: number, yes: boolean) => value(x, y, 14, yes ? "✓" : "");
  const parts = job.lines.filter(line => line.kind === "Part");
  const labourLines = job.lines.filter(line => line.kind !== "Part");
  const partTotal = parts.reduce((sum, line) => sum + lineTotal(line), 0);
  const labourTotal = labourLines.reduce((sum, line) => sum + lineTotal(line), 0);
  const total = partTotal + labourTotal;
  return <div>
    <article data-paper data-job-template className={styles.jobTemplate}>
      <img src="/assets/workspace/job-card/page-1.webp" alt="Original job card intake and customer acknowledgement form"/>
      {value(215,62,160,"ARS Motors")}{value(215,75,160,"Seelanaickenpatti, Salem",28)}{value(215,91,160,extra.dealerPhone || "")}
      {value(459,61,115,job.id || "Draft")}{value(459,73,115,job.date)}{value(459,85,115,job.time)}{value(459,97,115,job.expected)}
      {value(98,144,130,job.name,24)}{value(98,169,130,job.address,38)}{value(98,208,130,extra.telephone || "")}{value(98,222,130,job.phone)}{value(98,235,130,job.email)}
      {value(309,145,130,job.model)}{value(301,160,137,job.colour)}{value(301,175,137,job.reg)}{value(301,190,137,job.vin)}{value(301,204,137,job.motor)}{value(309,218,130,job.sale)}{value(309,234,130,job.odometer)}
      {value(495,139,77,job.key)}{value(458,171,112,job.condition,20)}
      {check(559,149,job.received.includes("Tool kit"))}{check(515,190,job.received.includes("Left mirror"))}{check(559,190,job.received.includes("Right mirror"))}{check(559,205,job.received.includes("Mat"))}{check(559,220,job.received.includes("Electricals"))}{check(559,236,job.received.includes("Charger"))}
      {check(210,281,job.type === "Free service")}{check(301,281,job.type === "Paid service")}{value(337,281,42,extra.paidService || "")}{value(233,281,18,extra.freeService || "")}{value(305,280,26,extra.paidService || "")}
      {check(405,279,job.type === "Repair")}{check(479,279,job.type === "Repeat repair")}{check(559,279,job.type === "Accident repair")}
      {value(110,321,111,job.technician)}{value(310,321,54,job.start)}{value(487,321,54,job.end)}
      {value(73,369,163,job.complaint,100)}{value(248,369,181,job.advice,100)}{check(441,368,job.status === "Completed")}{value(465,369,109,money(total))}
      {value(110,597,80,money(labourTotal))}{value(313,597,90,money(partTotal))}{value(110,612,75,job.expected)}
      {value(116,652,167,"ARS Motors")}
      {value(57,767,177,job.reg)}{value(118,814,118,extra.dealerPhone || "")}{value(118,829,118,extra.dealerEmail || "")}{value(60,886,174,"Seelanaickenpatti, Salem",27)}
      {value(320,789,80,job.id || "Draft")}{value(445,789,118,job.date)}{value(448,810,115,money(total))}{value(320,832,80,job.date)}{value(445,832,118,extra.collectionDate || job.date)}{value(315,853,85,job.time)}{value(476,853,87,job.expected)}
      {value(170,939,38,extra.hoursFrom || "")}{value(220,939,38,extra.hoursTo || "")}{value(344,939,38,extra.lunchFrom || "")}{value(391,939,30,extra.lunchTo || "")}{value(472,939,86,extra.weeklyOff || "")}
    </article>
    <article data-paper data-job-template className={styles.jobTemplate}>
      <img src="/assets/workspace/job-card/page-2.webp" alt="Original parts, labour, inspection, battery and handover form"/>
      {parts.slice(0,16).map((line,index) => <span key={line.id}>{value(33,105+index*14,18,String(index+1))}{value(56,105+index*14,110,line.code)}{value(175,105+index*14,76,line.name)}{value(256,105+index*14,16,String(line.qty))}{value(277,105+index*14,43,line.free ? "FOC" : "")}{value(325,105+index*14,36,String(lineTotal(line)))}</span>)}
      {labourLines.slice(0,7).map((line,index) => <span key={line.id}>{value(373,105+index*14,110,line.name)}{value(490,105+index*14,85,String(lineTotal(line)))}</span>)}
      {value(275,329,83,money(partTotal))}{value(275,343,83,extra.partsTax || "")}{value(275,357,83,money(partTotal + Number(extra.partsTax || 0)))}
      {value(490,329,84,money(labourTotal))}{value(490,343,84,extra.labourTax || "")}{value(490,357,84,money(total + Number(extra.partsTax || 0) + Number(extra.labourTax || 0)))}
      {[[74,394,"Electricals"],[176,394,"Cleaning"],[262,394,"Suspension"],[362,394,"Battery"],[439,394,"Wheel freeness"],[74,416,"Tyre pressure"],[176,416,"Brakes"],[262,416,"Speedometer"],[364,416,"Steering / fork"]].map(([x,y,label]) => <span key={String(label)}>{check(Number(x),Number(y),job.passed.includes(String(label)))}</span>)}
      {value(75,454,495,job.remarks,37)}
      {Array.from({length:5},(_,index)=><span key={index}>{value(138+index*53,541,40,extra[`battery${index+1}Serial`] || "")}{value(138+index*53,562,40,extra[`battery${index+1}Full`] || "")}{value(138+index*53,583,40,extra[`battery${index+1}Discharged`] || "")}{value(138+index*53,606,40,extra[`battery${index+1}Ah`] || "")}</span>)}{value(138,628,40,extra.setVoltage || "")}{value(522,540,44,job.battery)}{value(522,560,44,job.voltage)}{value(522,583,44,job.discharged)}{value(522,607,44,job.capacity)}
      {value(170,645,85,extra.dischargeCurrent || "")}{value(422,645,144,extra.batterySetAh || "")}{value(107,733,95,job.handover ? job.date : "")}
    </article>
    <article data-paper data-job-template className={styles.jobTemplate}>
      <img src="/assets/workspace/job-card/page-3.webp" alt="Original vehicle pre-check diagram"/>
      {value(30,54,540,`${job.id || "Draft"} · ${job.model} · ${job.reg || job.vin}`)}
      {value(35,350,530,job.condition,120)}
    </article>
    {(parts.length > 16 || labourLines.length > 7 || job.complaint.length > 400 || job.advice.length > 400 || job.remarks.length > 300) && <article data-paper className={styles.documentPaper}><h2>Job card continuation · {job.id || "Draft"}</h2><h3>Customer voice</h3><p>{job.complaint}</p><h3>Supervisor advice</h3><p>{job.advice}</p><h3>Final remarks</h3><p>{job.remarks}</p><table><thead><tr><th>Item</th><th>Quantity</th><th>Amount</th></tr></thead><tbody>{job.lines.map(line=><tr key={line.id}><td>{line.name}</td><td>{line.qty}</td><td>{money(lineTotal(line))}</td></tr>)}</tbody></table></article>}
  </div>;
}

function Preview({ close, children }: { close: () => void; children: ReactNode }) {
  const contents = useRef<HTMLDivElement>(null);
  const [error, setError] = useState("");
  async function print() {
    try { await printDocument(contents.current); }
    catch (error) { setError(error instanceof Error ? error.message : "Could not open the print preview."); }
  }
  return <div className={styles.stack}><div className={styles.actions}><Button click={close}><ArrowLeft size={16} /> Back to edit</Button><Button main click={() => { void print(); }}><Printer size={16} /> Print / Save PDF</Button></div>
    {error && <p role="alert">{error}</p>}<div ref={contents}>{children}</div>
  </div>;
}

function JobEditor({ job, update, close, save, openBill, parts, history }: { job: Job; update: (value: Job) => void; close: () => void; save: (value: Job) => void; openBill: () => void; parts: Part[]; history: Job[] }) {
  const [tab, setTab] = useState("Intake");
  const [error, setError] = useState("");
  const change = (fields: Partial<Job>) => update({ ...job, ...fields });
  type TextKey = NonNullable<{ [K in keyof Job]: Job[K] extends string ? K : never }[keyof Job]>;
  function field(key: TextKey, label: string, type = "text", required = false) {
    return <Field key={key} label={label}><input required={required} type={type} min={type === "number" ? 0 : undefined} value={job[key]} onChange={e => change({ [key]: e.target.value })} /></Field>;
  }
  function validate() {
    if (!job.name.trim() || !job.date || !job.complaint.trim()) { setError("Enter the customer, date and complaint."); setTab("Intake"); return false; }
    if (job.phone && !/^\d{10}$/.test(job.phone.replace(/\s/g, ""))) { setError("Enter a 10-digit mobile number."); setTab("Intake"); return false; }
    if (job.odometer && job.previous && Number(job.odometer) < Number(job.previous)) { setError("Odometer reading is lower than the last recorded reading."); setTab("Intake"); return false; }
    if (job.lines.some(line => !line.name.trim() || line.qty < 1)) { setError("Enter a description and quantity for each estimate line."); setTab("Estimate"); return false; }
    if (job.status === "Completed" && !job.handover) { setError("Record customer handover before completing the job."); setTab("Final checks"); return false; }
    setError("");
    return true;
  }
  if (tab === "Print preview") return <Preview close={() => setTab("Intake")}><JobSheets job={job} /></Preview>;
  return <form className={styles.stack} onSubmit={event => { event.preventDefault(); if (validate()) save(job); }}>
    <div className={styles.row}><h2>{job.id || "New job card"}</h2><Button click={close}><ArrowLeft size={16} /> Job cards</Button></div>
    <div className={styles.actions} aria-label="Job card sections">{["Intake", "Estimate", "Final checks", "Print preview"].map(name => (
      <button type="button" key={name} aria-pressed={tab === name} className={tab === name ? styles.primary : styles.button} onClick={() => setTab(name)}>{name}</button>
    ))}</div>
    {tab === "Intake" && <>
      <section className={styles.card}><h3>Fill from an existing customer or vehicle</h3><Field label="Find by name, phone or registration"><input type="search" list="job-customer-matches" placeholder="Search existing records" onChange={event => {
        const value = event.target.value;
        const previous = history.find(item => `${item.name} / ${item.phone} / ${item.reg || item.vin}` === value);
        const customer = getCustomerDirectory().find(item => `${item.name} / ${item.phone} / ${item.vin}` === value);
        if (previous) change({ name: previous.name, phone: previous.phone, address: previous.address, email: previous.email, model: previous.model, reg: previous.reg, vin: previous.vin, sale: previous.sale, source: previous.source, colour: previous.colour, motor: previous.motor, battery: previous.battery, previous: previous.odometer });
        else if (customer) change({ ...customer, model: customer.model || job.model });
      }}/><datalist id="job-customer-matches">{history.map(item => <option key={item.id} value={`${item.name} / ${item.phone} / ${item.reg || item.vin}`}/>)}{getCustomerDirectory().map(item => <option key={item.phone + item.vin} value={`${item.name} / ${item.phone} / ${item.vin}`}/>)}</datalist></Field><p>Choosing a match fills customer and vehicle details. Review them and enter this visit's mileage and complaint.</p></section>
      <section className={styles.card}><h3>Customer and vehicle</h3><div className={styles.grid}>
        {field("name", "Customer name *", "text", true)}{field("phone", "Phone", "tel")}{field("address", "Address")}{field("email", "Email", "email")}
        <Field label="Purchase source"><select value={job.source} onChange={e => change({ source: e.target.value })}><option>ARS Motors</option><option>Outside purchase</option><option>Unknown</option></select></Field>
        <Field label="Model"><select value={job.model} onChange={e => change({ model: e.target.value })}>{[...models, "Other / unknown"].map(model => <option key={model}>{model}</option>)}</select></Field>
        {field("reg", "Registration")}{field("vin", "Chassis / VIN")}{field("sale", "Sale date", "date")}{field("odometer", "Current odometer (km)", "number")}
      </div><details><summary>More vehicle details</summary><div className={styles.grid}>{field("previous", "Last recorded km", "number")}{field("colour", "Colour")}{field("motor", "Motor serial")}{field("key", "Key number")}</div></details></section>
      <section className={styles.card}><h3>Check-in</h3><div className={styles.grid}>
        {field("date", "Date *", "date", true)}{field("time", "Time in", "time")}{field("expected", "Expected collection", "time")}
        <Field label="Service type"><select value={job.type} onChange={e => change({ type: e.target.value })}>{["Periodic service", "Free service", "Paid service", "Repair", "Repeat repair", "Warranty repair", "Accident repair", "Other"].map(type => <option key={type}>{type}</option>)}</select></Field>
        {field("technician", "Technician")}{field("supervisor", "Supervisor")}
        <Field label="Status"><select value={job.status} onChange={e => change({ status: e.target.value })}>{statuses.map(status => <option key={status}>{status}</option>)}</select></Field>
        <Field label="Customer complaint *"><textarea required value={job.complaint} onChange={e => change({ complaint: e.target.value })} /></Field>
        <Field label="Damage or missing items"><textarea value={job.condition} onChange={e => change({ condition: e.target.value })} /></Field>
      </div></section>
      <details className={styles.card}><summary>Additional printed details</summary><div className={styles.grid}>{[["telephone","Telephone"],["dealerPhone","Showroom contact number"],["dealerEmail","Showroom email"],["collectionDate","Expected collection date"],["freeService","Free service number"],["paidService","Paid service number"],["partsTax","Parts GST amount"],["labourTax","Labour GST amount"],["dischargeCurrent","Discharge current"],["batterySetAh","Recorded battery set Ah"],["hoursFrom","Working hours from"],["hoursTo","Working hours to"],["lunchFrom","Lunch from"],["lunchTo","Lunch to"],["weeklyOff","Weekly off"]].map(([key,label])=><Field key={key} label={label}><input value={job.extra?.[key] || ""} onChange={event=>change({extra:{...job.extra,[key]:event.target.value}})}/></Field>)}</div></details>
      <Checks title="Items present at check-in" options={intake} values={job.received} set={received => change({ received })} />
    </>}
    {tab === "Estimate" && <>
      <section className={styles.card}><h3>Service estimate</h3><div className={styles.grid}>
        <Field label="Supervisor advice"><textarea value={job.advice} onChange={e => change({ advice: e.target.value })} /></Field>
        <label><input type="checkbox" checked={job.approved} onChange={e => change({ approved: e.target.checked })} /> Customer approved the estimate</label>
      </div><p>Estimated total <strong>{money(job.lines.reduce((sum, line) => sum + lineTotal(line), 0))}</strong></p></section>
      <Lines items={job.lines} set={lines => change({ lines, approved: false })} parts={parts} />
    </>}
    {tab === "Final checks" && <>
      <Checks title="Final inspection" options={inspections} values={job.passed} set={passed => change({ passed })} />
      <details className={styles.card}><summary>Lead-acid battery readings, if applicable</summary><div className={styles.grid}>{Array.from({length:5},(_,index)=><fieldset className={styles.card} key={index}><legend>Battery {index+1}</legend>{[["Serial","Serial number"],["Full","Full charge voltage"],["Discharged","Discharged voltage"],["Ah","Capacity (Ah)"]].map(([suffix,label])=><Field label={label} key={suffix}><input value={job.extra?.[`battery${index+1}${suffix}`] || ""} onChange={event=>change({extra:{...job.extra,[`battery${index+1}${suffix}`]:event.target.value}})}/></Field>)}</fieldset>)}</div></details>
      <section className={styles.card}><div className={styles.grid}>{field("start", "Work started", "time")}{field("end", "Work finished", "time")}
        <Field label="Final remarks"><textarea value={job.remarks} onChange={e => change({ remarks: e.target.value })} /></Field>
        <div><label><input type="checkbox" checked={job.handover} onChange={e => change({ handover: e.target.checked })} /> Customer handover recorded</label><br />
          <label><input type="checkbox" checked={job.periodic} onChange={e => change({ periodic: e.target.checked })} /> Count toward next service reminder</label></div>
      </div><details><summary>Battery readings</summary><div className={styles.grid}>{field("battery", "Battery serial")}{field("voltage", "Charged voltage (V)")}{field("discharged", "Discharged voltage (V)")}{field("capacity", "Capacity (Ah)")}</div></details></section>
    </>}
    {error && <p className={styles.notice} role="alert">{error}</p>}
    <div className={styles.actions}><Button main>Save job card</Button><Button click={close}>Close</Button>
      {job.id && ["Ready for handover", "Completed"].includes(job.status) && <Button click={() => { if (validate()) openBill(); }}><FileText size={16} /> Open service bill</Button>}
    </div>
  </form>;
}

function BillEditor({ bill, update, save, close, parts, jobHref, savedBills, chooseBill }: { bill: Bill; update: (value: Bill) => void; save: (value: Bill) => void; close: () => void; parts: Part[]; jobHref: string; savedBills: Bill[]; chooseBill: (bill: Bill) => void }) {
  const [preview, setPreview] = useState(false);
  const [receipt, setReceipt] = useState(false);
  const [message, setMessage] = useState("");
  const draft = useDraftGuard(bill, bill.id);
  const t = totals(bill);
  const currentDate = today();
  const edit = (fields: Partial<Bill>) => update({ ...bill, ...fields });
  if (preview) return <Preview close={() => setPreview(false)}><BillSheet bill={bill} /></Preview>;
  function issue() {
    if (!bill.name.trim() || !bill.date || !bill.lines.length || bill.lines.some(line => !line.name.trim() || line.qty < 1 || line.rate < 0 || line.tax < 0 || line.tax > 100) || bill.discount < 0 || bill.discount > t.subtotal) {
      setMessage("Enter the customer, date, and valid rates and quantities before issuing.");
      return;
    }
    if (bill.gst && bill.gstin && !/^[0-9A-Z]{15}$/.test(bill.gstin)) { setMessage("Enter a 15-character customer GSTIN or leave it blank."); return; }
    if (isPreviewPeriodClosed(bill.date)) { setMessage("That accounting period is closed. Choose a later date."); return; }
    save({ ...bill, issued: true }); draft.markSaved({ ...bill, issued: true });
    setMessage("Sample bill issued.");
  }
  function pay(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const amount = Number(data.get("amount"));
    const ref = String(data.get("ref")).trim();
    const date = String(data.get("date"));
    if (!date || date < bill.date || isPreviewPeriodClosed(date)) { setMessage("Choose a payment date on or after the bill date in an open accounting period."); return; }
    if (amount <= 0 || amount > t.due) { setMessage("Enter a positive payment up to the balance due."); return; }
    if (ref && bill.receipts.some(item => item.ref === ref)) { setMessage("That payment reference is already on this bill."); return; }
    save({ ...bill, receipts: [...bill.receipts, { id: crypto.randomUUID(), amount, ref, date, method: String(data.get("method")) }] });
    setReceipt(false);
    setMessage("Payment recorded.");
  }
  return <div className={styles.stack}>
    <div className={styles.row}><h2>{bill.id || "New service bill"}</h2><Button click={() => { if (draft.canLeave()) close(); }}><ArrowLeft size={16} /> Service bills</Button></div>
    <Field label="Open saved service bill"><select value={bill.id} onChange={event => { const next = savedBills.find(item => item.id === event.target.value); if (next && draft.canLeave()) chooseBill(next); }}>{savedBills.map(item => <option key={item.id} value={item.id}>{item.id} · {item.name} · {item.issued ? "Issued" : "Draft"}</option>)}</select></Field>
    <p className={styles.documentStatus}><Badge>{bill.issued ? "Issued" : "Draft"}</Badge><Link className={styles.button} href={jobHref}>Job card {bill.job}</Link><span>Total {money(t.total)} · Balance {money(t.due)}</span></p>
    {message && <p className={styles.notice} role="status">{message}</p>}
    <DocumentWorkspace>
      <form className={styles.stack} onSubmit={e => { e.preventDefault(); save(bill); draft.markSaved(); setMessage("Draft saved."); }}>
        <section className={styles.card}><h3>Customer and invoice</h3><div className={styles.grid}>
          <Field label="Bill type"><select value={bill.gst ? "GST" : "Simple"} disabled={bill.issued} onChange={e => edit({ gst: e.target.value === "GST" })}><option value="Simple">Simple service bill</option><option value="GST">GST tax invoice</option></select></Field>
          <Field label="Invoice date"><input required type="date" value={bill.date} disabled={bill.issued} onChange={e => edit({ date: e.target.value })} /></Field>
          <Field label="Customer"><input required value={bill.name} disabled={bill.issued} onChange={e => edit({ name: e.target.value })} /></Field>
          <Field label="Registration"><input value={bill.reg} disabled={bill.issued} onChange={e => edit({ reg: e.target.value })} /></Field>
          <Field label="Customer address"><input value={bill.address} disabled={bill.issued} onChange={e => edit({ address: e.target.value })} /></Field>
          </div><h3>Tax and totals</h3><div className={styles.grid}>{bill.gst && <><Field label="Customer GSTIN, if registered"><input maxLength={15} value={bill.gstin} disabled={bill.issued} onChange={e => edit({ gstin: e.target.value.toUpperCase() })} /></Field>
            <Field label="Tax split"><select value={bill.split} disabled={bill.issued} onChange={e => edit({ split: e.target.value })}><option>CGST + SGST</option><option>IGST</option></select></Field></>}
          <Field label="Discount (₹)"><input type="number" min="0" max={t.subtotal} step=".01" value={bill.discount} disabled={bill.issued} onChange={e => edit({ discount: Number(e.target.value) })} /></Field>
          <label><input type="checkbox" checked={bill.round} disabled={bill.issued} onChange={e => edit({ round: e.target.checked })} /> Round to rupee</label>
        </div></section>
        <h3>Parts and labour</h3><Lines items={bill.lines} set={lines => edit({ lines })} parts={parts} editable={!bill.issued} tax={bill.gst} />
        <div className={styles.actions}>
          {!bill.issued && <><Button>Save draft</Button><Button click={issue} main>Issue bill</Button></>}
          <Button click={() => setPreview(true)}><Printer size={16} /> Print preview</Button>
        </div>
      </form>
      <div className={styles.documentCanvas}><BillSheet bill={bill} /></div>
    </DocumentWorkspace>
    {bill.issued && <section className={styles.card}>
      <div className={styles.row}><h3>Receipts</h3><Badge>{t.due === 0 ? "Paid" : t.received > 0 ? "Part paid" : "Unpaid"}</Badge></div>
      {bill.receipts.length ? <ul>{bill.receipts.map(item => <li key={item.id}>{join(item.date, item.method, money(item.amount), item.ref || "No reference")}</li>)}</ul> : <p className={styles.muted}>No payments recorded.</p>}
      {t.due > 0 && !receipt && <Button click={() => setReceipt(true)}>Record payment</Button>}
      {receipt && <form className={styles.stack} onSubmit={pay}><div className={styles.grid}>
        <Field label="Amount received (₹)"><input name="amount" type="number" min=".01" max={t.due} step=".01" required /></Field>
        <Field label="Method"><select name="method">{["Cash", "UPI", "Card", "Bank transfer", "Bank finance"].map(method => <option key={method}>{method}</option>)}</select></Field>
        <Field label="Date"><input name="date" type="date" min={bill.date} defaultValue={currentDate < bill.date ? bill.date : currentDate} required /></Field>
        <Field label="Reference, if available"><input name="ref" /></Field>
      </div><div className={styles.actions}><Button main>Save receipt</Button><Button click={() => setReceipt(false)}>Cancel</Button></div></form>}
    </section>}
  </div>;
}

function Warranty({ jobs }: { jobs: Job[] }) {
  const [query, setQuery] = useState("");
  const vehicles = jobs.filter(job => join(job.name, job.reg, job.vin, job.model).toLowerCase().includes(query.toLowerCase().trim()));
  return <div className={styles.stack}>
    <Field label="Find customer, registration or model"><input type="search" value={query} onChange={e => setQuery(e.target.value)} /></Field>
    {!vehicles.length && <p className={styles.empty}>No matching vehicle. Try its VIN or customer name.</p>}
    {vehicles.map(job => <section className={styles.card} key={job.id}>
      <div className={styles.row}><div><h3>{job.reg || job.vin || job.model}</h3><p className={styles.muted}>{join(job.name, job.model)}</p></div><Badge>{job.source}</Badge></div>
      <p className={styles.muted}>{join(job.sale ? "Sold " + job.sale : "Sale date missing", job.odometer ? job.odometer + " km recorded" : "Odometer missing")}</p>
      <Table headings={["Component", "Status", "Reason"]}>
        {["Battery", "Motor", "Controller", "Charger"].map(component => {
          const verified = job.id === "JC-1048" && (component === "Battery" || component === "Charger");
          const expired = verified && component === "Charger";
          const status = verified ? expired ? "Expired" : "Within coverage period" : "Needs review";
          const reason = verified ? expired ? "Coverage ended 10 Jan 2027 · Kinetic reference DEMO-012." : "Review service history before confirming eligibility." : job.source !== "ARS Motors" ? "Confirm purchase date, serial number and service history." : "Verify applicable manufacturer policy and component history.";
          return <tr key={component}><td>{component}</td><td><Badge>{status}</Badge></td><td>{reason}</td></tr>;
        })}
      </Table><p className={styles.muted}>Use Kinetic for the claim decision and submission.</p>
    </section>)}
  </div>;
}

function Stock({ parts, movements, role, create, move }: { parts: Part[]; movements: Movement[]; role?: string; create: (part: Part) => boolean; move: (code: string, kind: string, qty: number, ref: string) => string }) {
  const [tab, setTab] = useState("Stock list");
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("All");
  const [kind, setKind] = useState(role === "Service Executive" ? "Issue to job" : "Receive stock");
  const [notice, setNotice] = useState("");
  const canMove = role !== "Sales Executive";
  const admin = !role || role === "Admin";
  const rows = parts.filter(part => join(part.name, part.code, part.fits).toLowerCase().includes(query.toLowerCase().trim()) &&
    (level === "All" || (level === "Low stock" ? part.quantity <= part.minimum && part.quantity > 0 : part.quantity === 0)));
  return <div className={styles.stack}>
    <div className={styles.actions}>{["Stock list", "Movements", ...(canMove ? ["Stock movement"] : [])].map(item => <button type="button" key={item} aria-pressed={tab === item} className={tab === item ? styles.primary : styles.button} onClick={() => { setTab(item); setNotice(""); }}>{item}</button>)}
      {admin && <Button main click={() => { setTab("New part"); setNotice(""); }}><Plus size={16} /> New part</Button>}
    </div>
    {notice && <p className={styles.notice} role="status">{notice}</p>}
    {tab === "Stock list" && <>
      <div className={styles.grid}><Field label="Find part by name, code or model"><input type="search" value={query} onChange={e => setQuery(e.target.value)} /></Field><Field label="Stock level"><select value={level} onChange={e => setLevel(e.target.value)}>{["All", "Low stock", "Out of stock"].map(value => <option key={value}>{value}</option>)}</select></Field></div>
      {rows.length ? <Table headings={["Part", "Model fit", "Available", "Unit price", "Status"]}>{rows.map(part => <tr key={part.code}><td><strong>{part.name}</strong><br /><small>{part.code}</small></td><td>{part.fits}</td><td>{part.quantity}</td><td>{money(part.price)}</td><td><Badge>{part.quantity === 0 ? "Out of stock" : part.quantity <= part.minimum ? "Low stock" : "In stock"}</Badge></td></tr>)}</Table> : <p className={styles.empty}>No matching parts.</p>}
    </>}
    {tab === "Movements" && <Table headings={["Date", "Part", "Movement", "Change", "Reference"]}>{movements.map(item => <tr key={item.id}><td>{item.date}</td><td>{item.code}</td><td>{item.kind}</td><td>{item.qty > 0 ? "+" : ""}{item.qty}</td><td>{item.ref}</td></tr>)}</Table>}
    {tab === "New part" && admin && <form className={styles.card} onSubmit={e => {
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      const code = String(data.get("code")).trim().toUpperCase();
      const name = String(data.get("name")).trim();
      if (!code || !name) { setNotice("Enter a part name and code."); return; }
      if (!create({ code, name, fits: String(data.get("fits")), quantity: 0, price: Number(data.get("price")), minimum: Number(data.get("minimum")) })) { setNotice("That code already exists."); return; }
      setTab("Stock list");
      setNotice("Part added. Record opening stock when quantities are available.");
    }}><div className={styles.grid}>
      <Field label="Part name"><input name="name" required /></Field><Field label="Part code"><input name="code" required /></Field>
      <Field label="Model fit"><select name="fits">{["All models", ...models].map(model => <option key={model}>{model}</option>)}</select></Field>
      <Field label="Sale price (₹)"><input name="price" type="number" min="0" step=".01" defaultValue="0" required /></Field>
      <Field label="Low stock alert at"><input name="minimum" type="number" min="0" defaultValue="2" required /></Field>
    </div><div className={styles.actions}><Button main>Save part</Button><Button click={() => setTab("Stock list")}>Cancel</Button></div></form>}
    {tab === "Stock movement" && canMove && <form className={styles.card} onSubmit={e => {
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      const result = move(String(data.get("code")), kind, Number(data.get("quantity")), String(data.get("ref")).trim());
      setNotice(result);
      if (result === "Stock updated.") setTab("Movements");
    }}><div className={styles.grid}>
      <Field label="Part"><select name="code" required><option value="">Choose part</option>{parts.map(part => <option value={part.code} key={part.code}>{part.name} · {part.quantity} available</option>)}</select></Field>
      <Field label="Movement"><select value={kind} onChange={e => setKind(e.target.value)}>{(admin ? ["Receive stock", "Issue to job", "Return from job", "Supplier return", "Damage", "Physical count"] : ["Issue to job", "Return from job"]).map(value => <option key={value}>{value}</option>)}</select></Field>
      <Field label={kind === "Physical count" ? "Counted quantity" : "Quantity"}><input type="number" min={kind === "Physical count" ? 0 : 1} name="quantity" required /></Field>
      <Field label={/job/i.test(kind) ? "Job card number" : "Reference or reason"}><input name="ref" required /></Field>
    </div><div className={styles.actions}><Button main>Save movement</Button></div></form>}
  </div>;
}

function Purchasing({ parts, orders, add, receive, close, editable }: { parts: Part[]; orders: Order[]; add: (order: Order) => void; receive: (id: string, qty: number, ref: string) => string; close: (id: string) => void; editable: boolean }) {
  const route = useRecordRoute("purchasing");
  const selectedId = route.record;
  const setSelectedId = route.navigate;
  const [message, setMessage] = useState("");
  const selected = orders.find(order => order.id === selectedId);
  function status(order: Order) {
    if (order.closed) return "Closed";
    if (order.ordered === order.received) return "Received";
    return order.received > 0 ? "Part received" : "Open";
  }
  return <div className={styles.stack}>
    <div className={styles.actions}>{editable && <Button main click={() => { setSelectedId("new"); setMessage(""); }}><Plus size={16} /> New purchase order</Button>}
      {selectedId && <Button click={() => setSelectedId("")}><ArrowLeft size={16} /> Purchase orders</Button>}</div>
    {message && <p className={styles.notice} role="status">{message}</p>}
    {selectedId === "new" && editable ? <form className={styles.card} onSubmit={event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const supplier = String(data.get("supplier")).trim();
      if (!supplier) { setMessage("Enter the supplier name."); return; }
      add({ id: "PO-" + String(20 + orders.length).padStart(3, "0"), supplier, code: String(data.get("part")), ordered: Number(data.get("qty")), cost: Number(data.get("cost")), received: 0, closed: false });
      setSelectedId("");
      setMessage("Purchase order saved.");
    }}><h3>New purchase order</h3><div className={styles.grid}>
      <Field label="Supplier"><input required name="supplier" /></Field>
      <Field label="Part"><select name="part" required><option value="">Choose a part</option>{parts.map(part => <option value={part.code} key={part.code}>{part.name}</option>)}</select></Field>
      <Field label="Quantity ordered"><input type="number" min="1" name="qty" required /></Field>
      <Field label="Unit cost (₹)"><input type="number" min="0" step=".01" name="cost" required /></Field>
    </div><div className={styles.actions}><Button main>Save order</Button><Button click={() => setSelectedId("")}>Cancel</Button></div></form>
    : selected ? <section className={styles.card}>
      <div className={styles.row}><h3>{selected.id} · {selected.supplier}</h3><Badge>{status(selected)}</Badge></div>
      <p>{selected.code} · {selected.received} of {selected.ordered} received · {money(selected.cost)} per unit</p>
      {editable && !selected.closed && selected.received < selected.ordered && <form className={styles.stack} onSubmit={event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setMessage(receive(selected.id, Number(data.get("qty")), String(data.get("ref")).trim()));
      }}><div className={styles.grid}><Field label="Quantity received"><input type="number" min="1" max={selected.ordered - selected.received} name="qty" required /></Field>
        <Field label="Delivery reference"><input name="ref" required /></Field></div>
        <div className={styles.actions}><Button main>Receive into stock</Button><Button click={() => { close(selected.id); setMessage("Remaining quantity closed."); }}>Close remaining order</Button></div>
      </form>}
    </section> : <Table headings={["Order", "Supplier", "Part", "Received", "Status", "Action"]}>{orders.map(order => (
      <tr key={order.id}><td><strong>{order.id}</strong></td><td>{order.supplier}</td><td>{order.code}</td><td>{order.received} / {order.ordered}</td><td><Badge>{status(order)}</Badge></td><td><Button click={() => { setSelectedId(order.id); setMessage(""); }}>View order</Button></td></tr>
    ))}</Table>}
  </div>;
}

export function Workshop({ page, role, onNavigate }: { page: string; role?: string; onNavigate?: (page: string) => void }) {
  const route = useRecordRoute(page);
  const [jobs, setJobs] = useState(seedJobs);
  const [bills, setBills] = useState(seedBills);
  const [parts, setParts] = useState(seedParts);
  const [orders, setOrders] = useState(seedOrders);
  const [movements, setMovements] = useState<Movement[]>([{ id: "MV-01", code: "DR-CHN-X3", kind: "Purchase received", qty: 4, ref: "PO-020", date: "2027-01-11" }]);
  const [jobDraft, setJobDraft] = useState<Job | null>(null);
  const [billDraft, setBillDraft] = useState<Bill | null>(null);
  const [billPage, setBillPage] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (page === "jobs") setJobDraft(route.record === "new" ? { ...blank, date: today() } : jobs.find(job => job.id === route.record) || null);
    if (page === "service-invoices") { setBillDraft(bills.find(bill => bill.id === route.record) || null); setBillPage(page); }
  // Load a record on navigation, preserving draft edits between renders.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, route.record]);

  function saveJob(job: Job) {
    const saved = { ...job, id: job.id || "JC-" + (1046 + jobs.length) };
    setJobs(all => all.some(row => row.id === saved.id) ? all.map(row => row.id === saved.id ? saved : row) : [saved, ...all]);
    setJobDraft(null); route.navigate();
    setMessage(saved.id + " saved.");
    return saved;
  }
  function openBill(job: Job, nextPage: string) {
    const existing = bills.find(bill => bill.job === job.id);
    const draft = existing || { ...fromJob(job), id: "SB-" + crypto.randomUUID().slice(0,8).toUpperCase(), date: today() };
    if (!existing) setBills(all => [draft,...all]);
    setBillDraft(draft);
    setBillPage(nextPage);
    window.history.pushState(null, "", route.related(nextPage,draft.id));
  }
  function saveBill(bill: Bill) {
    const saved = { ...bill, id: bill.id || "SB-" + String(86 + bills.length).padStart(4, "0") };
    const previous = bills.find(row => row.id === saved.id);
    if (saved.issued && !previous?.issued) {
      const result = totals(saved);
      recordPreviewInvoice({ id: saved.id, reference: saved.id, date: saved.date, kind: "service", base: result.taxable, tax: result.tax, total: result.total });
    }
    for (const receipt of saved.receipts) {
      if (previous?.receipts.some(row => row.id === receipt.id)) continue;
      recordPreviewReceipt({ id: receipt.id, reference: saved.id, date: receipt.date, amount: receipt.amount });
    }
    setBills(all => all.some(row => row.id === saved.id) ? all.map(row => row.id === saved.id ? saved : row) : [saved, ...all]);
    setBillDraft(saved);
  }
  function move(code: string, kind: string, qty: number, ref: string) {
    const part = parts.find(item => item.code === code);
    if (!part || !ref || !Number.isInteger(qty) || qty < (kind === "Physical count" ? 0 : 1)) return "Choose a part and enter a valid quantity and reference.";
    if (/job/i.test(kind) && !jobs.some(job => job.id.toLowerCase() === ref.toLowerCase())) return "Enter an existing job card number.";
    const related = movements.filter(item => item.code === code && item.ref.toLowerCase() === ref.toLowerCase() && /job/i.test(item.kind));
    if (kind === "Return from job" && qty > -related.reduce((sum, item) => sum + item.qty, 0)) return "Return quantity exceeds the quantity issued to this job.";
    const outgoing = ["Issue to job", "Supplier return", "Damage"].includes(kind);
    const difference = kind === "Physical count" ? qty - part.quantity : outgoing ? -qty : qty;
    if (!difference) return "The count already matches available stock.";
    if (difference + part.quantity < 0) return "There is not enough stock for this movement.";
    setParts(all => all.map(item => item.code === code ? { ...item, quantity: item.quantity + difference } : item));
    setMovements(all => [{ id: crypto.randomUUID(), code, kind, qty: difference, ref, date: today() }, ...all]);
    return "Stock updated.";
  }

  if (billDraft && page === billPage) return <BillEditor bill={billDraft} update={setBillDraft} save={saveBill} close={() => { setBillDraft(null); route.navigate(); }} parts={parts} jobHref={route.related("jobs", billDraft.job)} savedBills={bills} chooseBill={bill => { setBillDraft(bill); route.navigate(bill.id); }} />;
  if (page === "warranty") return <Warranty jobs={jobs} />;
  if (page === "inventory") return <Stock parts={parts} movements={movements} role={role} move={move} create={part => {
    if (parts.some(item => item.code === part.code)) return false;
    setParts(all => [...all, part]);
    return true;
  }} />;
  if (page === "purchasing") return <Purchasing parts={parts} orders={orders} editable={!role || role === "Admin"} add={order => setOrders(all => [order, ...all])}
    close={id => setOrders(all => all.map(order => order.id === id ? { ...order, closed: true } : order))}
    receive={(id, qty, ref) => {
      const order = orders.find(item => item.id === id);
      if (!order || order.closed || !Number.isInteger(qty) || qty <= 0 || qty > order.ordered - order.received || !ref) return "Enter a delivery reference and quantity within the outstanding order.";
      const reference = join(id, ref);
      if (movements.some(item => item.ref.toLowerCase() === reference.toLowerCase())) return "That delivery was already received.";
      const result = move(order.code, "Purchase received", qty, reference);
      if (result !== "Stock updated.") return result;
      setOrders(all => all.map(item => item.id === id ? { ...item, received: item.received + qty } : item));
      return "Delivery received and stock updated.";
    }} />;
  if (page === "service-invoices") return <div className={styles.stack}>
    <Field label="Create bill from job card"><select value="" onChange={event => {
      const job = jobs.find(item => item.id === event.target.value);
      if (job) openBill(job, page);
    }}><option value="">Choose a job card</option>{jobs.filter(job => ["Ready for handover", "Completed"].includes(job.status)).map(job => <option key={job.id} value={job.id}>{job.id} · {job.name}</option>)}</select></Field>
    <Table headings={["Bill", "Customer", "Job card", "Total", "Balance", "Status", "Action"]}>{bills.map(bill => {
      const t = totals(bill);
      const status = !bill.issued ? "Draft" : t.due === 0 ? "Paid" : t.received > 0 ? "Part paid" : "Unpaid";
      return <tr key={bill.id}><td><strong>{bill.id}</strong><br /><small>{bill.gst ? "GST tax invoice" : "Simple service bill"}</small></td><td>{bill.name}</td><td>{bill.job}</td><td>{money(t.total)}</td><td>{money(t.due)}</td><td><Badge>{status}</Badge></td>
        <td><Button click={() => { route.navigate(bill.id); setBillDraft(bill); setBillPage(page); }}>Open bill</Button></td></tr>;
    })}</Table>
  </div>;
  if (jobDraft) return <JobEditor history={jobs} key={jobDraft.id || "new"} job={jobDraft} update={setJobDraft} close={() => { setJobDraft(null); route.navigate(); }} save={saveJob} parts={parts}
    openBill={() => {
      const saved = saveJob(jobDraft);
      openBill(saved, onNavigate ? "service-invoices" : page);

    }} />;
  const rows = jobs.filter(job => join(job.id, job.name, job.reg, job.vin, job.phone).toLowerCase().includes(query.trim().toLowerCase()) && (filter === "All" || job.status === filter));
  return <div className={styles.stack}>
    <div className={styles.actions}><Button main click={() => { route.navigate("new"); setJobDraft({ ...blank, date: today() }); setMessage(""); }}><Plus size={16} /> New job card</Button></div>
    <div className={styles.grid}>
      <section className={styles.card}><h3>{jobs.filter(job => !["Completed", "Cancelled"].includes(job.status)).length} open jobs</h3><p className={styles.muted}>Vehicles booked into the workshop.</p></section>
      <section className={styles.card}><h3>{jobs.filter(job => job.status === "Ready for handover").length} ready for handover</h3><p className={styles.muted}>Work complete and ready to collect.</p></section>
    </div>
    <div className={styles.grid}>
      <Field label="Find by customer, phone, job card or vehicle"><input type="search" value={query} onChange={e => setQuery(e.target.value)} /></Field>
      <Field label="Status"><select value={filter} onChange={e => setFilter(e.target.value)}>{["All", ...statuses].map(status => <option key={status}>{status}</option>)}</select></Field>
    </div>
    {message && <p className={styles.notice} role="status">{message}</p>}
    {rows.length ? <Table headings={["Job card", "Vehicle", "Customer", "Status", "Action"]}>{rows.map(job => <tr key={job.id}><td><strong>{job.id}</strong><br /><small>{job.date}</small></td>
      <td>{job.reg || job.vin || "Identifier pending"}<br /><small>{job.model}</small></td><td>{job.name}{job.source === "Outside purchase" && <><br /><small>Outside purchase</small></>}</td><td><Badge>{job.status}</Badge></td><td><Button click={() => { route.navigate(job.id); setJobDraft(job); setMessage(""); }}>Open job card</Button></td></tr>)}</Table>
    : <p className={styles.empty}>No matching jobs. Clear the filters or add a job card.</p>}
  </div>;
}
