import z from 'zod'

export const signUpBaseSchema = z.object({
  name: z.string().min(5, 'Name must be at least 5 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  confirmPassword: z
    .string()
    .min(6, 'Confirm Password must be at least 6 characters'),
})

export const signUpSchema = signUpBaseSchema.refine(
  (data) => data.password === data.confirmPassword,
  {
    message: 'Passwords do not match',
  },
)

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
})
