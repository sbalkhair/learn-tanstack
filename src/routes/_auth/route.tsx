import { Link, Outlet, createFileRoute } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'

export const Route = createFileRoute('/_auth')({
  component: RouteComponent,
})

function RouteComponent() {
  return (
    <div className="flex items-center justify-center min-h-screen ">
      <Link
        to="/"
        className="font-bold flex items-center gap-2 mb-4  top-4 left-4 fixed "
      >
        <ArrowLeft />
        Go Back
      </Link>
      <Outlet />
    </div>
  )
}
