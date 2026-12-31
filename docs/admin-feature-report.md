# ARS Motors admin feature report

Reviewed against the six-page ARS Motors Dealership Management System Requirements PDF and the current project files. This report describes the code that exists. It does not certify production readiness or live database operations.

All requirements are not implemented. Most new CRM/ERP screens are interactive UI previews. Their changes reset on refresh. Existing admin authentication and older website content tools have database connections. The new sales, service, stock and accounting modules still need backend integration.

UI preview = interactive sample data. UI added = interface work present. Connected code = database/API implementation exists, without a live acceptance test in this review. Partial = only some required behaviour exists. Missing = the complete feature is absent.

## Access and navigation

| Feature | Purpose | Current status | Options and limits |
| --- | --- | --- | --- |
| Admin sign-in and sign-out | Lets the administrator enter and leave the protected admin area. | Connected code | Auth.js checks the MongoDB admin account. Sales and service account login is pending. |
| Login design and logo | Makes the entry screen recognisable and easy to use. | UI added | Mint background, bike image, password visibility, help message and compact logo. |
| Workspace navigation | Helps staff find sales, workshop, accounts and website screens. | UI preview | Desktop sidebar, phone bottom tabs, menu drawer, page search and keyboard skip link. |
| Record pages and tables | Lets staff open records, search lists and move through results. | UI preview | Record URLs, row-click actions and pagination on shared tables. Some screens still combine a list and editor. |
| Overview and notifications | Shows work needing attention and links to relevant modules. | UI preview | Most overview counts and alerts are sample fixtures. Resolve, snooze and reopen work within the preview. |
| Staff and role previews | Shows the proposed Admin, Sales and Service work areas. | UI preview | Add, edit and disable sample staff. Keeps at least one active Admin. Does not create real accounts. |
| Activity log | Helps an administrator review important changes. | UI preview | Searchable sample entries. New actions do not yet generate a complete audit history. |

## Sales and customer features

| Feature | Purpose | Current status | Options and limits |
| --- | --- | --- | --- |
| Enquiries | Keeps customer interest and contact details together. | UI preview | Name, phone, place, model, source, status and notes. Search, status filter and sample records. |
| Manual assignment | Makes one salesperson responsible for follow-up. | UI preview | Admin assignment and salesperson visibility. The actual staff permission system remains pending. |
| Follow-ups and test rides | Records when to contact or meet a customer. | UI preview | Follow-up date, ride date and booked, completed, no-show or cancelled ride states. |
| Vehicle quotations | Gives a customer a clear proposed price. | UI preview | Manual price, insurance, registration, accessories, subsidy, discount, optional warranty, validity and terms. |
| Quotation revisions | Keeps an issued quote separate from a new proposal. | UI preview | Draft, issued and accepted states, expiry display, revision and create-booking actions. |
| Customers and purchased vehicles | Stores customer details and shows delivered vehicles. | UI preview | Phone, alternative phone, email, address, company and GSTIN. Delivered bookings can add a sample customer. |
| Customer attachments | Lets staff select supporting files. | Partial | The new workspace keeps selected filenames. Required-document checklist, received/pending states and private uploads are missing. |
| Bookings and vehicle reservation | Connects an accepted quotation to a vehicle sale. | UI preview | Quote link, VIN, total, draft/reserved/delivered/cancelled states, duplicate-VIN checks and cancellation reason. |
| Bank finance and exchange | Keeps finance progress and exchange details visible. | UI preview | Lender, application status, sanctioned and disbursed values, bank reference and exchange value. No bank integration. |
| Sales invoices | Records the amount charged for a vehicle sale. | UI preview | Kinetic reference or ARS invoice, linked booking, manual amounts, tax, discount and rounding. PDF selection stores a filename. |
| Document editor and print | Helps staff prepare readable customer documents. | UI preview | Grouped fields, saved-document picker, phone Edit/Preview tabs, live totals and document-only Print / Save PDF. |
| Document corrections | Keeps the original issued record when preparing a correction. | UI preview | Editable replacement drafts, quote revisions, invoice reversal reasons and replacement links. |
| Payments and refunds | Shows amounts received, outstanding and returned. | UI preview | Cash, UPI and other methods, transaction dates, references, receipts, refund limits and customer credit display. |
| Related sales records | Reduces repeated searching and typing. | Partial | Quotation and booking references connect several screens. Some customer associations still use phone matching. |

## Workshop, service and stock features

