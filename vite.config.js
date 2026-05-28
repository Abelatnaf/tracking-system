import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const rootDir = path.dirname(fileURLToPath(import.meta.url))

// Load ALL .env vars into process.env so serverless handlers can access them
const allEnv = loadEnv('', rootDir, '')
Object.assign(process.env, allEnv)

const VALID_ENDPOINTS = ['machines', 'clients', 'rentals', 'payments']

function parseBody(rawBody) {
  if (!rawBody) return {}
  try {
    return JSON.parse(rawBody)
  } catch {
    return {}
  }
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = ''
    req.on('data', (chunk) => {
      body += chunk
    })
    req.on('end', () => resolve(body))
    req.on('error', reject)
  })
}

function parseQuery(url) {
  const query = {}
  for (const [key, value] of url.searchParams.entries()) query[key] = value
  return query
}

function createVercelLikeRes(nodeRes) {
  return {
    status(code) {
      nodeRes.statusCode = code
      return this
    },
    setHeader(...args) {
      nodeRes.setHeader(...args)
      return this
    },
    json(payload) {
      if (!nodeRes.getHeader('Content-Type')) {
        nodeRes.setHeader('Content-Type', 'application/json')
      }
      nodeRes.end(JSON.stringify(payload))
      return this
    },
    end(payload) {
      nodeRes.end(payload)
      return this
    },
  }
}

function localApiBridge() {
  return {
    name: 'local-api-bridge',
    configureServer(server) {
      server.middlewares.use('/api', async (req, res, next) => {
        try {
          const requestUrl = new URL(req.url || '/', 'http://localhost')
          const endpoint = requestUrl.pathname.split('/').filter(Boolean)[0]
          if (!VALID_ENDPOINTS.includes(endpoint)) return next()

          const rawBody = req.method === 'POST' ? await readRequestBody(req) : ''
          const handlerReq = {
            ...req,
            query: parseQuery(requestUrl),
            body: parseBody(rawBody),
          }

          // Use native import() with cache-buster to avoid ssrLoadModule deadlock
          const absPath = path.resolve(rootDir, `api/${endpoint}.js`)
          const fileUrl = `file:///${absPath.replace(/\\/g, '/')}?t=${Date.now()}`
          const module = await import(fileUrl)
          const handler = module.default
          if (typeof handler !== 'function') return next()

          await handler(handlerReq, createVercelLikeRes(res))
        } catch (error) {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: error.message || 'Local API bridge error' }))
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localApiBridge()],
  envDir: rootDir,
  ssr: {
    external: ['@notionhq/client'],
  },
})
