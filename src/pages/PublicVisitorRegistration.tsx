import { useState, useEffect } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { Check, Heart, ArrowLeft, Building2, AlertCircle } from 'lucide-react'
import PublicVisitorRegistrationForm from '@/components/forms/PublicVisitorRegistrationForm'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import { PublicVisitorRegistrationData, transformToFirstTimerData } from '@/schemas/publicVisitorRegistration'
import { firstTimersService } from '@/services/first-timers'
import { branchesService } from '@/services/branches'
import type { PublicBranch } from '@/types/branch'

export default function PublicVisitorRegistration() {
  const { branchSlug } = useParams<{ branchSlug?: string }>()
  const [searchParams] = useSearchParams()
  const branchFromQuery = searchParams.get('branch')

  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [branch, setBranch] = useState<PublicBranch | null>(null)
  const [loadingBranch, setLoadingBranch] = useState(false)
  const [branches, setBranches] = useState<PublicBranch[]>([])
  const [selectedBranchSlug, setSelectedBranchSlug] = useState<string>('')

  useEffect(() => {
    const fetchBranchInfo = async () => {
      const slug = branchSlug || branchFromQuery

      if (slug) {
        setLoadingBranch(true)
        try {
          const branchData = await branchesService.getBranchBySlug(slug)
          if (branchData) {
            setBranch(branchData)
            setSelectedBranchSlug(branchData.slug)
          }
        } catch (err) {
        } finally {
          setLoadingBranch(false)
        }
      } else {
        try {
          const allBranches = await branchesService.getPublicBranches()
          setBranches(allBranches)
        } catch (err) {
        }
      }
    }

    fetchBranchInfo()
  }, [branchSlug, branchFromQuery])

  const handleSubmit = async (data: PublicVisitorRegistrationData) => {
    try {
      setLoading(true)
      setError(null)

      const finalBranchSlug = branch?.slug || selectedBranchSlug
      if (!finalBranchSlug && branches.length > 0) {
        setError('Please select a campus')
        return
      }

      const firstTimerData = transformToFirstTimerData(data)

      const submissionData = {
        ...firstTimerData,
        branchSlug: finalBranchSlug || undefined,
      }

      await firstTimersService.createPublicFirstTimer(submissionData)
      setSubmitted(true)
    } catch (error: any) {
      setError(error.message || 'An error occurred while submitting your registration. Please try again.')
      throw error
    } finally {
      setLoading(false)
    }
  }

  const handleStartOver = () => {
    setSubmitted(false)
    setError(null)
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-12">
          <div className="max-w-2xl mx-auto text-center">
            <Card className="p-12 shadow-sm border border-mist bg-white rounded-2xl">
              <div className="mb-8">
                <img src="/brand/logo-ink.svg" alt="Church Logo" className="h-8 mx-auto mb-6" />
                <div className="w-20 h-20 bg-primary-500 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Check className="w-10 h-10 text-white" />
                </div>

                <h1 className="text-3xl font-bold text-ink mb-4">
                  Thank You for Visiting!
                </h1>

                <p className="text-lg text-ink/60 mb-8">
                  We're so glad you took the time to register with us. Your information has been
                  submitted successfully, and someone from our church family will be in touch soon.
                </p>
              </div>

              <div className="space-y-6">
                <div className="bg-mist/60 rounded-xl p-6 border border-mist">
                  <h4 className="font-semibold text-ink mb-2">What's Next?</h4>
                  <ul className="text-sm text-ink/70 space-y-1">
                    <li>• Someone from our team will reach out within 2-3 days</li>
                    <li>• We'll answer any questions you might have</li>
                    <li>• Learn about our programs and small groups</li>
                    <li>• Get connected with opportunities to serve</li>
                  </ul>
                </div>

                <div className="flex gap-4 justify-center pt-4">
                  <Button
                    variant="secondary"
                    onClick={handleStartOver}
                    className="flex items-center gap-2"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Register Another Person
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    )
  }

  if (loadingBranch) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-full max-w-md space-y-4 p-6">
          <Skeleton height={32} width="60%" />
          <Skeleton height={16} width="80%" />
          <div className="space-y-3 mt-6">
            {[1,2,3,4].map(i => <Skeleton key={i} height={44} width="100%" />)}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-6">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="max-w-4xl mx-auto">
            <div className="mb-6">
              <img src="/brand/logo-ink.svg" alt="Church Logo" className="h-8 mx-auto mb-4" />
              <div className="flex items-center justify-center gap-4 mb-4">
                <div className="p-2 bg-primary-500 rounded-full">
                  <Heart className="w-6 h-6 text-white" />
                </div>
              </div>
              <h1 className="text-2xl md:text-3xl font-bold text-ink mb-2">
                This is Home!
              </h1>
              <p className="text-ink/60 mb-4">
                We're excited you visited us! Please share some information so we can connect with you.
              </p>

              {branch && (
                <div className="inline-flex items-center gap-2 bg-white px-4 py-2 rounded-full shadow-sm border border-mist">
                  <Building2 className="w-4 h-4 text-primary-500" />
                  <span className="text-sm font-medium text-ink/70">{branch.name}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Branch Selection */}
        {!branch && branches.length > 0 && (
          <div className="max-w-4xl mx-auto mb-6">
            <Card className="p-4 bg-white shadow-sm rounded-xl border border-mist">
              <label className="block text-sm font-medium text-ink/80 mb-2">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-primary-500" />
                  Select Your Campus <span className="text-accent-500">*</span>
                </div>
              </label>
              <select
                value={selectedBranchSlug}
                onChange={(e) => setSelectedBranchSlug(e.target.value)}
                className="w-full px-4 py-2 border border-mist rounded-xl text-ink focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
                required
              >
                <option value="">Choose the campus you visited...</option>
                {branches.map((b) => (
                  <option key={b.slug} value={b.slug}>
                    {b.name}
                    {b.address?.city && ` - ${b.address.city}`}
                  </option>
                ))}
              </select>
              <p className="text-xs text-ink/50 mt-1">
                Please select the church campus you visited today
              </p>
            </Card>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="max-w-4xl mx-auto mb-4">
            <div className="p-4 bg-accent-50 border border-accent-100 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 bg-accent-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <AlertCircle className="w-3.5 h-3.5 text-accent-500" />
                </div>
                <div>
                  <p className="text-accent-600 font-medium text-sm">Registration Error</p>
                  <p className="text-accent-500 text-sm">{error}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Registration Form */}
        <div>
          <PublicVisitorRegistrationForm
            onSubmit={handleSubmit}
            loading={loading}
            onSuccess={() => setSubmitted(true)}
          />
        </div>
      </div>
    </div>
  )
}
