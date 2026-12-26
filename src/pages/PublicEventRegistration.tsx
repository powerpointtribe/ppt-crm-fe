import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { AlertCircle, Home, Calendar, Users, HeartHandshake, Loader2, CheckCircle } from 'lucide-react'
import Card from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { eventsService, Event } from '@/services/events'
import { PublicRegistrationData } from '@/types/event'
import { formatDate } from '@/utils/formatters'
import { showToast } from '@/utils/toast'
import {
  PublicFormRenderer,
  RegistrationSuccess,
} from '@/components/public'

interface RegistrationSuccessData {
  checkInCode: string
  status: string
  firstName: string
  lastName: string
}

type FormMode = 'register' | 'partner'

export default function PublicEventRegistration() {
  const { slug } = useParams<{ slug: string }>()
  const [event, setEvent] = useState<Event | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [registrationSuccess, setRegistrationSuccess] = useState<RegistrationSuccessData | null>(null)
  const [formMode, setFormMode] = useState<FormMode>('register')
  const [partnerSuccess, setPartnerSuccess] = useState(false)

  // Partner form state
  const [partnerData, setPartnerData] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    interestDetails: '',
  })
  const [partnerErrors, setPartnerErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (slug) {
      loadEvent(slug)
    }
  }, [slug])

  const loadEvent = async (eventSlug: string) => {
    try {
      setError(null)
      const eventData = await eventsService.getPublicEvent(eventSlug)
      setEvent(eventData)
    } catch (error: any) {
      setError(error.message || 'Event not found')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (data: PublicRegistrationData) => {
    if (!slug) return

    setSubmitting(true)
    try {
      const response = await eventsService.publicRegister(slug, data)
      setRegistrationSuccess({
        checkInCode: response.registration.checkInCode,
        status: response.registration.status,
        firstName: response.registration.attendeeInfo.firstName,
        lastName: response.registration.attendeeInfo.lastName,
      })
      showToast('success', 'Registration successful!')
    } catch (error: any) {
      showToast('error', error.message || 'Failed to register')
    } finally {
      setSubmitting(false)
    }
  }

  const validatePartnerForm = () => {
    const errors: Record<string, string> = {}
    if (!partnerData.name.trim()) errors.name = 'Name is required'
    if (!partnerData.email.trim()) errors.email = 'Email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(partnerData.email)) errors.email = 'Invalid email address'
    if (!partnerData.phone.trim()) errors.phone = 'Phone number is required'
    if (!partnerData.interestDetails.trim()) errors.interestDetails = 'Please describe your interest'
    setPartnerErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handlePartnerSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!slug || !validatePartnerForm()) return

    setSubmitting(true)
    try {
      await eventsService.publicSubmitPartner(slug, {
        name: partnerData.name,
        company: partnerData.company || undefined,
        email: partnerData.email,
        phone: partnerData.phone,
        interestDetails: partnerData.interestDetails,
      })
      setPartnerSuccess(true)
      showToast('success', 'Partnership inquiry submitted!')
    } catch (error: any) {
      showToast('error', error.message || 'Failed to submit partnership inquiry')
    } finally {
      setSubmitting(false)
    }
  }

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-full max-w-md space-y-4 p-6 text-center">
          <img src="/brand/logo-ink.svg" alt="Church Logo" className="h-8 mx-auto mb-6" />
          <Skeleton height={24} width="70%" className="mx-auto" />
          <Skeleton height={16} width="50%" className="mx-auto" />
          <div className="space-y-3 mt-6">
            {[1,2,3].map(i => <Skeleton key={i} height={44} width="100%" />)}
          </div>
        </div>
      </div>
    )
  }

  // Error state
  if (error || !event) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div>
          <Card className="max-w-md w-full rounded-2xl">
            <div className="p-8 text-center">
              <img src="/brand/logo-ink.svg" alt="Church Logo" className="h-8 mx-auto mb-6" />
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-accent-50 mb-6">
                <AlertCircle className="h-8 w-8 text-accent-500" />
              </div>
              <h2 className="text-xl font-bold text-ink mb-2">Event Not Found</h2>
              <p className="text-ink/50 mb-6">
                {error || 'The event you are looking for does not exist or has been removed.'}
              </p>
              <Link
                to="/"
                className="inline-flex items-center gap-2 px-4 py-2 bg-primary-500 text-white rounded-xl hover:bg-primary-600 transition-colors"
              >
                <Home className="h-4 w-4" />
                Go to Home
              </Link>
            </div>
          </Card>
        </div>
      </div>
    )
  }

  // Check if registration is closed
  const isRegistrationClosed =
    !event.registrationSettings?.isOpen ||
    event.status !== 'published' ||
    (event.registrationSettings?.deadline &&
      new Date() > new Date(event.registrationSettings.deadline))

  // Check if form is not live (draft status)
  const isFormDraft = event.registrationSettings?.formStatus === 'draft'

  // Registration closed state - still allow partner mode
  if ((isRegistrationClosed || isFormDraft) && formMode === 'register') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <Card className="w-full rounded-2xl">
            <div className="p-8 text-center">
              <img src="/brand/logo-ink.svg" alt="Church Logo" className="h-8 mx-auto mb-6" />
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-sun/20 mb-6">
                <AlertCircle className="h-8 w-8 text-sun" />
              </div>
              <h2 className="text-xl font-bold text-ink mb-2">Registration Closed</h2>
              <p className="text-ink/50 mb-4">
                {isFormDraft
                  ? 'This registration form is not yet available.'
                  : event.status !== 'published'
                  ? 'This event is not currently accepting registrations.'
                  : event.registrationSettings?.deadline &&
                    new Date() > new Date(event.registrationSettings.deadline)
                  ? 'The registration deadline has passed.'
                  : 'Registration is currently closed for this event.'}
              </p>

              {/* Show event info */}
              <div className="bg-mist/60 rounded-xl p-4 text-left mb-6">
                <h3 className="font-medium text-ink mb-2">{event.title}</h3>
                <div className="flex items-center gap-2 text-sm text-ink/50">
                  <Calendar className="h-4 w-4" />
                  <span>{formatDate(event.startDate)}</span>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <button
                  onClick={() => setFormMode('partner')}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-primary-500 text-white rounded-xl hover:bg-primary-600 transition-colors text-sm font-medium"
                >
                  <HeartHandshake className="h-4 w-4" />
                  Submit Partnership Inquiry
                </button>
                <Link
                  to="/"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 text-ink/50 hover:text-ink transition-colors text-sm"
                >
                  <Home className="h-4 w-4" />
                  Go to Home
                </Link>
              </div>
            </div>
          </Card>
        </div>
      </div>
    )
  }

  // Success state for registration
  if (registrationSuccess) {
    return (
      <div className="min-h-screen bg-background py-12 px-4">
        <RegistrationSuccess
          firstName={registrationSuccess.firstName}
          lastName={registrationSuccess.lastName}
          checkInCode={registrationSuccess.checkInCode}
          status={registrationSuccess.status}
          eventTitle={event.title}
          eventDate={formatDate(event.startDate)}
          successConfig={event.registrationSettings?.successMessage}
        />
      </div>
    )
  }

  // Partner success state
  if (partnerSuccess) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <Card className="w-full rounded-2xl">
            <div className="p-8 text-center">
              <img src="/brand/logo-ink.svg" alt="Church Logo" className="h-8 mx-auto mb-6" />
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary-50 mb-6">
                <CheckCircle className="h-8 w-8 text-primary-500" />
              </div>
              <h2 className="text-xl font-bold text-ink mb-2">Inquiry Submitted!</h2>
              <p className="text-ink/50 mb-6">
                Thank you for your interest in partnering with us for <strong>{event.title}</strong>. We'll review your inquiry and get back to you soon.
              </p>
              <Link
                to="/"
                className="inline-flex items-center gap-2 px-4 py-2 bg-primary-500 text-white rounded-xl hover:bg-primary-600 transition-colors"
              >
                <Home className="h-4 w-4" />
                Go to Home
              </Link>
            </div>
          </Card>
        </div>
      </div>
    )
  }

  // Partner form
  if (formMode === 'partner') {
    return (
      <div className="min-h-screen bg-background py-8 md:py-12 px-4">
        <div className="max-w-lg mx-auto">
          <Card className="overflow-hidden rounded-2xl">
            {/* Header */}
            <div className="bg-primary-500 px-6 py-5 text-white">
              <img src="/brand/logo-white.svg" alt="Church Logo" className="h-7 mb-3" />
              <h2 className="text-lg font-bold">{event.title}</h2>
              <p className="text-white/70 text-sm mt-1">Partnership Inquiry</p>
            </div>

            {/* Mode toggle */}
            <div className="px-6 pt-4">
              <div className="flex rounded-xl bg-mist p-1">
                <button
                  onClick={() => setFormMode('register')}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-medium transition-all text-ink/50 hover:text-ink"
                >
                  <Users className="h-4 w-4" />
                  Register
                </button>
                <button
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-medium transition-all bg-primary-50 text-primary-700 shadow-sm"
                >
                  <HeartHandshake className="h-4 w-4" />
                  Partner
                </button>
              </div>
            </div>

            {/* Partner form */}
            <form onSubmit={handlePartnerSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-ink/80 mb-1">Full Name <span className="text-accent-500">*</span></label>
                <input
                  type="text"
                  value={partnerData.name}
                  onChange={(e) => setPartnerData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="John Doe"
                  className={`w-full px-3.5 py-2.5 border rounded-xl text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all ${partnerErrors.name ? 'border-accent-300' : 'border-mist'}`}
                />
                {partnerErrors.name && <p className="mt-1 text-xs text-accent-500">{partnerErrors.name}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-ink/80 mb-1">Company / Organization</label>
                <input
                  type="text"
                  value={partnerData.company}
                  onChange={(e) => setPartnerData(prev => ({ ...prev, company: e.target.value }))}
                  placeholder="Acme Corp"
                  className="w-full px-3.5 py-2.5 border border-mist rounded-xl text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-ink/80 mb-1">Email <span className="text-accent-500">*</span></label>
                  <input
                    type="email"
                    value={partnerData.email}
                    onChange={(e) => setPartnerData(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="john@example.com"
                    className={`w-full px-3.5 py-2.5 border rounded-xl text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all ${partnerErrors.email ? 'border-accent-300' : 'border-mist'}`}
                  />
                  {partnerErrors.email && <p className="mt-1 text-xs text-accent-500">{partnerErrors.email}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-ink/80 mb-1">Phone <span className="text-accent-500">*</span></label>
                  <input
                    type="tel"
                    value={partnerData.phone}
                    onChange={(e) => setPartnerData(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="+234 801 234 5678"
                    className={`w-full px-3.5 py-2.5 border rounded-xl text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all ${partnerErrors.phone ? 'border-accent-300' : 'border-mist'}`}
                  />
                  {partnerErrors.phone && <p className="mt-1 text-xs text-accent-500">{partnerErrors.phone}</p>}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-ink/80 mb-1">Partnership Interest <span className="text-accent-500">*</span></label>
                <textarea
                  value={partnerData.interestDetails}
                  onChange={(e) => setPartnerData(prev => ({ ...prev, interestDetails: e.target.value }))}
                  placeholder="Describe how you'd like to partner with this event..."
                  rows={4}
                  className={`w-full px-3.5 py-2.5 border rounded-xl text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 resize-none transition-all ${partnerErrors.interestDetails ? 'border-accent-300' : 'border-mist'}`}
                />
                {partnerErrors.interestDetails && <p className="mt-1 text-xs text-accent-500">{partnerErrors.interestDetails}</p>}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-primary-500 text-white rounded-xl hover:bg-primary-600 disabled:bg-ink/10 disabled:text-ink/30 disabled:cursor-not-allowed transition-colors font-medium text-sm"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <HeartHandshake className="h-4 w-4" />
                    Submit Partnership Inquiry
                  </>
                )}
              </button>
            </form>
          </Card>
        </div>
      </div>
    )
  }

  // Main registration form
  return (
    <div className="min-h-screen bg-background py-8 md:py-12 px-4">
      <div>
        <div className="max-w-2xl mx-auto mb-4">
          <img src="/brand/logo-ink.svg" alt="Church Logo" className="h-8 mx-auto mb-4" />
          <div className="flex rounded-xl bg-white shadow-sm border border-mist p-1">
            <button
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-medium transition-all bg-primary-50 text-primary-700 shadow-sm"
            >
              <Users className="h-4 w-4" />
              Register
            </button>
            <button
              onClick={() => setFormMode('partner')}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-medium transition-all text-ink/50 hover:text-ink"
            >
              <HeartHandshake className="h-4 w-4" />
              Partner
            </button>
          </div>
        </div>

        <PublicFormRenderer
          event={event}
          onSubmit={handleSubmit}
          isSubmitting={submitting}
        />
      </div>
    </div>
  )
}
