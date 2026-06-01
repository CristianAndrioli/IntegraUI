// ─── Tema ──────────────────────────────────────────────────────
const html = document.documentElement
const themeBtn = document.getElementById('theme-toggle')

function applyTheme(t) {
  html.setAttribute('data-theme', t)
  localStorage.setItem('integraui-theme', t)
}
const savedTheme = localStorage.getItem('integraui-theme')
  || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
applyTheme(savedTheme)

themeBtn.addEventListener('click', () =>
  applyTheme(html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark')
)

// ─── Estado ────────────────────────────────────────────────────
let selectedFile = null

// ─── DOM refs ──────────────────────────────────────────────────
const dropZone    = document.getElementById('drop-zone')
const dropVisual  = document.getElementById('drop-visual')
const dropInput   = document.getElementById('arquivo')
const fileChosen  = document.getElementById('file-chosen')
const fileNameEl  = document.getElementById('file-name')
const fileSizeEl  = document.getElementById('file-size')
const fileClear   = document.getElementById('file-clear')
const previewBtn  = document.getElementById('preview-btn')
const convertBtn  = document.getElementById('convert-btn')
const statusEl    = document.getElementById('status')
const loadingEl   = document.getElementById('loading')
const loadingText = document.getElementById('loading-text')
const previewSec  = document.getElementById('preview-section')
const previewStats = document.getElementById('preview-stats')
const previewJson = document.getElementById('preview-json')
const tabs        = document.querySelectorAll('.tab')

// ─── Constantes ────────────────────────────────────────────────
const SUPPORTED  = ['.html', '.htm', '.xls', '.xlsx', '.ods', '.json']
const TIPO_LABEL = { 1: 'Territorial', 2: 'Predial', 3: 'BICE' }
const DEST_LABEL = { 1: 'Residencial', 2: 'Comercial', 3: 'Prestação de Serviço' }

function fmtBytes(n) {
  if (n < 1024) return `${n} B`
  if (n < 1048576) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / 1048576).toFixed(1)} MB`
}
function fileExt(name) {
  return '.' + name.slice(((name.lastIndexOf('.') - 1) >>> 0) + 2).toLowerCase()
}

// ─── Arquivo ───────────────────────────────────────────────────
function setFile(file) {
  if (!SUPPORTED.includes(fileExt(file.name))) {
    setStatus('Formato não suportado. Use HTML, XLS, XLSX, ODS ou JSON.', 'error')
    return
  }
  selectedFile = file
  fileNameEl.textContent = file.name
  fileSizeEl.textContent = fmtBytes(file.size)
  fileChosen.hidden = false
  dropVisual.hidden = true
  setStatus('')
}
function clearFile() {
  selectedFile = null
  dropInput.value = ''
  fileChosen.hidden = true
  dropVisual.hidden = false
}

// ─── Drag & Drop ───────────────────────────────────────────────
dropZone.addEventListener('click', e => {
  if (fileClear.contains(e.target)) return
  if (!selectedFile) dropInput.click()
})
dropInput.addEventListener('change', () => { if (dropInput.files[0]) setFile(dropInput.files[0]) })
fileClear.addEventListener('click', e => { e.stopPropagation(); clearFile() })
dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('drag-over') })
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'))
dropZone.addEventListener('drop', e => {
  e.preventDefault(); dropZone.classList.remove('drag-over')
  if (e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0])
})

// ─── Feedback ──────────────────────────────────────────────────
function setStatus(msg, type = '') {
  statusEl.textContent = msg
  statusEl.className = `status${type ? ` status-${type}` : ''}`
}
function setLoading(active, text = 'Processando...') {
  loadingEl.hidden = !active
  loadingText.textContent = text
  previewBtn.disabled = active
  convertBtn.disabled = active
}

// ─── FormData ──────────────────────────────────────────────────
function buildFormData() {
  if (!selectedFile) { setStatus('Selecione um arquivo antes de continuar.', 'error'); return null }
  const prefeitura = document.querySelector('input[name="prefeitura"]:checked')?.value || 'ipm'
  const nomeSaida  = document.getElementById('nomeSaida').value.trim()
  const fd = new FormData()
  fd.append('arquivo', selectedFile, selectedFile.name)
  fd.append('prefeitura', prefeitura)
  if (nomeSaida) fd.append('nomeSaida', nomeSaida)
  return fd
}

// ─── Abas ──────────────────────────────────────────────────────
tabs.forEach(tab => tab.addEventListener('click', () => {
  tabs.forEach(t => t.classList.remove('active'))
  tab.classList.add('active')
  document.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'))
  document.getElementById(`tab-${tab.dataset.tab}`).classList.remove('hidden')
}))

function activateTab(name) {
  tabs.forEach(t => t.classList.toggle('active', t.dataset.tab === name))
  document.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'))
  document.getElementById(`tab-${name}`).classList.remove('hidden')
}

// ─── Renderização preview ──────────────────────────────────────
function renderPreview(result) {
  const errCount = result.validacoes?.reduce((n, v) => n + (v.erros?.length || 0), 0) || 0
  const totalErrs = result.validacoes?.filter(v => !v.valido).length || 0

  previewStats.innerHTML = [
    `<span class="stat"><b>${result.total}</b> registros</span>`,
    `<span class="sep">·</span>`,
    `<span class="stat"><b>${result.exibidos}</b> exibidos</span>`,
    `<span class="sep">·</span>`,
    `<span class="stat ${errCount > 0 ? 'stat-err' : 'stat-ok'}">` +
      `<b>${totalErrs}</b> com erros</span>`,
    `<span class="sep">·</span>`,
    `<span class="stat">Adaptador: <b>${result.adaptador.toUpperCase()}</b></span>`
  ].join('')

  // ── Aba Dados ──────────────────────────────────────────────
  document.getElementById('tab-dados').innerHTML = result.preview.map((rec, i) => {
    const val    = result.validacoes?.[i] || { valido: true, erros: [] }
    const dg     = rec.DadosGeraisImovel || {}
    const end    = rec.EnderecoImovel    || {}
    const hasErr = (val.erros?.length || 0) > 0
    const inscr  = dg.inscricaoImobiliaria || `Registro ${i + 1}`
    const cepStr = end.cep != null ? String(end.cep).replace(/^(\d{5})(\d{3})$/, '$1-$2') : null

    const campos = [
      ['Inscrição',    inscr],
      ['Tipo',         TIPO_LABEL[dg.tipoImovel] || null],
      ['Destinação',   DEST_LABEL[dg.destinacaoImovel] || null],
      ['Área terreno', dg.areaTerreno    != null ? `${dg.areaTerreno} m²` : null],
      ['Área construída', dg.areaConstruida != null ? `${dg.areaConstruida} m²` : null],
      ['Ano construtivo', dg.anoConstrutivo || null],
      ['Valor venal',  dg.valorVenal != null
        ? `R$ ${Number(dg.valorVenal).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
        : null],
      ['Logradouro',   [end.tipoLogradouro, end.nomeLogradouro].filter(Boolean).join(' ') || null],
      ['Número',       end.numeroImovel],
      ['Bairro',       end.bairro],
      ['CEP',          cepStr],
    ].filter(([, v]) => v != null && v !== '')

    return `<details class="rec-card ${hasErr ? 'rec-err' : 'rec-ok'}">
      <summary class="rec-summary">
        <span class="rec-dot"></span>
        <span class="rec-id">${inscr}</span>
        <span class="rec-tipo">${TIPO_LABEL[dg.tipoImovel] || ''}</span>
        <span class="rec-badge ${hasErr ? 'err' : 'ok'}">
          ${hasErr ? `${val.erros.length} erro${val.erros.length > 1 ? 's' : ''}` : 'OK'}
        </span>
      </summary>
      <div class="rec-body">
        <table class="rec-table"><tbody>
          ${campos.map(([k, v]) => `<tr><td class="rc-key">${k}</td><td class="rc-val">${v}</td></tr>`).join('')}
        </tbody></table>
      </div>
    </details>`
  }).join('')

  // ── Aba Validação ──────────────────────────────────────────
  document.getElementById('tab-validacao').innerHTML =
    (result.validacoes || []).map((v, i) => {
      const inscr = result.preview[i]?.DadosGeraisImovel?.inscricaoImobiliaria || `Registro ${i + 1}`
      if (!v.erros?.length) {
        return `<div class="val-row val-ok"><span class="val-ico">✓</span><b>${inscr}</b> — sem erros</div>`
      }
      return `<div class="val-row val-err">
        <div class="val-head"><span class="val-ico">✗</span><b>${inscr}</b></div>
        <ul>${v.erros.map(e =>
          `<li><code>[${e.idFalha}]</code> ${e.erro} <span class="err-campo">(${e.campo})</span></li>`
        ).join('')}</ul>
      </div>`
    }).join('') || '<p class="empty">Sem dados de validação.</p>'

  // ── Aba JSON ────────────────────────────────────────────────
  previewJson.textContent = JSON.stringify(result.preview, null, 2)

  previewSec.hidden = false
  activateTab('dados')
  previewSec.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

