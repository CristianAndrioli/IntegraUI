import express from 'express'
import fs from 'fs/promises'
import { PORT, PUBLIC, UPLOADS } from './config.js'
import apiRouter from './routes/api.js'

const app = express()

app.use(express.json())
app.use(express.static(PUBLIC))
app.use('/api', apiRouter)

// Garante que a pasta uploads existe antes de aceitar conexões
await fs.mkdir(UPLOADS, { recursive: true })

app.listen(PORT, () => {
  console.log(`✓ IntegraUI rodando em http://localhost:${PORT}`)
})
