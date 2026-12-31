"use client";

import { Children, useRef, useState, type ReactNode } from "react";
import { printDocument } from "./print-document";
import styles from "./erp.module.css";

export function DocumentWorkspace({ children }: { children: ReactNode }) {
  const [view, setView] = useState("editor");
  const [error, setError] = useState("");
  const preview = useRef<HTMLDivElement>(null);
  const panels = Children.toArray(children);
  return <div className={styles.documentLayout}>
    <div className={styles.documentTabs} role="group" aria-label="Document view">
      <button type="button" aria-pressed={view === "editor"} onClick={() => setView("editor")}>Edit details</button>
      <button type="button" aria-pressed={view === "preview"} onClick={() => setView("preview")}>Paper preview</button>
    </div>
    <div className={styles.documentWorkspace} data-view={view}>
      <div className={styles.documentEditor} aria-label="Document details">{panels[0]}</div>
      <div className={styles.documentPreview} aria-label="Paper preview"><div className={styles.previewActions}><span>Paper preview</span><button type="button" className={styles.button} onClick={() => { void printDocument(preview.current).catch(error => setError(error instanceof Error ? error.message : "Could not open print preview.")); }}>Print / Save PDF</button></div>{error && <p role="alert">{error}</p>}<div ref={preview}>{panels[1]}</div></div>
    </div>
  </div>;
}
