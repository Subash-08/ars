"use client";

import Link from "next/link";
import Image from "next/image";
import { SignOut } from "@/app/admin/admin-controls";
import { usePathname, useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, Bell, Bike, BookOpen, CalendarClock, ChevronRight, CircleHelp, ClipboardList, Gauge, LayoutDashboard, Menu, Package, ReceiptText, Search, Settings2, ShieldCheck, Users, Wallet, Wrench, X, Zap } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import styles from "./erp.module.css";

function LoadingModule() { return <p className={styles.empty} role="status">Loading page…</p>; }

const Sales = dynamic(() => import("./sales").then(module => module.Sales), { loading: LoadingModule });
const Workshop = dynamic(() => import("./workshop").then(module => module.Workshop), { loading: LoadingModule });
const Backoffice = dynamic(() => import("./backoffice").then(module => module.Backoffice), { loading: LoadingModule });

type Role = "Admin" | "Sales Executive" | "Service Executive";

const navigation = [
  { title: "Workspace", items: [
    { id: "home", label: "Overview", icon: LayoutDashboard, description: "See what needs your attention today." },
    { id: "alerts", label: "Notifications", icon: Bell, description: "Follow-ups, service reminders and items that need a decision." },
    { id: "reports", label: "Reports", icon: Gauge, description: "Review sales, workshop output and outstanding amounts." },
  ] },
  { title: "Sales" as const, items: [
    { id: "leads", label: "Enquiries", icon: ClipboardList, description: "Manage new enquiries, assignments, follow-ups and test rides." },
    { id: "customers", label: "Customers & vehicles", icon: Users, description: "Find customers and the vehicles linked to them." },
    { id: "quotes", label: "Vehicle quotations", icon: ReceiptText, description: "Prepare a price breakdown and share a quotation." },
    { id: "bookings", label: "Bookings & sales", icon: Bike, description: "Reserve a bike, record finance and complete delivery." },
    { id: "sales-invoices", label: "Sales invoices", icon: ReceiptText, description: "Record a Kinetic invoice or prepare an ARS invoice." },
  ] },
  { title: "Workshop" as const, items: [
    { id: "jobs", label: "Job cards", icon: Wrench, description: "Check in vehicles, estimate work and record handover." },
    { id: "warranty", label: "Warranty lookup", icon: ShieldCheck, description: "Review coverage by component, recorded mileage and service history." },
    { id: "service-invoices", label: "Service invoices", icon: ReceiptText, description: "Prepare a tax invoice or a simple service bill." },
    { id: "inventory", label: "Inventory & spares", icon: Package, description: "Find vehicle stock, parts and stock movements." },
    { id: "purchasing", label: "Purchasing", icon: ClipboardList, description: "Review suppliers, purchase orders and goods received." },
  ] },
  { title: "Accounts" as const, items: [
    { id: "accounting", label: "Accounting overview", icon: Wallet, description: "Review the books for Seelanaickenpatti." },
    { id: "accounts", label: "Accounts & ledgers", icon: BookOpen, description: "View accounts, balances and the transactions behind them." },
    { id: "journals", label: "Journal & adjustments", icon: ClipboardList, description: "Review double-entry records and prepare adjustments." },
    { id: "expenses", label: "Expenses & payables", icon: ReceiptText, description: "Record expenses and track supplier dues." },
    { id: "trial-balance", label: "Trial balance", icon: Gauge, description: "Review debit and credit balances for a period." },
    { id: "profit-loss", label: "Profit & loss", icon: Gauge, description: "Review income, costs and expenses for a period." },
    { id: "balance-sheet", label: "Balance sheet", icon: Gauge, description: "Review assets, liabilities and equity on a selected date." },
  ] },
  { title: "Website" as const, items: [
    { id: "cms", label: "Website content", icon: LayoutDashboard, description: "Manage website listings, offers, stories and page content." },
    { id: "blog", label: "Blog", icon: BookOpen, description: "Write, preview and publish English articles." },
    { id: "analytics", label: "Website analytics", icon: Gauge, description: "Review website visits, enquiry conversions and traffic sources." },
  ] },
  { title: "Settings" as const, items: [
    { id: "staff", label: "Staff & permissions", icon: Users, description: "Set up staff accounts and review what each role can do." },
    { id: "settings", label: "Dealership settings", icon: Settings2, description: "Set defaults for documents, vehicles and reminders." },
    { id: "audit", label: "Activity log", icon: ShieldCheck, description: "Review important changes and the staff member who made them." },
  ] },
];

