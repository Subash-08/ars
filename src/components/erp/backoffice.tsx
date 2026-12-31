"use client";

import { useEffect, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { ArrowDownToLine, ArrowRight, Check, Globe, Plus } from "lucide-react";
import { closePreviewPeriod, getEmptyPreviewInvoices, getEmptyPreviewReceipts, getPreviewInvoices, getPreviewReceipts, subscribePreviewInvoices } from "./preview-invoices";
import { useRecordRoute } from "./record-route";
import { RecordTable } from "./record-table";
import styles from "./erp.module.css";

type Group = "Assets" | "Liabilities" | "Equity" | "Income" | "Expenses";
type Account = { code: string; name: string; group: Group };
type Line = { account: string; paise: number };
type Entry = { id: string; date: string; memo: string; kind: string; lines: Line[]; reference?: string };
type ContentStatus = "Draft" | "Scheduled" | "Published" | "Archived";
type ContentItem = { id: string; kind: string; values: Record<string, string>; status: ContentStatus; revision: number };

const accountList: [string, string, Group][] = [
  ["1000", "Payment accounts", "Assets"], ["1100", "Customer balances", "Assets"],
  ["1200", "Vehicles and parts in stock", "Assets"], ["1500", "Equipment and fixed assets", "Assets"],
  ["2000", "Supplier balances", "Liabilities"], ["2100", "GST payable", "Liabilities"],
  ["2200", "Business loans", "Liabilities"], ["2300", "Booking advances", "Liabilities"],
  ["3000", "Owner capital", "Equity"], ["4000", "Vehicle sales", "Income"],
  ["4100", "Service income", "Income"], ["5000", "Stock used or sold", "Expenses"],
  ["5100", "Rent and utilities", "Expenses"], ["5200", "Workshop expenses", "Expenses"], ["5300", "Other expenses", "Expenses"],
  ["5400", "Invoice rounding", "Expenses"],
];
const initialAccounts = accountList.map(([code, name, group]) => ({ code, name, group }));

const sampleLedger: [string, string, string, string, [string, number][]][] = [
  ["2026-12-01", "Opening balances", "Opening balances", "", [["1000", 185000], ["1200", 348000], ["1500", 125000], ["2000", -46000], ["2200", -100000], ["3000", -512000]]],
  ["2026-12-14", "X3 Pro · Kinetic invoice", "Sale", "KG-0038", [["1100", 93450], ["4000", -89000], ["2100", -4450], ["5000", 71000], ["1200", -71000]]],
  ["2026-12-14", "Payment for KG-0038", "Receipt", "KG-0038", [["1000", 80000], ["1100", -80000]]],
  ["2026-12-18", "Periodic service and parts", "Service", "SI-0026", [["1100", 2360], ["4100", -2000], ["2100", -360], ["5000", 720], ["1200", -720]]],
  ["2026-12-18", "Part payment for SI-0026", "Receipt", "SI-0026", [["1000", 1000], ["1100", -1000]]],
  ["2026-12-20", "Workshop utilities", "Expense", "EXP-0001", [["5100", 4250], ["1000", -4250]]],
  ["2026-12-21", "Replacement parts received on credit", "Purchase", "SUP-0093", [["1200", 12500], ["2000", -12500]]],
];
const initialEntries: Entry[] = sampleLedger.map(([date, memo, kind, reference, lines], index) => ({
  id: "J-" + String(index + 1).padStart(4, "0"), date, memo, kind, reference,
  lines: lines.map(([account, rupees]) => ({ account, paise: rupees * 100 })),
}));

type Field = [key: string, label: string, type?: "long" | "date" | "email" | "model"];
const title: Field = ["title", "Title"];
const slug: Field = ["slug", "URL slug"];
const summary: Field = ["summary", "Summary", "long"];
const body: Field = ["body", "Content", "long"];
const seo: Field[] = [["seoTitle", "SEO title"], ["seoDescription", "SEO description", "long"]];
const contentKinds: Record<string, Field[]> = {
  Vehicles: [title, slug, ["model", "Linked stock model", "model"], ["category", "Category"], ["price", "Public listed price"], ["range", "Range"], ["speed", "Top speed"], ["battery", "Battery"], ["payload", "Payload"], ["motor", "Motor"], ["warranty", "Public warranty text"], body],
  Categories: [title, slug, summary],
  Offers: [title, ["benefit", "Offer benefit"], ["validTill", "Valid until", "date"], summary, ["terms", "Terms", "long"]],
  Banners: [["title", "Headline"], summary, ["ctaText", "Button label"], ["ctaLink", "Button link"]],
  "Delivery stories": [["title", "Customer display name"], ["location", "Location"], ["body", "Customer story", "long"]],
  Testimonials: [["title", "Customer display name"], ["location", "Location"], ["body", "Customer quote", "long"]],
  About: [title, summary, body, ...seo],
  FAQs: [["title", "Question"], ["body", "Answer", "long"]],
  "Showroom details": [["title", "Showroom name"], ["address", "Address"], ["phone", "Phone"], ["hours", "Opening hours"], ["map", "Directions URL"]],
  "Contact details": [title, ["phone", "Phone"], ["email", "Email", "email"], ["whatsapp", "WhatsApp contact"]],
  Brochures: [title, ["model", "Related model", "model"], summary],
  Blog: [title, slug, ["category", "Category"], ["author", "Author"], summary, body, ...seo],
};
const initialContent: ContentItem[] = [
  { id: "c-1", kind: "Vehicles", values: { title: "E-Luna X3 Pro", slug: "x3-pro", model: "X3 Pro", category: "E-Luna" }, status: "Published", revision: 2 },
  { id: "c-2", kind: "Vehicles", values: { title: "E-Luna X5 Pro", slug: "x5-pro", model: "X5 Pro", category: "E-Luna" }, status: "Draft", revision: 1 },
  { id: "c-3", kind: "Vehicles", values: { title: "E-Luna X3 Plus", slug: "x3-plus", model: "X3 Plus", category: "E-Luna" }, status: "Published", revision: 1 },
  { id: "c-4", kind: "Categories", values: { title: "E-Luna", slug: "e-luna" }, status: "Published", revision: 1 },
  { id: "c-5", kind: "Banners", values: { title: "Book a test ride in Salem", ctaText: "Book a test ride", ctaLink: "/book-test-ride" }, status: "Draft", revision: 1 },
  { id: "c-6", kind: "Showroom details", values: { title: "Seelanaickenpatti", address: "Seelanaickenpatti, Salem" }, status: "Draft", revision: 1 },
  { id: "c-7", kind: "Blog", values: { title: "Getting ready for your first E-Luna service", slug: "first-e-luna-service", category: "Ownership", summary: "What to bring and what our workshop team checks.", body: "Bring your vehicle details, current odometer reading and any service records. Tell the workshop team about anything you have noticed on the road." }, status: "Draft", revision: 1 },
];

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
const money = (paise: number) => inr.format(paise / 100);
const dateToday = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" });

function Table({ headers, children }: { headers: string[]; children: ReactNode }) {
  return <RecordTable headers={headers}>{children}</RecordTable>;
}

function Empty({ children }: { children: ReactNode }) {
  return <p className={styles.muted} role="status">{children}</p>;
}

function exportReport(name: string, rows: string[][]) {
  const csv = rows.map(row => row.map(value => '"' + (/^\s*[=+@-]/.test(value) && !/^-?\d+(?:\.\d+)?$/.test(value) ? "'" : "") + value.replaceAll('"', '""') + '"').join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name + ".csv";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

type DraftLine = { account: string; debit: string; credit: string };
type Editor = "Opening balances" | "Adjustment" | "Expense" | "Supplier payment" | "Account";
const newLine = (): DraftLine => ({ account: "", debit: "", credit: "" });

function JournalForm({ kind, accounts, onPost, onCancel }: {
  kind: Exclude<Editor, "Account">;
  accounts: Account[];
  onPost: (entry: Omit<Entry, "id">) => string | void;
  onCancel: () => void;
}) {
  const [lines, setLines] = useState<DraftLine[]>([newLine(), newLine()]);
  const [error, setError] = useState("");
  const sum = (key: "debit" | "credit") => lines.reduce((total, line) => total + Math.round(Number(line[key]) * 100), 0);
  const update = (index: number, key: keyof DraftLine, value: string) => setLines(current => current.map((line, i) => i === index ? { ...line, [key]: value } : line));
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const data = new FormData(event.currentTarget);
    const date = String(data.get("date"));
    const memo = String(data.get("memo")).trim();
    const reference = String(data.get("reference") || "").trim();
    if (date > dateToday()) return setError("Choose today or an earlier posting date.");
    if (!memo) return setError("Add a description for this entry.");
    if (kind === "Expense" || kind === "Supplier payment") {
      const amount = Math.round(Number(data.get("amount")) * 100);
      if (!Number.isSafeInteger(amount) || amount <= 0) return setError("Enter a valid expense amount.");
      const lines = kind === "Expense"
        ? [{ account: String(data.get("account")), paise: amount }, { account: String(data.get("payment")), paise: -amount }]
        : [{ account: "2000", paise: amount }, { account: "1000", paise: -amount }];
      const errorMessage = onPost({ date, memo, reference, kind, lines });
      if (errorMessage) setError(errorMessage);
      return;
    }
    if (!sum("debit") || sum("debit") !== sum("credit")) return setError("Debit and credit totals must match and be greater than zero.");
    if (lines.some(line => !line.account || (Number(line.debit) > 0) === (Number(line.credit) > 0))) return setError("Choose an account and enter either a debit or a credit on each line.");
    const errorMessage = onPost({ date, memo, reference, kind, lines: lines.map(line => ({ account: line.account, paise: Math.round((Number(line.debit) - Number(line.credit)) * 100) })) });
    if (errorMessage) setError(errorMessage);
  }
  return <form className={styles.card + " " + styles.stack} onSubmit={submit}>
    <h2>{kind === "Opening balances" ? "Set opening balances" : kind === "Expense" ? "Record expense" : kind === "Supplier payment" ? "Record supplier payment" : "Add journal adjustment"}</h2>
    <div className="grid gap-3 sm:grid-cols-3">
      <label className={styles.field}>Posting date<input name="date" type="date" defaultValue={dateToday()} required /></label>
      <label className={styles.field}>Description<input name="memo" required maxLength={100} defaultValue={kind === "Opening balances" ? kind : ""} /></label>
      <label className={styles.field}>{kind === "Supplier payment" ? "Supplier bill reference" : "Reference (optional)"}<input name="reference" maxLength={60} required={kind === "Supplier payment"} /></label>
    </div>
    {kind === "Expense" ? <div className="grid gap-3 sm:grid-cols-3">
      <label className={styles.field}>Expense account<select name="account">{accounts.filter(account => account.group === "Expenses").map(account => <option key={account.code} value={account.code}>{account.name}</option>)}</select></label>
      <label className={styles.field}>Payment<select name="payment"><option value="1000">Paid from payment account</option><option value="2000">Due to supplier</option></select></label>
      <label className={styles.field}>Amount (₹)<input name="amount" type="number" min="0.01" max="999999999" step=".01" inputMode="decimal" required /></label>
    </div> : kind === "Supplier payment" ? <label className={styles.field}>Amount paid (₹)<input name="amount" type="number" min="0.01" max="999999999" step=".01" inputMode="decimal" required /></label> : <>
      {lines.map((line, index) => <div key={index} className="grid items-end gap-3 sm:grid-cols-[2fr_1fr_1fr_auto]">
        <label className={styles.field}>Account<select value={line.account} onChange={event => update(index, "account", event.target.value)} required>
          <option value="">Choose account</option>{accounts.filter(account => kind !== "Opening balances" || !["Income", "Expenses"].includes(account.group)).map(account => <option key={account.code} value={account.code}>{account.code} · {account.name}</option>)}
        </select></label>
        <label className={styles.field}>Debit (₹)<input type="number" min="0" max="999999999" step=".01" inputMode="decimal" value={line.debit} onChange={event => update(index, "debit", event.target.value)} /></label>
        <label className={styles.field}>Credit (₹)<input type="number" min="0" max="999999999" step=".01" inputMode="decimal" value={line.credit} onChange={event => update(index, "credit", event.target.value)} /></label>
        <button className={styles.button} type="button" disabled={lines.length === 2} onClick={() => setLines(current => current.filter((_, i) => i !== index))} aria-label={"Remove line " + (index + 1)}>Remove</button>
      </div>)}
      <div className={styles.actions}><button className={styles.button} type="button" onClick={() => setLines(current => [...current, newLine()])}><Plus size={16} /> Add line</button><span>Debits {money(sum("debit"))} · Credits {money(sum("credit"))}</span></div>
    </>}
    {error && <p role="alert" className="text-red-700">{error}</p>}
    <div className={styles.actions}><button className={styles.primary} type="submit">Post preview entry</button><button className={styles.button} type="button" onClick={onCancel}>Cancel</button></div>
  </form>;
}

function netBalance(code: string, entries: Entry[]) {
  return entries.reduce((total, entry) => total + entry.lines.reduce((sum, line) => sum + (line.account === code ? line.paise : 0), 0), 0);
}

function accountTotal(group: Group, entries: Entry[], accounts: Account[]) {
  return accounts.filter(account => account.group === group).reduce((sum, account) => sum + netBalance(account.code, entries), 0);
}

function Reports({ page, entries, accounts }: { page: string; entries: Entry[]; accounts: Account[] }) {
  const [from, setFrom] = useState("2026-12-01");
  const [to, setTo] = useState("");
  const allDates = entries.map(entry => entry.date).sort();
  const endDate = to || allDates.at(-1) || dateToday();
  const cumulative = entries.filter(entry => entry.date <= endDate);
  const period = cumulative.filter(entry => !from || entry.date >= from);
  const income = -accountTotal("Income", period, accounts);
  const expenses = accountTotal("Expenses", period, accounts);
  const liabilities = -accountTotal("Liabilities", cumulative, accounts);
  const profitToDate = -accountTotal("Income", cumulative, accounts) - accountTotal("Expenses", cumulative, accounts);
  const amounts = (group: Group, list: Entry[], sign: number) => accounts.filter(account => account.group === group)
    .map(account => ({ name: account.name, amount: sign * netBalance(account.code, list) })).filter(row => row.amount);
  const trial = accounts.map(account => ({ name: account.name, amount: netBalance(account.code, cumulative) })).filter(row => row.amount);
  const report = page === "profit-loss" ? [
    ...amounts("Income", period, -1), { name: "Total income", amount: income },
    ...amounts("Expenses", period, 1), { name: "Total expenses", amount: expenses }, { name: "Profit or loss", amount: income - expenses },
  ] : [
    ...amounts("Assets", cumulative, 1), { name: "Total assets", amount: accountTotal("Assets", cumulative, accounts) },
    ...amounts("Liabilities", cumulative, -1), { name: "Total liabilities", amount: liabilities },
    ...amounts("Equity", cumulative, -1), { name: "Profit or loss to date", amount: profitToDate },
    { name: "Total liabilities and equity", amount: liabilities - accountTotal("Equity", cumulative, accounts) + profitToDate },
  ];
  const debit = trial.reduce((sum, row) => sum + Math.max(0, row.amount), 0);
  const credit = trial.reduce((sum, row) => sum + Math.max(0, -row.amount), 0);
  const rows = page === "trial-balance" ? [
    ["Account", "Debit (INR)", "Credit (INR)"], ...trial.map(row => [row.name, (Math.max(0, row.amount) / 100).toFixed(2), (Math.max(0, -row.amount) / 100).toFixed(2)]), ["Total", (debit / 100).toFixed(2), (credit / 100).toFixed(2)],
  ] : [["Account", "Amount (INR)"], ...report.map(row => [row.name, (row.amount / 100).toFixed(2)])];
  return <section className={styles.card + " " + styles.stack}>
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className={styles.actions}>
        {page === "profit-loss" && <label className={styles.field}>From<input type="date" value={from} max={endDate} onChange={event => setFrom(event.target.value)} /></label>}
        <label className={styles.field}>{page === "profit-loss" ? "To" : "As at"}<input type="date" min={page === "profit-loss" ? from || undefined : undefined} value={endDate} onChange={event => setTo(event.target.value)} /></label>
      </div>
      <button className={styles.button} onClick={() => exportReport(page, rows)}><ArrowDownToLine size={16} /> Export CSV</button>
    </div>
    {page === "trial-balance" ? <Table headers={["Account", "Debit", "Credit"]}>
      {trial.map(row => <tr key={row.name}><th scope="row">{row.name}</th><td>{row.amount > 0 ? money(row.amount) : "—"}</td><td>{row.amount < 0 ? money(-row.amount) : "—"}</td></tr>)}
      <tr><th scope="row">Total</th><td>{money(debit)}</td><td>{money(credit)}</td></tr>
    </Table> : <Table headers={["Account", "Amount"]}>
      {report.map(row => <tr key={row.name}><th scope="row">{row.name}</th><td>{money(row.amount)}</td></tr>)}
    </Table>}
    {!(page === "profit-loss" ? period : cumulative).length && <Empty>No entries for the selected dates.</Empty>}
  </section>;
}

function EntryLines({ entry, accounts }: { entry: Entry; accounts: Account[] }) {
  return <Table headers={["Account", "Debit", "Credit"]}>{entry.lines.map((line, i) => <tr key={i}>
    <th scope="row">{accounts.find(account => account.code === line.account)?.name || line.account}</th>
    <td>{line.paise > 0 ? money(line.paise) : "—"}</td>
    <td>{line.paise < 0 ? money(-line.paise) : "—"}</td>
  </tr>)}</Table>;
}

function Finance({ page, entries, accounts, addEntry, addLedger, onNavigate, closedThrough, setClosedThrough }: {
  page: string;
  entries: Entry[];
  accounts: Account[];
  addEntry: (entry: Omit<Entry, "id">) => string | void;
  addLedger: (account: Account) => void;
  onNavigate?: (page: string) => void;
  closedThrough: string;
  setClosedThrough: (date: string) => void;
}) {
  const route = useRecordRoute(page);
  const [query, setQuery] = useState("");
  const [activeCode, setActiveCode] = useState("");
  const [editor, setEditor] = useState<Editor | null>(null);
  const [selected, setSelected] = useState<Entry | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [reversal, setReversal] = useState(false);
  useEffect(() => {
    setSelected(entries.find(entry => entry.id === route.record) || null);
    const forms: Record<string, Editor> = { "new-expense": "Expense", "new-account": "Account", "new-adjustment": "Adjustment", "new-supplier-payment": "Supplier payment", "new-opening-balances": "Opening balances" };
    setEditor(forms[route.record] || null);
  }, [route.record, entries]);
  const active = accounts.find(account => account.code === activeCode);
  const opening = entries.find(entry => entry.kind === "Opening balances" && !entries.some(reversalEntry => reversalEntry.kind === "Reversal" && reversalEntry.reference === entry.id));
  const filtered = entries.filter(entry => (page !== "expenses" || ["Expense", "Supplier payment", "Purchase"].includes(entry.kind))
    && (page !== "accounts" || !active || entry.lines.some(line => line.account === active.code))
    && [entry.id, entry.memo, entry.kind, entry.reference].join(" ").toLowerCase().includes(query.toLowerCase().trim()));

  function edit(next: Editor | null) {
    route.navigate(next ? "new-" + next.toLowerCase().replaceAll(" ", "-") : "");
    setEditor(next);
    setSelected(null);
    setError("");
    setNotice("");
  }
  function post(entry: Omit<Entry, "id">) {
    const errorMessage = addEntry(entry);
    if (errorMessage) return errorMessage;
    edit(null);
    setNotice("Preview entry posted.");
  }
  function addAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const code = String(data.get("code")).trim();
    const name = String(data.get("name")).trim();
    if (!name || accounts.some(account => account.code === code || account.name.toLowerCase() === name.toLowerCase())) return setError("Enter a name and code that aren’t already used.");
    addLedger({ name, code, group: data.get("group") as Group });
    edit(null);
    setNotice("Preview account added.");
  }

  if (page === "accounting") return <div className={styles.stack}>
    <div className="grid gap-3 sm:grid-cols-3">
      {[["Income", money(-accountTotal("Income", entries, accounts))], ["Expenses", money(accountTotal("Expenses", entries, accounts))], ["Outstanding from customers", money(netBalance("1100", entries))]].map(([label, value]) => <article key={label} className={styles.card}><span className={styles.muted}>{label}</span><h2 className="mt-2 text-2xl font-semibold">{value}</h2></article>)}
    </div>
    <section className={styles.card + " " + styles.stack}><h2>Accounting reports</h2><div className={styles.actions}>
      {[["accounts", "Account ledgers"], ["journals", "Journal entries"], ["trial-balance", "Trial balance"], ["profit-loss", "Profit and loss"], ["balance-sheet", "Balance sheet"], ["expenses", "Expenses"]].map(([route, label]) =>
        onNavigate
          ? <button key={route} className={styles.button} onClick={() => onNavigate(route)}>{label}<ArrowRight size={15} /></button>
          : <a key={route} className={styles.button} href={"?page=" + route}>{label}<ArrowRight size={15} /></a>)}
    </div></section>
    <section className={styles.card + " " + styles.stack}>
      <h2>Opening balances</h2>
      <p className={styles.muted}>Enter balances for assets, stock, supplier dues, loans and owner capital when the books start.</p>
      {opening && <><p>{opening.date} · {opening.id}</p><EntryLines entry={opening} accounts={accounts} /></>}
      {!opening && <div className={styles.actions}><button className={styles.primary} onClick={() => edit("Opening balances")}>Set opening balances</button></div>}
    </section>
    <section className={styles.card + " " + styles.stack}>
      <h2>Accounting period</h2>
      <p className={styles.muted}>{closedThrough ? "Entries dated on or before " + closedThrough + " are closed." : "The books are open for posting."}</p>
      <form className={styles.actions} onSubmit={event => {
        event.preventDefault();
        const date = String(new FormData(event.currentTarget).get("closedThrough"));
        if (!date || date > dateToday()) return;
        setClosedThrough(date);
        setNotice("The preview books are closed through " + date + ".");
      }}>
        <label className={styles.field}>Close through<input type="date" name="closedThrough" max={dateToday()} defaultValue={closedThrough} required /></label>
        <button className={styles.button}>Close period</button>
        {closedThrough && <button className={styles.button} type="button" onClick={() => { setClosedThrough(""); setNotice("The preview books were reopened."); }}>Reopen period</button>}
      </form>
    </section>
    {notice && <p role="status">{notice}</p>}
    {editor === "Opening balances" && <JournalForm kind={editor} accounts={accounts} onPost={post} onCancel={() => edit(null)} />}
  </div>;

  return <div className={styles.stack}>
    <section hidden={!!route.record} className={styles.card + " " + styles.stack}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <label className={styles.field}>Search<input value={query} onChange={event => setQuery(event.target.value)} placeholder={page === "accounts" && !active ? "Find an account" : "Reference or description"} /></label>
        <button className={styles.primary} onClick={() => edit(page === "expenses" ? "Expense" : page === "accounts" ? "Account" : "Adjustment")}><Plus size={16} />{page === "expenses" ? "Record expense" : page === "accounts" ? "Add account" : "Add adjustment"}</button>
      </div>
      {page === "expenses" && <div className={styles.actions}>
        <span>Supplier balances · <strong>{money(-netBalance("2000", entries))}</strong></span>
        <button className={styles.button} onClick={() => edit("Supplier payment")}>Record supplier payment</button>
      </div>}
      {page === "accounts" && <label className={styles.field}>Account<select value={activeCode} onChange={event => { setActiveCode(event.target.value); setSelected(null); }}>
        <option value="">All accounts</option>{accounts.map(account => <option key={account.code} value={account.code}>{account.code} · {account.name}</option>)}
      </select></label>}
      {page === "accounts" && !active ? <Table headers={["Code", "Account", "Type", "Balance"]}>
        {accounts.filter(account => [account.name, account.code, account.group].join(" ").toLowerCase().includes(query.trim().toLowerCase())).map(account => {
          const amount = netBalance(account.code, entries);
          return <tr key={account.code}><td>{account.code}</td><th scope="row"><button className={styles.button} onClick={() => { setActiveCode(account.code); setQuery(""); }}>{account.name}</button></th><td>{account.group}</td><td>{money(Math.abs(amount))}{amount ? amount > 0 ? " Dr" : " Cr" : ""}</td></tr>;
        })}
      </Table> : <>
        {active && <h3>{active.name}</h3>}
        <Table headers={active ? ["Date", "Entry", "Description", "Debit", "Credit", ""] : ["Date", "Entry", "Description", "Type", "Amount", ""]}>
          {[...filtered].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).map(entry => {
            const amount = active ? netBalance(active.code, [entry]) : entry.lines.filter(line => line.paise > 0).reduce((sum, line) => sum + line.paise, 0);
            return <tr key={entry.id}><td>{entry.date}</td><th scope="row">{entry.id}</th><td>{entry.memo}{entry.reference ? <small className={styles.muted}> · {entry.reference}</small> : null}</td>
              {active ? <><td>{amount > 0 ? money(amount) : "—"}</td><td>{amount < 0 ? money(-amount) : "—"}</td></> : <><td>{entry.kind}</td><td>{money(amount)}</td></>}
              <td><button className={styles.button} onClick={() => { route.navigate(entry.id); setSelected(entry); setEditor(null); setReversal(false); setError(""); }}>View</button></td></tr>;
          })}
        </Table>
        {!filtered.length && <Empty>No entries match your search.</Empty>}
      </>}
    </section>
    {notice && <p role="status">{notice}</p>}{error && <p role="alert" className="text-red-700">{error}</p>}
    {editor && editor !== "Account" && <JournalForm key={editor} kind={editor} accounts={accounts} onPost={post} onCancel={() => edit(null)} />}
    {editor === "Account" && <form className={styles.card + " " + styles.stack} onSubmit={addAccount}>
      <h2>New ledger account</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className={styles.field}>Account code<input name="code" inputMode="numeric" pattern="[0-9]{4,8}" required /></label>
        <label className={styles.field}>Account name<input name="name" required maxLength={80} /></label>
        <label className={styles.field}>Type<select name="group">{["Assets", "Liabilities", "Equity", "Income", "Expenses"].map(group => <option key={group}>{group}</option>)}</select></label>
      </div>
      <div className={styles.actions}><button type="submit" className={styles.primary}>Save account</button><button type="button" className={styles.button} onClick={() => edit(null)}>Cancel</button></div>
    </form>}
    {selected && <section className={styles.card + " " + styles.stack}>
      <h2>{selected.id} · {selected.memo}</h2><p className={styles.muted}>{selected.date} · {selected.kind}{selected.reference ? " · " + selected.reference : ""}</p>
      <EntryLines entry={selected} accounts={accounts} />
      {reversal ? <form className={styles.stack} onSubmit={event => {
        event.preventDefault();
        const values = new FormData(event.currentTarget);
        const date = String(values.get("date"));
        const reason = String(values.get("reason")).trim();
        if (!reason || date > dateToday() || date < selected.date) return setError("Choose a valid date and enter the reason for the reversal.");
        const errorMessage = post({ date, kind: "Reversal", reference: selected.id, memo: "Reverse " + selected.id + " · " + reason, lines: selected.lines.map(line => ({ ...line, paise: -line.paise })) });
        if (errorMessage) setError(errorMessage);
      }}>
        <label className={styles.field}>Reversal date<input name="date" type="date" defaultValue={dateToday()} min={selected.date} max={dateToday()} required /></label>
        <label className={styles.field}>Reason<input name="reason" required maxLength={100} /></label>
        <div className={styles.actions}><button className={styles.primary}>Post reversal</button><button type="button" className={styles.button} onClick={() => setReversal(false)}>Cancel</button></div>
      </form> : <div className={styles.actions}>
        {selected.kind !== "Reversal" && !entries.some(entry => entry.kind === "Reversal" && entry.reference === selected.id) && <button className={styles.button} onClick={() => setReversal(true)}>Reverse entry</button>}
        <button className={styles.button} onClick={() => { route.navigate(); setSelected(null); }}>Back to list</button>
      </div>}
    </section>}
  </div>;
}

