import { prisma } from '@/db'
import auth from '@/lib/auth'
import { openrouter } from '@/lib/openRouter'
import { createFileRoute } from '@tanstack/react-router'
import { getRequestHeaders } from '@tanstack/react-start/server'
import { streamText } from 'ai'

export const Route = createFileRoute('/api/ai/summary')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const headers = getRequestHeaders()
        const session = await auth.api.getSession({ headers })

        if (!session) {
          return new Response('Unauthorized', { status: 401 })
        }

        try {
          const { itemId, prompt } = await request.json()
          if (!itemId || !prompt) {
            return new Response('Missing item id or prompt', { status: 400 })
          }
          const userId = session.user.id
          if (!userId) {
            return new Response('Unauthorized', { status: 401 })
          }

          const item = await prisma.savedItem.findUnique({
            where: { id: itemId, userId: userId },
          })
          if (!item) {
            return new Response('Item not found', { status: 404 })
          }
          // stream content
          const result = streamText({
            model: openrouter.chat(process.env.AI_MODEL as string),
            system: `You are  a helpful assistant that creates concise, informative summaries of web content.
Your summaries should:
- Be 2-3 paragraphs long
- Capture the main points and key takeaways
- Be written in a clear, professional tone`,
            prompt: `Please summaries the following content:\n\n${prompt}`,
          })
          return result.toTextStreamResponse()
        } catch (error) {
          // eslint-disable-next-line no-console
          console.error(error)
          if (error instanceof Error) {
            return new Response(error.message, { status: 500 })
          }
          return new Response('An unknown error occurred', { status: 500 })
        }
      },
    },
  },
})