const roles: Role[] = ["Admin", "Sales Executive", "Service Executive"];
const salesPages = ["leads", "customers", "quotes", "bookings", "sales-invoices"];
const workshopPages = ["jobs", "warranty", "service-invoices", "inventory", "purchasing"];
const alerts = [
  { id: "a1", title: "Follow up on an X3 Pro enquiry", detail: "Callback requested · Today", page: "leads", type: "Sales", priority: "Today" },
  { id: "a2", title: "Service due for an X3 Plus", detail: "60 days since the last service", page: "jobs", type: "Workshop", priority: "Due" },
  { id: "a3", title: "Check stock for a brake assembly", detail: "Stock is below the reorder point", page: "inventory", type: "Workshop", priority: "Low stock" },
  { id: "a4", title: "Review a bank disbursement", detail: "Booking BK-004 · Transfer pending", page: "bookings", type: "Sales", priority: "Pending" },
];

function visible(role: Role, id: string) {
  if (role === "Admin") return true;
  if (["home", "alerts", "reports"].includes(id)) return true;
  return role === "Sales Executive" ? salesPages.includes(id) || id === "inventory" : workshopPages.includes(id) || id === "customers";
}

export function ErpWorkspace({ name, base = "/admin/workspace", isLocalPreview = false }: { name: string; base?: string; isLocalPreview?: boolean }) {
  const search = useSearchParams();
  const pathname = usePathname();
  const requested = pathname.slice(base.length).split("/").filter(Boolean)[0] || search.get("page") || "home";
  const [role, setRole] = useState<Role>("Admin");
  const [menuOpen, setMenuOpen] = useState(false);
  const [closedAlerts, setClosedAlerts] = useState<Record<string, "Resolved" | "Snoozed">>({});
  const [visited, setVisited] = useState<string[]>([]);
  const [searchText, setSearchText] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const closeNavigation = useRef<HTMLButtonElement>(null);
  const allItems = navigation.flatMap(group => group.items.map(item => ({ ...item, group: group.title })));
  const available = allItems.filter(item => visible(role, item.id));
  const item = available.find(entry => entry.id === requested) ?? available[0];
  const page = item.id;
  const href = (id: string) => id === "home" ? base : base + "/" + id;
  const onNavigate = (id: string) => { if (visible(role, id)) window.history.pushState(null, "", href(id)); };
  const area = salesPages.includes(page) ? "sales" : workshopPages.includes(page) ? "workshop"
    : ["Accounts", "Website"].includes(item.group) ? "backoffice" : "";
  const [lastPages, setLastPages] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!area) return;
    setVisited(previous => previous.includes(area) ? previous : [...previous, area]);
    setLastPages(previous => previous[area] === page ? previous : { ...previous, [area]: page });
  }, [area, page]);

  useEffect(() => {
    if (!menuOpen && !searchOpen) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setMenuOpen(false); setSearchOpen(false); }
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [menuOpen, searchOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const trigger = document.activeElement;
    const media = window.matchMedia("(max-width: 780px)");
    const onResize = () => { if (!media.matches) setMenuOpen(false); };
    media.addEventListener("change", onResize);
    closeNavigation.current?.focus();
    return () => {
      media.removeEventListener("change", onResize);
      if (trigger instanceof HTMLElement) trigger.focus();
    };
  }, [menuOpen]);

  const activeAlerts = alerts.filter(alert => visible(role, alert.page) && !closedAlerts[alert.id]);
  const quick = role === "Service Executive" ? ["jobs", "service-invoices", "inventory"] : role === "Sales Executive" ? ["leads", "quotes", "bookings"] : ["leads", "jobs", "accounting"];
  const nav = (id: string, label: string, icon: typeof Bell, mobile = false) => {
    const Icon = icon;
    return <Link key={id} href={href(id)} className={mobile ? styles.mobileLink : styles.navLink}
      aria-current={page === id || (mobile && (id === "leads" && area === "sales" || id === "jobs" && area === "workshop")) ? "page" : undefined} onClick={() => { setMenuOpen(false); setSearchOpen(false); }}>
      <Icon size={mobile ? 20 : 17} aria-hidden="true"/><span>{label}</span>
      {!mobile && id === "alerts" && activeAlerts.length > 0 && <small>{activeAlerts.length}</small>}
    </Link>;
  };

  return <div className={styles.workspace}>
    <a href="#erp-main" className={styles.skip}>Skip to workspace</a>
    {menuOpen && <button className={styles.scrim} aria-label="Dismiss workspace menu" tabIndex={-1} onClick={() => setMenuOpen(false)}/>}
    <aside className={styles.sidebar} data-open={menuOpen} aria-label="Workspace navigation">
      <Link className={styles.brand} href={base} onClick={() => setMenuOpen(false)}><span className={styles.brandLogo}><Image src="/assets/logo/ars-workspace.png" width={600} height={400} alt="ARS Motors" priority sizes="170px"/></span></Link>
      <button className={styles.drawerClose} ref={closeNavigation} type="button" aria-label="Close navigation" onClick={() => setMenuOpen(false)}><X size={20}/></button>
      <nav className={styles.nav}>
        {navigation.map(group => {
          const items = group.items.filter(entry => visible(role, entry.id));
          return items.length ? <div key={group.title} className={styles.navGroup}><p>{group.title}</p>{items.map(entry => nav(entry.id, entry.label, entry.icon))}</div> : null;
        })}
      </nav>
      <Link className={styles.liveLink} href={isLocalPreview ? "/" : "/admin?section=leads"}><ArrowLeft size={15} aria-hidden="true"/>{isLocalPreview ? "Public website" : "Live content tools"}</Link>
      {!isLocalPreview && <div className={styles.signOut}><SignOut/></div>}
    </aside>
    <div className={styles.body} inert={menuOpen}>
      <header className={styles.topbar}>
        <div className={styles.location}><button className={styles.mobileMenu} type="button" aria-label="Open navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}><Menu size={22}/></button><span className={styles.locationDot}/><span>Seelanaickenpatti</span></div>
        <div className={styles.topActions}>
          <button type="button" className={styles.iconButton} aria-label="Find a page" aria-expanded={searchOpen} onClick={() => setSearchOpen(value => !value)}><Search size={20}/></button>
          <Link href={href("alerts")} className={styles.iconButton} aria-label={"Notifications, " + activeAlerts.length + " open"}><Bell size={20}/>{activeAlerts.length > 0 && <i/>}</Link>
          <div className={styles.profile}><span className={styles.avatar}>{name.trim().charAt(0).toUpperCase() || "A"}</span><label><span>Preview role</span><select value={role} onChange={event => setRole(event.target.value as Role)}>{roles.map(value => <option key={value}>{value}</option>)}</select></label></div>
        </div>
      </header>
      {searchOpen && <div className={styles.searchPanel}><label className={styles.field}>Find a workspace page<input autoFocus value={searchText} onChange={event => setSearchText(event.target.value)} placeholder="Search pages…"/></label>
        <ul>{available.filter(entry => entry.label.toLowerCase().includes(searchText.toLowerCase().trim())).map(entry => <li key={entry.id}><Link href={href(entry.id)} onClick={() => { setSearchOpen(false); setSearchText(""); }}>{entry.label}<ArrowRight size={16}/></Link></li>)}</ul>
        {!available.some(entry => entry.label.toLowerCase().includes(searchText.toLowerCase().trim())) && <p className={styles.muted}>No matching pages.</p>}
      </div>}
      <main className={styles.main} id="erp-main" tabIndex={-1}>
        <div className={styles.crumb}><Link href={base}>Workspace</Link><ChevronRight size={13}/><span>{page === "home" ? "Overview" : item.group}</span><span className={styles.preview}>UI preview</span></div>
        {page !== "home" && <div className={styles.heading}><h1>{item.label}</h1><p>{item.description}</p></div>}
        {requested !== page && <p className={styles.notice} role="status">This page is unavailable for the selected preview role.</p>}
        {page === "home" && <Overview role={role} activeAlerts={activeAlerts} href={href} quick={quick}/>}
        {page === "alerts" && <Notifications role={role} href={href} states={closedAlerts} onChange={(id, state) => setClosedAlerts(previous => {
          const next = { ...previous };
          if (state) next[id] = state; else delete next[id];
          return next;
        })}/>}
        {page === "reports" && <Reports role={role} href={href}/>}
        {page === "analytics" && <WebsiteAnalytics/>}
        {page === "staff" && <Staff/>}
        {page === "settings" && <Settings/>}
        {page === "audit" && <Audit/>}
        {(area === "sales" || visited.includes("sales")) && <div hidden={area !== "sales"}><Sales onNavigate={onNavigate} role={role} page={area === "sales" ? page : lastPages.sales || "leads"}/></div>}
        {(area === "workshop" || visited.includes("workshop")) && <div hidden={area !== "workshop"}><Workshop onNavigate={onNavigate} role={role} page={area === "workshop" ? page : lastPages.workshop || "jobs"}/></div>}
        {(area === "backoffice" || visited.includes("backoffice")) && <div hidden={area !== "backoffice"}><Backoffice onNavigate={onNavigate} page={area === "backoffice" ? page : lastPages.backoffice || "accounting"}/></div>}
      </main>
    </div>
    <nav className={styles.mobileNav} aria-label="Quick navigation" inert={menuOpen}>
      {nav("home", "Home", LayoutDashboard, true)}
      {role !== "Service Executive" && nav("leads", "Sales", ClipboardList, true)}
      {role !== "Sales Executive" && nav("jobs", "Service", Wrench, true)}
      {nav("alerts", "Alerts", Bell, true)}
      <button type="button" className={styles.mobileLink} onClick={() => setMenuOpen(value => !value)} aria-expanded={menuOpen}><Menu size={20}/><span>More</span></button>
    </nav>
  </div>;
}

