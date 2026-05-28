import { Client } from '@notionhq/client'

const env = globalThis.process?.env || {}

export function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
}

export function ensureEnv(res, keys) {
  const missing = keys.filter((key) => !env[key])
  if (missing.length > 0) {
    res.status(500).json({
      error: `Missing required environment variables: ${missing.join(', ')}`,
    })
    return false
  }
  return true
}

export function notionClient() {
  return new Client({ auth: env.NOTION_TOKEN })
}

export function envValue(key) {
  return env[key]
}

export function plainTextFromRichText(prop) {
  return prop?.rich_text?.[0]?.plain_text || ''
}

export function titleFromProp(prop) {
  return prop?.title?.[0]?.plain_text || ''
}

export async function getPageTitle(notion, pageId) {
  if (!pageId) return ''
  try {
    const page = await notion.pages.retrieve({ page_id: pageId })
    const titleProp = Object.values(page.properties).find((property) => property.type === 'title')
    return titleFromProp(titleProp)
  } catch {
    return ''
  }
}
