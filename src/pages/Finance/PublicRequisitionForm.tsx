import { useState, useEffect, forwardRef, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { useForm, useFieldArray, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Building2,
  Mail,
  Phone,
  Calendar,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ChevronDown,
  ChevronRight,
  Send,
  BadgeCheck,
  CircleDot,
  FileSpreadsheet,
  Receipt,
} from 'lucide-react'
import Button from '@/components/ui/Button'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import Modal from '@/components/ui/Modal'
import { publicRequisitionSchema, type PublicRequisitionFormData } from '@/schemas/publicRequisition'
import { financeService, type PublicExpenseCategory, type LxlEligibilityResponse } from '@/services/finance'
import { branchesService } from '@/services/branches'
import type { PublicBranch } from '@/types/branch'

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
  hint?: string
  icon?: any
  required?: boolean
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, icon: Icon, required, className = '', ...props }, ref) => (
    <div className={className}>
      <label className="block text-sm font-medium text-ink/80 mb-1.5">
        {label}
        {required && <span className="text-accent-500 ml-0.5">*</span>}
      </label>
      <div className="relative">
        {Icon && (
          <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-primary-400" />
        )}
        <input
          ref={ref}
          className={`
            w-full h-11 rounded-xl border bg-white
            ${Icon ? 'pl-10' : 'px-3.5'} pr-3.5
            text-ink text-sm placeholder:text-ink/35
            transition-all duration-150
            hover:border-primary-300
            focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500
            disabled:bg-mist/50 disabled:text-ink/40 disabled:cursor-not-allowed
            ${error ? 'border-accent-300 focus:ring-accent-500/20 focus:border-accent-500' : 'border-mist'}
          `}
          {...props}
        />
      </div>
      {hint && !error && (
        <p className="mt-1 text-xs text-ink/50">{hint}</p>
      )}
      {error && (
        <p className="mt-1 text-xs text-accent-500 flex items-center gap-1">
          <AlertCircle className="w-3 h-3 flex-shrink-0" />
          {error}
        </p>
      )}
    </div>
  )
)
Input.displayName = 'Input'

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string
  error?: string
  hint?: string
  required?: boolean
  children: React.ReactNode
}

const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, hint, required, children, className = '', ...props }, ref) => (
    <div className={className}>
      <label className="block text-sm font-medium text-ink/80 mb-1.5">
        {label}
        {required && <span className="text-accent-500 ml-0.5">*</span>}
      </label>
      <div className="relative">
        <select
          ref={ref}
          className={`
            w-full h-11 rounded-xl border bg-white
            px-3.5 pr-9 appearance-none
            text-ink text-sm
            transition-all duration-150
            hover:border-primary-300
            focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500
            disabled:bg-mist/50 disabled:text-ink/40 disabled:cursor-not-allowed
            ${error ? 'border-accent-300 focus:ring-accent-500/20 focus:border-accent-500' : 'border-mist'}
          `}
          {...props}
        >
          {children}
        </select>
        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary-400 pointer-events-none" />
      </div>
      {hint && !error && (
        <p className="mt-1 text-xs text-ink/50">{hint}</p>
      )}
      {error && (
        <p className="mt-1 text-xs text-accent-500 flex items-center gap-1">
          <AlertCircle className="w-3 h-3 flex-shrink-0" />
          {error}
        </p>
      )}
    </div>
  )
)
Select.displayName = 'Select'

const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <div className="flex items-center gap-3 mb-4">
    <h3 className="text-sm font-semibold text-ink">{children}</h3>
    <div className="flex-1 h-px bg-mist" />
  </div>
)