function Overview({ role, activeAlerts, href, quick }: { role: Role; activeAlerts: typeof alerts; href: (id: string) => string; quick: string[] }) {
  const taskIcons: Record<string, typeof Bell> = { leads: CalendarClock, jobs: Wrench, inventory: Package, bookings: Wallet };
  const metrics = [
    { label: "Open enquiries", value: "12", detail: "3 waiting for follow-up", icon: ClipboardList, page: "leads" },
    { label: "Bikes in service", value: "04", detail: "2 ready for final checks", icon: Wrench, page: "jobs" },
    { label: "Open bookings", value: "06", detail: "2 waiting on finance", icon: Bike, page: "bookings" },
    { label: "Open alerts", value: String(activeAlerts.length).padStart(2, "0"), detail: "Across your workspace", icon: Bell, page: "alerts" },
  ].filter(metric => visible(role, metric.page));
  const label = { leads: "Enquiries", jobs: "Job cards", accounting: "Accounts", quotes: "Quotations", bookings: "Bookings", "service-invoices": "Service invoices", inventory: "Inventory" } as Record<string, string>;
  return <div className={styles.stack}>
    <section className={styles.welcome}>
      <div><span className={styles.welcomeLabel}><span/> Operations overview</span><h1>{role === "Admin" ? "Dealership overview" : role === "Sales Executive" ? "Sales overview" : "Workshop overview"}</h1>
        <p>See what needs attention across Seelanaickenpatti.</p>
        <div className={styles.welcomeActions}>{quick.map(id => <Link key={id} href={href(id)}>{label[id]} <ArrowUpRight size={14}/></Link>)}</div>
      </div>
      <div className={styles.welcomeGraphic} aria-hidden="true"><div/><div/><div/><Zap size={72} strokeWidth={1.1}/></div>
    </section>
    <div className={styles.metrics}>{metrics.map(metric => <Link href={href(metric.page)} key={metric.label} className={styles.metric}><div><span>{metric.label}</span><metric.icon size={18}/></div><strong>{metric.value}</strong><p>{metric.detail}</p></Link>)}</div>
    <div className={styles.overviewGrid}>
      <section className={styles.card}><div className={styles.cardTitle}><div><h2>Needs attention</h2><p>Open the related record to take action.</p></div><Link href={href("alerts")} className={styles.textLink}>View alerts <ArrowRight size={15}/></Link></div>
        <div className={styles.taskList}>{activeAlerts.map(task => {
          const Icon = taskIcons[task.page] ?? Bell;
          return <Link href={href(task.page)} key={task.id}><span className={styles.taskIcon}><Icon size={18}/></span><span><strong>{task.title}</strong><small>{task.detail}</small></span><em>{task.priority}</em><ChevronRight size={17}/></Link>;
        })}</div>
        {!activeAlerts.length && <p className={styles.empty}>You’re up to date.</p>}
      </section>
      <section className={styles.card}><div className={styles.cardTitle}><div><h2>{role === "Service Executive" ? "Workshop activity" : "Weekly activity"}</h2><p>Sample workload by day</p></div><ArrowDownRight size={20}/></div>
        <div className={styles.chart} role="img" aria-label="Sample activity count: Monday 4, Tuesday 7, Wednesday 5, Thursday 9, Friday 6, Saturday 8">
          {[["Mon", 4], ["Tue", 7], ["Wed", 5], ["Thu", 9], ["Fri", 6], ["Sat", 8]].map(([day, value]) => <div key={day}><i style={{ height: Number(value) * 11 }} title={String(value)}/><span>{day}</span></div>)}
        </div>
        <Link href={href("reports")} className={styles.textLink}>Open reports <ArrowRight size={15}/></Link>
      </section>
    </div>
  </div>;
}

