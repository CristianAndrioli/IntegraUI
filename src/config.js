import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export const PORT          = Number(process.env.PORT) || 7000
export const ROOT          = path.join(__dirname, '..')
export const PUBLIC        = path.join(ROOT, 'public')
export const UPLOADS       = path.join(ROOT, 'uploads')
export const PREVIEW_LIMIT = 10
