import { useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { FormSection as FormSectionType } from '@/types/registration-form'
import { cn } from '@/utils/cn'

interface FormSectionProps {
  section: FormSectionType
  children: React.ReactNode
  isActive?: boolean
}

export default function FormSection({ section, children, isActive = true }: FormSectionProps) {
  const [isExpanded, setIsExpanded] = useState(section.defaultExpanded !== false)

  const canCollapse = section.collapsible

  const handleToggle = () => {
    if (canCollapse) {
      setIsExpanded(!isExpanded)
    }
  }

  return (
    <div
      className={cn(
        'border rounded-xl overflow-hidden transition-all duration-300',
        isActive ? 'border-primary-200 bg-white' : 'border-mist bg-mist/60'
      )}
    >
      {/* Section Header */}
      <button
        type="button"
        onClick={handleToggle}
        disabled={!canCollapse}
        className={cn(
          'w-full px-4 py-3 flex items-center justify-between text-left transition-colors',
          canCollapse && 'hover:bg-mist/60 cursor-pointer',
          !canCollapse && 'cursor-default',
          isExpanded ? 'border-b border-mist' : ''
        )}
      >
        <div>
          <h3 className="font-medium text-ink">{section.title}</h3>
          {section.description && (
            <p className="text-sm text-ink/50 mt-0.5">{section.description}</p>
          )}
        </div>
        {canCollapse && (
          <div className="ml-4 text-ink/40">
            {isExpanded ? (
              <ChevronUp className="h-5 w-5" />
            ) : (
              <ChevronDown className="h-5 w-5" />
            )}
          </div>
        )}
      </button>

      {/* Section Content */}
      {isExpanded && (
        <div>
          <div className="p-4 space-y-4">
            {children}
          </div>
        </div>
      )}
    </div>
  )
}
