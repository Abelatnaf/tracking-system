import { ensureEnv, envValue, notionClient, plainTextFromRichText, setCors, titleFromProp } from './_utils.js'

export default async function handler(req, res) {
  setCors(res)
  if (req.method === 'OPTIONS') return res.status(200).end()
  if (!ensureEnv(res, ['NOTION_TOKEN', 'NOTION_CLIENTS_DS'])) return

  const notion = notionClient()
  const dsId = envValue('NOTION_CLIENTS_DS')

  try {
    if (req.method === 'GET') {
      const response = await notion.dataSources.query({ data_source_id: dsId })
      const data = response.results.map((page) => ({
        id: page.id,
        companyName: titleFromProp(page.properties['Company Name']),
        contactPerson: plainTextFromRichText(page.properties['Contact Person']),
        phone: page.properties['Phone Number']?.phone_number || '',
        location: plainTextFromRichText(page.properties.Location),
        notes: plainTextFromRichText(page.properties.Notes),
      }))
      return res.status(200).json({ data })
    }

    if (req.method === 'POST') {
      const { id, companyName, contactPerson, phone, location, notes } = req.body

      const properties = {
        'Company Name': { title: [{ text: { content: companyName || '' } }] },
        'Contact Person': { rich_text: [{ text: { content: contactPerson || '' } }] },
        'Phone Number': { phone_number: phone || null },
        Location: { rich_text: [{ text: { content: location || '' } }] },
        Notes: { rich_text: [{ text: { content: notes || '' } }] },
      }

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
