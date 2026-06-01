import fs from 'fs/promises'
import path from 'path'
import { parseFile } from './parsers/index.js'
import { obter, listar } from './adapters/index.js'
import { criarRegistro, serializar } from './sinter/model.js'
import { validar } from './sinter/validator.js'

// ─── Uso ─────────────────────────────────────────────────────
function usage() {
  const adaptadores = listar().map(a => `${a.nome} (${a.status})`).join(', ')
  console.log(`
Uso:
  npm run convert -- <entrada> [saida] [--prefeitura <nome>] [--validar]

Exemplos:
  npm run convert -- relatorio.xls saida.ndjson --prefeitura ipm
  npm run convert -- relatorio.html --validar

Adaptadores disponíveis: ${adaptadores}
  `.trim())
}

// ─── Parse de argumentos ──────────────────────────────────────
function parseArgs(argv) {
  const args = { input: null, output: null, prefeitura: 'ipm', validar: false, help: false }

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '-h' || a === '--help')        { args.help = true; break }
    if (a === '--validar' || a === '-v')     { args.validar = true; continue }
    if (a === '--prefeitura' || a === '-p')  { args.prefeitura = argv[++i]; continue }
    if (!args.input)        args.input  = a
    else if (!args.output)  args.output = a
  }
  return args
}

// ─── Main ─────────────────────────────────────────────────────
async function main() {
  const args = parseArgs(process.argv.slice(2))

  if (args.help || !args.input) { usage(); return }

  const inputPath  = path.resolve(args.input)
  const outputPath = args.output
    ? path.resolve(args.output)
    : path.join(path.dirname(inputPath), `${path.parse(inputPath).name}.ndjson`)

  console.log(`Lendo: ${inputPath}`)
  const rows     = await parseFile(inputPath)
  const adapter  = obter(args.prefeitura)
  const payloads = adapter.adaptar(rows)
  const registros = payloads.map(criarRegistro)
  const ndjson   = serializar(registros)

  await fs.writeFile(outputPath, ndjson, 'utf8')
  console.log(`✓ ${registros.length} registros gerados → ${outputPath}`)

  if (args.validar) {
    const resultados = registros.map(validar)
    const erros      = resultados.filter(r => !r.valido)
    if (erros.length === 0) {
      console.log('✓ Todos os registros passaram na validação')
    } else {
      console.warn(`⚠ ${erros.length} registro(s) com erros de validação:`)
      resultados.forEach((r, i) => {
        if (r.valido) return
        const inscr = registros[i].DadosGeraisImovel?.inscricaoImobiliaria || `#${i + 1}`
        r.erros.forEach(e => console.warn(`  [${e.idFalha}] ${inscr}: ${e.erro}`))
      })
    }
  }
}

main().catch(err => {
  console.error('Erro:', err.message)
  process.exit(1)
})