function Notifications({ role, href, states, onChange }: { role: Role; href: (id: string) => string; states: Record<string, "Resolved" | "Snoozed">; onChange: (id: string, state?: "Resolved" | "Snoozed") => void }) {
  const [filter, setFilter] = useState("Open");
  const rows = alerts.filter(alert => visible(role, alert.page) && (filter === "All" || (states[alert.id] || "Open") === filter));
  return <section className={styles.card}>
    <label className={styles.field}>Show<select value={filter} onChange={event => setFilter(event.target.value)}>{["Open", "Snoozed", "Resolved", "All"].map(option => <option key={option}>{option}</option>)}</select></label>
    <div className={styles.stack}>{rows.map(alert => <article className={styles.notification} key={alert.id}><div><span className={styles.badge}>{states[alert.id] || alert.priority}</span><h2>{alert.title}</h2><p>{alert.type} · {alert.detail}</p></div><div className={styles.actions}>
      <Link className={styles.button} href={href(alert.page)}>Open record</Link>
      {states[alert.id] ? <button type="button" className={styles.button} onClick={() => onChange(alert.id)}>Reopen</button> : <><button type="button" className={styles.button} onClick={() => onChange(alert.id, "Snoozed")}>Snooze</button><button type="button" className={styles.button} onClick={() => onChange(alert.id, "Resolved")}>Resolve</button></>}
    </div></article>)}</div>
    {!rows.length && <p className={styles.empty}>No {filter.toLowerCase()} notifications.</p>}
  </section>;
}

