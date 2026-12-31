"use client";



import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";

import { ArrowUpRight, Plus, Printer, Search } from "lucide-react";

import { getPreviewInvoices, getPreviewReceipts, isPreviewPeriodClosed, recordPreviewInvoice, recordPreviewReceipt } from "./preview-invoices";

import Link from "next/link";
import { useDraftGuard } from "./use-draft-guard";
import { DocumentWorkspace } from "./document-workspace";
import { printDocument } from "./print-document";
import { updateCustomerDirectory } from "./customer-directory";
import { useRecordRoute } from "./record-route";

import { RecordTable } from "./record-table";

import styles from "./erp.module.css";



const models = ["E-Luna X3 Pro", "E-Luna X5 Pro", "E-Luna X3 Plus"];

const staff = ["Unassigned", "Priya (Sales)", "Karthik (Sales)"];

const leadStages = ["New", "Contacted", "Follow-up", "Test ride", "Quoted", "Converted", "Lost", "Archived"];

const sources = ["Website", "Call", "Walk-in", "Referral", "WhatsApp", "Direct", "Other"];

const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });

const money = (amount: number) => currency.format(amount);

const ref = (prefix: string) => `${prefix}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;



type Lead = { id: string; name: string; phone: string; place: string; model: string; source: string; owner: string; status: string; followUp: string; rideDate: string; ride: string; notes: string; created: string[] };

type Customer = { id: string; name: string; phone: string; secondary: string; email: string; address: string; company: string; gstin: string; documents: string[] };

type Quote = { enquiryId?: string; id: string; name: string; phone: string; model: string; date: string; validUntil: string; price: number; insurance: number; registration: number; accessories: number; warranty: number; discount: number; subsidy: number; includeWarranty: boolean; terms: string; status: string; parent?: string };

type Booking = { id: string; name: string; phone: string; model: string; vin: string; total: number; quoteId: string; status: string; method: string; lender: string; sanctioned: number; disbursed: number; bankReference: string; financeStatus: string; exchange: string; exchangeValue: number; reason: string };

type Invoice = { id: string; bookingId: string; name: string; model: string; vin: string; kind: string; number: string; date: string; base: number; tax: number; discount: number; rounding: number; file: string; status: string; replaces?: string; reversalReason?: string };

type Receipt = { id: string; target: string; type: "receipt" | "refund"; amount: number; method: string; reference: string; date: string };

type Editor = { kind: "lead"; item: Lead } | { kind: "customer"; item: Customer } | { kind: "quote"; item: Quote } | { kind: "booking"; item: Booking } | { kind: "invoice"; item: Invoice } | { kind: "payment"; target: string; invoice?: Invoice; type: Receipt["type"] };



const sampleLeads: Lead[] = [

  { id: "ENQ-0108", name: "Meena Ravi", phone: "9000000108", place: "Salem", model: models[0], source: "Website", owner: "Priya (Sales)", status: "Follow-up", followUp: "2027-01-04", rideDate: "", ride: "Not booked", notes: "Asked about home charging and a test ride.", created: ["Website enquiry received", "Assigned to Priya (Sales)"] },

  { id: "ENQ-0107", name: "Vijay Anand", phone: "9000000107", place: "Salem", model: models[1], source: "Walk-in", owner: "Karthik (Sales)", status: "Test ride", followUp: "", rideDate: "2027-01-05", ride: "Booked", notes: "Prefers a morning test ride.", created: ["Walk-in enquiry created", "Test ride booked"] },

  { id: "ENQ-0106", name: "Kavitha Raj", phone: "9000000106", place: "Salem", model: models[2], source: "Call", owner: "Unassigned", status: "New", followUp: "", rideDate: "", ride: "Not booked", notes: "", created: ["Phone enquiry logged"] },

];

sampleLeads.push(...Array.from({ length: 14 }, (_, index): Lead => ({
  ...sampleLeads[index % 3], id: `ENQ-${120 + index}`, name: ["Suresh", "Deepa", "Ramesh", "Nandhini", "Saravanan", "Lakshmi", "Ganesh"][index % 7] + " " + (index + 1), phone: String(9000000120 + index), source: sources[index % sources.length], owner: staff[index % staff.length], status: leadStages[index % 7], created: ["Sample enquiry created"],
})));
const sampleCustomers: Customer[] = [{ id: "CUS-0012", name: "Arun Kumar", phone: "9000000012", secondary: "", email: "", address: "Salem", company: "", gstin: "", documents: [] }];

const sampleQuote: Quote = { id: "QUO-0024", name: "Arun Kumar", phone: "9000000012", model: models[0], date: "2026-12-29", validUntil: "2027-01-12", price: 95000, insurance: 4500, registration: 3000, accessories: 2500, warranty: 5000, discount: 0, subsidy: 0, includeWarranty: false, terms: "Price and availability will be confirmed before delivery.", status: "Accepted" };

const sampleBooking: Booking = { id: "BKG-0008", name: "Arun Kumar", phone: "9000000012", model: models[0], vin: "DEMO-ELUNA-0008", quoteId: "QUO-0024", total: 105000, status: "Delivered", method: "Bank finance", lender: "Sample bank", sanctioned: 70000, disbursed: 0, bankReference: "", financeStatus: "Sanctioned", exchange: "", exchangeValue: 0, reason: "" };

const sampleInvoice: Invoice = { id: "INV-0008", bookingId: sampleBooking.id, name: sampleBooking.name, model: sampleBooking.model, vin: sampleBooking.vin, kind: "Kinetic invoice", number: "KG-DEMO-008", date: "2026-12-29", base: 100000, tax: 5000, discount: 0, rounding: 0, file: "", status: "Issued" };

const sampleReceipt: Receipt = { id: "REC-0022", target: sampleBooking.id, type: "receipt", amount: 35000, method: "UPI", reference: "DEMO-REF-0022", date: "2026-12-29" };



const quoteTotal = (q: Quote) => q.price + q.insurance + q.registration + q.accessories + (q.includeWarranty ? q.warranty : 0) - q.discount - q.subsidy;

const invoiceTotal = (i: Invoice) => Math.round((i.base + i.tax - i.discount + i.rounding) * 100) / 100;

const today = () => new Date().toISOString().slice(0, 10);

const dates = (date: string) => date ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`)) : "—";

const initialQuote = (name = "", phone = "", model = models[0]): Quote => ({ ...sampleQuote, id: ref("QUO"), name, phone, model, date: today(), validUntil: "", price: 0, insurance: 0, registration: 0, accessories: 0, warranty: 0, status: "Draft" });



function Field({ label, children }: { label: string; children: ReactNode }) {

  return <label className={styles.field}>{label}{children}</label>;

}

function Select({ value, options, set }: { value: string; options: string[]; set: (value: string) => void }) {

  return <select value={value} onChange={event => set(event.target.value)}>{options.map(option => <option key={option}>{option}</option>)}</select>;

}

