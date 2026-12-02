import * as React from 'react'
import { cn } from '@/utils/cn'

export const baseInputClass =
  'glass-input w-full rounded-xl px-3.5 py-2.5 text-sm text-[#11181C] dark:text-slate-100 placeholder:text-[#5C6B73]/70 dark:placeholder:text-slate-400/70 disabled:cursor-not-allowed disabled:opacity-60'

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(({ className, ...props }, ref) => (
  <input ref={ref} className={cn(baseInputClass, className)} {...props} />
))
Input.displayName = 'Input'

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(({ className, ...props }, ref) => (
  <select ref={ref} className={cn(baseInputClass, 'cursor-pointer dark:[color-scheme:dark]', className)} {...props} />
))
Select.displayName = 'Select'

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(({ className, ...props }, ref) => (
  <textarea ref={ref} className={cn(baseInputClass, 'min-h-[88px] resize-y', className)} {...props} />
))
Textarea.displayName = 'Textarea'

export function FormField({
  label,
  error,
  required,
  hint,
  children,
  className,
}: {
  label: string
  error?: string
  required?: boolean
  hint?: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <label className="block text-xs font-semibold text-[#11181C] dark:text-slate-200">
        {label}
        {required && <span className="ml-0.5 text-[#DC2626]">*</span>}
      </label>
      {children}
      {hint && !error && <p className="text-[11px] text-[#5C6B73] dark:text-slate-400">{hint}</p>}
      {error && <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">{error}</p>}
    </div>
  )
}
