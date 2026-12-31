# ARS Motors workspace workflow and review

This UI preview covers Seelanaickenpatti. Sample data resets on refresh. Backend integration is the next phase.

## Pages and navigation

/admin opens /admin/workspace. Existing live content tools remain reachable through /admin?section=leads and the other section links.

Lists use /admin/workspace/leads, /quotes, /bookings, /sales-invoices, /customers, /jobs, /service-invoices, /purchasing, /cms and /blog. Record pages append a stable sample ID. New forms append /new. The local development preview has the same paths under /workspace-preview.

Sales forms hide the list while editing. Job cards and service bills have their own record views. Accounting and content still have some list and detail sections together within their routed screens. Table rows with an Open, View or Edit action also accept clicks on their cells. The existing buttons support keyboard access. Tables show 10, 25 or 50 rows, clamp the current page when results shrink, and disable Previous and Next at the boundaries. Print tables keep all document lines.

## Sales workflow

```mermaid
flowchart TD
  A[Website, call, walk-in or referral] --> B[Enquiry]
  B --> C[Admin assigns salesperson]
  C --> D[Follow-up and optional test ride]
  D --> E[Quotation]
  E --> F[Booking and stock reservation]
  F --> G[Cash or bank finance details]
  G --> H[Kinetic invoice record or ARS invoice]
  H --> I[Delivery and customer vehicle record]
  H --> J[Invoice accounting entry]
  G --> K[Payment or advance]
  K --> L[Receipt accounting entry]
  I --> M[Service reminders]
  B --> N[Lost or archived with reason]
  E --> O[Expired or revised quotation]
  F --> P[Cancellation and any refund]
```

Sales record screens link related sample customers, quotations, bookings and invoices. Preparing a quotation from an enquiry and booking from a quotation carries data forward. Issuing a new sample invoice and recording a payment feed the shared accounting preview.

Some related sales links currently match the sample customer name. Production must use customerId, enquiryId, quotationId, bookingId, invoiceId and vehicleId. Names and phone numbers can change or belong to more than one person. Quotes and issued documents need historical snapshots so later catalogue edits preserve their original values.

## Workshop and parts workflow

```mermaid
flowchart TD
  A[Existing or outside customer vehicle] --> B[Job card and mileage]
  B --> C[Inspection and warranty information]
  C --> D[Estimate and customer decision]
  D --> E[Work and parts required]
  E --> F{Parts available?}
  F -->|Yes| G[Issue parts to job]
  F -->|No| H[Purchase order]
  H --> I[Partial or full goods receipt]
  I --> G
  G --> J[Complete work and checks]
  J --> K[Service invoice]
  K --> L[Receipt and outstanding balance]
  K --> M[Accounting entry]
  L --> M
  J --> N[Handover and next service reminder]
```

The UI includes job to service bill creation, part selection, purchasing, stock movement and warranty views. New sample bills and receipts post to the shared accounting preview. Customer vehicles, delivery records, service reminders, warranty checks and stock costs still need one shared backend record chain. Warranty information supports staff review alongside Kinetic software.

## Roles

| Role | Main work |
| --- | --- |
| Admin | All modules, manual assignment, staff, accounting, settings and website content |
| Sales Executive | All lead visibility, assigned-lead updates, quotations, customers, bookings and sales documents; inventory visibility |
| Service Executive | Customer vehicle lookup, job cards, warranty review, service bills, payments, stock and purchasing |

The role selector demonstrates UI visibility. The backend must enforce the same permissions on each read, write, print and upload operation.

## Edge cases to carry into backend work

- Duplicate customer phones need a possible-match prompt and a deliberate choice to link or create.
- Lost enquiries, cancelled rides, cancelled bookings and quotation revisions retain their history and reasons.
- Unknown record URLs need a clear missing-record state. Unsaved new sample records disappear after a refresh.
- A reserved chassis cannot be assigned to a second booking. Booking cancellations release the reservation through a recorded movement.
- Bank sanction and bank disbursement are separate amounts. A sanction alone does not settle a bill.
- Partial payments leave an outstanding balance. Duplicate references, excess payments, refunds and customer credit need explicit handling.
- Issued invoices require reversal or credit records. Closed accounting periods reject new postings until an authorised reopening.
- Parts receipts can be partial. Duplicate receipts, returns, damaged parts and cancelled quantities require recorded adjustments.
- A job can wait for parts, have declined work or finish with zero charges. Outside vehicles need their own purchase and warranty evidence.
- Reminders trigger at 3,000 km or 60 days. Unknown mileage must stay unknown until staff record it.
- Published content needs preview, required fields, unique slugs, scheduled publishing and archive behaviour. Referenced vehicles and categories should be archived safely.
- Backend operations must handle retries, concurrent edits and repeated submissions without duplicate invoices, receipts or stock movements.

## Document design agreed from the latest reference image

Use a common document editor for quotation, sales invoice and service invoice. Match the supplied reference layout with a dark editing panel at the left and a white A4 document at the right. The paper uses the ARS logo at top left, document title and business details at top right, a thin green divider, blue item headers, green total payable, terms at bottom left and the signature area at bottom right.

The editing panel includes Print / Save PDF, Save draft, and Save and start new. Browser printing provides Save as PDF initially. Saved documents have a searchable picker. On phones, Editor and Preview tabs show one usable view at a time, with document actions within reach.

Shared fields include document number, date, customer name, address, phone, optional customer GSTIN, vehicle identification, editable item description, HSN/SAC, quantity, rate, tax rate, discount, rounding, terms and business details. Multiple lines need add and remove controls. Saved customer and enquiry details can fill fields that staff can review before saving.

Quotation adds validity, model, insurance, registration, accessories, subsidy and optional extended warranty. A quotation has its own number series and no paid badge or accounting posting. Sales invoice supports vehicle identifiers and payment details. Recording a manufacturer's PDF also requires manually confirmed invoice number, date, customer, vehicle, totals and payments. The attachment alone cannot guarantee complete structured data.

Service invoice links a job card and separates parts and labour. Support both simple bills and tax invoices. Show received amount, balance, payment mode and payment state from the recorded receipts. Keep customer approval distinct from payment state.

Show amount in words, subtotal, discount, taxable value, applicable tax breakdown, rounding, payable, received and balance. Calculations must use one agreed rounding rule and be verified on the server in the backend phase. Business identity, tax treatment, numbering and signature text remain editable by the authorised staff as agreed.

Print styles remove the editor, navigation and controls. Multi-page documents repeat item headers, keep totals readable, and place terms and signatures after the final line. Long names, addresses, descriptions, zero tax, multiple tax rates, no-charge work and partial payment all need layout checks.

The current templates have not yet been redesigned to this latest reference. Implementing and reviewing these three document editors is the next UI task.
