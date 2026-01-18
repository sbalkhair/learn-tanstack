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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { bulkScrapeUrlFun, mapUrlFn, scrapeUrlFun } from '@/data/items'
import { bulkImportSchema, importSchema } from '@/schemas/import'
import type { SearchResultWeb } from '@mendable/firecrawl-js'
import { useForm } from '@tanstack/react-form'
import { createFileRoute } from '@tanstack/react-router'
import { Globe, LinkIcon } from 'lucide-react'
import { useState, useTransition } from 'react'
import { toast } from 'sonner'

export const Route = createFileRoute('/dashboard/import')({
  component: RouteComponent,
})

function RouteComponent() {
  const [isPending, startTransition] = useTransition()
  const [discoveredLinks, setDiscoveredLinks] = useState<
    Array<SearchResultWeb>
  >([])
  const [selectedLinks, setSelectedLinks] = useState<Array<string>>([])

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedLinks(discoveredLinks.map((link) => link.url))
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
    discoveredLinks.length > 0 &&
    selectedLinks.length === discoveredLinks.length

  const form = useForm({
    defaultValues: {
      url: '',
    },
    validators: {
      onSubmit: importSchema,
    },
    onSubmit: ({ value }) => {
      startTransition(async () => {
        try {
          await scrapeUrlFun({ data: value })
          form.reset()
          toast.success('URL imported successfully!')
        } catch (error) {
          console.error(error)
          toast.error('Failed to import URL.')
        }
      })
    },
  })

  const bulkForm = useForm({
    defaultValues: {
      url: '',
      search: '',
    },
    validators: { onSubmit: bulkImportSchema },
    onSubmit: async ({ value }) => {
      try {
        const data = await mapUrlFn({ data: value })
        setDiscoveredLinks(data)
        bulkForm.reset()
        toast.success('URL imported successfully!')
      } catch (error) {
        console.error(error)
        toast.error('Failed to discover URLs.')
      }
    },
  })
  return (
    <div className="mx-auto w-full max-w-2xl min-h-screen flex items-center justify-center">
      <div className="w-full max-w-2xl space-y-6 px-4">
        <div className="text-center">
          <h1 className="text-3xl font-bold">Import Content</h1>
          <p className="text-muted-foreground pt-2">
            Save web pages to your library for later reading
          </p>
        </div>
        <Tabs defaultValue="single">
          <TabsList className="w-full">
            <TabsTrigger value="single">
              <LinkIcon /> Single URl
            </TabsTrigger>
            <TabsTrigger value="bulk">
              <Globe /> Bulk Import
            </TabsTrigger>
          </TabsList>
          <TabsContent value="single">
            <Card>
              <CardHeader>
                <CardTitle>Import Single URL</CardTitle>
                <CardDescription>
                  Scrape and save content from any web app.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    form.handleSubmit()
                  }}
                >
                  <FieldGroup>
                    <form.Field
                      name="url"
                      children={(field) => {
                        const isInvalid =
                          field.state.meta.isTouched &&
                          !field.state.meta.isValid
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor={field.name}>URL</FieldLabel>
                            <Input
                              id={field.name}
                              type="text"
                              placeholder="http://www.url.com"
                              value={field.state.value}
                              onBlur={field.handleBlur}
                              onChange={(e) =>
                                field.handleChange(e.target.value)
                              }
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
                      {isPending && <Spinner />} Import URL
                    </Button>
                  </FieldGroup>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="bulk">
            <Card>
              <CardHeader>
                <CardTitle>Bulk Import</CardTitle>
                <CardDescription>
                  Discover and import multiple URLs from website at once
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    bulkForm.handleSubmit()
                  }}
                >
                  <FieldGroup>
                    <bulkForm.Field
                      name="url"
                      children={(field) => {
                        const isInvalid =
                          field.state.meta.isTouched &&
                          !field.state.meta.isValid
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor={field.name}>Url</FieldLabel>
                            <Input
                              id={field.name}
                              type="text"
                              placeholder="http://www.url.com"
                              value={field.state.value}
                              onBlur={field.handleBlur}
                              onChange={(e) =>
                                field.handleChange(e.target.value)
                              }
                              aria-invalid={isInvalid}
                            />
                            {isInvalid && (
                              <FieldError errors={field.state.meta.errors} />
                            )}
                          </Field>
                        )
                      }}
                    />

                    <bulkForm.Field
                      name="search"
                      children={(field) => {
                        const isInvalid =
                          field.state.meta.isTouched &&
                          !field.state.meta.isValid
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor={field.name}>
                              Filter (optional)
                            </FieldLabel>
                            <Input
                              id={field.name}
                              type="text"
                              placeholder="Ex: blog ,tutorials,etc.."
                              value={field.state.value}
                              onBlur={field.handleBlur}
                              onChange={(e) =>
                                field.handleChange(e.target.value)
                              }
                              aria-invalid={isInvalid}
                            />
                            {isInvalid && (
                              <FieldError errors={field.state.meta.errors} />
                            )}
                          </Field>
                        )
                      }}
                    />

                    <Button disabled={bulkForm.state.isSubmitting}>
                      {bulkForm.state.isSubmitting && <Spinner />} Import URLs
                    </Button>
                  </FieldGroup>
                </form>
                {/* Discovered URLs List */}
                {discoveredLinks.length > 0 && (
                  <div className="space-y-4 pt-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-medium">
                        Discovered URLs ({discoveredLinks.length})
                      </h3>
                      {selectedLinks.length > 0 && (
                        <Button
                          onClick={handleImportSelected}
                          disabled={isPending}
                        >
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
                        {discoveredLinks.map((link) => (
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
                              <p className="font-medium truncate">
                                {link.title}
                              </p>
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
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
