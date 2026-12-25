import { useState, useEffect } from 'react'
import { Check, GraduationCap, Users, Star, ArrowLeft, Calendar, MapPin, Clock, AlertCircle } from 'lucide-react'
import WorkersTrainingRegistrationForm from '@/components/forms/WorkersTrainingRegistrationForm'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { PublicTrainingRegistrationFormData } from '@/schemas/workers-training'
import { workersTrainingService } from '@/services/workers-training'
import { Cohort } from '@/types/workers-training'

export default function WorkersTrainingRegistration() {
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [availableCohorts, setAvailableCohorts] = useState<Cohort[]>([])
  const [selectedCohort, setSelectedCohort] = useState<Cohort | null>(null)
  const [loadingCohorts, setLoadingCohorts] = useState(true)

  useEffect(() => {
    fetchAvailableCohorts()
  }, [])

  const fetchAvailableCohorts = async () => {
    try {
      setLoadingCohorts(true)
      const cohorts = await workersTrainingService.getOpenCohorts()
      setAvailableCohorts(cohorts)
    } catch (error) {
      setError('Unable to load available training programs. Please try again later.')
    } finally {
      setLoadingCohorts(false)
    }
  }

  const handleSubmit = async (data: PublicTrainingRegistrationFormData) => {
    try {
      setLoading(true)
      setError(null)

      const cohort = availableCohorts.find(c => c._id === data.cohortId)
      setSelectedCohort(cohort || null)

      await workersTrainingService.publicEnroll(data)
      setSubmitted(true)
    } catch (error: any) {
      setError(
        error.response?.data?.message ||
        error.message ||
        'An error occurred while submitting your registration. Please try again.'
      )
      throw error
    } finally {
      setLoading(false)
    }
  }

  const handleStartOver = () => {
    setSubmitted(false)
    setSelectedCohort(null)
    setError(null)
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-12">
          <div className="max-w-3xl mx-auto text-center">
            <Card className="p-12 shadow-sm border border-mist bg-white rounded-2xl">
              <div className="mb-8">
                <img src="/brand/logo-ink.svg" alt="Church Logo" className="h-8 mx-auto mb-6" />
                <div className="w-20 h-20 bg-primary-500 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Check className="w-10 h-10 text-white" />
                </div>

                <h1 className="text-3xl font-bold text-ink mb-4">
                  Registration Successful!
                </h1>

                <p className="text-lg text-ink/60 mb-8">
                  Thank you for registering for our Workers Training program!
                  {selectedCohort && (
                    <span className="block mt-2 font-semibold text-primary-500">
                      {selectedCohort.name}
                    </span>
                  )}
                </p>
              </div>

              <div className="space-y-6">
                {selectedCohort && (
                  <div className="bg-mist/60 rounded-xl p-6 border border-mist">
                    <h3 className="font-semibold text-ink mb-4 flex items-center gap-2">
                      <GraduationCap className="w-5 h-5 text-primary-500" />
                      Training Program Details
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-ink/70">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-primary-500" />
                        <span>
                          {new Date(selectedCohort.startDate).toLocaleDateString()} -
                          {new Date(selectedCohort.endDate).toLocaleDateString()}
                        </span>
                      </div>
                      {selectedCohort.meetingDays && (
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-primary-500" />
                          <span>{selectedCohort.meetingDays}</span>
                        </div>
                      )}
                      {selectedCohort.venue && (
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-primary-500" />
                          <span>{selectedCohort.venue}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-primary-500" />
                        <span>
                          {selectedCohort.currentParticipants} of {selectedCohort.maxParticipants} enrolled
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="bg-mist/60 rounded-xl p-6 border border-mist">
                  <h4 className="font-semibold text-ink mb-3 flex items-center gap-2">
                    <Star className="w-5 h-5 text-primary-500" />
                    What Happens Next?
                  </h4>
                  <ul className="text-sm text-ink/70 space-y-2">
                    <li className="flex items-start gap-2">
                      <span className="text-primary-500 mt-1">•</span>
                      <span>You'll receive a confirmation email within 24 hours with detailed information</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-primary-500 mt-1">•</span>
                      <span>Our training coordinator will contact you 1-2 weeks before the program starts</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-primary-500 mt-1">•</span>
                      <span>You'll receive training materials and pre-course requirements</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-primary-500 mt-1">•</span>
                      <span>Prepare for an exciting journey of growth and leadership development!</span>
                    </li>
                  </ul>
                </div>

                <div className="flex gap-4 justify-center pt-6">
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

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-6">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="max-w-4xl mx-auto">
            <div className="mb-6">
              <img src="/brand/logo-ink.svg" alt="Church Logo" className="h-8 mx-auto mb-4" />
              <div className="flex items-center justify-center gap-4 mb-4">
                <div className="p-3 bg-primary-500 rounded-full">
                  <GraduationCap className="w-8 h-8 text-white" />
                </div>
              </div>
              <h1 className="text-3xl md:text-4xl font-bold text-ink mb-3">
                Workers Training Registration
              </h1>
              <p className="text-lg text-ink/60 mb-6 leading-relaxed">
                Join our comprehensive training program designed to equip you with the skills,
                knowledge, and character needed to serve effectively in God's kingdom.
              </p>
            </div>

            {/* Available Programs Preview */}
            {!loadingCohorts && availableCohorts.length > 0 && (
              <div className="mb-8">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {availableCohorts.slice(0, 3).map((cohort) => (
                    <div
                      key={cohort._id}
                      className="bg-white rounded-xl p-4 shadow-sm border border-mist"
                    >
                      <h3 className="font-semibold text-ink text-sm mb-2">
                        {cohort.name}
                      </h3>
                      <div className="text-xs text-ink/60 space-y-1">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-primary-500" />
                          <span>Starts {new Date(cohort.startDate).toLocaleDateString()}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Users className="w-3 h-3 text-primary-500" />
                          <span>{cohort.currentParticipants}/{cohort.maxParticipants} enrolled</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="max-w-4xl mx-auto mb-6">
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
          <WorkersTrainingRegistrationForm
            onSubmit={handleSubmit}
            loading={loading}
            availableCohorts={availableCohorts}
            loadingCohorts={loadingCohorts}
            onSuccess={() => setSubmitted(true)}
          />
        </div>
      </div>
    </div>
  )
}