function ContentWorkspace({ blog, content, setContent, revisions, addRevision }: {
  blog: boolean;
  content: ContentItem[];
  setContent: (content: ContentItem[]) => void;
  revisions: ContentItem[];
  addRevision: (item: ContentItem) => void;
}) {
  const route = useRecordRoute(blog ? "blog" : "cms");
  const [section, setSection] = useState("Vehicles");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [editor, setEditor] = useState<ContentItem | null>(null);
  const [preview, setPreview] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const kind = blog ? "Blog" : section;
  const hasMedia = !["Categories", "FAQs", "Contact details"].includes(kind);
  useEffect(() => {
    if (!route.record) { setEditor(null); return; }
    if (route.record === "new") { setEditor(current => current || { id: crypto.randomUUID(), kind: blog ? "Blog" : section, values: {}, status: "Draft", revision: 0 }); return; }
    const item = content.find(item => item.id === route.record);
    setEditor(item || null);
    if (item) setSection(item.kind);
  }, [route.record, content, blog, section]);
  function edit(item: ContentItem | null) {
    route.navigate(item ? (item.revision ? item.id : "new") : "");
    setEditor(item);
    setPreview(false);
    setError("");
    setNotice("");
  }
  function save(status: ContentStatus) {
    if (!editor) return;
    const values = Object.fromEntries(Object.entries(editor.values).map(([key, value]) => [key, value.trim()]));
    const required = ["title"];
    if (status === "Published" || status === "Scheduled") {
      if (["Vehicles", "Categories", "Blog"].includes(kind)) required.push("slug");
      if (kind === "Vehicles") required.push("model");
      if (["Blog", "FAQs", "Testimonials", "Delivery stories", "About"].includes(kind)) required.push("body");
      if (kind === "Showroom details") required.push("address");
      if (kind === "Brochures") required.push("asset");
    }
    const missing = required.find(field => !values[field]);
    if (missing) return setError("Enter " + (contentKinds[kind].find(([key]) => key === missing)?.[1]?.toLowerCase() || "the brochure file") + " before continuing.");
    if (values.slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(values.slug)) return setError("Use lowercase letters, numbers and hyphens in the URL slug.");
    if (values.slug && content.some(item => item.id !== editor.id && item.kind === kind && item.values.slug === values.slug)) return setError("That URL slug is already in use.");
    if (status === "Scheduled" && (!values.publishAt || new Date(values.publishAt).getTime() <= Date.now())) return setError("Choose a future date and time.");
    if (values.ctaLink && (!values.ctaLink.startsWith("/") || values.ctaLink.startsWith("//") || values.ctaLink.includes("\\"))) return setError("Use a website path beginning with one slash.");
    const record = { ...editor, values, status, revision: editor.revision + 1 };
    const previous = content.find(item => item.id === record.id);
    if (previous) addRevision(previous);
    setContent(previous ? content.map(item => item.id === record.id ? record : item) : [record, ...content]);
    edit(null);
    setNotice(status === "Draft" ? "Preview draft saved." : status + " in preview.");
  }
  function field(key: string, value: string) {
    if (editor) setEditor({ ...editor, values: { ...editor.values, [key]: value } });
  }
  const items = content.filter(item => item.kind === kind && (!statusFilter || item.status === statusFilter) && item.values.title.toLowerCase().includes(query.trim().toLowerCase()));
  return <div className={styles.stack}>
    <section hidden={!!route.record} className={styles.card + " " + styles.stack}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-end gap-3">
          {!blog && <label className={styles.field}>Content type<select value={section} onChange={event => { setSection(event.target.value); setQuery(""); setStatusFilter(""); edit(null); }}>
            {Object.keys(contentKinds).filter(item => item !== "Blog").map(item => <option key={item}>{item}</option>)}
          </select></label>}
          <label className={styles.field}>Search<input value={query} onChange={event => setQuery(event.target.value)} placeholder={blog ? "Search posts" : "Search content"} /></label>
          <label className={styles.field}>Status<select value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option value="">All statuses</option>{["Draft", "Scheduled", "Published", "Archived"].map(status => <option key={status}>{status}</option>)}</select></label>
        </div>
        <button className={styles.primary} onClick={() => edit({ id: crypto.randomUUID(), kind, values: {}, status: "Draft", revision: 0 })}><Plus size={16} />{blog ? "New post" : "Add content"}</button>
      </div>
      <Table headers={["Title", "Status", "Revision", ""]}>{items.map(item => <tr key={item.id}>
        <th scope="row">{item.values.title}</th><td><span className={styles.badge}>{item.status}</span>{item.status === "Scheduled" && <small className={styles.muted}> · {item.values.publishAt?.replace("T", " ")}</small>}</td>
        <td>{item.revision}</td><td><button className={styles.button} onClick={() => edit(item)}>Edit</button></td>
      </tr>)}</Table>
      {!items.length && <Empty>{query || statusFilter ? "No content matches these filters." : "No items have been added in this section."}</Empty>}
    </section>
    {notice && <p role="status">{notice}</p>}
    {editor && <section className={styles.card + " " + styles.stack}>
      <div className="flex flex-wrap items-center justify-between gap-3"><h2>{editor.revision ? "Edit" : "New"} {blog ? "blog post" : kind.toLowerCase()}</h2><button className={styles.button} onClick={() => setPreview(value => !value)}><Globe size={16} />{preview ? "Back to editor" : "Preview"}</button></div>
      {preview ? <article className={styles.printSheet}>
        <h3>{editor.values.title || "Untitled draft"}</h3><p>{editor.values.summary}</p><p className="whitespace-pre-wrap">{editor.values.body}</p>
        <dl>{contentKinds[kind].filter(([key]) => !["title", "summary", "body"].includes(key) && editor.values[key]).map(([key, label]) => <div key={key}><dt>{label}</dt><dd>{editor.values[key]}</dd></div>)}</dl>
        {editor.values.asset && <p>Selected file · {editor.values.asset}</p>}
      </article> : <>
        <div className="grid gap-3 sm:grid-cols-2">
          {contentKinds[kind].map(([key, label, type]) => <label key={key} className={styles.field + (type === "long" ? " sm:col-span-2" : "")}>
            {label}{key === "title" ? " *" : ""}
            {type === "long" ? <textarea rows={key === "body" ? 7 : 3} maxLength={key === "body" ? 20000 : 500} value={editor.values[key] || ""} onChange={event => field(key, event.target.value)} />
              : type === "model" ? <select value={editor.values.model || ""} onChange={event => field("model", event.target.value)}><option value="">Choose model</option>{["X3 Pro", "X5 Pro", "X3 Plus"].map(model => <option key={model}>{model}</option>)}</select>
              : <input type={type || "text"} value={editor.values[key] || ""} maxLength={200} onChange={event => field(key, event.target.value)} />}
          </label>)}
          {hasMedia && <label className={styles.field}>{kind === "Brochures" ? "Brochure PDF" : "Image"}<input type="file" accept={kind === "Brochures" ? "application/pdf" : "image/png,image/jpeg,image/webp"} onChange={event => {
            const file = event.target.files?.[0];
            if (!file) return;
            const supported = kind === "Brochures" ? file.type === "application/pdf" : ["image/png", "image/jpeg", "image/webp"].includes(file.type);
            if (!supported || file.size > 10 * 1024 * 1024) return setError("Select a supported file up to 10 MB.");
            setError("");
            field("asset", file.name);
          }} />{editor.values.asset && <small className={styles.muted}>{editor.values.asset}</small>}</label>}
          {hasMedia && kind !== "Brochures" && <label className={styles.field}>Image description<input value={editor.values.alt || ""} onChange={event => field("alt", event.target.value)} /></label>}
        </div>
        <details>
          <summary>Publishing options</summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2"><label className={styles.field}>Publish on (local time)<input type="datetime-local" value={editor.values.publishAt || ""} onChange={event => field("publishAt", event.target.value)} /></label>
            {!blog && <label className={styles.field}>Display order<input type="number" min="0" max="100000" value={editor.values.order || ""} onChange={event => field("order", event.target.value)} /></label>}
          </div>
        </details>
      </>}
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {revisions.some(item => item.id === editor.id) && <details>
        <summary>Revision history</summary>
        <div className={styles.actions}>{revisions.filter(item => item.id === editor.id).slice().reverse().map(item => <button key={item.revision} type="button" className={styles.button} onClick={() => {
          setEditor({ ...editor, values: { ...item.values } });
          setNotice("Revision " + item.revision + " loaded into the editor.");
        }}>Use revision {item.revision} · {item.status}</button>)}</div>
      </details>}
      <div className={styles.actions}>
        <button className={styles.button} onClick={() => save("Draft")}>{editor.status === "Published" ? "Unpublish to draft" : "Save draft"}</button>
        <button className={styles.primary} onClick={() => save("Published")}><Check size={16} /> Publish in preview</button>
        <button className={styles.button} onClick={() => save("Scheduled")}>Schedule</button>
        {editor.revision > 0 && editor.status !== "Archived" && <button className={styles.button} onClick={() => save("Archived")}>Archive</button>}
        <button className={styles.button} onClick={() => edit(null)}>Cancel</button>
      </div>
    </section>}
  </div>;
}

