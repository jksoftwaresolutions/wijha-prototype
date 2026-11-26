import * as Dialog from '@radix-ui/react-dialog'
import clsx from 'clsx'
import { Check, X } from 'lucide-react'
import {
  forwardRef,
  useEffect,
  useId,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { useI18n } from '@/i18n'
import type { Text, User } from '@/domain/types'
import { useSettings } from '@/store/settings'

export const cn = clsx

/* ---------- Button ---------- */

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'accent'
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: 'sm' | 'md' | 'lg'
  icon?: ReactNode
  iconEnd?: ReactNode
}

const BUTTON_VARIANT: Record<ButtonVariant, string> = {
  primary: 'bg-navy text-white hover:bg-navy-deep',
  accent: 'bg-teal text-white hover:bg-teal-ink',
  secondary: 'bg-surface text-ink border border-control hover:border-faint hover:bg-raised',
  ghost: 'text-ink hover:bg-active',
  danger: 'bg-surface text-negative border border-control hover:border-negative',
}
const BUTTON_SIZE = {
  sm: 'min-h-8 px-3 text-[13px] gap-1.5',
  md: 'min-h-10 px-4 gap-2',
  lg: 'min-h-12 px-6 text-base gap-2.5',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', icon, iconEnd, className, children, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-control font-medium whitespace-nowrap select-none',
        'transition-[background-color,border-color,transform] duration-150 active:scale-[0.98]',
        'disabled:cursor-not-allowed disabled:opacity-55 disabled:active:scale-100',
        BUTTON_VARIANT[variant],
        BUTTON_SIZE[size],
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
      {iconEnd}
    </button>
  )
})

export function IconButton({
  label,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        'relative inline-flex size-9 shrink-0 items-center justify-center rounded-control text-muted transition-colors before:absolute before:-inset-1 hover:bg-active hover:text-ink',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}

/* ---------- Surfaces ---------- */

export function Panel({
  className,
  children,
  as: Tag = 'section',
  ...rest
}: {
  className?: string
  children: ReactNode
  as?: 'section' | 'div' | 'article' | 'aside'
} & Record<`data-${string}`, string | undefined>) {
  return (
    <Tag className={cn('min-w-0 rounded-card border border-line bg-surface', className)} {...rest}>
      {children}
    </Tag>
  )
}

export function PanelHeader({
  title,
  hint,
  action,
  className,
}: {
  title: ReactNode
  hint?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <header className={cn('flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-5 pt-5', className)}>
      <div className="min-w-0">
        <h2 className="text-base font-semibold">{title}</h2>
        {hint ? <p className="mt-0.5 text-[13px] text-muted">{hint}</p> : null}
      </div>
      {action}
    </header>
  )
}

export function PageHeader({
  title,
  lead,
  actions,
}: {
  title: ReactNode
  lead?: ReactNode
  actions?: ReactNode
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0 max-w-3xl">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {lead ? <p className="mt-1 text-muted">{lead}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  )
}

/* ---------- Pills, progress, avatar ---------- */

export type Tone = 'neutral' | 'positive' | 'negative' | 'warning' | 'accent'
const PILL_TONE: Record<Tone, string> = {
  neutral: 'bg-active text-ink',
  positive: 'bg-positive-bg text-positive-ink',
  negative: 'bg-negative-bg text-negative-ink',
  warning: 'bg-warning-bg text-warning-ink',
  accent: 'bg-teal-soft text-teal-ink',
}

export function Pill({ tone = 'neutral', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-6 flex-none items-center rounded-full px-2.5 text-xs font-medium whitespace-nowrap',
        PILL_TONE[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

export function ProgressBar({
  value,
  label,
  className,
  tone = 'teal',
}: {
  value: number
  label: string
  className?: string
  tone?: 'teal' | 'ink'
}) {
  const clamped = Math.min(100, Math.max(0, value))
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn('h-2 w-full overflow-hidden rounded-full bg-active', className)}
    >
      <div
        className={cn(
          'bar-fill duration-500',
          tone === 'teal' ? 'bg-teal' : 'bg-navy',
        )}
        style={{ '--p': `${clamped}%` } as CSSProperties}
      />
    </div>
  )
}

export function Avatar({ user, size = 32 }: { user: Pick<User, 'name' | 'hue'>; size?: number }) {
  const { tx } = useI18n()
  const name = tx(user.name)
  // Skip honorifics ("د.", "أ.", "Dr.") so the initial is the person's own.
  const word = name.split(/\s+/).find((w) => !/[.]$/.test(w)) ?? name
  return (
    <span
      aria-hidden="true"
      className="inline-flex flex-none items-center justify-center rounded-full font-semibold"
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.42),
        background: `hsl(${user.hue} 42% 91%)`,
        color: `hsl(${user.hue} 45% 24%)`,
      }}
    >
      {Array.from(word)[0] ?? ''}
    </span>
  )
}

