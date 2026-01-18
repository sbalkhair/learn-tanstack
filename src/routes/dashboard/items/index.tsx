import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { getItemsFn } from '@/data/items'
import { ItemStatus } from '@/generated/prisma/enums'
import { copyToClipboard } from '@/lib/clipboard'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { zodValidator } from '@tanstack/zod-adapter'
import { Copy, Inbox } from 'lucide-react'
import { Suspense, use, useEffect, useState } from 'react'
import { toast } from 'sonner'
import z from 'zod'

const itemSearchSchema = z.object({
  q: z.string().default(''),
  status: z
    .preprocess(
      (val) => {
        if (typeof val !== 'string') return val
        if (val.toLowerCase() === 'all') return 'all'
        return val.toUpperCase()
      },
      z.union([z.literal('all'), z.nativeEnum(ItemStatus)]),
    )
    .default('all'),
})
export const Route = createFileRoute('/dashboard/items/')({
  component: RouteComponent,
  loader: () => ({ itemsPromise: getItemsFn() }),
  head: () => ({
    meta: [
      {
        title: 'saved item',
        content: 'saved item',
        property: 'og:title',
      },
    ],
  }),
  validateSearch: zodValidator(itemSearchSchema),
})

function ItemGridSkeleton() {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {[1, 2, 3, 4].map((i) => (
        <Card key={i} className="overflow-hidden pt-0">
          {/* image skeleton */}
          <div className="aspect-video w-full bg-muted">
            <Skeleton className="h-full w-full" />
          </div>

          <CardHeader className="space-y-3 pt-4">
            {/* badge + button */}
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-8 w-8 rounded-md" />
            </div>

            {/* title */}
            <Skeleton className="h-6 w-3/4" />

            {/* author */}
            <Skeleton className="h-4 w-1/3" />
          </CardHeader>
        </Card>
      ))}
    </div>
  )
}

function ItemsList() {
  const { itemsPromise } = Route.useLoaderData()
  const { q, status } = Route.useSearch()
  const items = use(itemsPromise)
  const filterItems = items.filter((item) => {
    const matchQuery =
      q === '' ||
      item.title?.toLowerCase().includes(q.toLowerCase()) ||
      item.tags.some((tag) => tag.toLowerCase().includes(q.toLowerCase()))
    const matchesStatus = status === 'all' || item.status === status
    return matchQuery && matchesStatus
  })
  if (filterItems.length === 0) {
    return (
      <Empty className="border rounded-lg h-full">
        <EmptyHeader>
          <EmptyMedia variant={'icon'}>
            <Inbox className="size-12" />
          </EmptyMedia>
          <EmptyTitle>
            {items.length === 0 ? 'No items Saved Yet' : 'No Item Found'}
          </EmptyTitle>
          <EmptyDescription>
            {items.length === 0
              ? 'Import a Url to get started with saving your content'
              : 'No items match your current search filters'}
          </EmptyDescription>
        </EmptyHeader>
        {items.length === 0 && (
          <Link to="/dashboard/import" className={buttonVariants()}>
            Import Url
          </Link>
        )}
      </Empty>
    )
  }
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {filterItems.map((item) => (
        <Card
          key={item.id}
          className="group overflow-hidden transition-all hover:shadow-lg pt-0"
        >
          <Link
            to="/dashboard/items/$itemId"
            params={{ itemId: item.id }}
            className="block"
          >
            <div className="aspect-video w-full overflow-hidden bg-muted">
              <img
                src={item.ogImage ?? '/no_image_available.jpg'}
                alt={item.title ?? 'Article Thumbnail'}
                className="h-full w-full object-cover transition-transform group-hover:scale-105"
              />
            </div>

            <CardHeader className="space-y-3 pt-4">
              <div className="flex items-center justify-between gap-2">
                <Badge
                  variant={
                    item.status === 'COMPLETED' ? 'default' : 'secondary'
                  }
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
            </CardHeader>

            <CardContent className="space-y-6">
              {item.author && (
                <p className="text-xs text-muted-foreground">{item.author}</p>
              )}
              {item.summary && (
                <p className="text-sm text-muted-foreground line-clamp-3 ">
                  {item.summary}
                </p>
              )}
            </CardContent>
          </Link>
        </Card>
      ))}
    </div>
  )
}
function RouteComponent() {
  const { q, status } = Route.useSearch()
  const [searchInput, setSearchInput] = useState(q)

  const navigate = useNavigate({ from: Route.fullPath })

  useEffect(() => {
    if (q === searchInput) return

    const timeoutId = setTimeout(() => {
      navigate({ search: (prev) => ({ ...prev, q: searchInput }) })
    }, 300)
    return () => clearTimeout(timeoutId)
  }, [searchInput, navigate, q])

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Saved items</h1>
        <p className="text-muted-foreground">
          Your are saved articles and content !
        </p>
      </div>

      {/* Search and filter control */}
      <div className="flex gap-4">
        <Input
          placeholder="Search by title or tags"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <Select
          value={status}
          onValueChange={(value) =>
            navigate({
              search: (prev) => ({
                ...prev,
                status: value as typeof status,
              }),
            })
          }
        >
          <SelectTrigger>
            <SelectValue placeholder="Select by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectLabel>Status</SelectLabel>
              <SelectItem value="all">All</SelectItem>
              {Object.values(ItemStatus).map((status) => (
                <SelectItem key={status} value={status}>
                  {status.charAt(0) + status.slice(1).toLowerCase()}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      {/*  */}
      <Suspense fallback={<ItemGridSkeleton />}>
        <ItemsList />
      </Suspense>
    </div>
  )
}
