import { useCompletion } from '@ai-sdk/react'
import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import {
  ArrowLeft,
  Calendar,
  ChevronDown,
  Clock,
  Copy,
  ExternalLink,
  Sparkle,
  User,
} from 'lucide-react'
import { Suspense, use, useState } from 'react'
import { toast } from 'sonner'

import { MessageResponse } from '@/components/ai-elements/message'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import { Spinner } from '@/components/ui/spinner'
import { getItemByIdFn, saveSummaryAndGenerateTagsFn } from '@/data/items'
import { copyToClipboard } from '@/lib/clipboard'
import { cn } from '@/lib/utils'

export const Route = createFileRoute('/dashboard/items/$itemId')({
  component: RouteComponent,
  loader: ({ params }) => ({
    itemPromise: getItemByIdFn({ data: { id: params.itemId } }),
  }),
  head: async ({ loaderData }) => {
    if (loaderData) {
      const item = await loaderData.itemPromise
      return {
        meta: [
          {
            title: item.title ?? 'Item Details',
            content: item.content ?? '',
            property: item.ogImage ?? '',
          },
          { name: 'twitter:title', content: item.title ?? '' },
        ],
      }
    }
    return { meta: [{ title: 'Item Details' }] }
  },
})

function ItemDetails() {
  const { itemPromise } = Route.useLoaderData()
  const item = use(itemPromise)
  const router = useRouter()
  const [isContentOpen, setIsContentOpen] = useState(false)
  const { completion, complete, isLoading } = useCompletion({
    api: '/api/ai/summary',
    initialCompletion: item.summary ? item.summary : '',
    streamProtocol: 'text',
    credentials: 'include',
    body: {
      itemId: item.id,
    },
    onFinish: async (_prompt, completionText) => {
      try {
        await saveSummaryAndGenerateTagsFn({
          data: { id: item.id, summary: completionText },
        })
        toast.success('Summary generated and saved')
        router.invalidate()
      } catch (saveError: any) {
        toast.error(
          `Failed to save summary: ${saveError.message || 'Unknown error'}`,
        )
      }
    },
    onError: (error) => {
      toast.error(error.message)
    },
  })
  function handleGenerateSummary() {
    if (!item.content) {
      toast.error('No content available to summary')
      return
    }
    complete(item.content)
  }
  return (
    <Card className="group overflow-hidden transition-all hover:shadow-lg pt-0">
      {item.ogImage && (
        <div className="aspect-video w-full overflow-hidden bg-muted">
          <img
            src={item.ogImage}
            alt={item.title ?? 'Article Thumbnail'}
            className="h-full w-full object-cover transition-transform group-hover:scale-105"
          />
        </div>
      )}
      <CardHeader className="space-y-3 pt-4">
        <div className="flex items-center justify-between gap-2">
          <Badge
            variant={item.status === 'COMPLETED' ? 'default' : 'secondary'}
          >
            {item.status.toLowerCase()}
          </Badge>
          <Button
            onClick={async (e) => {
              e.preventDefault()
              await copyToClipboard(item.url)
              toast.success('URL coped to clipboard')
            }}
            variant={'outline'}
            size={'icon'}
            className="size-8"
          >
            <Copy className="size-4" />
          </Button>
        </div>
        <CardTitle className="line-clamp-1 text-xl leading-snug group-hover:text-primary transition-colors">
          {item.title}
        </CardTitle>
        {item.author && (
          <div className="text-xs text-muted-foreground flex items-center gap-3">
            <div className="flex gap-2 items-center">
              <User className="size-4" />
              {item.author}
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="size-4" />
              <div className="font-semibold">Published At</div>
              {item.publishedAt?.toLocaleDateString()}
            </div>
            <div className="flex items-center gap-2">
              <Clock className="size-4" />
              <div className="font-semibold">Created At</div>
              {item.createdAt.toLocaleDateString()}
            </div>
          </div>
        )}
        <a
          target="_blank"
          href={item.url}
          className={cn(
            'text-primary hover:underline inline-flex items-center gap-1 text-sm',
          )}
        >
          View Original <ExternalLink className="size-4" />
        </a>
        {/* Tags */}
        {item.tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {item.tags.map((tag) => (
              <Badge key={tag}>{tag}</Badge>
            ))}
          </div>
        )}
        {/* Summary */}
        {}
        <Card className="border-primary/20 bg-primary/5">
          <CardContent>
            <div className="flex justify-between gap-4 items-start">
              <div className="flex-1">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-primary mb-3">
                  Summary
                </h2>
                {completion || item.summary ? (
                  <MessageResponse>{completion}</MessageResponse>
                ) : (
                  <p className="text-muted-foreground italic">
                    {item.content
                      ? 'No summary Yet.Generate with Ai'
                      : 'No content available to summaries'}
                  </p>
                )}
              </div>
              {item.content && !item.summary && (
                <Button
                  size={'sm'}
                  disabled={isLoading}
                  onClick={handleGenerateSummary}
                >
                  {isLoading ? (
                    <>
                      <Spinner /> Generating...
                    </>
                  ) : (
                    <>
                      <Sparkle />
                      Generate Summary
                    </>
                  )}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </CardHeader>
      <CardContent>
        {item.content && (
          <div>
            <Collapsible open={isContentOpen} onOpenChange={setIsContentOpen}>
              <CollapsibleTrigger asChild>
                <Button variant={'outline'} className="w-full justify-between">
                  <span className="font-medium">Full Content</span>
                  <ChevronDown
                    className={cn(
                      isContentOpen ? 'rotate-180' : '',
                      'size-4 transition-transform duration-200',
                    )}
                  />
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <Card className="mt-2">
                  <CardContent>
                    <MessageResponse>{item.content}</MessageResponse>
                  </CardContent>
                </Card>
              </CollapsibleContent>
            </Collapsible>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
function RouteComponent() {
  return (
    <div className="mx-auto  space-y-6 w-full">
      <div className="flex items-center justify-start gap-2">
        <Link
          to="/dashboard/items"
          className={buttonVariants({ variant: 'outline' })}
        >
          <ArrowLeft />
          <div>Go Back</div>
        </Link>
      </div>
      <Suspense fallback={<>loading...</>}>
        <ItemDetails />
      </Suspense>
    </div>
  )
}
