import type { QuestionType } from '@/features/game/types'

export interface ParsedQuestion {
  text: string
  category: string
  type: QuestionType
  unmatchedCategory: boolean
}

const TYPE_MAP: Record<string, QuestionType> = {
  general: 'general',
  personal: 'personal',
  'ask someone': 'ask_someone',
  asksomeone: 'ask_someone',
  ask_someone: 'ask_someone',
}

function detectType(line: string): { type: QuestionType; cleaned: string } {
  const match = line.match(/\[(general|personal|ask someone|asksomeone|ask_someone)\]\s*$/i)
  if (match) {
    return {
      type: TYPE_MAP[match[1].toLowerCase()],
      cleaned: line.slice(0, match.index).trim(),
    }
  }
  return { type: 'general', cleaned: line.trim() }
}

const DELIMITERS = [',', ';', '\t']

const HEADER_ROLES: Record<string, 'text' | 'category' | 'type'> = {
  question: 'text',
  text: 'text',
  prompt: 'text',
  category: 'category',
  categories: 'category',
  topic: 'category',
  type: 'type',
  tag: 'type',
}

interface ColumnMap {
  text: number
  category: number
  type: number
}

function splitRow(line: string, delimiter: string): string[] {
  const cells: string[] = []
  let cell = ''
  let inQuotes = false
  let index = 0
  while (index < line.length) {
    const char = line[index]
    if (inQuotes) {
      if (char === '"') {
        if (line[index + 1] === '"') {
          cell += '"'
          index += 2
          continue
        }
        inQuotes = false
        index += 1
        continue
      }
      cell += char
      index += 1
      continue
    }
    if (char === '"' && cell === '') {
      inQuotes = true
      index += 1
      continue
    }
    if (char === delimiter) {
      cells.push(cell.trim())
      cell = ''
      index += 1
      continue
    }
    cell += char
    index += 1
  }
  cells.push(cell.trim())
  return cells
}

function detectDelimiter(lines: string[]): string | null {
  const sample: string[] = []
  for (const line of lines) {
    const trimmed = line.trim()
    if (trimmed) sample.push(trimmed)
    if (sample.length >= 25) break
  }
  let best: string | null = null
  let bestHits = 0
  for (const delimiter of DELIMITERS) {
    let hits = 0
    for (const line of sample) {
      if (splitRow(line, delimiter).length >= 2) hits += 1
    }
    if (hits > bestHits) {
      best = delimiter
      bestHits = hits
    }
  }
  return best
}

function detectHeaderRow(cells: string[]): ColumnMap | null {
  if (cells.length < 2) return null
  let text = -1
  let category = -1
  let type = -1
  for (let i = 0; i < cells.length; i++) {
    const role = HEADER_ROLES[cells[i].trim().toLowerCase()]
    if (!role) continue
    if (role === 'text' && text < 0) text = i
    else if (role === 'category' && category < 0) category = i
    else if (role === 'type' && type < 0) type = i
  }
  if (text < 0 || category < 0) return null
  return { text, category, type }
}

function parseTypeCell(value: string): QuestionType | null {
  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/^\[/, '')
    .replace(/\]$/, '')
    .trim()
  if (!normalized) return null
  return TYPE_MAP[normalized] ?? null
}

function looksLikeCategory(value: string): boolean {
  const trimmed = value.trim()
  if (!trimmed || trimmed.length > 24) return false
  if (/[?.!]/.test(trimmed)) return false
  if (trimmed.includes('[') || trimmed.includes(']')) return false
  return true
}

/**
 * Parses a pasted or uploaded document into questions.
 *
 * Formats: plain lines (one question each, optional `Category: X` markers and
 * trailing [personal]/[ask_someone] tags), CSV/TSV with a case-insensitive
 * header row (`question`/`text` + `category`/`categories`/`topic`, optional
 * `type`), or headerless two-column `category, question` rows. Quoted cells
 * may contain commas; BOM and CRLF are tolerated. Rows without a category
 * fall back to the first known category, else `General`.
 */
export function parseQuestionDocument(raw: string, knownCategories: string[]): ParsedQuestion[] {
  const results: ParsedQuestion[] = []
  let currentCategory = ''
  const lines = raw.replace(/^\uFEFF/, '').split(/\r?\n/)
  const delimiter = detectDelimiter(lines)
  let header: ColumnMap | null = null
  let headerChecked = false

  const isKnownCategory = (value: string): boolean => {
    const target = value.trim().toLowerCase()
    if (!target) return false
    if (target === currentCategory.trim().toLowerCase()) return true
    return knownCategories.some((category) => category.toLowerCase() === target)
  }

  const pushQuestion = (
    rawText: string,
    rawCategory: string,
    explicitType: QuestionType | null,
  ) => {
    const { type: tagType, cleaned } = detectType(rawText.replace(/^\d+[.)]\s*/, ''))
    if (!cleaned) return
    const categoryValue = rawCategory.trim()
    const matched = knownCategories.find(
      (c) => c.toLowerCase() === categoryValue.toLowerCase(),
    )
    const fallback = knownCategories.find((c) => c.trim()) ?? 'General'
    results.push({
      text: cleaned,
      category: categoryValue ? (matched ?? categoryValue) : fallback,
      type: explicitType ?? tagType,
      unmatchedCategory: categoryValue !== '' && !matched,
    })
  }

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed) continue

    const catMatch = trimmed.match(/^category\s*[:-]\s*(.+)$/i)
    if (catMatch) {
      currentCategory = catMatch[1].trim()
      continue
    }

    if (delimiter) {
      const cells = splitRow(trimmed, delimiter)
      if (cells.length >= 2) {
        if (!headerChecked) {
          headerChecked = true
          header = detectHeaderRow(cells)
          if (header) continue
        }
        if (header) {
          const textCell = cells[header.text] ?? ''
          const categoryCell = (cells[header.category] ?? '').trim() || currentCategory
          const explicitType =
            header.type >= 0 ? parseTypeCell(cells[header.type] ?? '') : null
          pushQuestion(textCell, categoryCell, explicitType)
          continue
        }
        if (cells.length === 2) {
          const [first, second] = cells
          if (isKnownCategory(first)) {
            pushQuestion(second, first, null)
            continue
          }
          if (looksLikeCategory(second)) {
            pushQuestion(first, second, null)
            continue
          }
        } else if (cells.length === 3) {
          const [first, second, third] = cells
          const thirdType = parseTypeCell(third)
          if (isKnownCategory(first)) {
            pushQuestion(second, first, thirdType)
            continue
          }
          if (thirdType && looksLikeCategory(second)) {
            pushQuestion(first, second, thirdType)
            continue
          }
        }
      }
    }

    pushQuestion(trimmed, currentCategory, null)
  }

  return results
}
