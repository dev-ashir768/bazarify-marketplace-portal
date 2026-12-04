"use client";

import { useRouter } from "next/navigation";

import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export type Column<T> = {
  key: string;
  header: React.ReactNode;
  cell: (row: T) => React.ReactNode;
  className?: string;
  align?: "left" | "right";
};

/** Table for API-paginated data: the server does paging/filtering, this only renders. */
export function ServerTable<T>({
  columns,
  rows,
  rowKey,
  rowHref,
  onRowClick,
  isLoading,
  empty = "Nothing here yet.",
  className,
}: {
  columns: Column<T>[];
  rows: T[] | undefined;
  rowKey: (row: T) => string;
  rowHref?: (row: T) => string;
  onRowClick?: (row: T) => void;
  isLoading?: boolean;
  empty?: React.ReactNode;
  className?: string;
}) {
  const router = useRouter();
  return (
    <div className={cn("overflow-x-auto rounded-lg border border-border bg-background", className)}>
      <Table>
        <TableHeader className="bg-surface">
          <TableRow className="hover:bg-transparent">
            {columns.map((c) => (
              <TableHead key={c.key} className={cn("h-10 px-3 text-xs font-semibold text-ink-muted", c.align === "right" && "text-right", c.className)}>
                {c.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading && !rows ? (
            Array.from({ length: 6 }).map((_, i) => (
              <TableRow key={i} className="hover:bg-transparent">
                {columns.map((c) => (
                  <TableCell key={c.key} className="px-3 py-3">
                    <Skeleton className="h-4 w-full" />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : rows && rows.length ? (
            rows.map((row) => {
              const href = rowHref?.(row);
              const click = href ? () => router.push(href) : onRowClick ? () => onRowClick(row) : undefined;
              return (
                <TableRow
                  key={rowKey(row)}
                  className={cn(click && "cursor-pointer", isLoading && "opacity-60")}
                  onClick={click}
                >
                  {columns.map((c) => (
                    <TableCell key={c.key} className={cn("px-3 py-3 text-sm text-ink", c.align === "right" && "text-right tabular-nums", c.className)}>
                      {c.cell(row)}
                    </TableCell>
                  ))}
                </TableRow>
              );
            })
          ) : (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={columns.length} className="h-28 text-center text-sm text-ink-muted">
                {empty}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
