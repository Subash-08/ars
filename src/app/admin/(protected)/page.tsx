import Link from "next/link";
import { redirect } from "next/navigation";
import { Activity, BadgePercent, Bike, ChevronRight, FolderOpen, ImageIcon, Images, Inbox, MoveUpRight, Zap } from "lucide-react";
import { Suspense } from "react";
import { currentAdmin } from "@/auth";
import { records } from "@/lib/mongo";
import { listStories } from "@/lib/customer-stories";
import { AdminCustomerStories } from "@/components/admin-customer-stories";
import { ContentTable, LeadTable, SignOut } from "../admin-controls";
import type { AdminContentItem, AdminLead, ContentSection } from "../admin-types";
import styles from "../admin.module.css";

const sections = [
  { id: "leads", title: "Enquiries", description: "Review requests, update their status, and record follow-up notes.", icon: Inbox },
  { id: "analytics", title: "Website analytics", description: "Review recorded page views and acquisition sources.", icon: Activity },
  { id: "products", title: "Vehicles", description: "Edit the published vehicle catalogue, specifications, and images.", icon: Bike },
  { id: "categories", title: "Categories", description: "Manage catalogue categories and their order.", icon: FolderOpen },
  { id: "offers", title: "Offers", description: "Manage showroom offers, availability, and terms.", icon: BadgePercent },
  { id: "banners", title: "Banners", description: "Manage headline, artwork, and calls to action for campaign slides.", icon: ImageIcon },
  { id: "stories", title: "Customer stories", description: "Publish and arrange delivery stories and testimonials.", icon: Images },
] as const;

type Section = (typeof sections)[number]["id"];

async function WorkspaceContent({ section }: { section: Section }) {
  if (section === "stories") {
    const stories = await listStories(true).catch(() => null);
    return <AdminCustomerStories stories={stories}/>;
  }
  try {
    if (section === "leads") {
      const entries = await (await records("leads")).find().sort({ createdAt: -1, _id: -1 }).toArray();
      const leads: AdminLead[] = entries.map(({ _id, name, phone, email, inquiryType, assignedBranch, status, notes, source, message, createdAt, preferredDate, preferredTime, useCase, cityArea, preferredColor, exchangeBrand, utmSource, utmMedium, utmCampaign }) =>
        ({ id: _id, name, phone, email, inquiryType, assignedBranch, status, notes, source, message, createdAt: createdAt.toISOString(), preferredDate, preferredTime, useCase, cityArea, preferredColor, exchangeBrand, utmSource, utmMedium, utmCampaign }));
      return <LeadTable leads={leads}/>;
    }
    if (section === "analytics") {
      const [views, leads] = await Promise.all([records("pageViews"), records("leads")]);
      const [sources, enquiries] = await Promise.all([
        views.aggregate<{ _id: string; count: number }>([
          { $group: { _id: { $cond: [{ $in: ["$utmSource", ["", null]] }, "Direct", { $ifNull: ["$utmSource", "Direct"] }] }, count: { $sum: 1 } } },
          { $sort: { count: -1, _id: 1 } },
        ]).toArray(),
        leads.countDocuments(),
      ]);
      const total = sources.reduce((sum, source) => sum + source.count, 0);
      return <>
        <div className={styles.metrics}><div>Recorded page views<strong>{total.toLocaleString("en-IN")}</strong></div><div>Total enquiries<strong>{enquiries.toLocaleString("en-IN")}</strong></div><div>Traffic sources<strong>{sources.length}</strong></div></div>
        <section className={styles.surface}><h2 className={styles.surfaceTitle}>Acquisition sources</h2>
          <div className={styles.scrollTable}><table><thead><tr><th scope="col">Source</th><th scope="col">Page views</th><th scope="col">Share</th></tr></thead>
            <tbody>{sources.map(source => <tr key={source._id}><th scope="row">{source._id}</th><td>{source.count}</td><td>{Math.round(100 * source.count / total)}%</td></tr>)}</tbody>
          </table></div>{!sources.length && <p className={styles.empty}>No page views have been recorded.</p>}
        </section>
      </>;
    }
    const collection = await records(section);
    const entries = await collection.find().sort({ order: 1, _id: 1 }).toArray();
    const items = entries.map(({ _id, createdAt, updatedAt, updatedBy, ...data }) => ({
      ...data, id: _id,
      ...("media" in data && data.media ? { image: data.media.url, media: undefined } : {}),
    })) as AdminContentItem[];
    return <ContentTable key={section} section={section as ContentSection} items={items}/>;
  } catch {
    return <p className={styles.error} role="alert">The dashboard could not load this section. Refresh to try again.</p>;
  }
}

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ section?: string }> }) {
  const user = await currentAdmin();
  if (!user) redirect("/admin/login?expired=1");
  const query = await searchParams;
  if (!query.section) redirect("/admin/workspace");
  const section = sections.find(item => item.id === query.section) ?? sections[0];
  return <div className={styles.shell}>
    <aside className={styles.sidebar}>
      <div className={styles.identity}><span aria-hidden="true"><Zap size={20}/></span><div><strong>ARS Motors</strong><small>Salem dealership</small></div></div>
      <nav aria-label="Admin navigation" className={styles.nav}>
        {sections.map(item => <Link key={item.id} href={`/admin?section=${item.id}`}
          aria-current={section.id === item.id ? "page" : undefined}><item.icon size={17} aria-hidden="true"/>{item.title}</Link>)}
      </nav>
      <Link href="/admin/workspace" className={styles.siteLink}>Preview dealership workspace <MoveUpRight size={15} aria-hidden="true"/></Link>
      <Link href="/" className={styles.siteLink}>View website <MoveUpRight size={15} aria-hidden="true"/></Link>
    </aside>
    <main className={styles.workspace} id="admin-workspace">
      <header className={styles.topbar}>
        <span>Admin workspace <ChevronRight size={14} aria-hidden="true"/> {section.title}</span>
        <div><strong>{user.name}</strong><SignOut/></div>
      </header>
      <div className={styles.mainContent}>
        <div className={styles.heading}><div><h1>{section.title}</h1><p>{section.description}</p></div></div>
        <Suspense key={section.id} fallback={<p className={styles.empty} role="status">Loading {section.title.toLowerCase()}…</p>}>
          <WorkspaceContent section={section.id}/>
        </Suspense>
      </div>
    </main>
  </div>;
}
