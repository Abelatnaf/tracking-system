import { ensureEnv, envValue, getPageTitle, notionClient, plainTextFromRichText, setCors, titleFromProp } from './_utils.js'

export default async function handler(req, res) {
  setCors(res)
  if (req.method === 'OPTIONS') return res.status(200).end()
  if (!ensureEnv(res, ['NOTION_TOKEN', 'NOTION_RENTALS_DS'])) return

  const notion = notionClient()
  const dsId = envValue('NOTION_RENTALS_DS')

  try {
    if (req.method === 'GET') {
      const response = await notion.dataSources.query({ data_source_id: dsId })
      const data = await Promise.all(
        response.results.map(async (page) => {
          const machineRelation = page.properties.Machine?.relation?.[0]?.id
          const clientRelation = page.properties.Client?.relation?.[0]?.id

          const [machineName, clientName] = await Promise.all([
            getPageTitle(notion, machineRelation),
            getPageTitle(notion, clientRelation),
          ])

          return {
            id: page.id,
            rentalId: titleFromProp(page.properties['Rental ID']),
            machineId: machineRelation || '',
            machineName,
            clientId: clientRelation || '',
            clientName,
            startDate: page.properties['Start Date']?.date?.start || '',
            expectedEndDate: page.properties['Expected End Date']?.date?.start || '',
            hourlyRate: page.properties['Hourly Rate']?.number || 0,
            status: page.properties.Status?.select?.name || 'Active',
            notes: plainTextFromRichText(page.properties.Notes),
          }
        })
      )
      return res.status(200).json({ data })
    }

    if (req.method === 'POST') {
      const { id, action, machineId, rentalId, clientId, startDate, expectedEndDate, hourlyRate, notes } = req.body || {}

      if (action === 'complete') {
        if (!id) return res.status(400).json({ error: 'Rental id is required to complete a rental' })
        await notion.pages.update({
          page_id: id,
          properties: { Status: { select: { name: 'Completed' } } },
        })
        if (machineId) {
          await notion.pages.update({
            page_id: machineId,
            properties: { Status: { select: { name: 'Available' } } },
          })
        }
        return res.status(200).json({ ok: true })
      }

      const normalizedHourlyRate = Number.isFinite(Number(hourlyRate)) ? Number(hourlyRate) : 0
      const properties = {
        'Rental ID': { title: [{ text: { content: rentalId || '' } }] },
        Machine: { relation: machineId ? [{ id: machineId }] : [] },
        Client: { relation: clientId ? [{ id: clientId }] : [] },
        'Hourly Rate': { number: normalizedHourlyRate },
        Status: { select: { name: 'Active' } },
        Notes: { rich_text: [{ text: { content: notes || '' } }] },
      }
      if (startDate) properties['Start Date'] = { date: { start: startDate } }
      if (expectedEndDate) properties['Expected End Date'] = { date: { start: expectedEndDate } }

      if (id) {
        await notion.pages.update({ page_id: id, properties })
      } else {
        await notion.pages.create({ parent: { data_source_id: dsId }, properties })
      }

      if (!id && machineId) {
        await notion.pages.update({
          page_id: machineId,
          properties: { Status: { select: { name: 'Rented' } } },
        })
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
