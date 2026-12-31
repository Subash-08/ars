export type PreviewInvoice = {
  id: string;
  reference: string;
  date: string;
  kind: "sale" | "service";
  base: number;
  tax: number;
  total: number;
  advanceApplied?: number;
};

export type PreviewReceipt = {
  id: string;
  reference: string;
  date: string;
  amount: number;
  advance?: boolean;
};

let invoices: PreviewInvoice[] = [];
let receipts: PreviewReceipt[] = [];
let closedThrough = "";
const listeners = new Set<() => void>();
const empty: PreviewInvoice[] = [];
const emptyReceipts: PreviewReceipt[] = [];

export function recordPreviewInvoice(invoice: PreviewInvoice) {
  if (invoices.some(item => item.id === invoice.id)) return;
  invoices = [...invoices, invoice];
  listeners.forEach(listener => listener());
}

export function subscribePreviewInvoices(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function getPreviewInvoices() { return invoices; }
export function getEmptyPreviewInvoices() { return empty; }
export function getPreviewReceipts() { return receipts; }
export function getEmptyPreviewReceipts() { return emptyReceipts; }

export function recordPreviewReceipt(receipt: PreviewReceipt) {
  if (receipts.some(item => item.id === receipt.id)) return;
  receipts = [...receipts, receipt];
  listeners.forEach(listener => listener());
}

export function closePreviewPeriod(through: string) { closedThrough = through; }
export function isPreviewPeriodClosed(date: string) { return !!closedThrough && date <= closedThrough; }
