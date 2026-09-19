import { useState } from 'react'
import { FileDown, FileText } from 'lucide-react'
import { Button } from './Button'
import { exportCSV, exportPDF, type ExportOptions } from '../../lib/exportData'

/** Botões CSV/PDF reutilizáveis: basta passar colunas e linhas da aba. */
export function ExportButtons<T>(props: ExportOptions<T>) {
  const [pdfLoading, setPdfLoading] = useState(false)
  const empty = props.rows.length === 0

  async function handlePdf() {
    setPdfLoading(true)
    try {
      await exportPDF(props)
    } finally {
      setPdfLoading(false)
    }
  }

  return (
    <div className="flex gap-2">
      <Button
        variant="secondary"
        size="sm"
        icon={<FileText size={14} />}
        disabled={empty}
        onClick={() => exportCSV(props)}
      >
        CSV
      </Button>
      <Button
        variant="secondary"
        size="sm"
        icon={<FileDown size={14} />}
        disabled={empty}
        loading={pdfLoading}
        onClick={handlePdf}
      >
        PDF
      </Button>
    </div>
  )
}
