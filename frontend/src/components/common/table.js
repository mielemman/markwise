// Shared table styling for tables that sit flush inside a Panel
// (Roster, Gradebook, Semester gradebook, Item analysis). Class strings
// only, so each table keeps its own markup and column widths.

/** <table>: fixed layout so the explicit column widths hold. */
export const tableClass =
  "w-full table-fixed border-collapse text-left text-sm";

/** <th>: stone-50 header row, 13px semibold, sentence case. */
export const thClass =
  "h-10 border-b border-stone-200 bg-stone-50 px-3 text-[13px] font-semibold text-stone-600 first:pl-4 last:pr-4 md:first:pl-5 md:last:pr-5";

/** <tbody>: 1px row dividers. */
export const tbodyClass = "divide-y divide-stone-200";

/** <tr>: stone-50 hover, 120ms. */
export const trClass = "transition-colors duration-120 hover:bg-stone-50";

/** <td>: 48px rows (h-12 is a minimum in table layout) with 14px text. */
export const tdClass =
  "h-12 px-3 py-1.5 align-middle first:pl-4 last:pr-4 md:first:pl-5 md:last:pr-5";

/** Numbers: right-aligned, tabular. */
export const numClass = "text-right tabular-nums";

/** Card list that replaces a table below md, inside the same Panel. */
export const cardListClass = "divide-y divide-stone-200 md:hidden";
export const cardItemClass = "px-4 py-3";
