import { parseFloatBr, stripAccents, str } from '../utils/normalize.js'

// ─── Tabela de tipos de logradouro (códigos SINTER/RFB) ───────
const TIPO_LOGR = {
  'alameda': 7,   'al': 7,
  'avenida': 10,  'av': 10,  'ave': 10,
  'beco': 27,
  'estrada': 100, 'est': 100,
  'jardim': 131,  'jd': 131,
  'largo': 141,   'lg': 141,
  'linha': 144,
  'loteamento': 152,
  'praca': 220,   'pc': 220,
  'rodovia': 240, 'rod': 240,
  'rua': 250,     'r': 250,
  'servidao': 256,'srv': 256,
  'travessa': 280,'tv': 280,
  'vila': 296,    'vl': 296
}

// ─── Mapeamentos ──────────────────────────────────────────────
function mapTipoImovel(raw) {
  if (!raw) return null
  const s = stripAccents(String(raw)).toLowerCase()
  if (s.includes('terreno'))  return 1
  if (s.includes('unidade') || s.includes('predial') || s.includes('barracao') || s.includes('barrac')) return 2
  if (s.includes('bice'))     return 3
  return null
}

function mapDestinacao(raw) {
  if (!raw) return null
  const s = stripAccents(String(raw)).toLowerCase()
  if (s.includes('resid'))            return 1
  if (s.includes('comerc'))           return 2
  if (s.includes('serv') || s.includes('prest')) return 3
  return null
}

function mapTipoLogradouro(raw) {
  if (raw == null || raw === '') return null
  const n = Number(String(raw).trim())
  if (!Number.isNaN(n)) return n
  const key = stripAccents(String(raw)).toLowerCase().trim()
  return TIPO_LOGR[key] ?? str(raw)
}

function mapTipoPessoa(raw) {
  if (!raw) return null
  const s = stripAccents(String(raw)).toLowerCase()
  if (s.includes('jur')) return 'J'
  if (s.includes('fis')) return 'F'
  return null
}

function parseCep(raw) {
  if (raw == null || raw === '') return null
  const digits = String(raw).replace(/\D/g, '')
  const n = parseInt(digits, 10)
  return Number.isNaN(n) ? null : n
}

// ─── Mapeamento de linha → estrutura SINTER ───────────────────
function mapRow(row) {
  const tipoImovel  = mapTipoImovel(row.tipo)
  const destinacao  = mapDestinacao(row.destinacao)
  const temBairro   = Boolean(str(row.nome_bairro))
  const nroRaw      = str(row.numero)
  const numeroImovel = nroRaw && nroRaw.toUpperCase() !== 'S/N' ? nroRaw : null
  const titularNome  = str(row.nome_proprietario)
  const tipoPessoa   = mapTipoPessoa(row.tipo_pessoa_proprietario)
  const cpfCnpj      = str(String(row.cpf_cnpj ?? row.cpf ?? row.cnpj ?? '').replace(/\D/g, ''))

  return {
    DadosGeraisImovel: {
      anoConstrutivo:    parseFloatBr(row.ano_construido),
      areaConstruida:    parseFloatBr(row.area_construida),
      areaTerreno:       parseFloatBr(row.area_territorial),
      bice:              tipoImovel === 3 ? str(row.tipo) : null,
      destinacaoImovel:  destinacao,
      idParcela:         str(row.id_parcela),
      inscricaoImobiliaria: str(row.inscricao_municipal) ?? '',
      padraoConstrutivo: str(row.padrao_construtivo),
      qtdGaragem:        parseFloatBr(row.qtd_garagem),
      temBairro,
      tipoImovel,
      tpArquitetonico:   tipoImovel === 2 ? str(row.tipo) : null,
      valorVenal:        parseFloatBr(row.valor_venal)
    },
    EnderecoImovel: {
      bairro:         str(row.nome_bairro),
      cep:            parseCep(row.cep),
      complEndereco:  str(row.complemento),
      complNroImovel: str(row.complemento_numero),
      nomeLogradouro: str(row.nome_logradouro),
      numeroImovel,
      tipoLogradouro: mapTipoLogradouro(row.tipo_logradouro)
    },
    Titular: titularNome
      ? [{
          docTitularidade:    tipoPessoa === 'J' ? 2 : 1,
          dtAquisicaoTitular: null,
          niTitular:          cpfCnpj,
          nomeTitular:        titularNome,
          percTitularidade:   null,
          tipoTitularidade:   1
        }]
      : [],
    ServicoRegistroImovel: {
      numMatriculaRI: str(row.matricula_imovel)
    }
  }
}

// ─── Exportação ───────────────────────────────────────────────
export const info = {
  nome:   'ipm',
  label:  'IPM',
  status: 'disponivel',
  descricao: 'Sistema IPM — exportação em HTML, XLS, XLSX ou ODS'
}

export function adaptar(rows) {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error('IPM: nenhum registro encontrado no arquivo')
  }
  return rows.map(mapRow)
}
