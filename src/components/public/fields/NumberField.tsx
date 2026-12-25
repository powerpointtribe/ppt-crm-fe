import { forwardRef } from 'react'
import { Hash } from 'lucide-react'
import { cn } from '@/utils/cn'

interface NumberFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
  helpText?: string
  required?: boolean
}

const NumberField = forwardRef<HTMLInputElement, NumberFieldProps>(
  ({ label, error, helpText, required, className, ...props }, ref) => {
    return (
      <div className="space-y-1">
        <label className="block text-sm font-medium text-ink/70">
          {label}
          {required && <span className="text-accent-500 ml-1">*</span>}
        </label>
        <div className="relative">
          <Hash className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink/40" />
          <input
            ref={ref}
            type="number"
            className={cn(
              'w-full pl-10 pr-3 py-2.5 border rounded-xl text-ink placeholder:text-ink/35',
              'focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500',
              'transition-all duration-200',
              error ? 'border-accent-300 bg-accent-50' : 'border-mist',
              className
            )}
            aria-invalid={!!error}
            aria-describedby={error ? `${props.id}-error` : helpText ? `${props.id}-help` : undefined}
            {...props}
          />
        </div>
        {error && (
          <p id={`${props.id}-error`} className="text-sm text-accent-500" role="alert">
            {error}
          </p>
        )}
        {helpText && !error && (
          <p id={`${props.id}-help`} className="text-xs text-ink/50">
            {helpText}
          </p>
        )}
      </div>
    )
  }
)

NumberField.displayName = 'NumberField'

export default NumberField
