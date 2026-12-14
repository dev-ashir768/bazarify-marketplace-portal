type ExportColumn<TData> = {
  id: string;
  header: string;
  getValue: (row: TData) => unknown;
};

function escapeXml(value: unknown) {
  const text = value == null ? "" : String(value);
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

/** SpreadsheetML (.xls) — opens in Excel without an extra dependency. */
export function exportRowsToExcel<TData>({
  filename,
  columns,
  rows,
  sheetName = "Sheet1",
}: {
  filename: string;
  columns: ExportColumn<TData>[];
  rows: TData[];
  sheetName?: string;
}) {
  const headerCells = columns
    .map((column) => `<Cell><Data ss:Type="String">${escapeXml(column.header)}</Data></Cell>`)
    .join("");
  const bodyRows = rows
    .map((row) => {
      const cells = columns
        .map((column) => {
          const value = column.getValue(row);
          const isNumber = typeof value === "number" && Number.isFinite(value);
          return `<Cell><Data ss:Type="${isNumber ? "Number" : "String"}">${escapeXml(value)}</Data></Cell>`;
        })
        .join("");
      return `<Row>${cells}</Row>`;
    })
    .join("");

  const xml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Worksheet ss:Name="${escapeXml(sheetName)}">
    <Table>
      <Row>${headerCells}</Row>
      ${bodyRows}
    </Table>
  </Worksheet>
</Workbook>`;

  const blob = new Blob([xml], { type: "application/vnd.ms-excel;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  const base = filename.replace(/\.(csv|xlsx?)$/i, "");
  anchor.download = `${base}.xls`;
  anchor.click();
  URL.revokeObjectURL(url);
}
