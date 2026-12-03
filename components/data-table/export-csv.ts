type ExportColumn<TData> = {
  id: string;
  header: string;
  getValue: (row: TData) => unknown;
};

export function exportRowsToCsv<TData>({
  filename,
  columns,
  rows,
}: {
  filename: string;
  columns: ExportColumn<TData>[];
  rows: TData[];
}) {
  const escape = (value: unknown) => {
    const text = value == null ? "" : String(value);
    if (/[",\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
    return text;
  };

  const header = columns.map((column) => escape(column.header)).join(",");
  const body = rows
    .map((row) => columns.map((column) => escape(column.getValue(row))).join(","))
    .join("\n");

  const blob = new Blob([[header, body].filter(Boolean).join("\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}