function Text({ value, set, required, type = "text" }: { value: string; set: (value: string) => void; required?: boolean; type?: string }) {

  return <input type={type} value={value} onChange={event => set(event.target.value)} required={required} />;

}

function Amount({ value, set, signed }: { value: number; set: (value: number) => void; signed?: boolean }) {

  return <input type="number" min={signed ? undefined : 0} step="0.01" value={value} onFocus={event => event.target.select()} onChange={event => set(event.target.valueAsNumber || 0)} />;

}

function Status({ value }: { value: string }) {

  return <span className={styles.badge}>{value}</span>;

}

function EditorLayout({ document, children }: { document: boolean; children: ReactNode }) {
  return document ? <DocumentWorkspace>{children}</DocumentWorkspace> : <div className={styles.stack}>{children}</div>;
}

function Blank({ children }: { children: ReactNode }) {

  return <p className={styles.muted}>{children}</p>;

}



export function Sales({ page, onNavigate, role = "Admin" }: { page: string; onNavigate?: (page: string) => void; role?: string }) {

  const route = useRecordRoute(page);

  const [leads, setLeads] = useState(sampleLeads);

  const [customers, setCustomers] = useState(sampleCustomers);

  const [quotes, setQuotes] = useState([sampleQuote]);

  const [bookings, setBookings] = useState([sampleBooking]);

  const [invoices, setInvoices] = useState([sampleInvoice]);

  const [receipts, setReceipts] = useState([sampleReceipt]);

  useEffect(() => {
    updateCustomerDirectory(customers.map(customer => {
      const booking = bookings.find(item => item.phone === customer.phone && item.status === "Delivered");
      return { name: customer.name, phone: customer.phone, address: customer.address, email: customer.email, model: booking?.model || "", reg: "", vin: booking?.vin || "", sale: invoices.find(item => item.bookingId === booking?.id)?.date || "" };
    }));
  }, [customers, bookings, invoices]);
  const [editor, setEditor] = useState<Editor | null>(null);

  const [editorPage, setEditorPage] = useState(page);

  const [query, setQuery] = useState("");

  const [filter, setFilter] = useState("All statuses");

  const [preview, setPreview] = useState(false);

  const [notice, setNotice] = useState("");

  const [error, setError] = useState("");

  const [reversalReason, setReversalReason] = useState<string | null>(null);

  const editorHeading = useRef<HTMLHeadingElement>(null);

  const admin = role.toLowerCase() === "admin" || /manager/i.test(role);

  const serviceRole = role === "Service Executive";

  const activeEditor = editorPage === page && editor !== null && !!route.record;

  const editorIdentity = editor?.kind === "payment" ? editor.target : editor?.item.id;

  const draft = useDraftGuard(editor, page + "/" + (editorIdentity || "") + "/" + (editor?.kind || ""));
  const readOnlyLead = !admin && editor?.kind === "lead" && editor.item.created.length > 0 && editor.item.owner !== "Priya (Sales)";



  useEffect(() => {

    if (activeEditor) editorHeading.current?.focus();

  }, [activeEditor, editorIdentity]);

  const matches = (values: string[]) => values.join(" ").toLowerCase().includes(query.trim().toLowerCase());

  const paid = (target: string) => receipts.filter(receipt => receipt.target === target).reduce((sum, receipt) => sum + (receipt.type === "refund" ? -receipt.amount : receipt.amount), 0);

  const open = (item: Editor, targetPage = page) => { setEditorPage(targetPage); setEditor(item); setPreview(false); setError(""); setNotice(""); setReversalReason(null);

    const id = item.kind === "payment" ? "payment-" + item.target : item.item.id;

    const known = [...leads, ...customers, ...quotes, ...bookings, ...invoices].some(row => row.id === id);

    if (targetPage === page) route.navigate(known ? id : "new");

    else window.history.pushState(null, "", window.location.pathname.replace(/\/(leads|customers|quotes|bookings|sales-invoices)(?:\/.*)?$/, "/" + targetPage) + "/" + (known ? id : "new"));

  };

  const upsert = <T extends { id: string }>(items: T[], item: T) => items.some(row => row.id === item.id) ? items.map(row => row.id === item.id ? item : row) : [item, ...items];

  const finish = (message: string) => { draft.markSaved(); route.navigate(); setEditor(null); setPreview(false); setNotice(message); setError(""); };

  const go = (screen: string, item: Editor) => { if (!draft.canLeave()) return; setQuery(""); setFilter("All statuses"); onNavigate?.(screen); open(item, onNavigate ? screen : page); };



  useEffect(() => {

    if (!route.record) { setEditor(null); return; }

    if (route.record === "new") {

      if (editorPage === page && editor) return;

      if (page === "leads") newLead();

      else if (page === "customers") newCustomer();

      else if (page === "quotes") open({ kind: "quote", item: initialQuote() });

      else if (page === "bookings") newBooking();

      else newInvoice();

      return;

    }

    const collection = page === "leads" ? leads : page === "customers" ? customers : page === "quotes" ? quotes : page === "bookings" ? bookings : invoices;

    const item = collection.find(row => row.id === route.record);

    if (item) {

      const kind = page === "leads" ? "lead" : page === "customers" ? "customer" : page === "quotes" ? "quote" : page === "bookings" ? "booking" : "invoice";

      setEditor({ kind, item } as Editor); setEditorPage(page); setError("");

    } else if (!route.record.startsWith("payment-")) { setEditor(null); setError("This sample record is unavailable. Return to the list to choose a record."); }

  // Route changes restore the selected record. Edits stay local until saved.

  // eslint-disable-next-line react-hooks/exhaustive-deps

  }, [route.record, page]);



  function newLead() {

    open({ kind: "lead", item: { id: ref("ENQ"), name: "", phone: "", place: "", model: models[0], source: "Walk-in", owner: "Unassigned", status: "New", followUp: "", rideDate: "", ride: "Not booked", notes: "", created: [] } });

  }

  function newCustomer() {

    open({ kind: "customer", item: { id: ref("CUS"), name: "", phone: "", secondary: "", email: "", address: "", company: "", gstin: "", documents: [] } });

  }

  function newBooking(quote?: Quote) {

    go("bookings", { kind: "booking", item: { id: ref("BKG"), name: quote?.name || "", phone: quote?.phone || "", model: quote?.model || models[0], vin: "", total: quote ? quoteTotal(quote) : 0, quoteId: quote?.id || "", status: "Draft", method: "Full payment", lender: "", sanctioned: 0, disbursed: 0, bankReference: "", financeStatus: "Not started", exchange: "", exchangeValue: 0, reason: "" } });

  }

  function newInvoice(booking?: Booking, kind = "Kinetic invoice") {

    go("sales-invoices", { kind: "invoice", item: { id: ref("INV"), bookingId: booking?.id || "", name: booking?.name || "", model: booking?.model || models[0], vin: booking?.vin || "", kind, number: "", date: today(), base: booking?.total || 0, tax: 0, discount: 0, rounding: 0, file: "", status: "Draft" } });

  }



  const [payment, setPayment] = useState({ amount: 0, method: "Cash", reference: "", date: "" });

  function openPayment(target: string, invoice?: Invoice, type: Receipt["type"] = "receipt") {

    setPayment({ amount: 0, method: "Cash", reference: "", date: today() });

    open({ kind: "payment", target, invoice, type });

  }



  function save(event: FormEvent) {

    event.preventDefault();

    if (!editor || serviceRole || readOnlyLead) return;

    const submit = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;

    const intent = submit?.value || "save";

    if (editor.kind === "lead") {

      const lead = editor.item;

      const phone = lead.phone.replace(/\D/g, "").slice(-10);

      if (phone.length !== 10) return setError("Enter a 10-digit mobile number.");

      if (!lead.name.trim()) return setError("Enter the customer name.");

      if (lead.status === "Lost" && !lead.notes.trim()) return setError("Add a short reason for marking this enquiry lost.");

      if (lead.ride === "Booked" && !lead.rideDate) return setError("Choose a date for the test ride.");

      if (!lead.created.length && leads.some(row => row.phone === phone && row.model === lead.model && !["Lost", "Archived", "Converted"].includes(row.status))) return setError("An open enquiry already exists for this phone and model. Find it in the enquiry list.");

      const before = leads.find(row => row.id === lead.id);

      const created = before ? [...lead.created] : ["Enquiry created"];

      if (before && lead.owner !== before.owner) created.push(`Assigned to ${lead.owner}`);

      if (before && lead.status !== before.status) created.push(`Status changed to ${lead.status}`);

      if (before && (lead.ride !== before.ride || lead.rideDate !== before.rideDate)) created.push(`Test ride: ${lead.ride}`);

      setLeads(items => upsert(items, { ...lead, phone, created }));

      if (intent === "quote") draft.markSaved();
      if (intent === "quote") return go("quotes", { kind: "quote", item: { ...initialQuote(lead.name, phone, lead.model), enquiryId: lead.id } });

      return finish("Enquiry saved.");

    }

    if (editor.kind === "customer") {

      const item = editor.item;

      const phone = item.phone.replace(/\D/g, "").slice(-10);

      if (!item.name.trim() || phone.length !== 10) return setError("Enter a customer name and a 10-digit mobile number.");

      if (customers.some(row => row.phone === phone && row.id !== item.id)) return setError("A customer already uses this mobile number. Search for the existing record.");

      setCustomers(items => upsert(items, { ...item, phone }));

      return finish("Customer saved.");

    }

    if (editor.kind === "quote") {

      const quote = editor.item;

      if (!quote.name.trim() || quoteTotal(quote) < 0) return setError("Enter a customer and check that deductions do not exceed the quote total.");

      if (quote.validUntil && quote.validUntil < quote.date) return setError("The quote expiry date must be on or after the quote date.");

      if (intent === "issue" && (!quote.validUntil || quoteTotal(quote) <= 0)) return setError("An issued quote needs an expiry date and a positive total.");

      const status = intent === "issue" ? "Issued" : quote.status;

      setQuotes(items => upsert(items, { ...quote, status }));

      if (intent === "issue") setLeads(items => items.map(row => row.phone === quote.phone && row.model === quote.model && !["Lost", "Archived", "Converted"].includes(row.status) ? { ...row, status: "Quoted", created: [...row.created, `Quote ${quote.id} issued`] } : row));

      return finish(status === "Issued" ? "Quotation issued in this preview." : "Quotation saved.");

    }

    if (editor.kind === "booking") {

      const booking = editor.item;

      if (!booking.name.trim() || !booking.phone.trim() || booking.total < 0) return setError("Enter the customer name, phone and booking value.");

      if (["Reserved", "Delivered"].includes(booking.status) && !booking.vin.trim()) return setError("Enter a VIN to reserve or deliver this vehicle.");

      if (["Reserved", "Delivered"].includes(booking.status) && bookings.some(row => row.id !== booking.id && ["Reserved", "Delivered"].includes(row.status) && row.vin.toUpperCase() === booking.vin.trim().toUpperCase())) return setError("This VIN is already reserved or delivered on another booking.");

      if (booking.status === "Cancelled" && !booking.reason.trim()) return setError("Enter the cancellation reason.");

      if (booking.method === "Bank finance" && ((booking.disbursed || booking.sanctioned) > 0) && !booking.lender.trim()) return setError("Enter the bank or lender for this finance record.");

      if (booking.disbursed > 0 && !booking.bankReference.trim()) return setError("Enter the bank disbursement reference.");

      if (booking.disbursed > booking.sanctioned) return setError("The amount disbursed exceeds the sanctioned amount.");

      setBookings(items => upsert(items, { ...booking, vin: booking.vin.trim().toUpperCase() }));

      if (booking.status === "Delivered") {

        setLeads(items => items.map(row => row.phone === booking.phone && row.model === booking.model && !["Lost", "Archived", "Converted"].includes(row.status) ? { ...row, status: "Converted", created: [...row.created, `Vehicle delivered on ${booking.id}`] } : row));

        setCustomers(items => items.some(row => row.phone === booking.phone) ? items : [{ id: ref("CUS"), name: booking.name, phone: booking.phone, secondary: "", email: "", address: "", company: "", gstin: "", documents: [] }, ...items]);

      }

      return finish(booking.status === "Cancelled" ? "Booking cancelled. Review any advance before issuing a refund." : "Booking saved.");

    }

    if (editor.kind === "invoice") {

      const invoice = editor.item;

      if (!invoice.name.trim() || !invoice.bookingId || invoiceTotal(invoice) < 0) return setError("Choose a booking and check the invoice amounts.");

      if (intent === "issue") {

        if (isPreviewPeriodClosed(invoice.date)) return setError("That accounting period is closed. Choose a later date.");

        if (!bookings.some(row => row.id === invoice.bookingId && ["Reserved", "Delivered"].includes(row.status))) return setError("Reserve or deliver the vehicle before recording an invoice.");

        if ((invoice.kind === "Kinetic invoice" && !invoice.number.trim()) || !invoice.date || invoiceTotal(invoice) <= 0) return setError("Enter the invoice reference, date and a positive total.");

        if (invoices.some(row => row.id !== invoice.id && row.number.toLowerCase() === invoice.number.trim().toLowerCase() && !!row.number)) return setError("This invoice number has already been recorded.");

        if (invoices.some(row => row.bookingId === invoice.bookingId && row.id !== invoice.id && row.id !== invoice.replaces && row.status === "Issued")) return setError("This sale already has an issued invoice. Open it before recording a correction.");

      }

      const number = invoice.number.trim() || (intent === "issue" && invoice.kind === "ARS invoice" ? invoice.id : "");

      if (intent === "issue" && invoice.replaces) {
        const original = invoices.find(row => row.id === invoice.replaces && row.status === "Issued");
        if (original) {
          const posting = getPreviewInvoices().find(row => row.id === original.id);
          if (posting) recordPreviewInvoice({ id: original.id + "-reversal", reference: original.number + " correction", date: invoice.date, kind: "sale", base: original.discount - original.base, tax: -original.tax, total: -invoiceTotal(original), advanceApplied: -(posting.advanceApplied ?? 0) });
          setInvoices(items => upsert(items, { ...original, status: "Reversed", reversalReason: "Replaced by " + number }));
        }
      }
      if (intent === "issue") recordPreviewInvoice({

        id: invoice.id, reference: number, date: invoice.date, kind: "sale",

        base: invoice.base - invoice.discount, tax: invoice.tax, total: invoiceTotal(invoice),

        advanceApplied: Math.min(invoiceTotal(invoice), Math.max(0, getPreviewReceipts().filter(row => row.advance && row.reference === invoice.bookingId).reduce((sum, row) => sum + row.amount, 0))),

      });

      setInvoices(items => upsert(items, { ...invoice, number, status: intent === "issue" ? "Issued" : invoice.status }));

      return finish(intent === "issue" ? "Invoice recorded in this preview." : "Invoice draft saved.");

    }

    if (!(payment.amount > 0) || !payment.date) return setError("Enter a positive amount and the transaction date.");

    if (isPreviewPeriodClosed(payment.date)) return setError("That accounting period is closed. Choose a later date.");

    if (editor.type === "refund" && payment.amount > paid(editor.target)) return setError("The refund amount is higher than the payments received.");

    if (payment.reference.trim() && receipts.some(row => row.method === payment.method && row.reference.toLowerCase() === payment.reference.trim().toLowerCase())) return setError("This payment reference has already been recorded.");

    const receipt = { ...payment, reference: payment.reference.trim(), id: ref("REC"), type: editor.type, target: editor.target };

    const issued = invoices.find(item => item.bookingId === editor.target && item.status === "Issued");

    recordPreviewReceipt({ id: receipt.id, reference: issued?.number || editor.target, date: receipt.date,

      amount: receipt.type === "refund" ? -receipt.amount : receipt.amount, advance: !issued });

    setReceipts(items => [receipt, ...items]);

    return finish(editor.type === "refund" ? "Refund recorded in this preview." : "Payment recorded in this preview.");

  }



  const labels = { leads: "New enquiry", customers: "Add customer", quotes: "New quotation", bookings: "New booking", "sales-invoices": "Record Kinetic invoice" };

  const add = () => {

    if (page === "leads") return newLead();

    if (page === "customers") return newCustomer();

    if (page === "quotes") return open({ kind: "quote", item: initialQuote() });

    if (page === "bookings") return newBooking();

    return newInvoice();

  };

  const rows = page === "leads" ? leads.filter(item => matches([item.name, item.phone, item.model, item.owner, item.source]) && (filter === "All statuses" ? item.status !== "Archived" : item.status === filter)) : [];

  const customerRows = customers.filter(item => matches([item.name, item.phone, item.company, item.id]));

  const quoteRows = quotes.filter(item => matches([item.id, item.name, item.model]));

  const bookingRows = bookings.filter(item => matches([item.id, item.name, item.model, item.vin, item.status]));

  const invoiceRows = invoices.filter(item => matches([item.number, item.name, item.model, item.vin, item.kind]));

  const rowCount = page === "leads" ? rows.length : page === "customers" ? customerRows.length : page === "quotes" ? quoteRows.length : page === "bookings" ? bookingRows.length : invoiceRows.length;



  function renderForm(forceDocument = false) {

    if (!editor) return null;

    if (editor.kind === "lead") {

      const item = editor.item;

      const put = <K extends keyof Lead>(key: K, value: Lead[K]) => setEditor({ kind: "lead", item: { ...item, [key]: value } });

      return <><div className={styles.grid}>

        <Field label="Customer name"><Text value={item.name} set={value => put("name", value)} required /></Field>

        <Field label="Mobile number"><Text type="tel" value={item.phone} set={value => put("phone", value)} required /></Field>

        <Field label="Area"><Text value={item.place} set={value => put("place", value)} /></Field>

        <Field label="Model"><Select value={item.model} options={models} set={value => put("model", value)} /></Field>

        <Field label="Source"><Select value={item.source} options={sources} set={value => put("source", value)} /></Field>

        {admin ? <Field label="Salesperson"><Select value={item.owner} options={staff} set={value => put("owner", value)} /></Field> : <p>Assigned to <strong>{item.owner}</strong></p>}

        <Field label="Status"><Select value={item.status} options={leadStages.filter(stage => stage !== "Converted" && (admin || stage !== "Archived")).concat(item.status === "Converted" ? ["Converted"] : [])} set={value => put("status", value)} /></Field>

        <Field label="Follow-up date"><Text type="date" value={item.followUp} set={value => put("followUp", value)} /></Field>

        <Field label="Test ride"><Select value={item.ride} options={["Not booked", "Booked", "Completed", "No show", "Cancelled"]} set={value => put("ride", value)} /></Field>

        <Field label="Test ride date"><Text type="date" value={item.rideDate} set={value => put("rideDate", value)} /></Field>

      </div><Field label={item.status === "Lost" ? "Reason for loss" : "Follow-up notes"}><textarea value={item.notes} onChange={event => put("notes", event.target.value)} rows={3} /></Field>

      {!!item.created.length && <details><summary>Activity history</summary><ul>{item.created.map((entry, index) => <li key={index}>{entry}</li>)}</ul></details>}</>;

    }

    if (editor.kind === "customer") {

      const item = editor.item;

      const put = <K extends keyof Customer>(key: K, value: Customer[K]) => setEditor({ kind: "customer", item: { ...item, [key]: value } });

      const vehicles = bookings.filter(booking => booking.phone === item.phone && booking.status === "Delivered");

      if (serviceRole) return <div className={styles.stack}>

        <p><strong>{item.name}</strong> · {item.phone}{item.address ? ` · ${item.address}` : ""}</p>

        <div><h3>Purchased vehicles</h3>{vehicles.length ? <ul>{vehicles.map(vehicle => <li key={vehicle.id}>{vehicle.model} · {vehicle.vin}</li>)}</ul> : <Blank>No vehicles recorded for this customer.</Blank>}</div>

        <div className={styles.actions}><button type="button" className={styles.button} onClick={() => onNavigate?.("jobs")}>Open workshop</button></div>

      </div>;

      return <><div className={styles.grid}>

        <Field label="Customer name"><Text value={item.name} set={value => put("name", value)} required /></Field>

        <Field label="Mobile number"><Text type="tel" value={item.phone} set={value => put("phone", value)} required /></Field>

        <Field label="Alternative mobile"><Text type="tel" value={item.secondary} set={value => put("secondary", value)} /></Field>

        <Field label="Email"><Text type="email" value={item.email} set={value => put("email", value)} /></Field>

        <Field label="Address"><Text value={item.address} set={value => put("address", value)} /></Field>

        <Field label="Company name"><Text value={item.company} set={value => put("company", value)} /></Field>

        {item.company && <Field label="Company GSTIN"><Text value={item.gstin} set={value => put("gstin", value.toUpperCase())} /></Field>}

      </div>

        <div><h3>Purchased vehicles</h3>{vehicles.length ? <ul>{vehicles.map(vehicle => <li key={vehicle.id}>{vehicle.model} · {vehicle.vin}</li>)}</ul> : <Blank>No vehicles delivered to this customer.</Blank>}</div>

        <details><summary>Sales documents</summary><Blank>Use sample files to preview the document checklist.</Blank>

          <Field label="Add sample attachment"><input type="file" accept="application/pdf,image/*" onChange={event => put("documents", Array.from(new Set([...item.documents, ...Array.from(event.target.files || []).map(file => file.name)])))} multiple /></Field>

          {item.documents.map(name => <div key={name} className={styles.row}><span>{name}</span><button type="button" className={styles.button} onClick={() => put("documents", item.documents.filter(file => file !== name))}>Remove</button></div>)}

        </details></>;

    }

    if (editor.kind === "quote") {

      const item = editor.item;

      const put = <K extends keyof Quote>(key: K, value: Quote[K]) => setEditor({ kind: "quote", item: { ...item, [key]: value } });

      if (forceDocument) {

        const lines = [["Ex-showroom", item.price], ["Insurance", item.insurance], ["Registration / RTO", item.registration], ["Accessories", item.accessories], ["Discount", -item.discount], ["Subsidy", -item.subsidy], ["Extended warranty", item.includeWarranty ? item.warranty : 0]] as const;

        return <Document title="Vehicle Quotation" number={item.id} date={item.date} name={item.name} detail={[item.model, item.phone, `Valid until ${dates(item.validUntil)}`].filter(Boolean).join(" · ")} lines={lines.filter(([label, value]) => label === "Ex-showroom" || value !== 0)} total={quoteTotal(item)}>

          {item.warranty > 0 && !item.includeWarranty && <p>Optional extended warranty: {money(item.warranty)}</p>}

          {item.terms && <p>{item.terms}</p>}

        </Document>;

      }

      return <><h3>Customer and vehicle</h3><div className={styles.grid}>

        <Field label="Customer name"><Text value={item.name} set={value => put("name", value)} required /></Field>

        <Field label="Mobile number"><Text type="tel" value={item.phone} set={value => put("phone", value)} /></Field>

        <Field label="Model"><Select value={item.model} options={models} set={value => put("model", value)} /></Field>

        <Field label="Quotation date"><Text type="date" value={item.date} set={value => put("date", value)} required /></Field>

        <Field label="Valid until"><Text type="date" value={item.validUntil} set={value => put("validUntil", value)} /></Field>

        </div><h3>Price breakdown</h3><div className={styles.grid}>{([["Ex-showroom price", "price"], ["Insurance", "insurance"], ["Registration / RTO", "registration"], ["Accessories", "accessories"], ["Extended warranty", "warranty"], ["Discount", "discount"], ["Subsidy", "subsidy"]] as const).map(([label, key]) => <Field label={label} key={key}><Amount value={item[key]} set={value => put(key, value)} /></Field>)}

      </div><label><input type="checkbox" checked={item.includeWarranty} onChange={event => put("includeWarranty", event.target.checked)} /> Include extended warranty in total</label>

      <h3>Terms</h3><Field label="Terms"><textarea rows={2} value={item.terms} onChange={event => put("terms", event.target.value)} /></Field>

      <p>Total <strong>{money(quoteTotal(item))}</strong></p></>;

    }

    if (editor.kind === "booking") {

      const item = editor.item;

      const put = <K extends keyof Booking>(key: K, value: Booking[K]) => setEditor({ kind: "booking", item: { ...item, [key]: value } });

      return <><div className={styles.grid}>

        <Field label="Customer name"><Text value={item.name} set={value => put("name", value)} required /></Field>

        <Field label="Mobile number"><Text type="tel" value={item.phone} set={value => put("phone", value)} required /></Field>

        <Field label="Model"><Select value={item.model} options={models} set={value => put("model", value)} /></Field>

        <Field label="Vehicle VIN"><Text value={item.vin} set={value => put("vin", value)} /></Field>

        <Field label="Booking total"><Amount value={item.total} set={value => put("total", value)} /></Field>

        <Field label="Status"><Select value={item.status} options={item.status === "Delivered" ? ["Delivered"] : ["Draft", "Reserved", "Delivered", "Cancelled"]} set={value => put("status", value)} /></Field>

        <Field label="Purchase type"><Select value={item.method} options={["Full payment", "Bank finance", "Business / fleet"]} set={value => put("method", value)} /></Field>

        {item.quoteId && <p>Quote <strong>{item.quoteId}</strong></p>}

        {item.status === "Cancelled" && <Field label="Cancellation reason"><Text value={item.reason} set={value => put("reason", value)} required /></Field>}

      </div>

      {item.method === "Bank finance" && <div><h3>Bank finance</h3><div className={styles.grid}>

        <Field label="Lender"><Text value={item.lender} set={value => put("lender", value)} /></Field>

        <Field label="Application status"><Select value={item.financeStatus} options={["Not started", "Applied", "Sanctioned", "Disbursed", "Rejected", "Cancelled"]} set={value => put("financeStatus", value)} /></Field>

        <Field label="Sanctioned amount"><Amount value={item.sanctioned} set={value => put("sanctioned", value)} /></Field>

        <Field label="Amount disbursed"><Amount value={item.disbursed} set={value => put("disbursed", value)} /></Field>

        <Field label="Bank reference"><Text value={item.bankReference} set={value => put("bankReference", value)} /></Field>

      </div></div>}

      <details><summary>Exchange details</summary><div className={styles.grid}><Field label="Vehicle or registration"><Text value={item.exchange} set={value => put("exchange", value)} /></Field><Field label="Exchange value"><Amount value={item.exchangeValue} set={value => put("exchangeValue", value)} /></Field></div></details>

      <p>Payments recorded <strong>{money(paid(item.id))}</strong></p></>;

    }

    if (editor.kind === "invoice") {

      const item = editor.item;

      const put = <K extends keyof Invoice>(key: K, value: Invoice[K]) => setEditor({ kind: "invoice", item: { ...item, [key]: value } });

      if (forceDocument) {

        const received = paid(item.bookingId);

        const outstanding = invoiceTotal(item) - received;

        return <Document title="Vehicle Sales Invoice" number={item.number || item.id} date={item.date} name={item.name} detail={`${item.model} · VIN ${item.vin || "Pending"}`} lines={[["Vehicle and charges", item.base], ["Discount", -item.discount], ["Tax", item.tax], ["Round-off", item.rounding]].filter(([, value]) => value !== 0) as [string, number][]} total={invoiceTotal(item)}>

          <p>Payments received <strong>{money(received)}</strong></p>

          <p>{outstanding < 0 ? "Customer credit" : "Balance due"} <strong>{money(Math.abs(outstanding))}</strong></p>

          {item.file && <p>Reference copy: {item.file}</p>}

          {item.replaces && <p>Replaces invoice record {item.replaces}</p>}

          {item.reversalReason && <p><strong>Reversed:</strong> {item.reversalReason}</p>}

          <p>For ARS Motors · Authorized signatory</p>

        </Document>;

      }

      function assignBooking(id: string) {

        const booking = bookings.find(row => row.id === id);

        if (booking) setEditor({ kind: "invoice", item: { ...item, bookingId: id, name: booking.name, model: booking.model, vin: booking.vin, base: booking.total } });

        else put("bookingId", "");

      }

      return <><h3>Customer and booking</h3><div className={styles.grid}>

        <Field label="Invoice source"><Select value={item.kind} options={["Kinetic invoice", "ARS invoice"]} set={value => put("kind", value)} /></Field>

        <Field label="Booking"><select value={item.bookingId} onChange={event => assignBooking(event.target.value)} required><option value="">Choose booking</option>{bookings.filter(row => row.status !== "Cancelled").map(row => <option key={row.id} value={row.id}>{row.id} · {row.name}</option>)}</select></Field>

        {item.bookingId && <p>{item.name} · {item.model} · {item.vin || "VIN pending"}</p>}

        <Field label={item.kind === "Kinetic invoice" ? "Kinetic invoice number" : "ARS invoice number (optional in preview)"}><Text value={item.number} set={value => put("number", value)} /></Field>

        <Field label="Invoice date"><Text type="date" value={item.date} set={value => put("date", value)} required /></Field>

        </div><h3>Charges</h3><div className={styles.grid}><Field label="Amount before discount"><Amount value={item.base} set={value => put("base", value)} /></Field>

        <Field label="Discount"><Amount value={item.discount} set={value => put("discount", value)} /></Field>

        <Field label="Tax amount"><Amount value={item.tax} set={value => put("tax", value)} /></Field>

        <Field label="Round-off (+ or −)"><Amount value={item.rounding} set={value => put("rounding", value)} signed /></Field>

        {item.kind === "Kinetic invoice" && <Field label="Original PDF (optional)"><input type="file" accept="application/pdf" onChange={event => put("file", event.target.files?.[0]?.name || "")} />{item.file && <small>{item.file}</small>}</Field>}

      </div><p>Invoice total <strong>{money(invoiceTotal(item))}</strong></p></>;

    }

    const total = editor.invoice ? invoiceTotal(editor.invoice) : bookings.find(item => item.id === editor.target)?.total || 0;

    const received = paid(editor.target);

    const entries = receipts.filter(row => row.target === editor.target);

    return <><p>{editor.invoice?.number || editor.target} · {received > total ? "Customer credit" : "Balance due"} <strong>{money(Math.abs(total - received))}</strong></p><div className={styles.grid}>

      <Field label={editor.type === "refund" ? "Refund amount" : "Amount received"}><Amount value={payment.amount} set={amount => setPayment({ ...payment, amount })} /></Field>

      <Field label="Method"><Select value={payment.method} options={["Cash", "UPI", "Card", "Bank transfer", "Finance disbursement", "Other"]} set={method => setPayment({ ...payment, method })} /></Field>

      <Field label="Date"><Text type="date" value={payment.date} set={date => setPayment({ ...payment, date })} required /></Field>

      <Field label="Payment reference (optional)"><Text value={payment.reference} set={reference => setPayment({ ...payment, reference })} /></Field>

    </div>{editor.type !== "refund" && received + payment.amount > total && <p className={styles.muted}>Remaining overpayment will be shown as customer credit.</p>}

    {!!entries.length && <details><summary>Payment history</summary><ul>{entries.map(entry => <li key={entry.id}>{dates(entry.date)} · {entry.type === "refund" ? "Refund" : entry.method} · {money(entry.amount)}</li>)}</ul></details>}</>;

  }



  const editorTitle = editor?.kind === "lead" ? "Enquiry details" : editor?.kind === "customer" ? "Customer details" : editor?.kind === "quote" ? "Vehicle quotation" : editor?.kind === "booking" ? "Vehicle booking" : editor?.kind === "invoice" ? "Sales invoice" : editor?.type === "refund" ? "Record refund" : "Record payment";

  const activeItem = editor && editor.kind !== "payment" ? editor.item : null;
  const currentBooking = editor?.kind === "invoice" ? bookings.find(row => row.id === editor.item.bookingId) : null;
  const currentPhone = activeItem && "phone" in activeItem ? activeItem.phone : currentBooking?.phone;
  const linkedBookings = bookings.filter(row => editor?.kind === "invoice" ? row.id === editor.item.bookingId : editor?.kind === "quote" ? row.quoteId === editor.item.id : !!currentPhone && row.phone === currentPhone);
  const linkedQuotes = quotes.filter(row => editor?.kind === "booking" ? row.id === editor.item.quoteId : editor?.kind === "invoice" ? row.id === currentBooking?.quoteId : editor?.kind === "lead" ? row.enquiryId === editor.item.id : !!currentPhone && row.phone === currentPhone);
  const linkedInvoices = invoices.filter(row => linkedBookings.some(booking => booking.id === row.bookingId));
  const locked = editor?.kind === "quote" || editor?.kind === "invoice" ? editor.item.status !== "Draft" : false;

  return <div className={styles.stack}>

    <section className={styles.card} hidden={!!route.record}>

      <div className={styles.row}>

        <label className={styles.field}>Search<div className={styles.row}><Search size={16} aria-hidden="true" /><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Name, number or model" /></div></label>

        {page === "leads" && <Field label="Status"><Select value={filter} options={["All statuses", ...leadStages]} set={setFilter} /></Field>}

        <div className={styles.actions}>

          {page === "sales-invoices" && <button type="button" className={styles.button} onClick={() => newInvoice(undefined, "ARS invoice")}>Create ARS invoice</button>}

          {!serviceRole && <button type="button" className={styles.primary} onClick={add}><Plus size={16} aria-hidden="true" />{labels[page as keyof typeof labels] || "Add record"}</button>}

        </div>

      </div>

      {notice && <p role="status">{notice}</p>}

      {rowCount === 0 && <Blank>No matching records. Change the search or add a record.</Blank>}

      {rowCount > 0 && <RecordTable headers={(page === "leads" ? ["Customer", "Source / model", "Salesperson", "Follow-up", "Status", "Action"] : page === "customers" ? ["Customer", "Phone", "Type", "Vehicles", "Action"] : page === "quotes" ? ["Quote", "Customer / model", "Valid until", "Total", "Status", "Action"] : page === "bookings" ? ["Booking", "Customer / model", "Total", "Received", "Status", "Action"] : ["Invoice", "Customer / model", "Total", "Balance", "Payment", "Action"])}>

          {page === "leads" && rows.map(item => <tr key={item.id}><th scope="row">{item.name}<br/><small>{item.phone}</small></th><td>{item.source}<br/><small>{item.model}</small></td><td>{item.owner}</td><td>{dates(item.followUp || item.rideDate)}</td><td><Status value={item.status} /></td><td><button type="button" className={styles.button} onClick={() => open({ kind: "lead", item })}>Open</button></td></tr>)}

          {page === "customers" && customerRows.map(item => <tr key={item.id}><th scope="row">{item.name}<br/><small>{item.id}</small></th><td>{item.phone}</td><td>{item.company || "Individual"}</td><td>{bookings.filter(row => row.phone === item.phone && row.status === "Delivered").length}</td><td><button type="button" className={styles.button} onClick={() => open({ kind: "customer", item })}>Open</button></td></tr>)}

          {page === "quotes" && quoteRows.map(item => <tr key={item.id}><th scope="row">{item.id}</th><td>{item.name}<br/><small>{item.model}</small></td><td>{dates(item.validUntil)}</td><td>{money(quoteTotal(item))}</td><td><Status value={item.status === "Issued" && item.validUntil && item.validUntil < today() ? "Expired" : item.status} /></td><td><button type="button" className={styles.button} onClick={() => open({ kind: "quote", item })}>Open</button></td></tr>)}

          {page === "bookings" && bookingRows.map(item => <tr key={item.id}><th scope="row">{item.id}</th><td>{item.name}<br/><small>{item.model}</small></td><td>{money(item.total)}</td><td>{money(paid(item.id))}</td><td><Status value={item.status} /></td><td><button type="button" className={styles.button} onClick={() => open({ kind: "booking", item })}>Open</button></td></tr>)}

          {page === "sales-invoices" && invoiceRows.map(item => { const received = paid(item.bookingId); const balance = invoiceTotal(item) - received; return <tr key={item.id}><th scope="row">{item.number || item.id}<br/><small>{item.kind}</small></th><td>{item.name}<br/><small>{item.model}</small></td><td>{money(invoiceTotal(item))}</td><td>{balance < 0 ? `${money(-balance)} credit` : money(balance)}</td><td><Status value={item.status !== "Issued" ? item.status : received === 0 ? "Unpaid" : balance > 0 ? "Part paid" : "Paid"} /></td><td><button type="button" className={styles.button} onClick={() => open({ kind: "invoice", item })}>Open</button></td></tr>; })}

      </RecordTable>}

    </section>

    {route.record && !activeEditor && <section className={styles.card}><p role="status">{error || "Opening record…"}</p><button className={styles.button} onClick={() => { if (draft.canLeave()) finish(""); }}>Back to list</button></section>}

    {editor && activeEditor && <section className={styles.card} aria-label={editorTitle}>

      <div className={styles.row}><h2 ref={editorHeading} tabIndex={-1}>{editorTitle}</h2><button type="button" className={styles.button} onClick={() => { if (draft.canLeave()) finish(""); }}>Back to list</button></div>

      {(editor.kind === "quote" || editor.kind === "invoice") && <label className={styles.field}>Open saved document<select value={editor.item.id} onChange={event => {
        if (!draft.canLeave()) return;
        if (editor.kind === "quote") { const item = quotes.find(row => row.id === event.target.value); if (item) open({kind:"quote",item}); }
        else { const item = invoices.find(row => row.id === event.target.value); if (item) open({kind:"invoice",item}); }
      }}><option value={editor.item.id}>{editor.item.id} · Current document</option>{(editor.kind === "quote" ? quotes : invoices).filter(row => row.id !== editor.item.id).map(row => <option key={row.id} value={row.id}>{row.id} · {row.name} · {row.status}</option>)}</select></label>}
      {(editor.kind === "quote" || editor.kind === "invoice") && <p className={styles.documentStatus}><Status value={editor.item.status}/><span>{editor.item.id}</span>{draft.dirty && <span>Unsaved changes</span>}{editor.kind === "invoice" && <span>Received {money(paid(editor.item.bookingId))} · Balance {money(Math.max(0, invoiceTotal(editor.item) - paid(editor.item.bookingId)))}</span>}</p>}
      {editor.kind !== "payment" && <nav className={styles.actions} aria-label="Linked records">
        {customers.filter(row => !!currentPhone && row.phone === currentPhone).map(item => <button type="button" className={styles.button} key={item.id} onClick={() => go("customers", { kind: "customer", item })}>Customer {item.id}</button>)}
        {linkedQuotes.map(item => <button type="button" className={styles.button} key={item.id} onClick={() => go("quotes", { kind: "quote", item })}>Quotation {item.id}</button>)}
        {linkedBookings.map(item => <button type="button" className={styles.button} key={item.id} onClick={() => go("bookings", { kind: "booking", item })}>Booking {item.id}</button>)}
        {linkedInvoices.map(item => <button type="button" className={styles.button} key={item.id} onClick={() => go("sales-invoices", { kind: "invoice", item })}>Invoice {item.number || item.id}</button>)}
        {editor.kind === "quote" && editor.item.enquiryId && <button type="button" className={styles.button} onClick={() => { const item = leads.find(row => row.id === editor.item.enquiryId); if (item) go("leads", {kind:"lead",item}); }}>Source enquiry</button>}
        {admin && editor.kind === "invoice" && getPreviewInvoices().some(row => row.id === editor.item.id) && <Link className={styles.button} href={route.related("journals", editor.item.id)}>Accounting entry</Link>}
      </nav>}
      {locked && <div className={styles.documentNotice}><p>This document has been issued. Create an editable draft to correct its details.</p>{!serviceRole && <button type="button" className={styles.primary} onClick={() => {
        if (editor.kind === "invoice") open({ kind: "invoice", item: { ...editor.item, id: ref("INV"), status: "Draft", number: "", replaces: editor.item.id } });
        else if (editor.kind === "quote") open({ kind: "quote", item: { ...editor.item, id: ref("QUO"), status: "Draft", parent: editor.item.id } });
      }}>Edit as new draft</button>}</div>}
      <EditorLayout document={editor.kind === "quote" || editor.kind === "invoice"}><form className={styles.stack} onSubmit={save}>

        {readOnlyLead ? <><Blank>The assigned salesperson or Admin can update this enquiry.</Blank><fieldset disabled className={styles.stack}>{renderForm()}</fieldset></> : <fieldset disabled={locked} className={styles.stack}>{renderForm()}</fieldset>}

        {editor.kind === "invoice" && reversalReason !== null && <div className={styles.stack}>

          <Field label="Reason for reversing the invoice"><Text value={reversalReason} set={setReversalReason} /></Field>

          <div className={styles.actions}>

            <button type="button" className={styles.primary} disabled={!reversalReason.trim()} onClick={() => {

              const original = { ...editor.item, status: "Reversed", reversalReason: reversalReason.trim() };

              const posting = getPreviewInvoices().find(invoice => invoice.id === original.id);

              if (isPreviewPeriodClosed(today())) { setError("Reopen the accounting period before reversing this invoice."); return; }

              if (posting) {

                recordPreviewInvoice({ id: original.id + "-reversal", reference: original.number + " reversal", date: today(), kind: "sale",

                  base: original.discount - original.base, tax: -original.tax, total: -invoiceTotal(original), advanceApplied: -(posting.advanceApplied ?? 0) });

              }

              setInvoices(items => upsert(items, original));

              const { reversalReason: _, ...fields } = original;

              open({ kind: "invoice", item: { ...fields, id: ref("INV"), number: "", status: "Draft", replaces: original.id } });

              setNotice("Invoice reversed in the preview. Review the replacement draft.");

            }}>Confirm reversal</button>

            <button type="button" className={styles.button} onClick={() => setReversalReason(null)}>Cancel reversal</button>

          </div>

        </div>}

        {error && <p role="alert">{error}</p>}

        <div className={styles.actions}>

          {!serviceRole && !readOnlyLead && !locked && <button type="submit" className={styles.primary} value="save">{editor.kind === "payment" ? editor.type === "refund" ? "Save refund" : "Save payment" : editor.kind === "quote" || editor.kind === "invoice" ? "Save draft" : "Save"}</button>}

          {editor.kind === "lead" && !readOnlyLead && !["Lost", "Archived", "Converted"].includes(editor.item.status) && <button type="submit" className={styles.button} value="quote">Save and prepare quote <ArrowUpRight size={15} aria-hidden="true" /></button>}

          {(editor.kind === "quote" || editor.kind === "invoice") && !locked && <><button type="submit" className={styles.button} value="issue">{editor.kind === "quote" ? "Issue quotation" : editor.item.kind === "Kinetic invoice" ? "Record invoice" : "Issue ARS invoice"}</button></>}

          {(editor.kind === "quote" || editor.kind === "invoice") && <button type="button" className={styles.button} onClick={event => { void printDocument(event.currentTarget.closest("section")?.querySelector("[data-paper]") || null).catch(error => setError(error.message)); }}><Printer size={16} aria-hidden="true" /> Print</button>}

          {editor.kind === "quote" && locked && <button type="button" className={styles.button} onClick={() => open({ kind: "quote", item: { ...editor.item, id: ref("QUO"), status: "Draft", parent: editor.item.id } })}>Create revision</button>}

          {editor.kind === "quote" && editor.item.status === "Issued" && editor.item.validUntil >= today() && <button type="button" className={styles.button} onClick={() => { const item = { ...editor.item, status: "Accepted" }; setQuotes(items => upsert(items, item)); open({ kind: "quote", item }); }}>Mark accepted</button>}

          {editor.kind === "quote" && editor.item.status === "Accepted" && <button type="button" className={styles.primary} onClick={() => newBooking(editor.item)}>Create booking</button>}

          {editor.kind === "booking" && bookings.some(row => row.id === editor.item.id) && <>

            {editor.item.status !== "Cancelled" && <button type="button" className={styles.button} onClick={() => openPayment(editor.item.id)}>Record payment</button>}

            {admin && paid(editor.item.id) > 0 && <button type="button" className={styles.button} onClick={() => openPayment(editor.item.id, undefined, "refund")}>Record refund</button>}

            {editor.item.status === "Delivered" && <button type="button" className={styles.button} onClick={() => newInvoice(editor.item)}>Prepare invoice</button>}

          </>}

          {editor.kind === "invoice" && editor.item.status === "Issued" && <>

            <button type="button" className={styles.button} onClick={() => openPayment(editor.item.bookingId, editor.item)}>Record payment</button>

            {admin && paid(editor.item.bookingId) > 0 && <button type="button" className={styles.button} onClick={() => openPayment(editor.item.bookingId, editor.item, "refund")}>Record refund</button>}

            {admin && reversalReason === null && <button type="button" className={styles.button} onClick={() => setReversalReason("")}>Reverse and replace</button>}

          </>}

        </div>

      </form>
      {(editor.kind === "quote" || editor.kind === "invoice") && <div className={styles.documentCanvas}>{renderForm(true)}</div>}</EditorLayout>
    </section>}

  </div>;

}