| Feature | Purpose | Current status | Options and limits |
| --- | --- | --- | --- |
| Job list | Shows vehicles currently being serviced. | UI preview | Search by job, customer or vehicle and filter by status. Shows open and ready-for-handover jobs. |
| New job card for each visit | Records the customer request and work for that visit. | UI preview | Customer, vehicle, odometer, complaint, technician, supervisor, service type, condition and visit times. |
| Fill existing details | Avoids typing known customer and vehicle details again. | Partial | Select prior sample jobs or available sample customer records. Full purchase and service history is not yet shared in MongoDB. |
| Intake and inspection | Records the condition in which the vehicle was received. | UI preview | Accessories, mirrors, charger, damage notes, battery readings, inspection checks and handover details. |
| Service estimate | Explains likely parts and labour charges before work. | Partial | Editable part/labour lines, quantities, rates and approval checkbox. No separate issued service quotation with revisions. |
| Printed job card | Provides a workshop record and customer acknowledgement. | UI preview | Three original Legal-size form pages, filled values, customer slip, pre-check image and continuation for large entries. Printer alignment needs physical review. |
| Service invoice | Bills completed work from a job card. | UI preview | Simple or tax bill, part codes, quantities, editable rates, labour, discount, tax split, rounding and print preview. |
| Service receipts | Shows paid and unpaid amounts for a service bill. | UI preview | Partial payments, receipt references, balance checks and links back to the source job card. |
| Service history and due reminders | Helps staff call a vehicle back at the correct interval. | Partial | Previous-kilometre field, reminder settings and example alert exist. Complete per-vehicle history and automatic 3,000 km / 60-day reminders are missing. |
| Warranty lookup | Shows staff what needs checking with Kinetic. | Partial | Sample component labels and review messages. Coverage is currently hard-coded for sample records, not calculated from dates and service history. |
| Warranty claims | Records claim decisions and related stock use. | Missing | Claim approval, claim records and automatic warranty-tagged stock deductions are absent. Later instructions kept claim handling in Kinetic. |
| Parts catalogue | Helps staff find the right spare. | UI preview | Item name/code, model compatibility, common parts, manual price on creation, stock count and low-stock threshold. |
| Stock movements | Explains how part quantities changed. | UI preview | Receipts, issue/return to a job, supplier returns, damage and stock counts with references. Separate warranty movements are missing. |
| Purchasing | Tracks ordered and received parts. | UI preview | Supplier field, purchase order, ordered/received quantities, partial receipts and duplicate-delivery checks. Supplier master and payables are not fully linked. |
| Existing spare price editing | Updates the default selling price of a spare. | Partial | Job and invoice line rates are editable. The stock list has no complete edit-existing-part workflow. |
| Stock value and vehicle inventory | Shows capital held in parts and bikes. | Partial | Parts quantities and unit prices are visible. Full stock valuation and a shared physical bike inventory are incomplete. |

## Accounts and management features

| Feature | Purpose | Current status | Options and limits |
| --- | --- | --- | --- |
| Accounting overview and ledgers | Shows where money is owed, earned or spent. | UI preview | Account groups, account balances, ledger entries and opening balances using sample data. |
| Journal and adjustments | Records matching debit and credit entries. | UI preview | Balanced entry validation, detail pages, reversals and period-close checks. Production posting and concurrent edits are pending. |
| Invoice and receipt posting | Connects billing to the books. | UI preview | New sample sales/service invoices and receipts feed the accounting preview in memory. This is not a complete database-backed ledger. |
| Expenses and supplier payments | Records business costs and amounts paid to suppliers. | UI preview | Expense and supplier-payment forms. Purchasing and payable reconciliation need a shared backend. |
| Financial reports | Helps the owner understand balances and results. | UI preview | Trial balance, profit and loss, balance sheet, date filters and CSV export based on the sample journal. |
| Reports hub | Makes report pages easier to find. | UI preview | Shortcuts to sales, workshop, stock, accounting and website traffic screens. |
| Dealership settings | Sets business defaults for staff documents and reminders. | UI preview | Business details, GSTIN, signatory, number series, financial year and reminder intervals. Several editors still use their own defaults. |
| Vehicle models | Allows the business to extend its model list. | Partial | X3 Pro, X5 Pro and X3 Plus appear in the workspace. Settings can add/archive samples, but other module dropdowns use separate model lists. |
| Installable staff application | Would let staff launch the workspace from a home-screen icon. | Missing | Mobile layout exists. Dedicated PWA manifest, install flow and launch behaviour are pending. Online-only use is intended. |

## Website content and analytics

| Feature | Purpose | Current status | Options and limits |
| --- | --- | --- | --- |
| Existing live content tools | Updates website information from authenticated forms. | Connected code | MongoDB-backed tools for vehicles, categories, offers, banners, customer stories and testimonials remain under /admin?section=... . Deployment writes were not tested for this report. |
| Existing image storage | Stores dynamic catalogue and story pictures. | Connected code | Server-side image validation and Cloudinary upload code for supported content. This does not provide private identity-document storage. |
| Existing website enquiries | Collects website enquiries and allows basic updates. | Connected code | Website lead API and older admin status/notes tools use MongoDB. The new sales workspace still displays its own sample enquiries. |
| Workspace CMS | Provides one planned editing area for site content. | UI preview | Vehicles, categories, offers, banners, delivery stories, testimonials, About, FAQs, showroom/contact details and brochures. |
| Content publishing workflow | Helps editors review content before publishing. | UI preview | Draft, preview, scheduled and published states, archive, ordering, validation, slug checks and revisions. Scheduling is not an automated publisher. |
| English blog | Lets staff prepare useful articles for the website. | UI preview | Title, slug, author, category, summary, content, SEO fields, image selection and publishing states. Public blog delivery is pending. |
| Website analytics | Shows which traffic sources create interest. | Partial | New Google Analytics screen uses sample values. Older tools count locally recorded page views and leads. GA4 API integration is missing. |
| English staff interface | Keeps staff forms and printed documents consistent. | UI added | Staff workspace and documents use English, as requested. Public website language work is outside this report. |