function Reports({ role, href }: { role: Role; href: (id: string) => string }) {
  const rows = [
    ["leads", "Sales pipeline", "Review lead stages, lost reasons and follow-ups."],
    ["jobs", "Workshop jobs", "Review jobs waiting for parts, inspection or handover."],
    ["inventory", "Stock report", "Review availability, low stock and movement history."],
    ["accounting", "Financial reports", "Open the trial balance, profit and loss, and balance sheet."],
    ["analytics", "Website traffic", "Review visits, enquiry conversions and traffic sources."],
  ];
  return <div className={styles.grid}>{rows.filter(([id]) => visible(role, id)).map(([id, title, summary]) => <section key={id} className={styles.card}><h2>{title}</h2><p className={styles.muted}>{summary}</p><Link className={styles.textLink} href={href(id)}>Open report <ArrowRight size={15}/></Link></section>)}</div>;
}

const traffic = [
  { source: "Google Search", week: [360, 16], month: [1450, 61] },
  { source: "Google Ads", week: [142, 12], month: [620, 46] },
  { source: "Meta Ads", week: [110, 7], month: [430, 30] },
  { source: "Direct & referral", week: [83, 4], month: [322, 16] },
] as const;

function WebsiteAnalytics() {
  const [period, setPeriod] = useState<"week" | "month">("month");
  const sessions = traffic.reduce((total, row) => total + row[period][0], 0);
  const enquiries = traffic.reduce((total, row) => total + row[period][1], 0);
  const format = new Intl.NumberFormat("en-IN");
  return <div className={styles.stack}>
    <section className={styles.card}><div className={styles.cardTitle}><div><h2>Google Analytics</h2><p>Sample traffic and enquiry data. A Google Analytics property can be connected in the backend phase.</p></div><span className={styles.badge}>Sample data</span></div>
      <label className={styles.field}>Date range<select value={period} onChange={event => setPeriod(event.target.value === "week" ? "week" : "month")}><option value="month">Last 30 days</option><option value="week">Last 7 days</option></select></label>
    </section>
    <div className={styles.metrics}>
      <article className={styles.metric}><div>Sessions</div><strong>{format.format(sessions)}</strong><p>Website visits</p></article>
      <article className={styles.metric}><div>Enquiries</div><strong>{format.format(enquiries)}</strong><p>Completed website enquiries</p></article>
      <article className={styles.metric}><div>Enquiry rate</div><strong>{(enquiries / sessions * 100).toFixed(1)}%</strong><p>Enquiries per website session</p></article>
    </div>
    <section className={styles.card}><div className={styles.cardTitle}><div><h2>Traffic sources</h2><p>See where website visitors and enquiries came from.</p></div></div>
      <div className={styles.table}><table><thead><tr><th scope="col">Source</th><th scope="col">Sessions</th><th scope="col">Enquiries</th></tr></thead><tbody>{traffic.map(row => <tr key={row.source}><th scope="row">{row.source}</th><td>{format.format(row[period][0])}</td><td>{row[period][1]}</td></tr>)}</tbody></table></div>
    </section>
  </div>;
}