function Document({ title, number, date, name, detail, lines, total, children }: { title: string; number: string; date: string; name: string; detail: string; lines: readonly (readonly [string, number])[]; total: number; children: ReactNode }) {

  return <article className={styles.documentPaper} data-paper>
    <header className={styles.documentHeader}><img src="/assets/logo/ars-motors.png" alt="ARS Motors" width={170}/><div><h3>{title}</h3><strong>ARS MOTORS</strong><p>Seelanaickenpatti, Salem</p></div></header>
    <div className={styles.documentCustomer} data-print-row><div><small>Billed to</small><strong>{name || "Customer name"}</strong><p>{detail}</p></div><div><p>Document no. <strong>{number}</strong></p><p>Date {dates(date)}</p></div></div>
    <table><thead><tr><th>#</th><th>Product / service</th><th>Qty</th><th>Rate (₹)</th><th>Amount (₹)</th></tr></thead><tbody>{lines.map(([label,value],index)=><tr key={label}><td>{index+1}</td><td>{label}</td><td>1</td><td>{money(value)}</td><td>{money(value)}</td></tr>)}</tbody></table>
    <div className={styles.documentTotals} data-print-totals><p data-total>Total payable <strong>{money(total)}</strong></p>{children}</div>
    <footer className={styles.documentFooter}><div><strong>Terms and conditions</strong><p>Charges and work are as agreed with the customer.</p><p>Please keep this document for your records.</p></div><div><strong>For ARS MOTORS</strong><p className={styles.signatureLine}>Authorised signatory</p></div></footer>
  </article>;

}