## Requirements PDF comparison

| Requirement | Current status | Finding |
| --- | --- | --- |
| Individual Admin, Sales and Service accounts | Partial | Admin authentication exists. Separate staff sign-in and server-enforced permissions are missing. |
| Enquiry sources and required fields | Partial | Fields and equivalent stages exist in the preview. No explicit enquiry creation-date input; status wording differs from the PDF. |
| Follow-up and test ride dates | UI preview | Dates and ride states can be entered. |
| Mandatory manual-price vehicle quotation | UI preview | Quotation editing and printing exist. |
| Sales conversion with customer details and cash/EMI | UI preview | Customer, booking and bank-finance forms exist. |
| Cash/EMI document requirements and pending checklist | Missing | File names can be selected; the specified document checklist is absent. |
| Purchased customer list | UI preview | Delivered bookings appear under customer vehicle details. |
| Manual-price printed sales invoice | UI preview | Invoice form and print template exist. |
| Service dashboard with quantities and rupee stock value | Partial | Sample jobs/counts and parts list exist. Full service dashboard stock valuation is missing. |
| Service list including customer, phone, model and km | Partial | Job list shows customer and vehicle. Dedicated service-list phone/km columns need completion. |
| Per-visit printed job card | UI preview | Original form layout, visit fields and print action exist. |
| Full history with last service date and kilometres | Partial | Prior job lookup and previous-km field exist; no complete linked vehicle service-history view. |
| Automatic 3,000 km or 60-day reminders | Missing | Only example alerts and editable settings are present. |
| Spares search and model mapping | UI preview | Name/code search and model/common-part selection exist. |
| Stock list with editable item price | Partial | Creation price and invoice rate editing exist. Editing an existing stock item is incomplete. |
| Service quotation | Partial | Job estimate exists; a separate issued/printed service-quotation workflow is missing. |
| Job-linked printed service invoice | UI preview | Parts, labour, prices, receipts and print template exist. |
| Warranty based on time, mileage and service compliance | Missing | Current coverage labels are sample values. Policy-driven evaluation is absent. |
| Approved warranty claim reduces labelled stock | Missing | Later scope kept claims in Kinetic; this original PDF requirement is not implemented here. |
| X3 Pro, X5 Pro and X3 Plus | UI preview | All appear. One shared editable model master is still required. |
| Role-specific access | Partial | Role previews control UI visibility. Real authentication currently accepts Admin only. |
| Masked Aadhaar and restricted document storage | Missing | No complete identity-document workflow, Aadhaar masking or private document access system. |
| Warranty grace period and tax confirmation | Needs decision | The PDF leaves these open. Final rules and document business details still need confirmation. |

## Workflow and remaining links

Sales path: enquiry → follow-up/test ride → quotation → booking → invoice → payment → accounting. Several steps carry sample data forward. Quotation-to-booking and booking-to-invoice links use record references. Customer links can still rely on phone matching.

Service path: customer/vehicle → job card → estimate → parts/work → service invoice → payment. Job cards and service bills link in both directions. New sample invoices and payments appear in the accounting preview. Stock movements still require separate staff actions, and the next reminder is not created automatically.

The older website lead and CMS tools and the new workspace are not yet one shared data system. Adding or publishing sample content in the workspace does not update the real website.

## Items to finish before using the ERP for daily business

1. Save and load sales, service, stock, receipts and accounting records in MongoDB.
2. Add real Sales and Service accounts and enforce permissions on the server.
3. Use permanent customer and vehicle IDs to link every related record.
4. Implement service history, automatic due reminders and confirmed warranty display rules.
5. Add received/pending document checklists, masked Aadhaar and private document storage.
6. Finish spare editing, valuation and linked stock/purchasing/accounting operations.
7. Connect CMS/blog publishing and actual analytics data.
8. Apply shared model/settings values everywhere and test document printing, calculations and correction workflows.

## Scope choices confirmed after the PDF

The current plan serves Seelanaickenpatti only. Lead assignment is manual. Warranty claims are handled in Kinetic, with coverage information intended here. Full accounting was added later. PWA installation and GA4 were also added later and remain pending. These choices should be reflected in an updated agreed requirements document.

## Review limits

This was a source-code and requirements review. Production login, database writes, Cloudinary uploads, physical printing and all end-to-end workflows were not retested. Browser visual access was unavailable in this chat.
