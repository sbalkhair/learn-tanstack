import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { bulkScrapeUrlFun, searchWebFn } from '@/data/items'
import { searchSchema } from '@/schemas/import'
import { SearchResultWeb } from '@mendable/firecrawl-js'
import { useForm } from '@tanstack/react-form'
import { createFileRoute } from '@tanstack/react-router'
import { Sparkle } from 'lucide-react'
import { useState, useTransition } from 'react'
import { toast } from 'sonner'

export const Route = createFileRoute('/dashboard/discover')({
  component: RouteComponent,
})

function RouteComponent() {
  const [isPending, startTransition] = useTransition()
  const [searchResult, setSearchResult] = useState<SearchResultWeb[]>([])
  const [selectedLinks, setSelectedLinks] = useState<Array<string>>([])

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedLinks(searchResult.map((link) => link.url))
    } else {
      setSelectedLinks([])
    }
  }

  const handleSelectLink = (url: string, checked: boolean) => {
    if (checked) {
      setSelectedLinks((prev) => [...prev, url])
    } else {
      setSelectedLinks((prev) =>
        prev.filter((selectedUrl) => selectedUrl !== url),
      )
    }
  }

  const handleImportSelected = () => {
    startTransition(async () => {
      try {
        const result = await bulkScrapeUrlFun({ data: { urls: selectedLinks } })
        if (result.successful > 0) {
          toast.success(`${result.successful} URLs imported successfully!`)
        }
        if (result.failed > 0) {
          toast.error(`${result.failed} URLs failed to import.`)
        }
        setSelectedLinks([])
      } catch (error) {
        console.error(error)
        toast.error('Failed to import selected URLs.')
      }
    })
  }

  const areAllSelected =
    searchResult.length > 0 && selectedLinks.length === searchResult.length
  const form = useForm({
    defaultValues: {
      query: '',
    },
    validators: { onChange: searchSchema },
    onSubmit: ({ value }) => {
      startTransition(async () => {
        const result = await searchWebFn({ data: value })
        setSearchResult(result)
      })
    },
  })
  return (
    <div className="flex items-center flex-1 justify-center pt-8">
      <div className="w-full max-w-2xl space-y-6 px-4">
        <div className="text-center">
          <h1 className="text-3xl font-bold">Discover</h1>
          <p className="text-muted-foreground pt-2">
            Search the web for article on any topic.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkle className="text-primary" />
              Topic search
            </CardTitle>
            <CardDescription>
              search the web for content and import what you find interesting.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                form.handleSubmit()
              }}
            >
              <FieldGroup>
                <form.Field
                  name="query"
                  children={(field) => {
                    const isInvalid =
                      field.state.meta.isTouched && !field.state.meta.isValid
                    return (
                      <Field data-invalid={isInvalid}>
                        <FieldLabel htmlFor={field.name}>
                          Search Query
                        </FieldLabel>
                        <Input
                          id={field.name}
                          type="text"
                          placeholder="e.g, Tanstack Tutorial"
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(e) => field.handleChange(e.target.value)}
                          aria-invalid={isInvalid}
                        />
                        {isInvalid && (
                          <FieldError errors={field.state.meta.errors} />
                        )}
                      </Field>
                    )
                  }}
                />
                <Button disabled={isPending}>
                  {isPending && <Spinner />} Search Web
                </Button>
              </FieldGroup>
            </form>

            {/* Discovered URLs List */}
            {searchResult.length > 0 && (
              <div className="space-y-4 pt-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-medium">
                    Discovered URLs ({searchResult.length})
                  </h3>
                  {searchResult.length > 0 && (
                    <Button onClick={handleImportSelected} disabled={isPending}>
                      {isPending && <Spinner />}
                      Import ({selectedLinks.length})
                    </Button>
                  )}
                </div>
                <div className="rounded-md border">
                  <div className="flex items-center p-4 border-b">
                    <Checkbox
                      id="select-all"
                      checked={areAllSelected}
                      onCheckedChange={handleSelectAll}
                      aria-label="Select all"
                      disabled={isPending}
                    />
                    <label htmlFor="select-all" className="ml-2">
                      Select All
                    </label>
                  </div>
                  <div className="max-h-96 overflow-y-auto">
                    {searchResult.map((link) => (
                      <div
                        key={link.url}
                        className="flex items-center p-4 border-b last:border-b-0"
                      >
                        <Checkbox
                          checked={selectedLinks.includes(link.url)}
                          onCheckedChange={(checked) =>
                            handleSelectLink(link.url, !!checked)
                          }
                          aria-label={`Select ${link.title}`}
                          disabled={isPending}
                        />
                        <div className="flex-1 ml-4">
                          <p className="font-medium truncate">{link.title}</p>
                          <a
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm text-muted-foreground truncate"
                          >
                            {link.url}
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
