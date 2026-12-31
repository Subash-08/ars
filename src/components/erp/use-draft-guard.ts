"use client";

import { useEffect, useRef } from "react";

export function useDraftGuard(value: unknown, identity: string) {
  const serialized = JSON.stringify(value);
  const baseline = useRef({ identity, serialized });
  if (baseline.current.identity !== identity) baseline.current = { identity, serialized };
  const dirty = baseline.current.serialized !== serialized;
  const canLeave = () => !dirty || window.confirm("You have unsaved changes. Leave this page and discard them?");
  useEffect(() => {
    if (!dirty) return;
    const unload = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    const click = (event: MouseEvent) => {
      const anchor = (event.target as HTMLElement).closest<HTMLAnchorElement>("a[href]");
      if (!anchor || anchor.target === "_blank" || anchor.href === window.location.href || event.ctrlKey || event.metaKey) return;
      if (!window.confirm("You have unsaved changes. Leave this page and discard them?")) {
        event.preventDefault(); event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", unload);
    document.addEventListener("click", click, true);
    return () => { window.removeEventListener("beforeunload", unload); document.removeEventListener("click", click, true); };
  }, [dirty]);
  return { dirty, canLeave, markSaved: (next: unknown = value) => { baseline.current = { identity, serialized: JSON.stringify(next) }; } };
}
