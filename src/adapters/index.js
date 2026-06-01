import * as ipm   from './ipm.js'
import * as betha from './betha.js'
import * as govbr from './govbr.js'

const REGISTRY = { ipm, betha, govbr }

export function listar() {
  return Object.values(REGISTRY).map(a => a.info)
}

export function obter(nome) {
  const adapter = REGISTRY[nome]
  if (!adapter) throw new Error(`Adaptador não encontrado: "${nome}"`)
  if (adapter.info.status !== 'disponivel') {
    throw new Error(`Adaptador "${nome}" ainda não está disponível`)
  }
  return adapter
}
