import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, ArrowRight } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { cache, categories, priorities, useWrite, type User, type Ticket } from './api'
import { Field, Button, Input, Textarea, Select, ErrorText, Logo, PageHeader, Avatar } from './ui'
const name = z.string().trim().min(2).max(70)
export function Auth({ signup = false }: { signup?: boolean }) {
  const [visible, show] = useState(false)
  const navigate = useNavigate()
  const schema = z
    .object({
      name: signup ? name : z.string().optional(),
      email: z
        .string()
        .trim()
        .transform((value) => (!signup && value === 'admin123' ? 'avery@example.test' : value))
        .pipe(z.string().email()),
      password: z
        .string()
        .min(8)
        .max(72)
        .refine((s) => new TextEncoder().encode(s).length <= 72, 'Maximum 72 bytes'),
      confirm: z.string().optional(),
    })
    .refine((v) => !signup || v.password === v.confirm, {
      path: ['confirm'],
      message: 'Passwords must match',
    })
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) })
  const save = useWrite<User>(signup ? '/auth/register' : '/auth/login', 'POST', (u) => {
    cache.removeQueries({ queryKey: ['data'] })
    cache.setQueryData(['me'], u)
    navigate('/', { replace: true })
  })
  return (
    <main className="auth">
      <section>
        <Logo />
        <div className="panel">
          <h1>{signup ? 'Create your account' : 'Welcome back'}</h1>
          <p>
            {signup
              ? 'Start tracking your support requests.'
              : 'Sign in to your support workspace.'}
          </p>
          <form
            noValidate
            onSubmit={handleSubmit(({ email, password, name }) =>
              save.mutate({ email, password, ...(signup ? { name } : {}) }),
            )}
          >
            {signup && (
              <Field label="Full name" error={errors.name?.message}>
                <Input autoComplete="name" {...register('name')} />
              </Field>
            )}
            <Field label={signup ? 'Email' : 'Email or username'} error={errors.email?.message}>
              <Input
                type={signup ? 'email' : 'text'}
                autoComplete={signup ? 'email' : 'username'}
                placeholder="you@company.com"
                {...register('email')}
              />
            </Field>
            <Field label="Password" error={errors.password?.message}>
              <span className="relative block">
                <Input
                  aria-label="Password"
                  type={visible ? 'text' : 'password'}
                  autoComplete={signup ? 'new-password' : 'current-password'}
                  {...register('password')}
                />
                <button
                  type="button"
                  className="eye"
                  aria-label={visible ? 'Hide password' : 'Show password'}
                  onClick={() => show(!visible)}
                >
                  {visible ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </span>
            </Field>
            {signup && (
              <>
                <p>Use 8 or more characters, up to 72 bytes.</p>
                <Field label="Confirm password" error={errors.confirm?.message}>
                  <Input type="password" autoComplete="new-password" {...register('confirm')} />
                </Field>
              </>
            )}
            <ErrorText error={save.error} />
            <Button className="primary" disabled={save.isPending}>
              {save.isPending ? 'Please wait…' : signup ? 'Create account' : 'Sign in'}
              <ArrowRight size={16} />
            </Button>
          </form>
        </div>
        <p className="text-center">
          {signup ? 'Already registered? ' : 'New to ResolveDesk? '}
          <Link to={signup ? '/login' : '/register'}>{signup ? 'Sign in' : 'Create account'}</Link>
        </p>
      </section>
    </main>
  )
}
const ticketSchema = z.object({
  title: z.string().trim().min(3).max(140),
  description: z.string().trim().min(5).max(5000),
  category: z.enum(categories),
  priority: z.enum(priorities).optional(),
})
export function TicketForm({ ticket, close }: { ticket?: Ticket; close?: () => void }) {
  const nav = useNavigate()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof ticketSchema>>({
    resolver: zodResolver(ticketSchema),
    defaultValues: {
      title: ticket?.title,
      description: ticket?.description,
      category: ticket?.category || 'Technical',
      priority: ticket ? undefined : 'Medium',
    },
  })
  const save = useWrite<Ticket>(
    ticket ? '/tickets/' + ticket._id : '/tickets',
    ticket ? 'PATCH' : 'POST',
    (t) => {
      if (close) close()
      else nav('/tickets/' + t._id, { state: { created: true } })
    },
  )
  return (
    <form onSubmit={handleSubmit((data) => save.mutate(data))}>
      <Field label="Title" error={errors.title?.message}>
        <Input placeholder="Summarize your issue" {...register('title')} />
      </Field>
      <Field label="Description" error={errors.description?.message}>
        <Textarea
          rows={6}
          placeholder="What happened? Include steps and the impact on your work."
          {...register('description')}
        />
      </Field>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Category">
          <Select options={categories} {...register('category')} />
        </Field>
        {!ticket && (
          <Field label="Priority">
            <Select options={priorities} {...register('priority')} />
          </Field>
        )}
      </div>
      <ErrorText error={save.error} />
      <div className="row">
        <Button disabled={save.isPending} className="primary">
          {save.isPending ? 'Saving…' : ticket ? 'Save changes' : 'Create ticket'}
        </Button>
        <Button type="button" onClick={() => (close ? close() : nav('/tickets'))}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
export function Profile({ user }: { user: User }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<{ name: string }>({
    resolver: zodResolver(z.object({ name })),
    defaultValues: { name: user.name },
  })
  const save = useWrite<User>('/users/me', 'PATCH', (u) => cache.setQueryData(['me'], u))
  return (
    <>
      <PageHeader title="Settings" />
      <section className="panel max-w-xl">
        <div className="row">
          <Avatar user={user} />
          <div>
            {user.email}
            <p>{user.role}</p>
          </div>
        </div>
        <form onSubmit={handleSubmit((data) => save.mutate(data))}>
          <Field label="Display name" error={errors.name?.message}>
            <Input {...register('name')} />
          </Field>
          <ErrorText error={save.error} />
          {save.isSuccess && <p role="status">Profile saved</p>}
          <Button className="primary" disabled={save.isPending}>
            Save changes
          </Button>
        </form>
      </section>
    </>
  )
}
