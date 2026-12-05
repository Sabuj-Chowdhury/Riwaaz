"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  SIZE_GUIDE_COLUMNS,
  SIZE_GUIDE_ROWS,
  type SizeGuideRow,
} from "../size-guide";

const triggerClass =
  "inline-flex min-h-11 items-center text-sm text-body underline underline-offset-4 transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

const headCellClass =
  "border-b border-ink px-1.5 py-2 text-center text-xs font-medium uppercase tracking-wide text-ink sm:px-2";
const rowHeaderClass =
  "border-b border-line px-1.5 py-2 text-left text-xs font-medium text-ink sm:px-2 sm:text-sm";
const valueCellClass =
  "border-b border-line px-1.5 py-2 text-center text-xs tabular-nums text-body sm:px-2 sm:text-sm";

export function SizeGuideDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button type="button" className={triggerClass}>
          Size guide
        </button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-xl">Size guide</DialogTitle>
          <DialogDescription>All measurements in inches.</DialogDescription>
        </DialogHeader>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <caption className="sr-only">
              Riwaaz size guide measurements in inches
            </caption>
            <thead>
              <tr>
                <th scope="col" className={headCellClass}>
                  Size
                </th>
                {SIZE_GUIDE_COLUMNS.map((column) => (
                  <th key={column.key} scope="col" className={headCellClass}>
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SIZE_GUIDE_ROWS.map((row) => (
                <tr key={row.size} className="last:[&>*]:border-b-0">
                  <th scope="row" className={rowHeaderClass}>
                    {row.size}
                  </th>
                  {SIZE_GUIDE_COLUMNS.map((column) => (
                    <td key={column.key} className={valueCellClass}>
                      {row[column.key as keyof SizeGuideRow]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DialogContent>
    </Dialog>
  );
}
