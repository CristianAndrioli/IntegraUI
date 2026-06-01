// ─── Blueprint SINTER ────────────────────────────────────────
// Campos em ordem alfabética dentro de cada seção,
// seções em ordem alfabética — alinhado com o arquivo de referência.
export const BLUEPRINT = {
  AreaConstruidaCompl: {
    areaComum: null,
    areaPrivativa: null,
    fraIdeal: null
  },
  CartorioNotas: {
    cnsNotas: null,
    flCartNotas: null,
    lvCartNotas: null,
    nomeServentiaNotas: null
  },
  DadosGeraisImovel: {
    anoConstrutivo: null,
    areaConstruida: null,
    areaTerreno: null,
    bice: null,
    dataUltVlrMercado: null,
    destinacaoImovel: null,
    dtUltimoValorVenal: null,
    idParcela: null,
    inscricaoImobiliaria: '',
    padraoConstrutivo: null,
    qtdGaragem: null,
    temBairro: false,
    temPiscina: null,
    tipoImovel: null,
    tpArquitetonico: null,
    valorRefMercado: null,
    valorVenal: null
  },
  EnderecoImovel: {
    bairro: null,
    cep: null,
    complEndereco: null,
    complNroImovel: null,
    nomeLogradouro: '',
    numeroImovel: null,
    tipoLogradouro: null
  },
  ITBI: {
    AdquirenteITBI: null,
    TransmitenteITBI: null,
    baseCalculITBI: null,
    dtTransacaoITBI: null,
    percTransacionadoITBI: null,
    tpTransacaoITBI: null,
    valorRefITBI: null
  },
  ServicoRegistroImovel: {
    cnmRI: null,
    cnsRI: null,
    dtUltAtualizacao: null,
    flCartRI: null,
    lvCartRI: null,
    nomeServentiaRI: null,
    numMatriculaRI: null,
    numUltimoAtoRI: null
  },
  Titular: []
}

// ─── Funções internas ─────────────────────────────────────────
function mergeDeep(dest, src) {
  for (const key of Object.keys(src)) {
    const sv = src[key]
    const dv = dest[key]
    if (sv !== null && typeof sv === 'object' && !Array.isArray(sv)) {
      dest[key] = mergeDeep(typeof dv === 'object' && dv !== null ? dv : {}, sv)
    } else {
      dest[key] = sv
    }
  }
  return dest
}

function sortByBlueprint(obj, ref) {
  if (!ref || typeof ref !== 'object' || Array.isArray(ref)) return obj
  const result = {}
  for (const key of Object.keys(ref)) {
    if (!(key in obj)) continue
    const val = obj[key]
    result[key] = val && typeof val === 'object' && !Array.isArray(val)
      ? sortByBlueprint(val, ref[key])
      : val
  }
  // Preserva campos extras não presentes no blueprint
  for (const key of Object.keys(obj)) {
    if (!(key in result)) result[key] = obj[key]
  }
  return result
}

// ─── Serialização com espaços — idêntico ao formato de referência ─
function toJson(val) {
  if (val === null || val === undefined) return 'null'
  if (typeof val === 'boolean') return String(val)
  if (typeof val === 'number') return String(val)
  if (typeof val === 'string') return JSON.stringify(val)
  if (Array.isArray(val)) return '[' + val.map(toJson).join(', ') + ']'
  if (typeof val === 'object') {
    const pairs = Object.keys(val).map(k => `${JSON.stringify(k)}: ${toJson(val[k])}`)
    return '{' + pairs.join(', ') + '}'
  }
  return JSON.stringify(val)
}

// ─── API pública ──────────────────────────────────────────────
export function criarRegistro(dados = {}) {
  const base = JSON.parse(JSON.stringify(BLUEPRINT))
  return sortByBlueprint(mergeDeep(base, dados), BLUEPRINT)
}

export function serializar(registros = []) {
  return registros
    .map(r => toJson({ ui: r, operacao: 'I' }))
    .join('\n')
}
