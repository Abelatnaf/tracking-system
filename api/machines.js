import { ensureEnv, envValue, notionClient, plainTextFromRichText, setCors, titleFromProp } from './_utils.js'

export default async function handler(req, res) {
  setCors(res)
  if (req.method === 'OPTIONS') return res.status(200).end()
  if (!ensureEnv(res, ['NOTION_TOKEN', 'NOTION_MACHINES_DS'])) return

  const notion = notionClient()
  const dsId = envValue('NOTION_MACHINES_DS')

  try {
    if (req.method === 'GET') {
      const response = await notion.dataSources.query({ data_source_id: dsId })
      const data = response.results.map((page) => ({
        id: page.id,
        name: titleFromProp(page.properties.Name),
        model: plainTextFromRichText(page.properties.Model),
        year: page.properties.Year?.number || null,
        status: page.properties.Status?.select?.name || 'Available',
        lastServiceDate: page.properties['Last Service Date']?.date?.start || '',
        notes: plainTextFromRichText(page.properties.Notes),
      }))
      return res.status(200).json({ data })
    }

    if (req.method === 'POST') {
      const { id, name, model, year, status, lastServiceDate, notes } = req.body

      const properties = {
        Name: { title: [{ text: { content: name || '' } }] },
        Model: { rich_text: [{ text: { content: model || '' } }] },
        Status: { select: { name: status || 'Available' } },
        Notes: { rich_text: [{ text: { content: notes || '' } }] },
      }
      if (year) properties.Year = { number: year }
      if (lastServiceDate) properties['Last Service Date'] = { date: { start: lastServiceDate } }
      else properties['Last Service Date'] = { date: null }

      if (id) {
        await notion.pages.update({ page_id: id, properties })
      } else {
        await notion.pages.create({ parent: { data_source_id: dsId }, properties })
      }
      return res.status(200).json({ ok: true })
    }

    if (req.method === 'DELETE') {
      const id = req.query.id
      if (!id) return res.status(400).json({ error: 'id is required' })
      await notion.pages.update({ page_id: id, archived: true })
      return res.status(200).json({ ok: true })
    }

    res.status(405).json({ error: 'Method not allowed' })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: err.message })
  }
}
