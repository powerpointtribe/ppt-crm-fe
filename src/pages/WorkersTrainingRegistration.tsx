import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CalendarDays, Check, Clock, GraduationCap, Loader2, MapPin } from 'lucide-react'
import { naira } from '@/components/ui/Kit'
import { trainingService, type OpenCohort } from '@/services/workers-training'

const day = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const input =
  'w-full h-11 px-3.5 bg-white border border-ink/15 rounded-xl text-sm text-ink placeholder:text-ink/35 focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 outline-none'
const label = 'block text-xs font-medium text-ink/70 mb-1.5'

const placesLeft = (c: OpenCohort) => (c.maxParticipants > 0 ? Math.max(c.maxParticipants - c.currentParticipants, 0) : null)

/** The public sign-up page for workers training. No sign-in. */
export default function WorkersTrainingRegistration() {
  const [params] = useSearchParams()
  const campus = params.get('campus') || undefined
  const [cohorts, setCohorts] = useState<OpenCohort[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [picked, setPicked] = useState('')
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', phone: '', emergencyContact: '', emergencyPhone: '', medicalNotes: '' })
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState<OpenCohort | null>(null)

  useEffect(() => {
    trainingService
      .openCohorts(campus)
      .then((list) => {
        setCohorts(list)
        const free = list.filter((c) => !c.full)
        if (free.length === 1) setPicked(free[0]._id)
      })
      .catch(() => setFailed(true))
  }, [campus])

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  const cohort = cohorts?.find((c) => c._id === picked)
  const problem = !cohort
    ? 'Choose a training'
    : !form.firstName.trim() || !form.lastName.trim()
      ? 'Enter your first and last name'
      : !/^\S+@\S+\.\S+$/.test(form.email.trim())
        ? 'Enter a valid email address'
        : form.phone.trim().length < 7
          ? 'Enter your phone number'
          : ''

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (problem || sending || !cohort) return setError(problem)
    setSending(true)
    setError('')
    try {
      const r = await trainingService.signUp(cohort._id, {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        emergencyContact: form.emergencyContact.trim(),
        emergencyPhone: form.emergencyPhone.trim(),
        medicalNotes: form.medicalNotes.trim(),
      })
      if (r.failed?.length) {
        setError(r.failed[0].error === 'Already enrolled in this cohort' ? 'This email is already signed up for this training.' : 'We could not save your sign-up. Please try again.')
      } else {
        setDone(cohort)
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message
      setError(
        err?.response?.status === 429
          ? 'Too many tries. Please wait a minute and try again.'
          : (Array.isArray(msg) ? msg[0] : msg) || 'We could not save your sign-up. Please try again.',
      )
    } finally {
      setSending(false)
    }
  }

  const again = () => {
    setDone(null)
    setForm({ firstName: '', lastName: '', email: '', phone: '', emergencyContact: '', emergencyPhone: '', medicalNotes: '' })
  }

  return (
    <div className="min-h-screen bg-mist/40">
      <div className="max-w-xl mx-auto px-4 py-8 sm:py-12">
        <img src="/brand/logo-ink.svg" alt="PowerPoint Tribe" className="h-7 mb-8" />

        {done ? (
          <div className="bg-white rounded-2xl border border-mist p-6 sm:p-8 text-center">
            <div className="w-14 h-14 bg-primary-500 rounded-full flex items-center justify-center mx-auto mb-5">
              <Check className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-xl font-bold text-ink">You are signed up</h1>
            <p className="mt-2 text-sm text-ink/60">
              {form.firstName.trim()}, your place on <span className="font-semibold text-ink">{done.name}</span> is saved. It starts on{' '}
              {day(done.startDate)}
              {done.venue ? ` at ${done.venue}` : ''}. We will be in touch before then.
            </p>
            <button type="button" onClick={again} className="mt-6 h-10 px-4 rounded-xl border border-ink/15 text-sm font-medium text-ink hover:border-primary-500 hover:text-primary-500 transition">
              Sign up someone else
            </button>
          </div>
        ) : (
          <>
            <h1 className="text-2xl font-bold text-ink">Workers Training</h1>
            <p className="mt-1.5 text-sm text-ink/60">Get equipped to serve in a unit. Choose a training and tell us who you are.</p>

            {failed ? (
              <p className="mt-8 bg-white rounded-2xl border border-mist p-6 text-sm text-ink/70">
                We could not load the trainings right now. Please refresh the page in a moment.
              </p>
            ) : cohorts === null ? (
              <div className="mt-10 flex justify-center text-primary-500">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            ) : cohorts.length === 0 ? (
              <div className="mt-8 bg-white rounded-2xl border border-mist p-8 text-center">
                <GraduationCap className="w-8 h-8 text-primary-500 mx-auto mb-3" />
                <p className="text-sm font-semibold text-ink">No training is open for sign-up right now</p>
                <p className="mt-1 text-sm text-ink/60">Please check back soon, or ask at the information desk on Sunday.</p>
              </div>
            ) : (
              <form onSubmit={submit} className="mt-6 space-y-6" noValidate>
                <fieldset className="space-y-2.5">
                  <legend className={label}>Training</legend>
                  {cohorts.map((c) => {
                    const left = placesLeft(c)
                    const on = picked === c._id
                    return (
                      <label
                        key={c._id}
                        className={`block rounded-2xl border bg-white p-4 transition ${
                          c.full ? 'opacity-60 cursor-not-allowed border-mist' : on ? 'cursor-pointer border-primary-500 ring-2 ring-primary-500/20' : 'cursor-pointer border-mist hover:border-primary-500/50'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <input
                            type="radio"
                            name="cohort"
                            value={c._id}
                            checked={on}
                            disabled={c.full}
                            onChange={() => setPicked(c._id)}
                            className="mt-1 accent-[#13A89E]"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                              <p className="text-sm font-semibold text-ink">{c.name}</p>
                              <p className="text-xs font-semibold text-primary-500">{c.cost ? naira(c.cost) : 'Free'}</p>
                            </div>
                            {c.description && <p className="mt-1 text-xs text-ink/60 whitespace-pre-line">{c.description}</p>}
                            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink/70">
                              <span className="inline-flex items-center gap-1"><CalendarDays className="w-3.5 h-3.5 text-primary-500" />{day(c.startDate)} – {day(c.endDate)}</span>
                              {(c.meetingDays || c.meetingTime) && (
                                <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-primary-500" />{[c.meetingDays, c.meetingTime].filter(Boolean).join(', ')}</span>
                              )}
                              {(c.venue || c.campus) && (
                                <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-primary-500" />{c.venue || c.campus?.name}</span>
                              )}
                            </div>
                            <p className={`mt-2 text-[11px] font-medium ${c.full ? 'text-red-600' : 'text-ink/50'}`}>
                              {c.full
                                ? 'Full'
                                : [left !== null ? `${left} ${left === 1 ? 'place' : 'places'} left` : '', c.registrationEndDate ? `Sign-up closes ${day(c.registrationEndDate)}` : '']
                                    .filter(Boolean)
                                    .join(' · ')}
                            </p>
                          </div>
                        </div>
                      </label>
                    )
                  })}
                </fieldset>

                <div className="bg-white rounded-2xl border border-mist p-4 sm:p-5 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="su-first" className={label}>First name</label>
                      <input id="su-first" autoComplete="given-name" value={form.firstName} onChange={set('firstName')} maxLength={100} className={input} />
                    </div>
                    <div>
                      <label htmlFor="su-last" className={label}>Last name</label>
                      <input id="su-last" autoComplete="family-name" value={form.lastName} onChange={set('lastName')} maxLength={100} className={input} />
                    </div>
                    <div>
                      <label htmlFor="su-email" className={label}>Email</label>
                      <input id="su-email" type="email" autoComplete="email" value={form.email} onChange={set('email')} maxLength={254} className={input} />
                    </div>
                    <div>
                      <label htmlFor="su-phone" className={label}>Phone</label>
                      <input id="su-phone" type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} maxLength={20} placeholder="0803 000 0000" className={input} />
                    </div>
                    <div>
                      <label htmlFor="su-ec" className={label}>Emergency contact <span className="font-normal text-ink/40">(optional)</span></label>
                      <input id="su-ec" value={form.emergencyContact} onChange={set('emergencyContact')} maxLength={100} placeholder="Name" className={input} />
                    </div>
                    <div>
                      <label htmlFor="su-ep" className={label}>Their phone <span className="font-normal text-ink/40">(optional)</span></label>
                      <input id="su-ep" type="tel" value={form.emergencyPhone} onChange={set('emergencyPhone')} maxLength={20} className={input} />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="su-med" className={label}>Anything we should know, e.g. a health need <span className="font-normal text-ink/40">(optional)</span></label>
                    <textarea id="su-med" rows={2} value={form.medicalNotes} onChange={set('medicalNotes')} maxLength={1000} className={`${input} h-auto py-2.5`} />
                  </div>
                </div>

                {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
                <button
                  type="submit"
                  disabled={sending}
                  className="w-full h-12 rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-sm font-semibold transition disabled:opacity-50 inline-flex items-center justify-center gap-2"
                >
                  {sending && <Loader2 className="w-4 h-4 animate-spin" />}
                  Sign up
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  )
}