/* ---------- Form controls ---------- */

/**
 * After a failed validation, move focus to the first invalid control so a
 * keyboard or screen-reader user lands on the problem. Runs after React has
 * rendered the error state.
 */
export function focusFirstInvalid() {
  window.requestAnimationFrame(() => {
    const el = document.querySelector<HTMLElement>(
      '[aria-invalid="true"], [data-invalid="true"] input, [data-invalid="true"] button',
    )
    el?.focus()
  })
}

/** True on a device with a mouse or trackpad. Used to avoid opening a phone keyboard uninvited. */
export const hasFinePointer = (): boolean =>
  typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches

export function Field({
  label,
  hint,
  error,
  children,
  className,
}: {
  label: string
  hint?: string
  error?: string
  children: (props: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }) => ReactNode
  className?: string
}) {
  const id = useId()
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-[13px] font-medium">
        {label}
      </label>
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined })}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-[13px] text-negative">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-[13px] text-faint">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className, ...rest },
  ref,
) {
  return <input ref={ref} autoComplete="off" className={cn('field-control', className)} {...rest} />
})

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, rows = 3, ...rest }, ref) {
    return <textarea ref={ref} rows={rows} className={cn('field-control resize-y', className)} {...rest} />
  },
)

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select(
  { className, children, ...rest },
  ref,
) {
  return (
    <select ref={ref} className={cn('field-control appearance-auto pe-2', className)} {...rest}>
      {children}
    </select>
  )
})

/** A small set of mutually exclusive options, as wide as its labels. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: T
  onChange: (value: T) => void
  options: { value: T; label: string }[]
  label: string
  className?: string
}) {
  const { dir } = useI18n()
  // Arrow keys move the selection, as in a native radio group.
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = options.findIndex((o) => o.value === value)
    const forward = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
    const backward = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft'
    let next = index
    if (event.key === forward || event.key === 'ArrowDown') next = (index + 1) % options.length
    else if (event.key === backward || event.key === 'ArrowUp') next = (index - 1 + options.length) % options.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = options.length - 1
    else return
    event.preventDefault()
    const option = options[next]
    if (!option) return
    onChange(option.value)
    const buttons = event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]')
    buttons[next]?.focus()
  }
  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={cn('inline-flex max-w-full rounded-control bg-active p-0.5', className)}
    >
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(option.value)}
            className={cn(
              'min-h-8 rounded-[5px] px-3 text-[13px] font-medium whitespace-nowrap transition-colors',
              selected ? 'bg-surface text-ink shadow-[0_1px_2px_rgb(14_31_60/0.12)]' : 'text-muted hover:text-ink',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

/** Free-text list editor: type, press Enter, remove with the cross. */
export function TagInput({
  id,
  values,
  onChange,
  placeholder,
  addLabel,
  removeLabel,
}: {
  id?: string
  values: Text[]
  onChange: (values: Text[]) => void
  placeholder: string
  addLabel: string
  removeLabel: (value: string) => string
}) {
  const { tx } = useI18n()
  const [draft, setDraft] = useState('')
  const commit = () => {
    const value = draft.trim().slice(0, 60)
    if (!value) return
    if (!values.some((v) => tx(v) === value)) onChange([...values, value])
    setDraft('')
  }
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      commit()
    }
  }
  return (
    <div>
      {values.length > 0 ? (
        <ul className="mb-2 flex flex-wrap gap-1.5">
          {values.map((value) => {
            const text = tx(value)
            return (
              <li key={text} className="inline-flex h-7 items-center gap-1 rounded-full bg-active ps-3 pe-1 text-[13px]">
                {text}
                <button
                  type="button"
                  aria-label={removeLabel(text)}
                  onClick={() => onChange(values.filter((v) => v !== value))}
                  className="relative inline-flex size-5 items-center justify-center rounded-full text-muted before:absolute before:-inset-3 hover:bg-control hover:text-ink"
                >
                  <X size={12} aria-hidden="true" />
                </button>
              </li>
            )
          })}
        </ul>
      ) : null}
      <div className="flex gap-2">
        <Input
          id={id}
          value={draft}
          maxLength={60}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
        />
        <Button onClick={commit} disabled={!draft.trim()}>
          {addLabel}
        </Button>
      </div>
    </div>
  )
}

