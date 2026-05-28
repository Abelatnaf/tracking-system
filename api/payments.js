import { ensureEnv, envValue, getPageTitle, notionClient, plainTextFromRichText, setCors, titleFromProp } from './_utils.js'

export default async function handler(req, res) {
  setCors(res)
  if (req.method === 'OPTIONS') return res.status(200).end()
  if (!ensureEnv(res, ['NOTION_TOKEN', 'NOTION_PAYMENTS_DS'])) return

  const notion = notionClient()
  const dsId = envValue('NOTION_PAYMENTS_DS')

  try {
    if (req.method === 'GET') {
      const { rental_id } = req.query

      const queryOptions = { data_source_id: dsId }
      if (rental_id) {
        queryOptions.filter = {
          property: 'Rental',
          relation: { contains: rental_id },
        }
      }

      const response = await notion.dataSources.query(queryOptions)
      const data = await Promise.all(
        response.results.map(async (page) => {
          const rentalRelation = page.properties.Rental?.relation?.[0]?.id || ''
          const rentalTitle = await getPageTitle(notion, rentalRelation)
          return {
            id: page.id,
            reference: titleFromProp(page.properties['Payment Reference']),
            rentalId: rentalRelation,
            rentalTitle,
            amount: page.properties.Amount?.number || 0,
            dateReceived: page.properties['Date Received']?.date?.start || '',
            notes: plainTextFromRichText(page.properties.Notes),
          }
        })
      )
      return res.status(200).json({ data })
    }

    if (req.method === 'POST') {
      const { reference, rentalId, amount, dateReceived, notes } = req.body || {}
      if (!rentalId) return res.status(400).json({ error: 'rentalId is required' })
      const normalizedAmount = Number.isFinite(Number(amount)) ? Number(amount) : 0

      const properties = {
        'Payment Reference': { title: [{ text: { content: reference || '' } }] },
        Rental: { relation: rentalId ? [{ id: rentalId }] : [] },
        Amount: { number: normalizedAmount },
        Notes: { rich_text: [{ text: { content: notes || '' } }] },
      }
      if (dateReceived) properties['Date Received'] = { date: { start: dateReceived } }

      if (req.body?.id) {
        await notion.pages.update({ page_id: req.body.id, properties })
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
