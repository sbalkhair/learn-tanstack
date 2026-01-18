import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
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
import { getItemsFn } from '@/data/items'
import { ItemStatus } from '@/generated/prisma/enums'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { zodValidator } from '@tanstack/zod-adapter'
import { useEffect, useState } from 'react'
import z from 'zod'
const searchItemSchema = z.object({
  q: z.string().default(''),
  status: z.union([z.literal('all'), z.nativeEnum(ItemStatus)]).default('all'),
})
export const Route = createFileRoute('/saeed')({
  component: RouteComponent,
  loader: () => getItemsFn(),
  validateSearch: zodValidator(searchItemSchema),
})

function RouteComponent() {
  const { q, status } = Route.useSearch()
  const [searchInput, setSearchInput] = useState(q)
  const data = Route.useLoaderData()
  const navigate = useNavigate({ from: Route.fullPath })

  useEffect(() => {
    if (searchInput === q) return
    const timeoutId = setTimeout(() => {
      navigate({ search: (prev) => ({ ...prev, q: searchInput }) })
    }, 300)
    return () => clearTimeout(timeoutId)
  }, [searchInput, q, navigate])

  const filterItems = data.filter((item) => {
    const matchQuery =
      q === '' ||
      item.title?.toLowerCase().includes(q.toLowerCase()) ||
      item.tags.some((tag) => tag.toLowerCase().includes(q.toLowerCase()))

    const matchStatus = status === 'all' || item.status === status

    return matchQuery && matchStatus
  })

  function ListItems() {
    if (data.length === 0 || filterItems.length === 0) {
      return (
        <div className="flex items-center justify-center ">
          <div className="flex flex-col items-center justify-center text-center">
            <p className="text-muted-foreground">
              {data.length === 0 ? 'No data imported' : 'No data found'}
            </p>
          </div>
        </div>
      )
    }
    return (
      <div className="grid md:grid-cols-3 gap-3 ">
        {filterItems.map((item) => (
          <Card key={item.id} className="pt-0 overflow-hidden">
            <img
              src={item.ogImage ?? ''}
              className="object-cover h-full w-full"
              alt={item.title ?? 'article title'}
            />
            <CardHeader>
              <CardTitle>{item.title}</CardTitle>
              <CardDescription>{item.author}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>
    )
  }

  return (
    <div className="flex flex-col space-y-3 p-5">
      <div className="flex gap-4">
        <Input
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <Select
          value={status}
          onValueChange={(value) =>
            navigate({
              search: (prev) => ({ ...prev, status: value as typeof status }),
            })
          }
        >
          <SelectTrigger className="w-70">
            <SelectValue placeholder="Select Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectLabel>Status</SelectLabel>
              <SelectItem value="all">all</SelectItem>
              {Object.values(ItemStatus).map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>
      <ListItems />
    </div>
  )
}
