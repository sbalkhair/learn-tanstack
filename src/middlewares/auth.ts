import auth from '@/lib/auth'
import { redirect } from '@tanstack/react-router'
import { createMiddleware } from '@tanstack/react-start'
import { getRequestHeaders } from '@tanstack/react-start/server'

export const authMiddlewareFun = createMiddleware({ type: 'function' }).server(
  async ({ next }) => {
    const headers = getRequestHeaders()
    const session = await auth.api.getSession({ headers })
    if (!session) {
      throw redirect({ to: '/login' })
    }
    return next({ context: { session } })
  },
)

export const authMiddleware = createMiddleware({ type: 'request' }).server(
  async ({ next, request }) => {
    if (
      !request.url.startsWith('/dashboard') &&
      !request.url.startsWith('/api')
    ) {
      return next()
    }

    const headers = getRequestHeaders()
    const session = await auth.api.getSession({ headers })
    if (!session) {
      return redirect({ to: '/login' })
    }
    return next({ context: { session } })
  },
)
