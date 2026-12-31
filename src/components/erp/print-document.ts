export const documentPrintCss = `
@page { size: A4; margin: 12mm; }
* { box-sizing: border-box; }
body { margin:0; color:#17211d; font:11px/1.45 Arial,sans-serif; }
[data-paper] { min-height:270mm; display:flex; flex-direction:column; position:relative; break-after:page; }
[data-paper]:last-child { break-after:auto; }
header,[data-print-row] { display:flex; justify-content:space-between; gap:20px; }
header,[data-print-row]:first-child { border-bottom:1px solid #71ac45; padding-bottom:12px; }
header img { width:160px; height:auto; object-fit:contain; }
header>div:last-child { text-align:right; }
h2,h3,p { margin:4px 0; }
h3 { color:#11477c; }
table { width:100%; border-collapse:collapse; margin:18px 0; }
thead { display:table-header-group; }
tr { break-inside:avoid; }
th { background:#064785; color:white; print-color-adjust:exact; -webkit-print-color-adjust:exact; }
th,td { padding:7px; border-bottom:1px solid #ddd; text-align:left; }
small { display:block; }
[data-print-totals] { width:75mm; margin-left:auto; }
dl { width:65mm; margin-left:auto; }
dl>div { display:flex; justify-content:space-between; gap:10px; padding:4px; }
dd { margin:0; }
[data-total] { background:#218c16; color:white; print-color-adjust:exact; }
footer { margin-top:auto; padding-top:35mm; display:flex; justify-content:space-between; gap:20px; font-size:9px; }
footer>div:last-child { text-align:center; min-width:50mm; }
footer>div:last-child p { margin-top:22mm; border-top:1px solid #333; }
[data-job-template] { width:216mm; height:356mm; min-height:0; overflow:hidden; flex:none; }
[data-job-template]>img { width:100%; height:100%; }
[data-job-value] { position:absolute; font:8pt/1.2 Arial,sans-serif; white-space:pre-wrap; overflow-wrap:anywhere; overflow:hidden; color:#000; }
`;

export async function printDocument(source: Element | null) {
  if (!source) return;
  const view = window.open("", "_blank");
  if (!view) throw new Error("Allow pop-ups to open the print preview.");
  const doc = view.document;
  doc.title = "ARS Motors document";
  const style = doc.createElement("style");
  style.textContent = documentPrintCss + (source.matches("[data-job-template]") || source.querySelector("[data-job-template]") ? "@page{size:216mm 356mm;margin:0}body{margin:0}" : "");
  doc.head.append(style);
  const papers = source.matches("[data-paper]") ? [source] : [...source.querySelectorAll("[data-paper]")];
  papers.forEach(paper => doc.body.append(paper.cloneNode(true)));
  await Promise.allSettled([...doc.images].map(image => image.decode()));
  await doc.fonts.ready;
  view.focus();
  view.print();
}
