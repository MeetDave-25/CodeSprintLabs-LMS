"use client";
import { useEffect } from "react";

/**
 * Copies each column header into its cells' data-label, so `.table-cards` tables can show
 * "Label: value" when they turn into cards on phones. Watches for streamed-in tables too.
 */
export function TableLabels() {
  useEffect(() => {
    const label = () => {
      for (const table of document.querySelectorAll<HTMLTableElement>("table.table-cards")) {
        const heads = [...table.querySelectorAll("thead th")].map((th) => th.textContent?.trim() ?? "");
        for (const row of table.querySelectorAll("tbody tr")) {
          [...row.children].forEach((td, i) => {
            if (heads[i] !== undefined && td.getAttribute("data-label") !== heads[i]) td.setAttribute("data-label", heads[i]);
          });
        }
      }
    };
    label();
    const mo = new MutationObserver(label);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, []);
  return null;
}