export function Checkbox({
  checked,
  onChange,
  label,
  className,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  label: ReactNode
  className?: string
}) {
  return (
    <label className={cn('group flex min-h-11 cursor-pointer items-start gap-3 py-2.5', className)}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span
        aria-hidden="true"
        className={cn(
          'mt-0.5 inline-flex size-5 flex-none items-center justify-center rounded-[5px] border transition-colors',
          'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-teal',
          checked ? 'border-teal bg-teal text-white' : 'border-control bg-surface group-hover:border-faint',
        )}
      >
        {checked ? <Check size={14} strokeWidth={3} /> : null}
      </span>
      <span className={cn('min-w-0 transition-colors', checked && 'text-muted line-through decoration-control')}>{label}</span>
    </label>
  )
}

/* ---------- Empty state ---------- */

export function EmptyState({
  title,
  body,
  action,
  className,
}: {
  title: string
  body?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('rounded-card border border-dashed border-control px-5 py-7 text-center', className)}>
      <p className="font-medium">{title}</p>
      {body ? <p className="mx-auto mt-1 max-w-md text-[13px] text-muted">{body}</p> : null}
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  )
}

/* ---------- Dialogs ---------- */

export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  size = 'md',
  dirty = false,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children?: ReactNode
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg'
  /** When true, closing by Escape, an outside click or the close button asks first. */
  dirty?: boolean
}) {
  const { t, dir } = useI18n()
  const [askDiscard, setAskDiscard] = useState(false)
  useEffect(() => {
    if (!open) setAskDiscard(false)
  }, [open])
  const requestOpenChange = (next: boolean) => {
    if (!next && dirty) {
      setAskDiscard(true)
      return
    }
    onOpenChange(next)
  }
  return (
    <Dialog.Root open={open} onOpenChange={requestOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay fixed inset-0 z-50 bg-navy-deep/45" />
        <div className="pointer-events-none fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6">
          <Dialog.Content
            dir={dir}
            {...(description ? {} : { 'aria-describedby': undefined })}
            onOpenAutoFocus={(event) => {
              // Start in the first field on a desktop; on a phone keep the keyboard closed.
              const field = (event.currentTarget as HTMLElement | null)?.querySelector<HTMLElement>('input:not([type=hidden]), textarea, select')
              if (field && hasFinePointer()) {
                event.preventDefault()
                field.focus()
              }
            }}
            className={cn(
              'dialog-content pointer-events-auto flex max-h-[92dvh] w-full flex-col rounded-t-xl bg-surface shadow-[0_24px_60px_-12px_rgb(9_21_41/0.35)] sm:rounded-xl',
              size === 'sm' && 'sm:max-w-md',
              size === 'md' && 'sm:max-w-xl',
              size === 'lg' && 'sm:max-w-3xl',
            )}
          >
            <header className="flex items-start justify-between gap-4 px-5 pt-5 sm:px-6">
              <div className="min-w-0">
                <Dialog.Title className="text-lg font-semibold">{title}</Dialog.Title>
                {description ? (
                  <Dialog.Description className="mt-1 text-[13px] text-muted">{description}</Dialog.Description>
                ) : null}
              </div>
              <Dialog.Close asChild>
                <IconButton label={t.common.close} className="-me-2 -mt-1">
                  <X size={18} aria-hidden="true" />
                </IconButton>
              </Dialog.Close>
            </header>
            {children ? <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6">{children}</div> : <div className="h-4" />}
            {askDiscard ? (
              <footer
                role="alert"
                className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2 border-t border-rule bg-warning-bg px-5 py-4 sm:px-6"
              >
                <p className="me-auto text-[14px] font-medium text-warning-ink">{t.common.discardQuestion}</p>
                <Button onClick={() => setAskDiscard(false)}>
                  {t.common.keepEditing}
                </Button>
                <Button
                  variant="danger"
                  onClick={() => {
                    setAskDiscard(false)
                    onOpenChange(false)
                  }}
                >
                  {t.common.discard}
                </Button>
              </footer>
            ) : footer ? (
              <footer className="flex flex-wrap justify-end gap-2 border-t border-rule px-5 py-4 sm:px-6">{footer}</footer>
            ) : null}
          </Dialog.Content>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
  danger,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  confirmLabel: string
  onConfirm: () => void
  danger?: boolean
}) {
  const { t } = useI18n()
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <Button onClick={() => onOpenChange(false)}>{t.common.cancel}</Button>
          <Button
            variant={danger ? 'danger' : 'primary'}
            onClick={() => {
              onConfirm()
              onOpenChange(false)
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    />
  )
}

/* ---------- Toasts ---------- */

export function Toaster() {
  const toasts = useSettings((s) => s.toasts)
  const dismiss = useSettings((s) => s.dismissToast)
  const tourOpen = useSettings((s) => s.tourStep !== null)
  const { t } = useI18n()
  return (
    <div
      aria-live="polite"
      className={cn(
        'no-print pointer-events-none fixed inset-x-0 z-[70] flex flex-col items-center gap-2 px-4',
        // The tour panel owns the bottom edge on a phone.
        tourOpen ? 'max-sm:top-16 sm:bottom-4' : 'bottom-4',
      )}
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className="toast-in pointer-events-auto flex max-w-md items-center gap-3 rounded-lg bg-navy py-2.5 ps-4 pe-2 text-white shadow-[0_12px_32px_-8px_rgb(9_21_41/0.5)]"
        >
          <span
            aria-hidden="true"
            className="inline-flex size-5 flex-none items-center justify-center rounded-full bg-teal-bright text-navy"
          >
            <Check size={13} strokeWidth={3} />
          </span>
          <span className="text-[14px]">{toast.text}</span>
          <button
            type="button"
            aria-label={t.common.close}
            onClick={() => dismiss(toast.id)}
            className="relative inline-flex size-7 items-center justify-center rounded-md text-white/70 before:absolute before:-inset-2 hover:bg-white/10 hover:text-white"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  )
}

/* ---------- KPI strip: one container, divided ---------- */

export function StatStrip({
  items,
  className,
}: {
  items: { label: string; value: ReactNode; note?: ReactNode }[]
  className?: string
}) {
  return (
    <Panel
      as="div"
      className={cn(
        'grid grid-cols-2 divide-rule overflow-hidden max-lg:[&>*:nth-child(n+3)]:border-t lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none lg:divide-x rtl:lg:divide-x-reverse',
        className,
      )}
    >
      {items.map((item, i) => (
        <div
          key={item.label}
          className={cn(
            'min-w-0 border-rule px-5 py-4',
            i % 2 === 1 && 'max-lg:border-s',
            items.length % 2 === 1 && i === items.length - 1 && 'max-lg:col-span-2',
          )}
        >
          <p className="text-[13px] text-muted">{item.label}</p>
          <p className="num mt-1 text-2xl font-medium text-start">{item.value}</p>
          {item.note ? <p className="mt-0.5 text-[13px] text-faint">{item.note}</p> : null}
        </div>
      ))}
    </Panel>
  )
}
