import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/utils/cn'

const buttonVariants = cva(
  'group inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.97]',
  {
    variants: {
      variant: {
        primary:
          'border border-white/15 bg-[#0C1214]/90 text-white backdrop-blur-md hover:bg-[#19262A] shadow-sm hover:shadow-md dark:border-teal-300/25 dark:bg-[#0F766E]/90 dark:hover:bg-[#14B8A6]',
        accent:
          'border border-white/20 bg-gradient-to-r from-[#0F766E]/95 to-[#0D9488]/95 text-white backdrop-blur-md hover:from-[#115E59] hover:to-[#0F766E] shadow-sm hover:shadow-glass-hover hover:-translate-y-[1px]',
        outline:
          'glass-surface text-[#11181C] dark:text-slate-100 hover:border-[#0F766E]/50 hover:bg-white/80 dark:hover:bg-white/[0.10] hover:shadow-sm',
        ghost:
          'text-[#5C6B73] dark:text-slate-300 hover:bg-white/50 dark:hover:bg-white/[0.08] hover:backdrop-blur-md hover:text-[#0C1214] dark:hover:text-white',
        danger: 'border border-white/15 bg-[#DC2626]/95 text-white backdrop-blur-md hover:bg-red-700 shadow-sm hover:-translate-y-[1px]',
        success: 'border border-white/15 bg-[#059669]/95 text-white backdrop-blur-md hover:bg-emerald-700 shadow-sm hover:-translate-y-[1px]',
        subtle:
          'border border-teal-500/25 bg-teal-500/10 text-[#0F766E] backdrop-blur-md hover:bg-teal-500/20 dark:border-teal-400/25 dark:bg-teal-400/10 dark:text-teal-300 dark:hover:bg-teal-400/20',
      },
      size: {
        sm: 'h-8 px-3 text-xs',
        md: 'h-9 px-4 text-sm',
        lg: 'h-11 px-5 text-sm',
        icon: 'h-9 w-9 p-0',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = 'button', ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    )
  }
)
Button.displayName = 'Button'
