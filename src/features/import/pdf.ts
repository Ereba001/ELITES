import * as pdfjs from 'pdfjs-dist'
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

export { pdfToQuestionText } from './pdfText'

pdfjs.GlobalWorkerOptions.workerSrc = workerSrc

export async function extractPdfText(file: File): Promise<string> {
  const loadingTask = pdfjs.getDocument({ data: await file.arrayBuffer() })
  const lines: string[] = []
  try {
    const doc = await loadingTask.promise
    for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber++) {
      const page = await doc.getPage(pageNumber)
      const content = await page.getTextContent()
      let lineY: number | null = null
      let lineRight: number | null = null
      let line = ''
      const flush = () => {
        const trimmed = line.trim()
        if (trimmed) lines.push(trimmed)
        line = ''
        lineRight = null
      }
      for (const item of content.items) {
        if (!('str' in item)) continue
        const x = item.transform[4] as number
        const y = item.transform[5] as number
        if (lineY !== null && Math.abs(y - lineY) > 2) flush()
        if (lineRight !== null && x - lineRight > 1) line += ' '
        line += item.str
        lineY = y
        lineRight = x + item.width
      }
      flush()
      lines.push('')
    }
  } finally {
    await loadingTask.destroy()
  }
  return lines.join('\n')
}
