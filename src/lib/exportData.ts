export interface ExportColumn<T> {
  header: string
  value: (row: T) => string | number | null | undefined
}

export interface ExportOptions<T> {
  filename: string
  title: string
  subtitle?: string
  columns: ExportColumn<T>[]
  rows: T[]
}

function cell<T>(col: ExportColumn<T>, row: T): string {
  const v = col.value(row)
  return v === null || v === undefined ? '' : String(v)
}

function todayStamp(): string {
  return new Date().toISOString().slice(0, 10)
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

/** Evita injeção de fórmulas ao abrir o CSV no Excel/Sheets. */
function csvEscape(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return `"${safe.replace(/"/g, '""')}"`
}

export function exportCSV<T>({ filename, columns, rows }: ExportOptions<T>) {
  const lines = [
    columns.map(c => csvEscape(c.header)).join(';'),
    ...rows.map(r => columns.map(c => csvEscape(cell(c, r))).join(';')),
  ]
  // BOM + separador ";" para abrir corretamente no Excel em pt-BR
  const blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' })
  download(blob, `${filename}-${todayStamp()}.csv`)
}

export async function exportPDF<T>({ filename, title, subtitle, columns, rows }: ExportOptions<T>) {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ])

  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' })
  doc.setFontSize(16)
  doc.text(title, 40, 40)
  doc.setFontSize(9)
  doc.setTextColor(120)
  const meta = [subtitle, `Gerado em ${new Date().toLocaleString('pt-BR')}`, `${rows.length} registro(s)`]
    .filter(Boolean)
    .join('  ·  ')
  doc.text(meta, 40, 56)

  autoTable(doc, {
    startY: 70,
    head: [columns.map(c => c.header)],
    body: rows.map(r => columns.map(c => cell(c, r))),
    styles: { fontSize: 8, cellPadding: 4 },
    headStyles: { fillColor: [139, 105, 90] },
    margin: { left: 40, right: 40 },
  })

  doc.save(`${filename}-${todayStamp()}.pdf`)
}