export function Backoffice({ page, onNavigate }: { page: string; onNavigate?: (page: string) => void }) {
  const [journal, setJournal] = useState(initialEntries);
  const [accounts, setAccounts] = useState(initialAccounts);
  const [content, setContent] = useState(initialContent);
  const [revisions, setRevisions] = useState<ContentItem[]>([]);
  const [closedThrough, setClosedThrough] = useState("");
  const invoices = useSyncExternalStore(subscribePreviewInvoices, getPreviewInvoices, getEmptyPreviewInvoices);
  const receipts = useSyncExternalStore(subscribePreviewInvoices, getPreviewReceipts, getEmptyPreviewReceipts);
  const invoiceEntries: Entry[] = invoices.map(invoice => {
    const total = Math.round(invoice.total * 100);
    const base = Math.round(invoice.base * 100);
    const tax = Math.round(invoice.tax * 100);
    const advance = Math.round((invoice.advanceApplied ?? 0) * 100);
    return {
      id: "INVOICE-" + invoice.id, date: invoice.date, memo: invoice.kind === "sale" ? "Vehicle invoice" : "Service invoice",
      kind: invoice.kind === "sale" ? "Sale" : "Service", reference: invoice.reference,
      lines: [
        { account: "1100", paise: total }, { account: invoice.kind === "sale" ? "4000" : "4100", paise: -base },
        { account: "2100", paise: -tax }, { account: "5400", paise: base + tax - total },
        { account: "2300", paise: advance }, { account: "1100", paise: -advance },
      ].filter(line => line.paise),
    };
  });
  const receiptEntries: Entry[] = receipts.map(receipt => {
    const amount = Math.round(receipt.amount * 100);
    return { id: "RECEIPT-" + receipt.id, reference: receipt.reference, date: receipt.date,
      kind: amount < 0 ? "Refund" : "Receipt", memo: receipt.advance ? "Booking advance" : "Invoice payment",
      lines: [{ account: "1000", paise: amount }, { account: receipt.advance ? "2300" : "1100", paise: -amount }] };
  });
  const entries = [...journal, ...invoiceEntries, ...receiptEntries];
  function addEntry(entry: Omit<Entry, "id">) {
    if (!entry.lines.length || entry.lines.reduce((sum, line) => sum + line.paise, 0) !== 0) return "This entry must have equal debits and credits.";
    if (closedThrough && entry.date <= closedThrough) return "That accounting period is closed. Choose a later date or reopen the period.";
    if (entry.kind === "Expense" && entry.reference && entries.some(item => item.kind === "Expense" && item.reference === entry.reference)) return "An expense already uses that reference.";
    if (entry.kind === "Supplier payment") {
      if (!entry.reference) return "Enter the supplier bill reference.";
      const related = entries.filter(item => item.reference === entry.reference);
      const corrections = entries.filter(item => item.kind === "Reversal" && related.some(original => original.id === item.reference));
      const owed = -netBalance("2000", [...related, ...corrections]);
      if (owed <= 0) return "This supplier bill reference has no balance due.";
      if (netBalance("2000", [{ ...entry, id: "" }]) > owed) return "The payment exceeds the balance due.";
    }
    if (entry.kind === "Reversal" && entries.some(item => item.kind === "Reversal" && item.reference === entry.reference)) return "This entry was already reversed.";
    setJournal(current => [...current, { ...entry, id: "J-" + String(current.length + 1).padStart(4, "0") }]);
  }
  if (page === "cms" || page === "blog") return <ContentWorkspace key={page} blog={page === "blog"} content={content} setContent={setContent} revisions={revisions} addRevision={item => setRevisions(current => [...current, item])} />;
  if (["trial-balance", "profit-loss", "balance-sheet"].includes(page)) return <Reports key={page} page={page} entries={entries} accounts={accounts} />;
  return <Finance key={page} page={page} entries={entries} accounts={accounts} addEntry={addEntry} addLedger={account => setAccounts(current => [...current, account])} onNavigate={onNavigate} closedThrough={closedThrough} setClosedThrough={through => { closePreviewPeriod(through); setClosedThrough(through); }} />;
}
