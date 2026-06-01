import { Router } from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs/promises'
import { UPLOADS, PREVIEW_LIMIT } from '../config.js'
import { parseFile } from '../parsers/index.js'
import { obter, listar } from '../adapters/index.js'
import { criarRegistro, serializar } from '../sinter/model.js'
import { validar } from '../sinter/validator.js'

// ─── Multer: salva com extensão original ─────────────────────
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS),
  filename:    (_req, file, cb) => {
    const ext  = path.extname(file.originalname).toLowerCase()
    const safe = `upload_${Date.now()}_${Math.random().toString(36).slice(2)}${ext}`
    cb(null, safe)
  }
})
const upload = multer({ storage })

// ─── Helper: remove upload temporário ────────────────────────
async function cleanup(filePath) {
  await fs.unlink(filePath).catch(() => {})
}

// ─── Helper: executa conversão e retorna registros ────────────
async function converter(file, prefeitura) {
  const rows     = await parseFile(file.path, file.originalname)
  const adapter  = obter(prefeitura)
  const payloads = adapter.adaptar(rows)
  return payloads.map(criarRegistro)
}

// ─── Router ───────────────────────────────────────────────────
const router = Router()

// GET /api/adapters
router.get('/adapters', (_req, res) => {
  res.json({ ok: true, adaptadores: listar() })
})

// POST /api/preview
router.post('/preview', upload.single('arquivo'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ ok: false, error: 'Nenhum arquivo enviado' })
  }
  const prefeitura = String(req.body.prefeitura || 'ipm').trim()

  try {
    const registros  = await converter(req.file, prefeitura)
    const limit      = Math.min(Number(req.query.limit) || PREVIEW_LIMIT, 50)
    const preview    = registros.slice(0, limit)
    const validacoes = preview.map(validar)

    return res.json({
      ok:          true,
      adaptador:   prefeitura,
      total:       registros.length,
      exibidos:    preview.length,
      preview,
      validacoes
    })
  } catch (err) {
    console.error('[preview]', err.message)
    return res.status(500).json({ ok: false, error: err.message })
  } finally {
    await cleanup(req.file.path)
  }
})

// POST /api/convert
router.post('/convert', upload.single('arquivo'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ ok: false, error: 'Nenhum arquivo enviado' })
  }
  const prefeitura  = String(req.body.prefeitura || 'ipm').trim()
  const baseName    = path.parse(req.file.originalname).name
  const rawName     = String(req.body.nomeSaida || baseName).trim()
  const safeName    = rawName.replace(/[^\w\-]/g, '_') || baseName
  const fileName    = safeName.endsWith('.ndjson') ? safeName : `${safeName}.ndjson`

  try {
    const registros = await converter(req.file, prefeitura)
    const ndjson    = serializar(registros)

    res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8')
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`)
    res.setHeader('X-Total-Records', String(registros.length))
    return res.send(ndjson)
  } catch (err) {
    console.error('[convert]', err.message)
    return res.status(500).json({ ok: false, error: err.message })
  } finally {
    await cleanup(req.file.path)
  }
})

export default router
