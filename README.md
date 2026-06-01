# IntegraUI

Projeto IntegraUI com adaptadores para diferentes prefeituras e validação local das regras do Sinter.

## Estrutura

- `src/adapters/`: tradutores de cada prefeitura
- `src/validators/`: validação das regras do Sinter
- `src/models/`: modelo padrão para gerar registros Sinter
- `src/index.js`: ponto de entrada e orquestração dos adaptadores

## Uso

```bash
npm install
npm start
```

## Exemplo de importação

```js
import { gerarNdjson } from './src/index.js'
import fs from 'fs/promises'

const html = await fs.readFile('Relatorio (13).html', 'utf8')
const ndjson = gerarNdjson('ipm', html)
console.log(ndjson)
```

## Converter arquivo para NDJSON

### Linha de comando
```bash
npm run convert -- "Relatorio (13).html" unidades_imobiliarias.ndjson --prefeitura ipm
```

Para XLS/XLSX/ODS:

```bash
npm run convert -- dados-ipm.xls unidades_imobiliarias.ndjson --prefeitura ipm
```

### Interface web local
```bash
npm start
```
Abra no navegador:

http://localhost:7000

Use o formulário para enviar o arquivo, escolher um nome de saída e gerar o NDJSON. Você também pode clicar em "Visualizar" para ver os primeiros registros antes do download.

## Próximos passos

- implementar a tradução real de cada adaptador (`src/adapters/*.js`)
- ajustar as regras de validação conforme o manual do Sinter
- gerar NDJSON para envio à API do Sinter
