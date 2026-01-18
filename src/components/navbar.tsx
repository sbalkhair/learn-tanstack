import { authClient } from '@/lib/auth-client'
import { Link } from '@tanstack/react-router'
import { Sparkle } from 'lucide-react'
import { useTransition } from 'react'
import { toast } from 'sonner'
import { ModeToggle } from './model-toggle'
import { Button, buttonVariants } from './ui/button'
import { Spinner } from './ui/spinner'

const Navbar = () => {
  const [isStartTransition, startTransition] = useTransition()
  const { data: session, isPending } = authClient.useSession()
  const handleLogout = () => {
    startTransition(async () => {
      await authClient.signOut({
        fetchOptions: {
          onSuccess: () => {
            toast.success('Logged out successfully.')
          },

          onError: ({ error }) => {
            toast.error(`Logout failed: ${error.message}`)
          },
        },
      })
    })
  }
  return (
    <nav className="sticky top-0 py-5 bg-background/95 z-50 border-b backdrop-blur supports-backdrop-filter:bg-background/60">
      <div className="px-4 flex items-center justify-between ">
        <div className="flex gap-x-2 items-center">
          <Sparkle className="text-amber-400 animate-bounce " />
          <h1 className="text-2xl font-bold">
            <Link to="/">Summaries AI</Link>
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <ModeToggle />
          {isPending ? null : session ? (
            <>
              <Link
                to="/dashboard"
                className={buttonVariants({ variant: 'secondary' })}
              >
                Dashboard
              </Link>
              <Button onClick={handleLogout} disabled={isPending}>
                {isStartTransition && <Spinner />}Logout
              </Button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className={buttonVariants({ variant: 'secondary' })}
              >
                Login
              </Link>
              <Link to="/signup" className={buttonVariants()}>
                Get Start
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  )
}

export default Navbar
