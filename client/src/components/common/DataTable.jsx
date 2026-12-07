import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Circle } from "lucide-react";
import { cn } from "@/lib/utils";

export function DataTable({ columns, rows, emptyTitle, emptyDescription, paginated = false, pageSize = 10, fillHeight = false, gridLines = false, resetKey }) {
  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));

  useEffect(() => {
    setPage((current) => Math.min(current, pageCount));
  }, [pageCount]);

  useEffect(() => {
    setPage(1);
  }, [resetKey]);

  const visibleRows = useMemo(() => {
    if (!paginated) return rows;
    const start = (page - 1) * pageSize;
    return rows.slice(start, start + pageSize);
  }, [page, pageSize, paginated, rows]);

  const rangeStart = rows.length ? (page - 1) * pageSize + 1 : 0;
  const rangeEnd = rows.length ? Math.min(page * pageSize, rows.length) : 0;

  return (
    <div className={cn(
      "overflow-hidden border border-[#d9e4ef] bg-white shadow-[0_1px_3px_rgb(23_52_84/4%)]",
      fillHeight
        ? "mx-[-14px] flex min-h-0 flex-1 flex-col rounded-[10px] max-[800px]:mx-[-3px] max-[600px]:mx-[6px]"
        : "rounded-[10px]",
    )}>
      <div className={cn("overflow-x-auto", fillHeight && "min-h-0 flex-1 overflow-auto", gridLines && fillHeight && "relative")}>
        <table className={cn("w-full border-collapse text-left text-sm max-[600px]:min-w-[468px]", gridLines && fillHeight && "h-full")}>
          <thead className="bg-[#f8fafc]">
            <tr>{columns.map((column) => <th className={cn("sticky top-0 z-1 whitespace-nowrap border-b bg-[#f8fafc] px-[22px] py-3 text-[11px] font-bold uppercase tracking-[.04em] text-[#475569]", gridLines ? "border-[#e2e8f0] border-r last:border-r-0" : "border-[#d9e4ef]", ["company_name", "branch_name"].includes(column.key) && "w-[30%]", ["default", "status"].includes(column.key) && "text-center", column.key === "actions" && "text-right")} key={column.key} scope="col">{column.label}</th>)}</tr>
          </thead>
          <tbody className="[&_tr:last-child_td]:border-b-0">
            {visibleRows.length ? visibleRows.map((row, index) => (
              <tr key={row._id ?? row.id ?? row.code ?? index}>
                {columns.map((column) => <td key={column.key} className={cn("h-[60px] border-b px-[22px] py-3 font-medium text-[#334155]", gridLines ? "border-[#e2e8f0] border-r last:border-r-0" : "border-[#edf1f5]", column.emphasis && "font-semibold text-[#0f172a]", ["default", "status"].includes(column.key) && "text-center", column.key === "actions" && "text-right")}>
                  {column.render ? column.render(row) : column.badge ? <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium", String(row[column.key]).toLowerCase() === "active" ? "bg-[#dcfce7] text-[#166534]" : "bg-[#fff0ee] text-[#af4b3c]")}><Circle aria-hidden="true" className={cn("size-1.5 fill-current", String(row[column.key]).toLowerCase() === "active" && "text-[#16a34a]")} />{row[column.key]}</span> : row[column.key] == null || row[column.key] === "" ? "—" : String(row[column.key])}
                </td>)}
              </tr>
            )) : !(gridLines && fillHeight) ? (
              <tr><td className="p-0" colSpan={columns.length}>
                <div className="flex flex-col items-center justify-center gap-2 px-8 py-10 text-center">
                  <strong className="text-[15px] text-[#344c68]">{emptyTitle}</strong>
                  <span className="text-[13px] text-[#8292a6]">{emptyDescription}</span>
                </div>
              </td></tr>
            ) : null}
            {gridLines && fillHeight && <tr className="h-full" aria-hidden="true" style={{ backgroundImage: "repeating-linear-gradient(to bottom, transparent 0 59px, #e2e8f0 59px 60px)" }}>
              {columns.map((column) => <td key={column.key} className="border-r border-[#e2e8f0] last:border-r-0" />)}
            </tr>}
          </tbody>
        </table>
        {gridLines && fillHeight && !visibleRows.length && <div className="pointer-events-none absolute inset-x-0 top-[45px] flex flex-col items-center justify-center gap-2 px-8 py-10 text-center">
          <strong className="text-[15px] text-[#344c68]">{emptyTitle}</strong>
          <span className="text-[13px] text-[#8292a6]">{emptyDescription}</span>
        </div>}
      </div>
      {paginated && <div className="flex min-h-[52px] shrink-0 items-center justify-between gap-[18px] border-t border-[#bfdbfe] bg-accent px-[22px] py-2 text-[13px] text-[#60738d] max-[600px]:min-h-14 max-[600px]:px-[11px] max-[600px]:py-2 max-[600px]:text-xs" aria-label="Table pagination">
        <span>Showing <strong className="font-bold text-[#334861]">{rangeStart}–{rangeEnd}</strong> of <strong className="font-bold text-[#334861]">{rows.length}</strong></span>
        <div className="flex items-center gap-2 max-[600px]:gap-1">
          <button className="grid size-[34px] cursor-pointer place-items-center rounded-md text-[#59708c] hover:bg-accent hover:text-[#233b58] disabled:cursor-not-allowed disabled:text-[#bac5d1] disabled:hover:bg-transparent max-[600px]:size-[30px]" type="button" aria-label="Previous page" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page === 1}>
            <ChevronLeft className="size-[19px]" aria-hidden="true" />
          </button>
          <span className="min-w-[52px] rounded-md border border-[#bfdbfe] bg-accent px-2.5 py-[7px] text-center font-bold text-primary" aria-current="page">{page} / {pageCount}</span>
          <button className="grid size-[34px] cursor-pointer place-items-center rounded-md text-[#59708c] hover:bg-accent hover:text-[#233b58] disabled:cursor-not-allowed disabled:text-[#bac5d1] disabled:hover:bg-transparent max-[600px]:size-[30px]" type="button" aria-label="Next page" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={page === pageCount}>
            <ChevronRight className="size-[19px]" aria-hidden="true" />
          </button>
        </div>
      </div>}
    </div>
  );
}