function Staff() {
  const [staff, setStaff] = useState([{ name: "Workspace admin", email: "admin@example.com", role: "Admin", active: true }, { name: "Sales executive", email: "sales@example.com", role: "Sales Executive", active: true }, { name: "Service executive", email: "service@example.com", role: "Service Executive", active: true }]);
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const [message, setMessage] = useState("");
  const existing = typeof editing === "number" ? staff[editing] : undefined;
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email")).trim().toLowerCase();
    if (staff.some((member, index) => member.email === email && index !== editing)) { setMessage("This email is already used."); return; }
    const entry = { name: String(data.get("name")).trim(), email, role: String(data.get("role")), active: data.has("active") };
    if (!entry.name) { setMessage("Enter a staff name."); return; }
    const next = editing === "new" ? [...staff, entry] : staff.map((member, index) => index === editing ? entry : member);
    if (!next.some(member => member.active && member.role === "Admin")) { setMessage("Keep at least one active Admin."); return; }
    setStaff(next); setEditing(null); setMessage("Sample staff settings saved.");
  }
  return <div className={styles.stack}><section className={styles.card}><div className={styles.row}><h2>Staff accounts</h2><button type="button" className={styles.primary} onClick={() => { setEditing("new"); setMessage(""); }}>Add staff</button></div>
    <div className={styles.table}><table><thead><tr><th scope="col">Name</th><th scope="col">Role</th><th scope="col">Status</th><th scope="col">Action</th></tr></thead><tbody>{staff.map((person, index) => <tr key={person.email}><td><strong>{person.name}</strong><br/><small>{person.email}</small></td><td>{person.role}</td><td>{person.active ? "Active" : "Disabled"}</td><td><button type="button" className={styles.button} onClick={() => { setEditing(index); setMessage(""); }}>Edit</button></td></tr>)}</tbody></table></div></section>
    {editing !== null && <form key={editing} className={styles.card} onSubmit={save}><h2>{existing ? "Edit staff" : "Add staff"}</h2><div className={styles.form}>
      <label className={styles.field}>Name<input name="name" defaultValue={existing?.name} required/></label><label className={styles.field}>Email<input name="email" type="email" defaultValue={existing?.email} required/></label>
      <label className={styles.field}>Role<select name="role" defaultValue={existing?.role ?? roles[1]}>{roles.map(value => <option key={value}>{value}</option>)}</select></label>
      <label className={styles.check}><input type="checkbox" name="active" defaultChecked={existing?.active ?? true}/> Active account</label>
    </div><div className={styles.actions}><button className={styles.primary}>Save staff</button><button type="button" className={styles.button} onClick={() => setEditing(null)}>Cancel</button></div></form>}
    {message && <p className={styles.notice} role="status">{message}</p>}
    <section className={styles.card}><h2>What each role can do</h2><div className={styles.grid}>
      <p><strong>Admin</strong><br/>Manage accounts, assign leads, publish content, and review corrections.</p>
      <p><strong>Sales Executive</strong><br/>View all enquiries and manage sales, follow-ups, quotes and bookings.</p>
      <p><strong>Service Executive</strong><br/>Manage workshop jobs, check warranty and issue service bills.</p>
    </div></section>
  </div>;
}

