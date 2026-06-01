/** Remove diacríticos e converte para minúsculo */
export function stripAccents(str) {
  return String(str ?? '')
    .normalize('NFKD')
    .replace(/\p{Diacritic}/gu, '')
}

/** Normaliza chave de coluna: snake_case, só [a-z0-9_] */
export function normalizeKey(value) {
  return stripAccents(String(value ?? ''))
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_]/g, '')
}

/** Converte número no formato BR ("1.234,56" → 1234.56) */
export function parseFloatBr(value) {
  if (value == null || value === '') return null
  const n = Number(String(value).replace(/\./g, '').replace(',', '.'))
  return Number.isNaN(n) ? null : n
}

/** Retorna string sem espaços extras ou null */
export function str(value) {
  const s = String(value ?? '').trim()
  return s || null
}