export default function PublicRequisitionForm() {
  const { branchSlug } = useParams<{ branchSlug?: string }>()
  const csvInputRef = useRef<HTMLInputElement>(null)

  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [csvError, setCsvError] = useState<string | null>(null)

  const [branch, setBranch] = useState<PublicBranch | null>(null)
  const [branches, setBranches] = useState<PublicBranch[]>([])
  const [expenseCategories, setExpenseCategories] = useState<PublicExpenseCategory[]>([])
  const [groups, setGroups] = useState<Array<{ _id: string; name: string }>>([])
  const [loadingBranch, setLoadingBranch] = useState(!!branchSlug)
  const [loadingCategories, setLoadingCategories] = useState(false)
  const [loadingGroups, setLoadingGroups] = useState(false)

  const [eligibilityEmail, setEligibilityEmail] = useState('')
  const [eligibilityBranchSlug, setEligibilityBranchSlug] = useState('')
  const [checkingEligibility, setCheckingEligibility] = useState(false)
  const [eligibilityResult, setEligibilityResult] = useState<LxlEligibilityResponse | null>(null)
  const [isVerified, setIsVerified] = useState(false)
  // Email code step: shown once the email is accepted, before the form opens
  const [awaitingOtp, setAwaitingOtp] = useState(false)
  const [otp, setOtp] = useState('')
  const [verifyingOtp, setVerifyingOtp] = useState(false)
  const [resendingOtp, setResendingOtp] = useState(false)
  const [resendWait, setResendWait] = useState(0)
  const [otpNotice, setOtpNotice] = useState<string | null>(null)
  const [verificationToken, setVerificationToken] = useState('')
  const otpInputRef = useRef<HTMLInputElement>(null)
  // The email + campus last sent for checking, so the same pair is not checked twice
  const lastCheckedRef = useRef('')
  const [showNotAllowedModal, setShowNotAllowedModal] = useState(false)

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<PublicRequisitionFormData>({
    resolver: zodResolver(publicRequisitionSchema),
    defaultValues: {
      submitterName: '',
      submitterEmail: '',
      submitterPhone: '',
      branchSlug: branchSlug || '',
      unit: '',
      customUnit: '',
      expenseCategory: '',
      eventDescription: '',
      customEventDescription: '',
      dateNeeded: '',
      lastRequest: '',
      costBreakdown: [{ item: '', quantity: 1, unitCost: 0, total: 0 }],
      creditAccount: {
        bankName: '',
        accountName: '',
        accountNumber: '',
      },
      documentUrls: [],
      discussedWithPDams: '',
      discussedDate: '',
    },
  })

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'costBreakdown',
  })

  const selectedBranchSlug = watch('branchSlug')
  const selectedUnit = watch('unit')
  const selectedEventDescription = watch('eventDescription')
  const costBreakdown = watch('costBreakdown')
  const discussedWithPDams = watch('discussedWithPDams')

  const totalAmount = costBreakdown.reduce((sum, item) => sum + (item.total || 0), 0)

  const handleCsvUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setCsvError(null)
    const reader = new FileReader()

    reader.onload = (e) => {
      try {
        const text = e.target?.result as string
        const lines = text.split('\n').filter(line => line.trim())

        if (lines.length < 2) {
          setCsvError('CSV file must have a header row and at least one data row')
          return
        }

        const header = lines[0].toLowerCase().split(',').map(h => h.trim())
        const itemIdx = header.findIndex(h => h === 'item' || h === 'description' || h === 'name')
        const qtyIdx = header.findIndex(h => h === 'qty' || h === 'quantity')
        const totalIdx = header.findIndex(h => h === 'total' || h === 'amount' || h === 'cost' || h === 'unit cost' || h === 'unitcost' || h === 'price')

        if (itemIdx === -1 || totalIdx === -1) {
          setCsvError('CSV must have columns: Item (or Description/Name) and Total (or Amount/Cost/Price)')
          return
        }

        const items = lines.slice(1).map(line => {
          const cols = line.split(',').map(c => c.trim().replace(/^["']|["']$/g, ''))
          const quantity = qtyIdx !== -1 ? (parseInt(cols[qtyIdx], 10) || 1) : 1
          const total = parseFloat(cols[totalIdx].replace(/[^0-9.]/g, '')) || 0
          return {
            item: cols[itemIdx] || '',
            quantity,
            unitCost: quantity > 1 ? total / quantity : total,
            total
          }
        }).filter(item => item.item)

        if (items.length === 0) {
          setCsvError('No valid items found in CSV')
          return
        }

        while (fields.length > 0) {
          remove(0)
        }
        items.forEach(item => append(item))

        if (csvInputRef.current) {
          csvInputRef.current.value = ''
        }
      } catch {
        setCsvError('Failed to parse CSV file. Please check the format.')
      }
    }

    reader.onerror = () => {
      setCsvError('Failed to read CSV file')
    }

    reader.readAsText(file)
  }

  const handleEligibilityCheck = async () => {
    const branchSlugToCheck = branch?.slug || eligibilityBranchSlug
    if (!eligibilityEmail || !branchSlugToCheck) {
      setError('Please enter your email and select a campus.')
      return
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(eligibilityEmail)) {
      setError('Please enter a valid email address.')
      return
    }

    if (checkingEligibility || awaitingOtp) return
    lastCheckedRef.current = `${eligibilityEmail.trim().toLowerCase()}|${branchSlugToCheck}`

    try {
      setCheckingEligibility(true)
      setError(null)
      const result = await financeService.checkLxlEligibility(eligibilityEmail, branchSlugToCheck)
      setEligibilityResult(result)

      if (result.eligible) {
        // A six-digit code has been emailed; the form opens once it is confirmed
        setOtp('')
        setOtpNotice(null)
        setResendWait(result.retryAfterSeconds ?? 60)
        setAwaitingOtp(true)
      } else {
        setShowNotAllowedModal(true)
      }
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to verify eligibility.')
    } finally {
      setCheckingEligibility(false)
    }
  }

  const handleVerifyOtp = async () => {
    const branchSlugToCheck = branch?.slug || eligibilityBranchSlug
    if (otp.length !== 6 || verifyingOtp) return
    try {
      setVerifyingOtp(true)
      setError(null)
      setOtpNotice(null)
      const result = await financeService.verifyRequisitionOtp(eligibilityEmail, branchSlugToCheck, otp)
      setVerificationToken(result.verificationToken)
      setEligibilityResult({
        eligible: true,
        memberName: result.memberName,
        leadershipRole: result.leadershipRole,
      })
      setValue('submitterEmail', eligibilityEmail, { shouldValidate: true, shouldDirty: true })
      setValue('submitterName', result.memberName || '', { shouldValidate: true, shouldDirty: true })
      setValue('branchSlug', branchSlugToCheck, { shouldValidate: true, shouldDirty: true })
      setAwaitingOtp(false)
      setOtp('')
      setIsVerified(true)
    } catch (err: any) {
      const message = err.response?.data?.message
      setError((Array.isArray(message) ? message[0] : message) || err.message || 'Could not confirm the code.')
    } finally {
      setVerifyingOtp(false)
    }
  }

  const handleResendOtp = async () => {
    const branchSlugToCheck = branch?.slug || eligibilityBranchSlug
    if (resendWait > 0 || resendingOtp) return
    try {
      setResendingOtp(true)
      setError(null)
      const result = await financeService.resendRequisitionOtp(eligibilityEmail, branchSlugToCheck)
      setResendWait(result.retryAfterSeconds || 60)
      setOtpNotice(result.sent ? 'A new code is on its way to your email.' : null)
      if (result.sent) setOtp('')
    } catch (err: any) {
      const message = err.response?.data?.message
      setError((Array.isArray(message) ? message[0] : message) || err.message || 'Could not send a new code.')
    } finally {
      setResendingOtp(false)
    }
  }

  // Check the email on its own once a complete address has been typed
  useEffect(() => {
    const slug = branch?.slug || eligibilityBranchSlug
    const email = eligibilityEmail.trim().toLowerCase()
    if (isVerified || awaitingOtp || checkingEligibility || !slug) return
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(email)) return
    if (lastCheckedRef.current === `${email}|${slug}`) return
    const timer = setTimeout(handleEligibilityCheck, 1200)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eligibilityEmail, eligibilityBranchSlug, branch?.slug, awaitingOtp, checkingEligibility, isVerified])

  // Move the cursor into the code field as soon as it unlocks
  useEffect(() => {
    if (awaitingOtp) otpInputRef.current?.focus()
  }, [awaitingOtp])

  const handleChangeEmail = () => {
    lastCheckedRef.current = ''
    setEligibilityEmail('')
    setAwaitingOtp(false)
    setOtp('')
    setOtpNotice(null)
    setError(null)
    setResendWait(0)
  }

  // Counts down the wait before another code can be requested
  useEffect(() => {
    if (resendWait <= 0) return
    const timer = setTimeout(() => setResendWait((s) => s - 1), 1000)
    return () => clearTimeout(timer)
  }, [resendWait])

  const handleResetEligibility = () => {
    setIsVerified(false)
    lastCheckedRef.current = ''
    setVerificationToken('')
    setAwaitingOtp(false)
    setOtp('')
    setEligibilityResult(null)
    setEligibilityEmail('')
    setValue('submitterEmail', '')
    setValue('submitterName', '')
  }

  useEffect(() => {
    const fetchBranchInfo = async () => {
      if (branchSlug) {
        setLoadingBranch(true)
        try {
          const branchData = await branchesService.getBranchBySlug(branchSlug)
          if (branchData) {
            setBranch(branchData)
            setValue('branchSlug', branchData.slug)
          } else {
            setError('Campus not found.')
          }
        } catch {
          setError('Campus not found.')
        } finally {
          setLoadingBranch(false)
        }
      } else {
        try {
          const allBranches = await branchesService.getPublicBranches()
          setBranches(allBranches)
        } catch {
          setError('Failed to load branches.')
        }
      }
    }
    fetchBranchInfo()
  }, [branchSlug, setValue])

  useEffect(() => {
    const fetchCategories = async () => {
      const branchSlugToUse = branch?.slug || selectedBranchSlug
      if (!branchSlugToUse) {
        setExpenseCategories([])
        return
      }
      try {
        setLoadingCategories(true)
        const data = await financeService.getPublicExpenseCategories(branchSlugToUse)
        setExpenseCategories(data)
      } catch {
        // Silent fail
      } finally {
        setLoadingCategories(false)
      }
    }
    fetchCategories()
  }, [branch?.slug, selectedBranchSlug])

  useEffect(() => {
    const fetchGroups = async () => {
      const branchSlugToUse = branch?.slug || selectedBranchSlug
      if (!branchSlugToUse) {
        setGroups([])
        return
      }
      try {
        setLoadingGroups(true)
        const data = await financeService.getPublicGroups(branchSlugToUse)
        setGroups(data)
      } catch {
        // Silent fail
      } finally {
        setLoadingGroups(false)
      }
    }
    fetchGroups()
  }, [branch?.slug, selectedBranchSlug])

  const onSubmit = async (data: PublicRequisitionFormData) => {
    try {
      setLoading(true)
      setError(null)
      const submitData = { ...data }
      if (submitData.unit === 'others') {
        submitData.unit = undefined as any
      } else {
        submitData.customUnit = undefined
      }
      if (submitData.eventDescription === 'other') {
        submitData.eventDescription = submitData.customEventDescription || ''
      }
      delete (submitData as any).customEventDescription
      ;(submitData as any).verificationToken = verificationToken
      await financeService.createPublicRequisition(submitData)
      setSubmitted(true)
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to submit requisition.')
    } finally {
      setLoading(false)
    }
  }

  // Success screen
  if (submitted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-2xl shadow-sm border border-mist p-8 text-center">
            <img src="/brand/logo-ink.svg" alt="Church Logo" className="h-8 mx-auto mb-6" />
            <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-primary-50 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8 text-primary-500" />
            </div>

            <h1 className="text-xl font-semibold text-ink mb-2">
              Request Submitted
            </h1>
            <p className="text-ink/60 text-sm mb-6">
              Your requisition has been submitted. You'll receive email updates on its status.
            </p>

            <div className="bg-mist/60 rounded-xl p-4 mb-6 text-left">
              <h3 className="font-medium text-ink text-sm mb-2 flex items-center gap-2">
                <Receipt className="w-4 h-4 text-primary-500" />
                What happens next
              </h3>
              <ul className="space-y-1.5 text-sm text-ink/70">
                <li className="flex items-start gap-2">
                  <ChevronRight className="w-4 h-4 text-primary-400 mt-0.5 flex-shrink-0" />
                  Approvers will review your request
                </li>
                <li className="flex items-start gap-2">
                  <ChevronRight className="w-4 h-4 text-primary-400 mt-0.5 flex-shrink-0" />
                  You'll be notified when approved
                </li>
                <li className="flex items-start gap-2">
                  <ChevronRight className="w-4 h-4 text-primary-400 mt-0.5 flex-shrink-0" />
                  Funds disbursed to your account
                </li>
              </ul>
            </div>

            <button
              onClick={() => {
                reset({
                  submitterName: eligibilityResult?.memberName || '',
                  submitterEmail: eligibilityEmail,
                  submitterPhone: '',
                  branchSlug: branch?.slug || eligibilityBranchSlug,
                  unit: '',
                  customUnit: '',
                  expenseCategory: '',
                  eventDescription: '',
                  customEventDescription: '',
                  dateNeeded: '',
                  lastRequest: '',
                  costBreakdown: [{ item: '', quantity: 1, unitCost: 0, total: 0 }],
                  creditAccount: {
                    bankName: '',
                    accountName: '',
                    accountNumber: '',
                  },
                  documentUrls: [],
                  discussedWithPDams: '',
                  discussedDate: '',
                })
                setSubmitted(false)
                setError(null)
              }}
              className="w-full h-11 rounded-xl bg-mist text-ink font-medium text-sm hover:bg-primary-50 transition-colors flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Submit Another Request
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Loading
  if (loadingBranch) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  // Not Allowed Modal
  const NotAllowedModal = () => (
    <Modal
      isOpen={showNotAllowedModal}
      onClose={() => setShowNotAllowedModal(false)}
      title=""
      size="md"
    >
      <div className="text-center py-2">
        <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-sun/20 flex items-center justify-center">
          <AlertCircle className="w-7 h-7 text-sun" />
        </div>

        <h2 className="text-lg font-semibold text-ink mb-2">
          Access Restricted
        </h2>

        <p className="text-ink/60 text-sm mb-4">
          {eligibilityResult?.reason || 'You are not authorized to raise requisitions.'}
        </p>

        {eligibilityResult?.memberName && (
          <p className="text-xs text-ink/50 mb-4">
            Account: <span className="font-medium">{eligibilityResult.memberName}</span>
          </p>
        )}

        <div className="bg-sun/10 rounded-xl p-3.5 mb-4 text-left">
          <p className="font-medium text-ink text-xs mb-2">Who can raise requisitions?</p>
          <ul className="text-xs text-ink/70 space-y-1.5">
            <li className="flex items-center gap-2">
              <CircleDot className="w-2 h-2 text-sun flex-shrink-0" />
              Unit Heads & Assistant Unit Heads
            </li>
            <li className="flex items-center gap-2">
              <CircleDot className="w-2 h-2 text-sun flex-shrink-0" />
              District Pastors
            </li>
            <li className="flex items-center gap-2">
              <CircleDot className="w-2 h-2 text-sun flex-shrink-0" />
              Ministry Directors
            </li>
            <li className="flex items-center gap-2">
              <CircleDot className="w-2 h-2 text-sun flex-shrink-0" />
              LXL Members, Pastors & Campus Pastors
            </li>
          </ul>
        </div>

        <Button
          onClick={() => {
            setShowNotAllowedModal(false)
            setEligibilityEmail('')
          }}
          className="w-full"
        >
          Understood
        </Button>
      </div>
    </Modal>
  )

  // Verification screen
  if (!isVerified) {
    return (
      <div className="min-h-screen bg-background">
        <NotAllowedModal />

        <div className="max-w-sm mx-auto px-4 py-12 md:py-20">
          <div className="text-center mb-6">
            <img src="/brand/logo-ink.svg" alt="Church Logo" className="h-8 mx-auto mb-4" />
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-primary-500 mb-3">
              <Receipt className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-xl font-semibold text-ink mb-1">
              Expense Request
            </h1>
            <p className="text-ink/50 text-sm">
              Verify your email to continue
            </p>
          </div>

          {error && (
            <div className="mb-4">
              <div className="bg-accent-50 border border-accent-100 rounded-xl p-3 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-accent-500 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-accent-600">{error}</p>
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl shadow-sm border border-mist p-5">
            {!branch && branches.length > 0 && (
              <div className="mb-4">
                <Select
                  label="Campus"
                  required
                  value={eligibilityBranchSlug}
                  disabled={awaitingOtp}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setEligibilityBranchSlug(e.target.value)}
                >
                  <option value="">Select campus</option>
                  {branches.map((b) => (
                    <option key={b.slug} value={b.slug}>
                      {b.name}
                      {b.address?.city && ` - ${b.address.city}`}
                    </option>
                  ))}
                </Select>
              </div>
            )}

            {branch && (
              <div className="mb-4 p-3 bg-primary-50 rounded-xl">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-primary-500" />
                  <span className="text-sm font-medium text-ink">{branch.name}</span>
                </div>
              </div>
            )}

            <div className="mb-4">
              <Input
                label="Email"
                required
                type="email"
                icon={Mail}
                placeholder="your@email.com"
                value={eligibilityEmail}
                disabled={awaitingOtp}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEligibilityEmail(e.target.value)}
                onKeyDown={(e: React.KeyboardEvent) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleEligibilityCheck()
                  }
                }}
                hint={awaitingOtp || checkingEligibility ? undefined : 'Use your registered church email'}
              />
              <div className="mt-1.5 min-h-[1.25rem] text-xs" role="status" aria-live="polite">
                {checkingEligibility ? (
                  <span className="inline-flex items-center gap-1.5 text-ink/60">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Checking email…
                  </span>
                ) : awaitingOtp ? (
                  <span className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-primary-600">
                      <BadgeCheck className="w-3.5 h-3.5" />
                      Email confirmed. Code sent.
                    </span>
                    <button
                      type="button"
                      onClick={handleChangeEmail}
                      className="text-ink/50 hover:text-primary-500 transition-colors flex-shrink-0"
                    >
                      Use a different email
                    </button>
                  </span>
                ) : null}
              </div>
            </div>

            <div className="mb-2">
              <label
                htmlFor="requisition-otp"
                className={`block text-sm font-medium mb-1.5 ${awaitingOtp ? 'text-ink' : 'text-ink/40'}`}
              >
                Verification code <span className={awaitingOtp ? 'text-accent-500' : 'text-ink/30'}>*</span>
              </label>
              <input
                id="requisition-otp"
                ref={otpInputRef}
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="6-digit code"
                value={otp}
                disabled={!awaitingOtp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleVerifyOtp()
                  }
                }}
                className="w-full h-11 rounded-xl border border-mist bg-white px-3 text-center text-lg
                  font-semibold tracking-[0.4em] text-ink placeholder:text-sm placeholder:font-normal
                  placeholder:tracking-normal placeholder:text-ink/30
                  focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500
                  disabled:bg-ink/5 disabled:cursor-not-allowed"
              />
              <p className="mt-1.5 text-xs text-ink/50">
                {awaitingOtp
                  ? `We sent a six-digit code to ${eligibilityEmail}. It expires in 10 minutes.`
                  : 'Enter your email first. We will send a six-digit code to it.'}
              </p>
            </div>

            <div className="mb-4 flex items-center justify-between gap-3 min-h-[1.5rem]">
              <span className="text-xs text-primary-600" role="status">{otpNotice}</span>
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={!awaitingOtp || resendWait > 0 || resendingOtp}
                className="text-xs font-medium text-primary-500 hover:text-primary-600 transition-colors
                  disabled:text-ink/30 disabled:cursor-not-allowed flex-shrink-0"
              >
                {resendingOtp
                  ? 'Sending…'
                  : awaitingOtp && resendWait > 0
                    ? `Resend code in ${resendWait}s`
                    : 'Resend code'}
              </button>
            </div>

            <button
              type="button"
              onClick={handleVerifyOtp}
              disabled={!awaitingOtp || otp.length !== 6 || verifyingOtp}
              className="w-full h-11 rounded-xl bg-primary-500 text-white text-sm font-medium
                hover:bg-primary-600 transition-colors
                disabled:bg-ink/10 disabled:text-ink/30 disabled:cursor-not-allowed
                flex items-center justify-center gap-2"
            >
              {verifyingOtp ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                'Raise requisition'
              )}
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Main form
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-lg mx-auto px-4 py-6 md:py-10">
        {/* Header */}
        <div className="mb-6">
          <img src="/brand/logo-ink.svg" alt="Church Logo" className="h-8 mb-4" />
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-primary-50 flex items-center justify-center">
                <BadgeCheck className="w-5 h-5 text-primary-500" />
              </div>
              <div>
                <p className="font-medium text-ink text-sm">{eligibilityResult?.memberName}</p>
                <p className="text-xs text-ink/50">{eligibilityResult?.leadershipRole}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleResetEligibility}
              className="text-xs text-ink/50 hover:text-primary-500 transition-colors"
            >
              Change
            </button>
          </div>

          <h1 className="text-lg font-semibold text-ink">
            New Expense Request
          </h1>
          {branch && (
            <p className="text-sm text-ink/50">{branch.name}</p>
          )}
        </div>

        {/* Error */}
        {error && (
          <div className="mb-4">
            <div className="bg-accent-50 border border-accent-100 rounded-xl p-3 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-accent-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-accent-600">{error}</p>
            </div>
          </div>
        )}

        {/* Form */}
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="bg-white rounded-2xl shadow-sm border border-mist p-5 space-y-6"
        >
          <input type="hidden" {...register('branchSlug')} />
          <input type="hidden" {...register('submitterName')} />
          <input type="hidden" {...register('submitterEmail')} />

          {/* Request Details */}
          <div>
            <SectionLabel>Request Details</SectionLabel>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <Select
                  label="Category"
                  required
                  disabled={loadingCategories}
                  error={errors.expenseCategory?.message}
                  {...register('expenseCategory')}
                >
                  <option value="">
                    {loadingCategories ? 'Loading...' : 'Select'}
                  </option>
                  {expenseCategories.map((category) => (
                    <option key={category._id} value={category._id}>
                      {category.name}
                    </option>
                  ))}
                </Select>

                <Input
                  label="Date Needed"
                  required
                  type="date"
                  min={new Date().toISOString().split('T')[0]}
                  error={errors.dateNeeded?.message}
                  {...register('dateNeeded')}
                />
              </div>

              <Select
                label="Unit"
                required
                disabled={loadingGroups}
                error={errors.unit?.message}
                {...register('unit', {
                  onChange: (e) => {
                    if (e.target.value !== 'others') {
                      setValue('customUnit', '')
                    }
                  },
                })}
              >
                <option value="">
                  {loadingGroups ? 'Loading...' : 'Select unit'}
                </option>
                {groups.map((group) => (
                  <option key={group._id} value={group._id}>
                    {group.name}
                  </option>
                ))}
                <option value="others">Others</option>
              </Select>

              {selectedUnit === 'others' && (
                <Input
                  label="Specify Group"
                  required
                  type="text"
                  placeholder="Enter your group name"
                  error={errors.customUnit?.message}
                  {...register('customUnit')}
                />
              )}

              <Select
                label="Event Description"
                required
                error={errors.eventDescription?.message}
                {...register('eventDescription', {
                  onChange: (e) => {
                    if (e.target.value !== 'other') {
                      setValue('customEventDescription', '')
                    }
                  },
                })}
              >
                <option value="">Select event description</option>
                <option value="Monthly Budget">Monthly Budget</option>
                <option value="Anniversary">Anniversary</option>
                <option value="TnT">TnT</option>
                <option value="Life Questions">Life Questions</option>
                <option value="Paid Event at The Garrison">Paid Event at The Garrison</option>
                <option value="Themed Services">Themed Services</option>
                <option value="Special Events">Special Events</option>
                <option value="Not an Event">Not an Event</option>
                <option value="other">Other</option>
              </Select>

              {selectedEventDescription === 'other' && (
                <Input
                  label="Describe the Event"
                  required
                  type="text"
                  placeholder="What is this expense for?"
                  error={errors.customEventDescription?.message}
                  {...register('customEventDescription')}
                />
              )}

              <Input
                label="Phone (optional)"
                type="tel"
                icon={Phone}
                placeholder="+234 800 000 0000"
                error={errors.submitterPhone?.message}
                {...register('submitterPhone')}
              />

              <Input
                label="Date of Last Request *"
                type="text"
                icon={Calendar}
                placeholder="e.g., About 3 months ago"
                hint='If not applicable, enter "N/A"'
                error={errors.lastRequest?.message}
                {...register('lastRequest')}
              />
            </div>
          </div>

          {/* Cost Breakdown */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <h3 className="text-sm font-semibold text-ink">Cost Breakdown</h3>
                <div className="flex-1 h-px bg-mist" />
              </div>
              <input
                ref={csvInputRef}
                type="file"
                accept=".csv"
                onChange={handleCsvUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => csvInputRef.current?.click()}
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-primary-500 hover:bg-primary-50 rounded-lg transition-colors border border-primary-200"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" /> Upload CSV
              </button>
            </div>

            {csvError && (
              <div className="mb-3 p-2.5 bg-accent-50 border border-accent-100 rounded-xl flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-accent-500 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-accent-600">{csvError}</p>
              </div>
            )}

            <div className="space-y-3">
              {fields.map((field, index) => (
                <div
                  key={field.id}
                  className="p-3 bg-mist/40 rounded-xl"
                >
                  <div className="flex gap-2">
                    <input
                      {...register(`costBreakdown.${index}.item`)}
                      type="text"
                      placeholder="Item description"
                      className="flex-1 h-10 rounded-lg border border-mist bg-white px-3 text-sm text-ink
                        placeholder:text-ink/35
                        focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500
                        transition-all"
                    />
                    <div className="w-28 relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40 text-sm">₦</span>
                      <Controller
                        control={control}
                        name={`costBreakdown.${index}.total`}
                        render={({ field }) => (
                          <input
                            {...field}
                            type="number"
                            min="0"
                            placeholder="0"
                            value={field.value || ''}
                            className="w-full h-10 rounded-lg border border-mist bg-white pl-7 pr-2 text-sm text-ink
                              focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500
                              transition-all"
                            onFocus={(e) => {
                              if (e.target.value === '0') e.target.value = ''
                            }}
                            onChange={(e) => {
                              const value = e.target.value === '' ? 0 : Number(e.target.value)
                              field.onChange(value)
                              const qty = costBreakdown[index]?.quantity || 1
                              setValue(`costBreakdown.${index}.unitCost`, qty > 1 ? value / qty : value)
                            }}
                          />
                        )}
                      />
                    </div>
                    {fields.length > 1 && (
                      <button
                        type="button"
                        onClick={() => remove(index)}
                        className="h-10 w-10 flex items-center justify-center text-ink/30 hover:text-accent-500 hover:bg-accent-50 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Quantity toggle */}
                  <div className="mt-2 pt-2 border-t border-mist">
                    <button
                      type="button"
                      onClick={() => {
                        const currentQty = costBreakdown[index]?.quantity || 1
                        if (currentQty === 1) {
                          setValue(`costBreakdown.${index}.quantity`, 2)
                          const total = costBreakdown[index]?.total || 0
                          setValue(`costBreakdown.${index}.unitCost`, total / 2)
                        } else {
                          setValue(`costBreakdown.${index}.quantity`, 1)
                          setValue(`costBreakdown.${index}.unitCost`, costBreakdown[index]?.total || 0)
                        }
                      }}
                      className="text-xs text-ink/50 hover:text-primary-500 transition-colors"
                    >
                      {(costBreakdown[index]?.quantity || 1) > 1 ? '− Remove quantity' : '+ Add quantity'}
                    </button>

                    {(costBreakdown[index]?.quantity || 1) > 1 && (
                      <div className="mt-2 flex items-center gap-2">
                        <span className="text-xs text-ink/50">Qty:</span>
                        <Controller
                          control={control}
                          name={`costBreakdown.${index}.quantity`}
                          render={({ field }) => (
                            <input
                              {...field}
                              type="number"
                              min="1"
                              className="w-12 h-7 rounded-lg border border-mist bg-white px-2 text-xs text-center text-ink
                                focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                              onChange={(e) => {
                                const qty = Number(e.target.value) || 1
                                field.onChange(qty)
                                const total = costBreakdown[index]?.total || 0
                                setValue(`costBreakdown.${index}.unitCost`, total / qty)
                              }}
                            />
                          )}
                        />
                        <span className="text-xs text-ink/40">×</span>
                        <span className="text-xs text-ink/60">
                          ₦{((costBreakdown[index]?.total || 0) / (costBreakdown[index]?.quantity || 1)).toLocaleString()} each
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={() => append({ item: '', quantity: 1, unitCost: 0, total: 0 })}
                className="w-full h-10 border border-dashed border-mist rounded-xl text-sm text-ink/50
                  hover:border-primary-300 hover:text-primary-500 hover:bg-primary-50/50
                  transition-colors flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                Add Item
              </button>

              <div className="flex items-center justify-between pt-2">
                <span className="text-sm text-ink/60">Total</span>
                <span className="text-lg font-semibold text-ink">
                  ₦{totalAmount.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* Payment Details */}
          <div>
            <SectionLabel>Payment Details</SectionLabel>
            <div className="space-y-3">
              <Input
                label="Bank Name"
                required
                placeholder="e.g., First Bank, GTBank"
                error={errors.creditAccount?.bankName?.message}
                {...register('creditAccount.bankName')}
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Account Name"
                  required
                  placeholder="Account holder"
                  error={errors.creditAccount?.accountName?.message}
                  {...register('creditAccount.accountName')}
                />
                <Input
                  label="Account Number"
                  required
                  placeholder="0123456789"
                  maxLength={10}
                  error={errors.creditAccount?.accountNumber?.message}
                  {...register('creditAccount.accountNumber')}
                />
              </div>
            </div>
          </div>

          {/* P.Dams Discussion */}
          <div>
            <SectionLabel>Confirmation</SectionLabel>
            <div>
              <Select
                label="Discussed with P.Dams?"
                required
                error={errors.discussedWithPDams?.message}
                {...register('discussedWithPDams')}
              >
                <option value="">Select an option</option>
                <option value="yes">Yes, I have discussed this</option>
                <option value="not_required">Not required (regular expense)</option>
                <option value="no">No, I have not discussed this</option>
              </Select>
              <p className="text-xs text-ink/50 mt-1">
                For regular monthly expenses, select "Not required". For one-off expenses, discuss with P.Dams first.
              </p>

              {discussedWithPDams === 'no' && (
                <div className="mt-3">
                  <div className="p-3 bg-sun/10 border border-sun/30 rounded-xl">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-sun flex-shrink-0 mt-0.5" />
                      <p className="text-xs text-ink/70">
                        Your request will not be routed for approval. Please discuss with P.Dams first.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Submit */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={loading || !discussedWithPDams || discussedWithPDams === 'no'}
              className="w-full h-11 rounded-xl bg-primary-500 text-white text-sm font-medium
                hover:bg-primary-600 transition-colors
                disabled:bg-ink/10 disabled:text-ink/30 disabled:cursor-not-allowed
                flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Submit Request
                </>
              )}
            </button>
            <p className="text-center text-xs text-ink/40 mt-3">
              You'll receive email updates about your request
            </p>
          </div>
        </form>
      </div>
    </div>
  )
}
