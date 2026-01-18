import { prisma } from '@/db'
import { firecrawl } from '@/lib/firecrawl'
import { openrouter } from '@/lib/openRouter'
import { authMiddlewareFun } from '@/middlewares/auth'
import {
  bulkImportSchema,
  bulkScrapeSchema,
  extractSchema,
  importSchema,
  searchSchema,
} from '@/schemas/import'
import type { SearchResultWeb } from '@mendable/firecrawl-js'
import { notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { generateText } from 'ai'
import z from 'zod'

async function scrapeAndSave(url: string, userId: string) {
  const item = await prisma.savedItem.create({
    data: {
      url: url,
      userId: userId,
      status: 'PROCESSING',
    },
  })
  try {
    const result = await firecrawl.scrape(url, {
      formats: ['markdown', { type: 'json', schema: extractSchema }],
    })
    const jsonData = result.json as z.infer<typeof extractSchema>
    let publishedAt = null
    if (jsonData.publishedAt) {
      const parsed = new Date(jsonData.publishedAt)
      if (!isNaN(parsed.getTime())) {
        publishedAt = parsed
      }
    }
    const updateItem = await prisma.savedItem.update({
      where: { id: item.id },
      data: {
        status: 'COMPLETED',
        title: result.metadata?.title || null,
        content: result.markdown || null,
        ogImage: result.metadata?.ogImage || null,
        author: jsonData.author || null,
        publishedAt: publishedAt,
      },
    })
    return updateItem
  } catch (error) {
    status = 'failed'
    console.error(`Failed to scrape ${url}`, error)
    await prisma.savedItem.update({
      where: { id: item.id },
      data: {
        status: 'FAILED',
      },
    })
    // Re-throw to make Promise.allSettled catch it as a rejection
    throw new Error(`Failed to scrape ${url}`)
  }
}

export const scrapeUrlFun = createServerFn({ method: 'POST' })
  .middleware([authMiddlewareFun])
  .inputValidator(importSchema)
  .handler(async ({ data, context }) => {
    const user = context.session.user
    return await scrapeAndSave(data.url, user.id)
  })

export const mapUrlFn = createServerFn({ method: 'POST' })
  .middleware([authMiddlewareFun])
  .inputValidator(bulkImportSchema)
  .handler(async ({ data }) => {
    const result = await firecrawl.map(data.url, {
      limit: 10,
      search: data.search,
      location: { country: 'US', languages: ['en'] },
    })

    return result.links
  })

export const bulkScrapeUrlFun = createServerFn({ method: 'POST' })
  .middleware([authMiddlewareFun])
  .inputValidator(bulkScrapeSchema)
  .handler(async function* ({ data, context }) {
    const user = context.session.user
    const promises = data.urls.map((url) => scrapeAndSave(url, user.id))
    const results = await Promise.allSettled(promises)
    const successful = results.filter((r) => r.status === 'fulfilled').length
    const failed = results.length - successful

    return { successful, failed }
  })

export const getItemsFn = createServerFn({ method: 'GET' })
  .middleware([authMiddlewareFun])
  .handler(async ({ context }) => {
    // await new Promise((resolve) => setTimeout(resolve, 10000))
    return await prisma.savedItem.findMany({
      where: { userId: context.session.user.id },
      orderBy: { createdAt: 'desc' },
    })
  })

export const getItemByIdFn = createServerFn({ method: 'GET' })
  .middleware([authMiddlewareFun])
  .inputValidator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    const item = await prisma.savedItem.findUnique({
      where: {
        id: data.id,
        userId: context.session.user.id,
      },
    })

    if (!item) {
      throw notFound()
    }
    return item
  })
export const saveSummaryAndGenerateTagsFn = createServerFn({
  method: 'POST',
})
  .middleware([authMiddlewareFun])
  .inputValidator(
    z.object({
      id: z.string(),
      summary: z.string(),
    }),
  )
  .handler(async ({ context, data }) => {
    const userId = context?.session?.user?.id
    if (!userId) {
      throw new Error('Unauthorized')
    }

    const existing = await prisma.savedItem.findUnique({
      where: { id: data.id, userId: userId },
    })
    if (!existing) {
      throw notFound
    }

    const { text } = await generateText({
      model: openrouter.chat(process.env.AI_MODEL as string),
      system: `You are  a helpful assistant that creates concise, informative summaries of web content.
Your summaries should:
- Be 2-3 paragraphs long
- Capture the main points and key takeaways
- Be written in a clear, professional tone`,
      prompt: `Extract tags from this summary:\n\n${data.summary}`,
    })

    const tags = text
      .split(',')
      .map((tag) => tag.trim().toLowerCase())
      .filter((tag) => tag.length > 0)
      .slice(0, 5)

    const item = await prisma.savedItem.update({
      where: { userId: userId, id: data.id },
      data: { summary: data.summary, tags },
    })
    return item
  })

export const searchWebFn = createServerFn({ method: 'POST' })
  .middleware([authMiddlewareFun])
  .inputValidator(searchSchema)
  .handler(async ({ data }) => {
    const result = await firecrawl.search(data.query, {
      limit: 15,
      tbs: 'qdr:y',
    })

    return result.web?.map((item) => ({
      url: (item as SearchResultWeb).url,
      title: (item as SearchResultWeb).title,
      description: (item as SearchResultWeb).description,
    })) as SearchResultWeb[]
  })
