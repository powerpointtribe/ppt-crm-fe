import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  CheckCircle,
  XCircle,
  Banknote,
  AlertCircle,
  Loader2,
  ChevronRight,
} from 'lucide-react'
import Button from '@/components/ui/Button'
import {
  publicRejectSchema,
  type PublicRejectFormData,
} from '@/schemas/publicRequisition'
import { financeService } from '@/services/finance'

type ActionType = 'approve' | 'reject' | 'disburse'

interface LocationState {
  action?: ActionType
  success?: boolean
  needsReason?: boolean
  token?: string
}

export default function PublicActionResult() {
  const location = useLocation()
  const state = location.state as LocationState | null

  const action = state?.action || 'approve'
  const success = state?.success ?? false
  const needsReason = state?.needsReason ?? false
  const token = state?.token || ''

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [completed, setCompleted] = useState(success)

  const rejectForm = useForm<PublicRejectFormData>({
    resolver: zodResolver(publicRejectSchema),
    defaultValues: { reason: '' },
  })

  const handleReject = async (data: PublicRejectFormData) => {
    try {
      setSubmitting(true)
      setError(null)
      await financeService.rejectWithToken(token, data)
      setCompleted(true)
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to reject requisition')
    } finally {
      setSubmitting(false)
    }
  }

  // Reject form
  if (needsReason && !completed) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="max-w-sm w-full">
          <div className="text-center mb-6">
            <img src="/brand/logo-ink.svg" alt="Church Logo" className="h-8 mx-auto mb-4" />
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-accent-50 mb-3">
              <XCircle className="w-6 h-6 text-accent-500" />
            </div>
            <h1 className="text-xl font-semibold text-ink">Reject Request</h1>
            <p className="text-ink/50 text-sm mt-1">Please provide a reason</p>
          </div>

          {error && (
            <div className="bg-accent-50 border border-accent-100 rounded-xl p-3 flex items-start gap-2 mb-4">
              <AlertCircle className="w-4 h-4 text-accent-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-accent-600">{error}</p>
            </div>
          )}

          <div className="bg-white rounded-2xl shadow-sm border border-mist p-5">
            <form onSubmit={rejectForm.handleSubmit(handleReject)}>
              <label className="block text-sm font-medium text-ink/80 mb-1.5">
                Reason <span className="text-accent-500">*</span>
              </label>
              <textarea
                {...rejectForm.register('reason')}
                rows={4}
                autoFocus
                className={`w-full rounded-xl border bg-white px-3.5 py-2.5
                  text-ink text-sm placeholder:text-ink/35 resize-none
                  focus:outline-none focus:ring-2 focus:ring-accent-500/20 focus:border-accent-500
                  ${rejectForm.formState.errors.reason ? 'border-accent-300' : 'border-mist'}`}
                placeholder="Why is this request being rejected?"
              />
              {rejectForm.formState.errors.reason && (
                <p className="text-xs text-accent-500 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  {rejectForm.formState.errors.reason.message}
                </p>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-xl bg-accent-500 text-white text-sm font-medium
                  hover:bg-accent-600 transition-colors mt-4
                  disabled:bg-ink/10 disabled:text-ink/30 disabled:cursor-not-allowed
                  flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <XCircle className="w-4 h-4" />
                    Reject Request
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    )
  }

  // Success state
  const getSuccessConfig = () => {
    switch (action) {
      case 'approve':
        return {
          icon: CheckCircle,
          iconBg: 'bg-primary-50',
          iconColor: 'text-primary-500',
          title: 'Request Approved',
          description: 'The submitter and disbursers have been notified.',
        }
      case 'reject':
        return {
          icon: XCircle,
          iconBg: 'bg-accent-50',
          iconColor: 'text-accent-500',
          title: 'Request Rejected',
          description: 'The submitter has been notified with your feedback.',
        }
      case 'disburse':
        return {
          icon: Banknote,
          iconBg: 'bg-primary-50',
          iconColor: 'text-primary-500',
          title: 'Disbursement Confirmed',
          description: 'The submitter has been notified of the payment.',
        }
      default:
        return {
          icon: CheckCircle,
          iconBg: 'bg-mist',
          iconColor: 'text-ink/60',
          title: 'Action Complete',
          description: 'Your action has been processed.',
        }
    }
  }

  const config = getSuccessConfig()
  const Icon = config.icon

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="max-w-sm w-full">
        <div className="bg-white rounded-2xl shadow-sm border border-mist p-6 text-center">
          <img src="/brand/logo-ink.svg" alt="Church Logo" className="h-8 mx-auto mb-6" />
          <div className={`w-16 h-16 ${config.iconBg} rounded-full flex items-center justify-center mx-auto mb-4`}>
            <Icon className={`w-8 h-8 ${config.iconColor}`} />
          </div>

          <h1 className="text-xl font-semibold text-ink mb-2">{config.title}</h1>
          <p className="text-ink/50 text-sm mb-6">{config.description}</p>

          <div className="bg-mist/60 rounded-xl p-4 text-left mb-6">
            <p className="text-xs font-medium text-ink/70 mb-2">What happens next</p>
            <ul className="text-xs text-ink/50 space-y-1.5">
              {action === 'approve' && (
                <>
                  <li className="flex items-start gap-2">
                    <ChevronRight className="w-3 h-3 mt-0.5 text-primary-400" />
                    Disbursers will process the payment
                  </li>
                  <li className="flex items-start gap-2">
                    <ChevronRight className="w-3 h-3 mt-0.5 text-primary-400" />
                    Submitter will be notified when disbursed
                  </li>
                </>
              )}
              {action === 'reject' && (
                <>
                  <li className="flex items-start gap-2">
                    <ChevronRight className="w-3 h-3 mt-0.5 text-primary-400" />
                    Submitter can review and resubmit
                  </li>
                  <li className="flex items-start gap-2">
                    <ChevronRight className="w-3 h-3 mt-0.5 text-primary-400" />
                    No further action needed from you
                  </li>
                </>
              )}
              {action === 'disburse' && (
                <>
                  <li className="flex items-start gap-2">
                    <ChevronRight className="w-3 h-3 mt-0.5 text-primary-400" />
                    The requisition is now complete
                  </li>
                  <li className="flex items-start gap-2">
                    <ChevronRight className="w-3 h-3 mt-0.5 text-primary-400" />
                    Transaction reference has been recorded
                  </li>
                </>
              )}
            </ul>
          </div>

          <p className="text-xs text-ink/30">You can close this window</p>
        </div>
      </div>
    </div>
  )
}
