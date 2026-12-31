"use client";

import { Children, useState, type ReactNode } from "react";
import styles from "./erp.module.css";

export function RecordTable({ headers, children }: { headers: string[]; children: ReactNode }) {
  const rows = Children.toArray(children);
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const count = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(page, count);
  return <div className={styles.stack}><div className={styles.table}><table><thead><tr>{headers.map(header => <th scope="col" key={header}>{header}</th>)}</tr></thead><tbody onClick={event => {
    if ((event.target as HTMLElement).closest("button,a,input,select,textarea")) return;
    const row = (event.target as HTMLElement).closest("tr");
    row?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.click();
  }}>{rows.slice((current - 1) * size, current * size)}</tbody></table></div>
    <nav aria-label="Table pages" className={styles.row}><span>{rows.length ? (current - 1) * size + 1 : 0}–{Math.min(current * size, rows.length)} of {rows.length}</span><div className={styles.actions}><label>Rows <select aria-label="Rows per page" value={size} onChange={event => { setSize(Number(event.target.value)); setPage(1); }}>{[10, 25, 50].map(value => <option key={value}>{value}</option>)}</select></label><button type="button" className={styles.button} disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button><span>Page {current} of {count}</span><button type="button" className={styles.button} disabled={current === count} onClick={() => setPage(current + 1)}>Next</button></div></nav>
  </div>;
}
