import fs from 'fs/promises'
import xlsx from 'xlsx'
import path from 'path'
import { normalizeKey } from '../utils/normalize.js'

// ─── Detecção de tipo por magic bytes + extensão ──────────────
async function detectType(filePath, hintName) {
  const extSource = hintName || filePath
  const ext = path.extname(extSource).toLowerCase()
  if (['.html', '.htm'].includes(ext)) return 'html'
  if (['.xls', '.xlsx', '.ods'].includes(ext)) return 'excel'
  if (ext === '.json') return 'json'

  // Fallback: primeiros bytes do arquivo
  const fd  = await fs.open(filePath, 'r')
  const buf = Buffer.alloc(8)
  await fd.read(buf, 0, 8, 0)
  await fd.close()

  if (buf[0] === 0xD0 && buf[1] === 0xCF) return 'excel'   // OLE2 → XLS
  if (buf[0] === 0x50 && buf[1] === 0x4B) return 'excel'   // ZIP  → XLSX/ODS
  const head = buf.toString('utf8').trimStart()
  if (head.startsWith('<')) return 'html'
  if (head.startsWith('{') || head.startsWith('[')) return 'json'

  return null
}

// ─── Parser HTML ──────────────────────────────────────────────
function decodeHtmlEntities(str) {
  return str
    .replace(/&nbsp;/gi, ' ')
    .replace(/&aacute;/gi, 'á').replace(/&Aacute;/gi, 'Á')
    .replace(/&eacute;/gi, 'é').replace(/&Eacute;/gi, 'É')
    .replace(/&iacute;/gi, 'í').replace(/&Iacute;/gi, 'Í')
    .replace(/&oacute;/gi, 'ó').replace(/&Oacute;/gi, 'Ó')
    .replace(/&uacute;/gi, 'ú').replace(/&Uacute;/gi, 'Ú')
    .replace(/&atilde;/gi, 'ã').replace(/&Atilde;/gi, 'Ã')
    .replace(/&otilde;/gi, 'õ').replace(/&Otilde;/gi, 'Õ')
    .replace(/&ccedil;/gi, 'ç').replace(/&Ccedil;/gi, 'Ç')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
}

function cleanCell(raw) {
  return decodeHtmlEntities(
    raw.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '')
  ).trim()
}

function parseHtml(html) {
  const rows = []
  const trRe = /<tr[^>]*>([\s\S]*?)<\/tr>/gi
  let trMatch

  while ((trMatch = trRe.exec(html)) !== null) {
    const tdRe = /<td[^>]*>([\s\S]*?)<\/td>/gi
    const cells = []
    let tdMatch
    while ((tdMatch = tdRe.exec(trMatch[1])) !== null) {
      cells.push(cleanCell(tdMatch[1]))
    }
    if (cells.length) rows.push(cells)
  }

  // Localiza linha de cabeçalho pela presença de 'inscricao_municipal'
  const hdrIdx = rows.findIndex(r =>
    r.some(c => normalizeKey(c) === 'inscricao_municipal')
  )
  if (hdrIdx === -1) throw new Error('Cabeçalho IPM não encontrado no HTML')

  const headers  = rows[hdrIdx].map(normalizeKey)
  const dataRows = rows.slice(hdrIdx + 1).filter(r => r.some(c => c.trim()))

  return dataRows.map(row => {
    const obj = {}
    headers.forEach((h, i) => { obj[h] = row[i] ?? '' })
    return obj
  })
}

// ─── Parser Excel ─────────────────────────────────────────────
function parseExcel(filePath) {
  const wb   = xlsx.readFile(filePath, { cellDates: true, raw: false })
  const sheet = wb.Sheets[wb.SheetNames[0]]
  if (!sheet) throw new Error('Planilha não encontrada no arquivo')

  // Lê todas as linhas como arrays para encontrar o cabeçalho real
  const all = xlsx.utils.sheet_to_json(sheet, { header: 1, defval: '' })

  const hdrIdx = all.findIndex(row =>
    row.some(c => normalizeKey(String(c)) === 'inscricao_municipal')
  )

  if (hdrIdx !== -1) {
    const headers  = all[hdrIdx].map(c => normalizeKey(String(c)))
    const dataRows = all.slice(hdrIdx + 1).filter(r => r.some(c => String(c).trim()))
    return dataRows.map(row => {
      const obj = {}
      headers.forEach((h, i) => { obj[h] = row[i] ?? '' })
      return obj
    })
  }

  // Fallback: primeira linha como cabeçalho (arquivo já normalizado)
  return xlsx.utils.sheet_to_json(sheet, { defval: '', raw: false })
    .map(row => Object.fromEntries(
      Object.entries(row).map(([k, v]) => [normalizeKey(k), v])
    ))
}

// ─── API pública ──────────────────────────────────────────────
export async function parseFile(filePath, hintName) {
  const type = await detectType(filePath, hintName)

  if (type === 'html') {
    const raw = await fs.readFile(filePath, 'utf8')
    return parseHtml(raw)
  }

  if (type === 'excel') {
    return parseExcel(filePath)
  }

  if (type === 'json') {
    const raw  = await fs.readFile(filePath, 'utf8')
    const data = JSON.parse(raw)
    return Array.isArray(data) ? data : [data]
  }

  throw new Error(`Formato de arquivo não suportado (tipo detectado: ${type ?? 'desconhecido'})`)
}