function Settings() {
  const [tab, setTab] = useState("Documents");
  const [status, setStatus] = useState("");
  const [models, setModels] = useState(["X3 Pro", "X5 Pro", "X3 Plus"]);
  const [archived, setArchived] = useState<string[]>([]);
  const [defaults, setDefaults] = useState<Record<string, string>>({ business: "ARS Motors", address: "Seelanaickenpatti Bypass, Salem", gstin: "", series: "ARS/S", signatory: "Authorised signatory", days: "60", km: "3000", start: "", year: "" });
  const field = (key: string, label: string, type = "text") => <label className={styles.field}>{label}<input name={key} type={type} value={defaults[key]} onChange={event => setDefaults(previous => ({ ...previous, [key]: event.target.value }))}/></label>;
  return <div className={styles.stack}><div className={styles.actions}>{["Documents", "Models", "Service reminders", "Financial year", "Install app"].map(value => <button key={value} type="button" aria-pressed={tab === value} className={tab === value ? styles.primary : styles.button} onClick={() => { setTab(value); setStatus(""); }}>{value}</button>)}</div>
    <section className={styles.card}><h2>{tab}</h2>
      {tab === "Models" ? <><div className={styles.taskList}>{models.map(model => <div className={styles.notification} key={model}><span>{model}</span><button type="button" className={styles.button} onClick={() => setArchived(previous => previous.includes(model) ? previous.filter(value => value !== model) : [...previous, model])}>{archived.includes(model) ? "Restore" : "Archive"}</button></div>)}</div>
        <form className={styles.actions} onSubmit={event => { event.preventDefault(); const name = String(new FormData(event.currentTarget).get("model")).trim(); if (!name || models.some(model => model.toLowerCase() === name.toLowerCase())) { setStatus("Enter a model name that is not already in the list."); return; } setModels(previous => [...previous, name]); setStatus("Sample model added."); event.currentTarget.reset(); }}><label className={styles.field}>Model name<input name="model" required maxLength={70}/></label><button className={styles.primary}>Add model</button></form></>
      : tab === "Install app" ? <div className={styles.empty}><CircleHelp size={24}/><p>The staff app opens the admin workspace online. Installation will be enabled when the live staff app is ready.</p></div>
      : <form onSubmit={event => { event.preventDefault(); const data = new FormData(event.currentTarget); if (tab === "Service reminders" && (Number(data.get("days")) <= 0 || Number(data.get("km")) <= 0)) { setStatus("Enter a positive number of days and kilometres."); return; } setStatus("Sample settings saved."); }}><div className={styles.form}>
        {tab === "Documents" && <>{field("business", "Business name")}{field("address", "Address")}{field("gstin", "GSTIN")}{field("series", "Service invoice series")}{field("signatory", "Signatory label")}</>}
        {tab === "Service reminders" && <>{field("days", "Days between services", "number")}{field("km", "Kilometres between services", "number")}</>}
        {tab === "Financial year" && <>{field("start", "Book start date", "date")}{field("year", "Financial year start", "date")}</>}
      </div><button className={styles.primary}>Save settings</button></form>}
      {status && <p className={styles.notice} role="status">{status}</p>}
    </section>
  </div>;
}

function Audit() {
  const [filter, setFilter] = useState("");
  const rows = [["Admin", "Assigned enquiry ENQ-004", "Sales"], ["Service Executive", "Saved draft bill SI-008", "Workshop"], ["Admin", "Updated opening balances", "Accounts"], ["Admin", "Published a vehicle listing", "Website"]].filter(row => row.join(" ").toLowerCase().includes(filter.toLowerCase()));
  return <section className={styles.card}><label className={styles.field}>Search changes<input value={filter} onChange={event => setFilter(event.target.value)} placeholder="Search by action or role…"/></label>
    <div className={styles.table}><table><thead><tr><th scope="col">Staff role</th><th scope="col">Action</th><th scope="col">Area</th></tr></thead><tbody>{rows.map(([role, action, area]) => <tr key={action}><td>{role}</td><td>{action}</td><td>{area}</td></tr>)}</tbody></table></div>{!rows.length && <p className={styles.empty}>No matching changes.</p>}
  </section>;
}