// ─── Ações ────────────────────────────────────────────────────
previewBtn.addEventListener('click', async () => {
  const fd = buildFormData()
  if (!fd) return
  previewSec.hidden = true
  setStatus('')
  setLoading(true, 'Gerando pré-visualização...')
  try {
    const res = await fetch('/api/preview', { method: 'POST', body: fd })
    const data = await res.json()
    if (!res.ok || !data.ok) { setStatus(`Erro: ${data.error}`, 'error'); return }
    renderPreview(data)
    setStatus(`${data.total} registros lidos — ${data.exibidos} exibidos.`, 'success')
  } catch (e) {
    setStatus(`Erro inesperado: ${e.message}`, 'error')
  } finally {
    setLoading(false)
  }
})

convertBtn.addEventListener('click', async () => {
  const fd = buildFormData()
  if (!fd) return
  setStatus('')
  setLoading(true, 'Convertendo e gerando arquivo...')
  try {
    const res = await fetch('/api/convert', { method: 'POST', body: fd })
    if (!res.ok) {
      const data = await res.json().catch(() => ({ error: 'Erro desconhecido' }))
      setStatus(`Erro: ${data.error}`, 'error')
      return
    }
    const total = res.headers.get('X-Total-Records') || '?'
    const cd    = res.headers.get('content-disposition')
    const name  = cd?.match(/filename="(.+)"/)?.[1] || 'saida.ndjson'
    const blob  = await res.blob()
    const a     = document.createElement('a')
    a.href      = URL.createObjectURL(blob)
    a.download  = name
    a.click()
    URL.revokeObjectURL(a.href)
    setStatus(`✓ ${total} registros gerados → ${name}`, 'success')
  } catch (e) {
    setStatus(`Erro inesperado: ${e.message}`, 'error')
  } finally {
    setLoading(false)
  }
})
