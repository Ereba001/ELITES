/**
 * Shapes extracted PDF text for parseQuestionDocument: lines ending in `?`
 * are questions, a short line right before a question becomes its
 * `Category:` marker, and existing `Category:` markers pass through.
 */
export function pdfToQuestionText(text: string): string {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  const out: string[] = []
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const next = lines[i + 1]
    const isQuestion = line.endsWith('?')
    const isMarker = /^category\s*[:-]/i.test(line)
    const isLabel =
      !isQuestion &&
      !isMarker &&
      line.length <= 40 &&
      !/[.!?]/.test(line) &&
      next !== undefined &&
      next.endsWith('?')
    out.push(isLabel ? `Category: ${line}` : line)
  }
  return out.join('\n')
}
