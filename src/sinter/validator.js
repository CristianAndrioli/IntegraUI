// Códigos de falha alinhados com o manual SINTER
const REGRAS = [
  {
    id: '0001',
    campo: 'inscricaoImobiliaria',
    teste: (dg) => dg.inscricaoImobiliaria && typeof dg.inscricaoImobiliaria === 'string',
    msg: 'Inscrição imobiliária obrigatória'
  },
  {
    id: '0002',
    campo: 'tipoImovel',
    teste: (dg) => [1, 2, 3].includes(dg.tipoImovel),
    msg: 'Tipo de imóvel inválido ou ausente (1=Territorial, 2=Predial, 3=BICE)'
  },
  {
    id: '0003',
    campo: 'destinacaoImovel',
    teste: (dg) => dg.destinacaoImovel != null,
    msg: 'Destinação do imóvel obrigatória (1=Residencial, 2=Comercial, 3=Prestação de Serviço)'
  },
  {
    id: '0004',
    campo: 'areaTerreno',
    teste: (dg) => dg.areaTerreno != null,
    msg: 'Área de terreno obrigatória'
  },
  {
    id: '0005',
    campo: 'areaConstruida',
    teste: (dg) => dg.tipoImovel !== 2 || dg.areaConstruida != null,
    msg: 'Área construída obrigatória para imóvel predial'
  },
  {
    id: '0011',
    campo: 'tpArquitetonico',
    teste: (dg) => dg.tipoImovel !== 1 || (dg.tpArquitetonico === null && dg.areaConstruida === null),
    msg: "Imóvel territorial: 'tpArquitetonico' e 'areaConstruida' devem ser null"
  },
  {
    id: '0012',
    campo: 'tpArquitetonico',
    teste: (dg) => dg.tipoImovel !== 2 || (dg.tpArquitetonico && dg.anoConstrutivo),
    msg: "Imóvel predial: 'tpArquitetonico' e 'anoConstrutivo' são obrigatórios"
  },
  {
    id: '0013',
    campo: 'bice',
    teste: (dg) => dg.tipoImovel !== 3 || dg.bice,
    msg: "Imóvel BICE: campo 'bice' obrigatório (código 01–12)"
  },
  {
    id: '0014',
    campo: 'bairro',
    teste: (dg, end) => !dg.temBairro || end.bairro,
    msg: "Quando 'temBairro' é true, o nome do bairro é obrigatório"
  },
  {
    id: '0015',
    campo: 'tipoLogradouro',
    teste: (_, end) => end.tipoLogradouro != null,
    msg: 'Tipo de logradouro obrigatório'
  },
  {
    id: '0016',
    campo: 'nomeLogradouro',
    teste: (_, end) => end.nomeLogradouro,
    msg: 'Nome do logradouro obrigatório'
  },
  {
    id: '0017',
    campo: 'cep',
    teste: (_, end) => end.cep != null,
    msg: 'CEP obrigatório'
  }
]

export function validar(registro = {}) {
  const dg  = registro.DadosGeraisImovel || {}
  const end = registro.EnderecoImovel    || {}

  const erros = REGRAS
    .filter(r => !r.teste(dg, end))
    .map(r => ({ campo: r.campo, erro: r.msg, idFalha: r.id }))

  return { valido: erros.length === 0, erros }
}
