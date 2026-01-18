import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { authClient } from '@/lib/auth-client'
import { signUpBaseSchema, signUpSchema } from '@/schemas/auth'
import { useForm } from '@tanstack/react-form'
import * as reactRouter from '@tanstack/react-router'
import { useTransition } from 'react'
import { toast } from 'sonner'
import { Spinner } from './ui/spinner'

export function SignupForm({ ...props }: React.ComponentProps<typeof Card>) {
  const navigate = reactRouter.useNavigate({ from: '/signup/' })
  const [isPending, startTransition] = useTransition()
  const form = useForm({
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
    validators: { onChange: signUpSchema },
    onSubmit: ({ value }) => {
      startTransition(async () => {
        await authClient.signUp.email({
          email: value.email,
          password: value.password,
          name: value.name,
          // callbackURL: '/dashboard',
          fetchOptions: {
            onSuccess: () => {
              toast.success('Signup successful.')
              navigate({ to: '/' })
              form.reset()
            },
            onError: ({ error }) => {
              toast.error(`Signup failed: ${error.message}`)
            },
          },
        })
      })
    },
  })
  return (
    <Card {...props}>
      <CardHeader>
        <img src="/tanstack-circle-logo.png" className="size-13 mx-auto" />

        <CardTitle>Create an account</CardTitle>
        <CardDescription>
          Enter your information below to create your account
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            form.handleSubmit()
          }}
          className="space-y-4"
        >
          <form.Field
            name="name"
            validators={{
              onChange: signUpBaseSchema.shape.name,
            }}
            children={(field) => (
              <Field>
                <FieldLabel htmlFor={field.name}>Full Name</FieldLabel>
                <Input
                  id={field.name}
                  name={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  placeholder="Your name"
                  autoComplete="off"
                />
                <FieldError errors={field.state.meta.errors} />
              </Field>
            )}
          />

          <form.Field
            name="email"
            validators={{
              onChange: signUpBaseSchema.shape.email,
            }}
            children={(field) => (
              <Field>
                <FieldLabel htmlFor={field.name}>Email</FieldLabel>
                <Input
                  id={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  placeholder="example@email.com"
                />
                <FieldError errors={field.state.meta.errors} />
              </Field>
            )}
          />

          <form.Field
            name="password"
            validators={{
              onChange: signUpBaseSchema.shape.password,
            }}
            children={(field) => (
              <Field>
                <FieldLabel htmlFor={field.name}>Password</FieldLabel>
                <Input
                  id={field.name}
                  type="password"
                  placeholder="password"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
                <FieldError errors={field.state.meta.errors} />
              </Field>
            )}
          />
          <form.Field
            name="confirmPassword"
            validators={{
              onChange: signUpBaseSchema.shape.confirmPassword,
            }}
            children={(field) => (
              <Field>
                <FieldLabel htmlFor={field.name}>Confirm Password</FieldLabel>
                <Input
                  id={field.name}
                  type="password"
                  placeholder="confirm password"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
                <FieldError errors={field.state.meta.errors} />
              </Field>
            )}
          />
          <FieldGroup>
            <Field>
              <Button disabled={isPending} type="submit">
                {isPending && <Spinner className="mr-2" />}
                {isPending ? 'Creating Account...' : 'Create Account'}
              </Button>

              <FieldDescription className="px-6 text-center">
                Already have an account?{' '}
                <reactRouter.Link to="/login">Sign in</reactRouter.Link>
              </FieldDescription>
            </Field>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
