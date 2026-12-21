import { forwardRef } from 'react'
import { cn } from '@/utils/cn'

interface RadioFieldProps {
  label: string
  name: string
  options: string[]
  value?: string
  onChange?: (value: string) => void
  error?: string
  helpText?: string
  required?: boolean
  className?: string
}

const RadioField = forwardRef<HTMLDivElement, RadioFieldProps>(
  ({ label, name, options, value, onChange, error, helpText, required, className }, ref) => {
    return (
      <div ref={ref} className={cn('space-y-2', className)}>
        <label className="block text-sm font-medium text-ink/70">
          {label}
          {required && <span className="text-accent-500 ml-1">*</span>}
        </label>
        <div className="space-y-2" role="radiogroup" aria-label={label}>
          {options.map((option) => (
            <label
              key={option}
              className={cn(
                'flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all duration-200',
                value === option
                  ? 'border-primary-500 bg-primary-50'
                  : 'border-mist hover:border-mist hover:bg-mist/60'
              )}
            >
              <input
                type="radio"
                name={name}
                value={option}
                checked={value === option}
                onChange={(e) => onChange?.(e.target.value)}
                className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-mist"
              />
              <span className="text-sm text-ink/70">{option}</span>
            </label>
          ))}
        </div>
        {error && (
          <p className="text-sm text-accent-500" role="alert">
            {error}
          </p>
        )}
        {helpText && !error && (
          <p className="text-xs text-ink/50">
            {helpText}
          </p>
        )}
      </div>
    )
  }
)

RadioField.displayName = 'RadioField'

export default RadioField
