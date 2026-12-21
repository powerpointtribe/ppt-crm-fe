import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  User, Phone, Mail,
  Check, Clock
} from 'lucide-react'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Card from '@/components/ui/Card'
import ImageUpload from '@/components/ui/ImageUpload'
import { publicVisitorRegistrationSchema, PublicVisitorRegistrationData } from '@/schemas/publicVisitorRegistration'
import { cn } from '@/utils/cn'

interface PublicVisitorRegistrationFormProps {
  onSubmit: (data: PublicVisitorRegistrationData) => Promise<void>
  loading?: boolean
  onSuccess?: () => void
}

export default function PublicVisitorRegistrationForm({
  onSubmit,
  loading: _loading = false,
  onSuccess
}: PublicVisitorRegistrationFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [progress, setProgress] = useState(0)
  const [birthMonth, setBirthMonth] = useState('')
  const [birthDay, setBirthDay] = useState('')

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
    reset
  } = useForm<PublicVisitorRegistrationData>({
    resolver: zodResolver(publicVisitorRegistrationSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      phone: '',
      email: '',
      dateOfBirth: '',
      gender: undefined,
      maritalStatus: undefined,
      occupation: '',
      alternateContactMethod: '',
      serviceExperience: [],
      serviceExperienceOther: '',
      profilePhotoUrl: '',
      address: '',
      dateOfVisit: new Date().toISOString().split('T')[0],
      serviceType: '',
      howDidYouHear: undefined,
      invitedBy: '',
      schoolName: '',
      familyMembers: [],
      interests: [],
      servingInterests: [],
      emergencyContact: {
        name: '',
        relationship: '',
        phone: ''
      },
      comments: '',
      allowFollowUp: true,
      preferredContactMethod: undefined,
      privacyConsent: false,
      interestedInJoining: undefined
    }
  })

  const watchedValues = watch()

  const calculateProgress = () => {
    const requiredFields = ['firstName', 'lastName', 'phone']
    const optionalFields = [
      'email', 'dateOfBirth', 'gender', 'occupation', 'address',
      'howDidYouHear', 'interestedInJoining',
      'serviceExperience', 'profilePhotoUrl'
    ]

    let filledCount = 0

    requiredFields.forEach(field => {
      const value = field.includes('.') ?
        field.split('.').reduce((obj, key) => obj?.[key], watchedValues) :
        watchedValues[field as keyof PublicVisitorRegistrationData]

      if (value && value.toString().trim()) {
        filledCount += 2
      }
    })

    optionalFields.forEach(field => {
      const value = field.includes('.') ?
        field.split('.').reduce((obj, key) => obj?.[key], watchedValues) :
        watchedValues[field as keyof PublicVisitorRegistrationData]

      if (value && value.toString().trim()) {
        filledCount += 1
      }
    })

    if (watchedValues.serviceExperience?.length > 0) {
      filledCount += 1
    }

    const maxPossibleScore = requiredFields.length * 2 + optionalFields.length
    return Math.min(100, Math.round((filledCount / maxPossibleScore) * 100))
  }

  useEffect(() => {
    if (birthMonth && birthDay) {
      setValue('dateOfBirth', `${birthMonth}-${birthDay}`)
    } else if (!birthMonth && !birthDay) {
      setValue('dateOfBirth', '')
    }
  }, [birthMonth, birthDay, setValue])

  useEffect(() => {
    const newProgress = calculateProgress()
    setProgress(newProgress)
  }, [watchedValues])

  const handleFormSubmit = async (data: PublicVisitorRegistrationData) => {
    try {
      setIsSubmitting(true)
      await onSubmit(data)
      reset()
      if (onSuccess) {
        onSuccess()
      }
    } catch (error) {
      throw error
    } finally {
      setIsSubmitting(false)
    }
  }

  const renderProgressIndicator = () => (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary-500 rounded-full flex items-center justify-center">
            <User className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-ink">Visitor Registration</h3>
            <p className="text-sm text-ink/60">Tell us about yourself</p>
          </div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold text-ink">{progress}%</div>
          <div className="text-xs text-ink/50">Complete</div>
        </div>
      </div>

      <div className="w-full bg-mist rounded-full h-3 overflow-hidden">
        <div
          className="h-full bg-primary-500 rounded-full transition-all duration-500 ease-in-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="flex justify-between mt-2 text-xs text-ink/50">
        <span className={progress >= 25 ? 'text-primary-500 font-medium' : ''}>Started</span>
        <span className={progress >= 50 ? 'text-primary-500 font-medium' : ''}>Halfway</span>
        <span className={progress >= 75 ? 'text-primary-500 font-medium' : ''}>Almost Done</span>
        <span className={progress >= 100 ? 'text-primary-500 font-medium' : ''}>Complete!</span>
      </div>
    </div>
  )

  const renderAllFields = () => (
    <div className="space-y-6">
      {/* Name Fields */}
      <div className="bg-mist/40 rounded-xl p-4">
        <h4 className="text-sm font-medium text-ink/80 mb-3">Full Name</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-ink/70 mb-1.5">
              First Name <span className="text-accent-500">*</span>
            </label>
            <Input
              {...register('firstName')}
              placeholder="Your first name"
              error={errors.firstName?.message}
              className="transition-all focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-ink/70 mb-1.5">
              Last Name <span className="text-accent-500">*</span>
            </label>
            <Input
              {...register('lastName')}
              placeholder="Your last name"
              error={errors.lastName?.message}
              className="transition-all focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
            />
          </div>
        </div>
      </div>

      {/* Contact Fields */}
      <div className="bg-mist/40 rounded-xl p-4">
        <h4 className="text-sm font-medium text-ink/80 mb-3">Contact Information</h4>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink/70 mb-1.5 flex items-center gap-2">
              <Phone className="w-4 h-4 text-primary-500" />
              Phone Number <span className="text-accent-500">*</span>
            </label>
            <Input
              {...register('phone')}
              placeholder="Your phone number"
              error={errors.phone?.message}
              className="transition-all focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-ink/70 mb-1.5 flex items-center gap-2">
              <Mail className="w-4 h-4 text-primary-500" />
              Email Address
            </label>
            <Input
              type="email"
              {...register('email')}
              placeholder="your.email@example.com"
              error={errors.email?.message}
              className="transition-all focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
            />
          </div>
        </div>
      </div>

      {/* Address */}
      <div className="bg-mist/40 rounded-xl p-4">
        <h4 className="text-sm font-medium text-ink/80 mb-3">Address</h4>
        <Input
          {...register('address')}
          placeholder="Enter your home address"
          className="transition-all focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
        />
      </div>

      {/* Birthday */}
      <div className="bg-mist/40 rounded-xl p-4">
        <h4 className="text-sm font-medium text-ink/80 mb-3">
          Date of Birth <span className="text-accent-500">*</span>
        </h4>
        <div className="grid grid-cols-2 gap-3">
          <select
            value={birthMonth}
            onChange={(e) => setBirthMonth(e.target.value)}
            className="w-full px-3 py-2.5 border border-mist rounded-xl text-sm text-ink bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
          >
            <option value="">Select Month</option>
            <option value="01">January</option>
            <option value="02">February</option>
            <option value="03">March</option>
            <option value="04">April</option>
            <option value="05">May</option>
            <option value="06">June</option>
            <option value="07">July</option>
            <option value="08">August</option>
            <option value="09">September</option>
            <option value="10">October</option>
            <option value="11">November</option>
            <option value="12">December</option>
          </select>
          <input
            type="number"
            value={birthDay}
            onChange={(e) => setBirthDay(e.target.value)}
            placeholder="Day (1-31)"
            min="1"
            max="31"
            className="w-full px-3 py-2.5 border border-mist rounded-xl text-sm text-ink bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
          />
        </div>
        {errors.dateOfBirth && (
          <p className="text-accent-500 text-sm mt-1">{errors.dateOfBirth.message}</p>
        )}
      </div>

      {/* Gender */}
      <div className="bg-mist/40 rounded-xl p-4">
        <h4 className="text-sm font-medium text-ink/80 mb-3">
          Gender <span className="text-accent-500">*</span>
        </h4>
        <div className="flex gap-3">
          {[
            { value: 'male', label: 'Male' },
            { value: 'female', label: 'Female' },
          ].map((option) => (
            <label
              key={option.value}
              className={cn(
                'flex-1 flex items-center justify-center gap-2 p-3 rounded-xl border-2 cursor-pointer transition-all',
                watch('gender') === option.value
                  ? 'border-primary-500 bg-primary-50 text-primary-700 font-medium'
                  : 'border-mist hover:border-primary-300 text-ink/60'
              )}
            >
              <input
                type="radio"
                value={option.value}
                {...register('gender')}
                className="sr-only"
              />
              <span className="text-sm">{option.label}</span>
            </label>
          ))}
        </div>
        {errors.gender && (
          <p className="text-accent-500 text-sm mt-1">{errors.gender.message}</p>
        )}
      </div>

      {/* Occupation */}
      <div className="bg-mist/40 rounded-xl p-4">
        <h4 className="text-sm font-medium text-ink/80 mb-3">
          Occupation <span className="text-accent-500">*</span>
        </h4>
        <select
          {...register('occupation')}
          className="w-full px-3 py-2.5 border border-mist rounded-xl text-sm text-ink bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
        >
          <option value="">Select your occupation</option>
          <option value="Student">Student</option>
          <option value="Employed">Employed</option>
          <option value="Self-Employed">Self-Employed</option>
          <option value="Business Owner">Business Owner</option>
          <option value="Civil Servant">Civil Servant</option>
          <option value="Artisan">Artisan</option>
          <option value="Unemployed">Unemployed</option>
          <option value="Retired">Retired</option>
          <option value="Other">Other</option>
        </select>
        {errors.occupation && (
          <p className="text-accent-500 text-sm mt-1">{errors.occupation.message}</p>
        )}

        {watch('occupation') === 'Student' && (
          <div className="mt-3">
            <Input
              {...register('schoolName')}
              placeholder="Name of school/university *"
              className="transition-all focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
            />
            {errors.schoolName && (
              <p className="text-accent-500 text-sm mt-1">{errors.schoolName.message}</p>
            )}
          </div>
        )}
      </div>

      {/* How did you hear about us */}
      <div className="bg-mist/40 rounded-xl p-4">
        <h4 className="text-sm font-medium text-ink/80 mb-3">How did you hear about us?</h4>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {[
            { value: 'friend', label: 'Friend' },
            { value: 'family', label: 'Family' },
            { value: 'online', label: 'Online' },
            { value: 'walkby', label: 'Walking by' },
            { value: 'outreach', label: 'Outreach' },
            { value: 'advertisement', label: 'Ad' },
            { value: 'event', label: 'Event' },
            { value: 'other', label: 'Other' }
          ].map((option) => (
            <label
              key={option.value}
              className="flex items-center gap-2 p-2.5 rounded-xl border border-mist hover:border-primary-300 hover:bg-primary-50 cursor-pointer transition-all"
            >
              <input
                type="radio"
                {...register('howDidYouHear')}
                value={option.value}
                className="text-primary-500 focus:ring-primary-500"
              />
              <span className="text-sm font-medium text-ink/70">{option.label}</span>
            </label>
          ))}
        </div>

        <div className="mt-3">
          <Input
            {...register('invitedBy')}
            placeholder="Who invited you? (Name of person who invited you) *"
            className="transition-all focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
          />
          {errors.invitedBy && (
            <p className="text-accent-500 text-sm mt-1">{errors.invitedBy.message}</p>
          )}
        </div>
      </div>

      {/* Interested in joining */}
      <div className="bg-mist/40 rounded-xl p-4">
        <div className="flex items-center gap-3 mb-3">
          <h4 className="text-sm font-medium text-ink/80">Would you like to join our church?</h4>
          <span className="text-xs bg-mist px-2 py-0.5 rounded-full text-ink/50">optional</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            { value: 'yes', label: 'Yes', desc: "I'd love to join!" },
            { value: 'maybe', label: 'Maybe', desc: "I'm considering it" },
            { value: 'no', label: 'No', desc: 'Thanks, but not at this time' }
          ].map((option) => (
            <label
              key={option.value}
              className={cn(
                'flex flex-col gap-2 p-3 rounded-xl border cursor-pointer transition-all',
                watch('interestedInJoining') === option.value
                  ? 'border-primary-500 bg-primary-50'
                  : 'border-mist hover:border-primary-300'
              )}
            >
              <input
                type="radio"
                {...register('interestedInJoining')}
                value={option.value}
                className="w-4 h-4 text-primary-500 focus:ring-primary-500"
              />
              <div className="flex-1">
                <span className="font-medium text-ink text-sm">{option.label}</span>
                <p className="text-xs text-ink/50">{option.desc}</p>
              </div>
            </label>
          ))}
        </div>
      </div>

      {/* Service experience */}
      <div className="bg-mist/40 rounded-xl p-4">
        <h4 className="text-sm font-medium text-ink/80 mb-3">
          What did you enjoy about today's service? <span className="text-accent-500">*</span>
        </h4>
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[
              { value: 'The Message', label: 'The Message', desc: 'Inspiring word from God' },
              { value: 'Fellowship/Warmth', label: 'Fellowship/Warmth', desc: 'Great community feel' },
              { value: 'The Music/Worship', label: 'The Music/Worship', desc: 'Amazing worship experience' },
              { value: 'Others', label: 'Others', desc: 'Something else special' }
            ].map((option) => {
              const currentValues = watch('serviceExperience') || []
              const isChecked = currentValues.includes(option.value)

              return (
                <label
                  key={option.value}
                  className={cn(
                    'flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all',
                    isChecked
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-mist hover:border-primary-300'
                  )}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={(e) => {
                      const currentValues = watch('serviceExperience') || []
                      if (e.target.checked) {
                        setValue('serviceExperience', [...currentValues, option.value])
                      } else {
                        setValue('serviceExperience', currentValues.filter(v => v !== option.value))
                      }
                    }}
                    className="rounded border-mist text-primary-500 focus:ring-primary-500 w-5 h-5"
                  />
                  <div>
                    <span className="font-medium text-ink text-sm">{option.label}</span>
                    <p className="text-xs text-ink/50">{option.desc}</p>
                  </div>
                </label>
              )
            })}
          </div>
          {errors.serviceExperience && (
            <p className="text-accent-500 text-sm mt-1">{errors.serviceExperience.message}</p>
          )}

          {(watch('serviceExperience') || []).includes('Others') && (
            <div className="mt-3">
              <Input
                {...register('serviceExperienceOther')}
                placeholder="Please tell us what else made your experience special..."
                className="transition-all focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
              />
            </div>
          )}
        </div>
      </div>

      {/* Profile Photo */}
      <div className="bg-mist/40 rounded-xl p-4">
        <div className="flex items-center gap-3 mb-4">
          <h4 className="text-sm font-medium text-ink/80">Profile Photo</h4>
          <span className="text-xs bg-mist px-2 py-0.5 rounded-full text-ink/50">optional</span>
        </div>
        <ImageUpload
          value={watch('profilePhotoUrl')}
          onChange={(url) => setValue('profilePhotoUrl', url)}
          placeholder="Upload your photo"
          maxSizeMB={5}
          folder="powerpoint/first-timers"
          className="max-w-[200px] mx-auto"
        />
        <p className="text-xs text-ink/50 mt-3 text-center">
          Share a photo so we can recognize you when you visit!
        </p>
      </div>

      {/* Comments */}
      <div className="bg-mist/40 rounded-xl p-4">
        <div className="flex items-center gap-3 mb-3">
          <h4 className="text-sm font-medium text-ink/80">Any comments or additional information?</h4>
          <span className="text-xs bg-mist px-2 py-0.5 rounded-full text-ink/50">optional</span>
        </div>
        <textarea
          {...register('comments')}
          placeholder="Feel free to share anything else you'd like us to know..."
          className="w-full p-3 border border-mist rounded-xl text-sm text-ink transition-all focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 resize-none"
          rows={3}
        />
      </div>
    </div>
  )

  return (
    <div className="max-w-4xl mx-auto">
      <form onSubmit={handleSubmit(handleFormSubmit, (_errors) => {
      })} className="space-y-6">
        <Card className="p-6 md:p-8 shadow-sm border border-mist bg-white rounded-2xl">
          {renderProgressIndicator()}
          {renderAllFields()}
        </Card>

        {/* Submit Button */}
        <Card className="p-4 bg-mist/60 border border-mist rounded-2xl">
          <div className="flex flex-col items-center gap-4">
            <div className="w-full max-w-md">
              <Button
                type="submit"
                loading={isSubmitting}
                disabled={progress < 25}
                className="w-full flex items-center justify-center gap-2 bg-primary-500 hover:bg-primary-600 shadow-sm hover:shadow transition-all h-12 text-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  'Submitting...'
                ) : progress >= 100 ? (
                  <>
                    <Check className="w-5 h-5" />
                    Complete Registration
                  </>
                ) : (
                  <>
                    <Check className="w-5 h-5" />
                    Submit Registration
                  </>
                )}
              </Button>
            </div>

            <div className="flex items-center justify-center gap-6 text-xs text-ink/60">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-primary-400 rounded-full"></div>
                <span>Secure & Confidential</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-3 h-3" />
                <span>Takes 2-3 minutes</span>
              </div>
              {progress >= 25 && (
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-primary-400 rounded-full"></div>
                  <span>Ready to submit</span>
                </div>
              )}
            </div>
          </div>
        </Card>
      </form>
    </div>
  )
}
