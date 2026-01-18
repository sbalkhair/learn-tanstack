import Navbar from '@/components/navbar'
import { createFileRoute } from '@tanstack/react-router'
import { Sparkle } from 'lucide-react'

export const Route = createFileRoute('/')({ component: App })

function App() {
  return (
    <div>
      <Navbar />

      <div className="flex   flex-col items-center justify-center h-screen gap-3 flex-1">
        <Sparkle className="text-amber-400 size-10 animate-pulse" />
        <h1 className="text-3xl">First app by Tanstack Start</h1>
        <p>Summaries websites By Ai</p>
        <a href="http://x.com/sbalkhair" className="text-muted-foreground ">
          by @sbalkhair
        </a>
      </div>
    </div>
  )
}
