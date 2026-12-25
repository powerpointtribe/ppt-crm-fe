import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { apiService } from '@/services/api'
import { showToast } from '@/utils/toast'
import {
  Search, User, Phone, Mail, MapPin, Briefcase, Calendar, Home,
  CheckCircle2, Loader2, Building2, GraduationCap, Palette, Pencil,
  Tag, Globe, AtSign, ChevronRight, ChevronLeft,
} from 'lucide-react'

const AVAILABLE_TAGS = [
  'Entrepreneur', 'Creative', 'Tech', 'Fashion', 'Music',
  'Media', 'Food & Catering', 'Real Estate', 'Health & Fitness',
  'Education', 'Finance', 'Agriculture', 'Entertainment',
  'Photography', 'Art & Design', 'Beauty & Skincare', 'Logistics',
  'Legal', 'Medical', 'Engineering', 'Ministry', 'Sports',
  'Writing & Content', 'Marketing', 'Construction',
]

interface MemberResult {
  _id: string
  firstName: string
  lastName: string
  email?: string
  phone?: string
  district?: { _id: string; name: string } | null
}

interface MemberProfile {
  _id: string
  firstName: string
  lastName: string
  email?: string
  phone?: string
  dateOfBirth?: string
  district?: { _id: string; name: string } | null
  occupation?: string
  profession?: string
  employer?: string
  businessName?: string
  businessType?: string
  school?: string
  graduated?: boolean
  isBusinessPerson?: boolean
  isCreative?: boolean
  tags?: string[]
  businessSocials?: {
    instagram?: string
    facebook?: string
    twitter?: string
    website?: string
    email?: string
  }
  address?: {
    street?: string
    city?: string
    state?: string
    country?: string
    lga?: string
    landmark?: string
  }
}

const STEPS = [
  { key: 'contact', label: 'Contact', icon: User },
  { key: 'address', label: 'Address', icon: Home },
  { key: 'education', label: 'Education & Work', icon: Briefcase },
  { key: 'business', label: 'Business', icon: Building2 },
  { key: 'directory', label: 'You', icon: Palette },
] as const

export default function UpdateProfile() {
  const [phase, setPhase] = useState<'search' | 'form' | 'success'>('search')
  const [formStep, setFormStep] = useState(0)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<MemberResult[]>([])
  const [searching, setSearching] = useState(false)
  const [selectedMember, setSelectedMember] = useState<MemberProfile | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [showDropdown, setShowDropdown] = useState(false)
  const searchRef = useRef<HTMLDivElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout>>()

  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [occupation, setOccupation] = useState('')
  const [profession, setProfession] = useState('')
  const [employer, setEmployer] = useState('')
  const [businessName, setBusinessName] = useState('')
  const [businessType, setBusinessType] = useState('')
  const [school, setSchool] = useState('')
  const [graduated, setGraduated] = useState<boolean | null>(null)
  const [isBusinessPerson, setIsBusinessPerson] = useState<boolean | null>(null)
  const [isCreative, setIsCreative] = useState<boolean | null>(null)
  const [tags, setTags] = useState<string[]>([])
  const [otherTagOpen, setOtherTagOpen] = useState(false)
  const [otherTagText, setOtherTagText] = useState('')
  const [bizInstagram, setBizInstagram] = useState('')
  const [bizFacebook, setBizFacebook] = useState('')
  const [bizTwitter, setBizTwitter] = useState('')
  const [bizWebsite, setBizWebsite] = useState('')
  const [bizEmail, setBizEmail] = useState('')
  const [addrStreet, setAddrStreet] = useState('')
  const [addrLandmark, setAddrLandmark] = useState('')
  const [addrCity, setAddrCity] = useState('')
  const [addrLga, setAddrLga] = useState('')
  const [addrState, setAddrState] = useState('')
  const [addrCountry, setAddrCountry] = useState('')

  const [originalValues, setOriginalValues] = useState<Record<string, string>>({})

  const showBusinessSocials = isBusinessPerson === true || !!businessName.trim()

  useEffect(() => {
    if (query.length < 4) {
      setResults([])
      setShowDropdown(false)
      return
    }
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(async () => {
      setSearching(true)
      try {
        const res = await apiService.get<{ data: MemberResult[] }>(
          `/members/profile-submissions/public-search?q=${encodeURIComponent(query)}`,
        )
        setResults(res.data || [])
        setShowDropdown(true)
      } catch {
        setResults([])
      } finally {
        setSearching(false)
      }
    }, 300)
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [query])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowDropdown(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const selectMember = async (member: MemberResult) => {
    setShowDropdown(false)
    setSearching(true)
    try {
      const res = await apiService.get<{ data: MemberProfile }>(
        `/members/profile-submissions/public-profile/${member._id}`,
      )
      const profile = res.data
      setSelectedMember(profile)

      const dob = profile.dateOfBirth ? profile.dateOfBirth.slice(0, 10) : ''
      setEmail(profile.email || '')
      setPhone(profile.phone || '')
      setDateOfBirth(dob)
      setOccupation(profile.occupation || '')
      setProfession(profile.profession || '')
      setEmployer(profile.employer || '')
      setBusinessName(profile.businessName || '')
      setBusinessType(profile.businessType || '')
      setSchool(profile.school || '')
      setGraduated(profile.graduated ?? null)
      setIsBusinessPerson(profile.isBusinessPerson ?? null)
      setIsCreative(profile.isCreative ?? null)
      const loadedTags = profile.tags || []
      const customTags = loadedTags.filter((t: string) => !AVAILABLE_TAGS.includes(t))
      setTags(loadedTags)
      if (customTags.length) {
        setOtherTagOpen(true)
        setOtherTagText(customTags.join(', '))
      }
      setBizInstagram(profile.businessSocials?.instagram || '')
      setBizFacebook(profile.businessSocials?.facebook || '')
      setBizTwitter(profile.businessSocials?.twitter || '')
      setBizWebsite(profile.businessSocials?.website || '')
      setBizEmail(profile.businessSocials?.email || '')
      setAddrStreet(profile.address?.street || '')
      setAddrLandmark(profile.address?.landmark || '')
      setAddrCity(profile.address?.city || '')
      setAddrLga(profile.address?.lga || '')
      setAddrState(profile.address?.state || '')
      setAddrCountry(profile.address?.country || '')

      setOriginalValues({
        email: profile.email || '',
        phone: profile.phone || '',
        dateOfBirth: dob,
        occupation: profile.occupation || '',
        profession: profile.profession || '',
        employer: profile.employer || '',
        businessName: profile.businessName || '',
        businessType: profile.businessType || '',
        school: profile.school || '',
        addrStreet: profile.address?.street || '',
        addrCity: profile.address?.city || '',
        addrState: profile.address?.state || '',
      })

      setFormStep(0)
      setPhase('form')
    } catch {
      showToast.error('Could not load member profile')
    } finally {
      setSearching(false)
    }
  }

  const toggleTag = (tag: string) => {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    )
  }

  const handleSubmit = async () => {
    if (!selectedMember) return
    if (otherTagOpen && !otherTagText.trim()) {
      showToast.error('Please type in your "Other" tag or deselect it')
      return
    }
    setSubmitting(true)
    try {
      const knownTags = tags.filter((t) => AVAILABLE_TAGS.includes(t))
      const customTags = otherTagOpen && otherTagText.trim()
        ? otherTagText.split(',').map((t) => t.trim()).filter(Boolean)
        : []
      const allTags = [...knownTags, ...customTags]

      const payload: Record<string, unknown> = {
        firstName: selectedMember.firstName,
        lastName: selectedMember.lastName,
        memberId: selectedMember._id,
      }
      if (email) payload.email = email.trim()
      if (phone) payload.phone = phone.trim()
      if (dateOfBirth) payload.dateOfBirth = dateOfBirth
      if (occupation) payload.occupation = occupation.trim()
      if (profession) payload.profession = profession.trim()
      if (employer) payload.employer = employer.trim()
      if (businessName) payload.businessName = businessName.trim()
      if (businessType) payload.businessType = businessType.trim()
      if (school) payload.school = school.trim()
      if (graduated !== null) payload.graduated = graduated
      if (isBusinessPerson !== null) payload.isBusinessPerson = isBusinessPerson
      if (isCreative !== null) payload.isCreative = isCreative
      if (allTags.length) payload.tags = allTags

      const address: Record<string, string> = {}
      if (addrStreet.trim()) address.street = addrStreet.trim()
      if (addrLandmark.trim()) address.landmark = addrLandmark.trim()
      if (addrCity.trim()) address.city = addrCity.trim()
      if (addrLga.trim()) address.lga = addrLga.trim()
      if (addrState.trim()) address.state = addrState.trim()
      if (addrCountry.trim()) address.country = addrCountry.trim()
      if (Object.keys(address).length) payload.address = address

      const socials: Record<string, string> = {}
      if (bizInstagram.trim()) socials.instagram = bizInstagram.trim()
      if (bizFacebook.trim()) socials.facebook = bizFacebook.trim()
      if (bizTwitter.trim()) socials.twitter = bizTwitter.trim()
      if (bizWebsite.trim()) socials.website = bizWebsite.trim()
      if (bizEmail.trim()) socials.email = bizEmail.trim()
      if (Object.keys(socials).length) payload.businessSocials = socials

      await apiService.post('/members/profile-submissions', payload)
      setPhase('success')
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Failed to submit profile update'
      showToast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const reset = () => {
    setPhase('search')
    setQuery('')
    setResults([])
    setSelectedMember(null)
    setOriginalValues({})
    setFormStep(0)
  }

  const isLastStep = formStep === STEPS.length - 1

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20 flex items-start justify-center p-4 pt-6 md:pt-10">
      <div className="w-full max-w-xl">
        {/* Header */}
        <div className="text-center mb-6">
          <img src="/ppt-logo.png" alt="PowerPoint Tribe" className="h-14 mx-auto mb-2" />
          <p className="text-sm text-teal-700 font-medium mb-1">Member Profile Update</p>
          <p className="text-gray-400 text-xs">
            {phase === 'search'
              ? 'Search for your name to get started'
              : phase === 'form'
                ? `Step ${formStep + 1} of ${STEPS.length} — ${STEPS[formStep].label}`
                : 'All done!'}
          </p>
        </div>

        <AnimatePresence mode="wait">
          {/* ── SEARCH ── */}
          {phase === 'search' && (
            <motion.div
              key="search"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Search by your first name or last name
                </label>
                <div className="relative" ref={searchRef}>
                  <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Start typing your name..."
                    className="w-full pl-11 pr-11 py-3.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
                    autoFocus
                  />
                  {searching && (
                    <Loader2 size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-indigo-500 animate-spin" />
                  )}

                  {showDropdown && results.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1.5 bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden z-10 max-h-72 overflow-y-auto">
                      {results.map((m) => (
                        <button
                          key={m._id}
                          type="button"
                          onClick={() => selectMember(m)}
                          className="w-full text-left px-5 py-3.5 hover:bg-indigo-50 transition border-b border-gray-50 last:border-0 group"
                        >
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-gray-900">
                              {m.firstName} {m.lastName}
                            </p>
                            <ChevronRight size={14} className="text-gray-300 group-hover:text-indigo-500 transition" />
                          </div>
                          <div className="flex items-center gap-3 mt-0.5">
                            {m.email && (
                              <span className="text-xs text-gray-400 flex items-center gap-1">
                                <Mail size={10} /> {m.email}
                              </span>
                            )}
                            {m.district && typeof m.district === 'object' && (
                              <span className="text-xs text-gray-400 flex items-center gap-1">
                                <MapPin size={10} /> {m.district.name}
                              </span>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {showDropdown && query.length >= 4 && results.length === 0 && !searching && (
                    <div className="absolute top-full left-0 right-0 mt-1.5 bg-white border border-gray-200 rounded-xl shadow-lg p-5 z-10 text-center">
                      <p className="text-sm text-gray-500">No members found matching &ldquo;{query}&rdquo;</p>
                      <p className="text-xs text-gray-400 mt-1">Try a different spelling or contact admin</p>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* ── FORM ── */}
          {phase === 'form' && selectedMember && (
            <motion.div
              key="form"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                {/* Member banner */}
                <div className="bg-indigo-50/60 border-b border-indigo-100 px-6 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-indigo-600 text-white flex items-center justify-center text-sm font-bold">
                      {selectedMember.firstName[0]}{selectedMember.lastName[0]}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900">
                        {selectedMember.firstName} {selectedMember.lastName}
                      </p>
                      {selectedMember.district && typeof selectedMember.district === 'object' && (
                        <p className="text-xs text-indigo-600/70 flex items-center gap-1">
                          <MapPin size={10} /> {selectedMember.district.name}
                        </p>
                      )}
                    </div>
                  </div>
                  <button type="button" onClick={reset} className="text-xs text-indigo-600 hover:text-indigo-700 font-medium">
                    Change
                  </button>
                </div>

                {/* Step indicators */}
                <div className="px-6 pt-5 pb-2">
                  <div className="flex items-center gap-1">
                    {STEPS.map((s, i) => (
                      <button
                        key={s.key}
                        type="button"
                        onClick={() => setFormStep(i)}
                        className="flex-1 group"
                      >
                        <div className={`h-1.5 rounded-full transition-all duration-300 ${
                          i <= formStep ? 'bg-indigo-600' : 'bg-gray-200'
                        }`} />
                        <p className={`text-[10px] mt-1.5 font-medium text-center transition ${
                          i === formStep ? 'text-indigo-600' : 'text-gray-400'
                        }`}>
                          {s.label}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Step content */}
                <div className="px-6 pb-2 pt-3" style={{ minHeight: 320 }}>
                  <AnimatePresence mode="wait">
                    {formStep === 0 && (
                      <StepWrapper key="contact">
                        <EditableField label="Email Address" value={email} onChange={setEmail} placeholder="your.email@example.com" type="email" icon={<Mail size={16} />} hasExisting={!!originalValues.email} />
                        <EditableField label="Phone Number" value={phone} onChange={setPhone} placeholder="08012345678" icon={<Phone size={16} />} hasExisting={!!originalValues.phone} />
                        <EditableDateField label="Date of Birth" value={dateOfBirth} onChange={setDateOfBirth} hasExisting={!!originalValues.dateOfBirth} />
                      </StepWrapper>
                    )}

                    {formStep === 1 && (
                      <StepWrapper key="address">
                        <EditableField label="Street Address" value={addrStreet} onChange={setAddrStreet} placeholder="e.g. 12 Adeniyi Close" icon={<MapPin size={16} />} hasExisting={!!originalValues.addrStreet} />
                        <EditableField label="Nearest Landmark" value={addrLandmark} onChange={setAddrLandmark} placeholder="e.g. Near Shoprite" hasExisting={!!addrLandmark} />
                        <EditableField label="City" value={addrCity} onChange={setAddrCity} placeholder="e.g. Ikeja" hasExisting={!!originalValues.addrCity} />
                        <EditableField label="LGA" value={addrLga} onChange={setAddrLga} placeholder="e.g. Ikeja" hasExisting={!!addrLga} />
                        <EditableField label="State" value={addrState} onChange={setAddrState} placeholder="e.g. Lagos" hasExisting={!!originalValues.addrState} />
                        <EditableField label="Country" value={addrCountry} onChange={setAddrCountry} placeholder="e.g. Nigeria" hasExisting={!!addrCountry} />
                      </StepWrapper>
                    )}

                    {formStep === 2 && (
                      <StepWrapper key="education">
                        <EditableField label="School (if applicable)" value={school} onChange={setSchool} placeholder="e.g. University of Lagos" hasExisting={!!originalValues.school} />
                        <YesNoField label="Have you graduated?" value={graduated} onChange={setGraduated} />
                        <div className="border-t border-gray-100 pt-4 mt-1" />
                        <EditableField label="Profession" value={profession} onChange={setProfession} placeholder="e.g. Software Engineer" hasExisting={!!originalValues.profession} />
                        <EditableField label="Job Title" value={occupation} onChange={setOccupation} placeholder="e.g. Senior Developer" hasExisting={!!originalValues.occupation} />
                        <EditableField label="Place of Work" value={employer} onChange={setEmployer} placeholder="Where do you work?" icon={<Building2 size={16} />} hasExisting={!!originalValues.employer} />
                      </StepWrapper>
                    )}

                    {formStep === 3 && (
                      <StepWrapper key="business">
                        <EditableField label="Business Name" value={businessName} onChange={setBusinessName} placeholder="Your business name" hasExisting={!!originalValues.businessName} />
                        <EditableField label="Type of Business" value={businessType} onChange={setBusinessType} placeholder="e.g. Fashion, Tech" hasExisting={!!originalValues.businessType} />

                        {showBusinessSocials && (
                          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-2 space-y-4">
                            <p className="text-xs font-medium text-gray-500 flex items-center gap-1.5 pt-2 border-t border-gray-100">
                              <AtSign size={12} /> Business Socials
                            </p>
                            <EditableField label="Instagram" value={bizInstagram} onChange={setBizInstagram} placeholder="@yourbusiness" icon={<AtSign size={16} />} hasExisting={!!bizInstagram} />
                            <EditableField label="Facebook" value={bizFacebook} onChange={setBizFacebook} placeholder="Page name or URL" hasExisting={!!bizFacebook} />
                            <EditableField label="Twitter / X" value={bizTwitter} onChange={setBizTwitter} placeholder="@yourbusiness" hasExisting={!!bizTwitter} />
                            <EditableField label="Website" value={bizWebsite} onChange={setBizWebsite} placeholder="https://..." icon={<Globe size={16} />} hasExisting={!!bizWebsite} />
                            <EditableField label="Business Email" value={bizEmail} onChange={setBizEmail} placeholder="hello@yourbusiness.com" type="email" icon={<Mail size={16} />} hasExisting={!!bizEmail} />
                          </motion.div>
                        )}
                      </StepWrapper>
                    )}

                    {formStep === 4 && (
                      <StepWrapper key="directory">
                        <YesNoField label="Are you a business person?" value={isBusinessPerson} onChange={setIsBusinessPerson} />
                        <YesNoField label="Are you a creative?" value={isCreative} onChange={setIsCreative} />
                        <div className="pt-2">
                          <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 mb-3">
                            <Tag size={14} /> What describes you?
                          </label>
                          <p className="text-xs text-gray-400 mb-3">Tap all that apply</p>
                          <div className="flex flex-wrap gap-2">
                            {AVAILABLE_TAGS.map((tag) => {
                              const selected = tags.includes(tag)
                              return (
                                <button
                                  key={tag}
                                  type="button"
                                  onClick={() => toggleTag(tag)}
                                  className={`px-3.5 py-2 rounded-full text-xs font-medium border transition-all duration-200 ${
                                    selected
                                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-200 scale-105'
                                      : 'bg-white text-gray-600 border-gray-200 hover:border-indigo-300 hover:text-indigo-600'
                                  }`}
                                >
                                  {selected && <span className="mr-1">&#10003;</span>}
                                  {tag}
                                </button>
                              )
                            })}
                            <button
                              type="button"
                              onClick={() => { setOtherTagOpen(!otherTagOpen); if (otherTagOpen) setOtherTagText('') }}
                              className={`px-3.5 py-2 rounded-full text-xs font-medium border transition-all duration-200 ${
                                otherTagOpen
                                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-200 scale-105'
                                  : 'bg-white text-gray-600 border-gray-200 hover:border-indigo-300 hover:text-indigo-600'
                              }`}
                            >
                              {otherTagOpen && <span className="mr-1">&#10003;</span>}
                              Other
                            </button>
                          </div>
                          {otherTagOpen && (
                            <div className="mt-3">
                              <input
                                type="text"
                                value={otherTagText}
                                onChange={(e) => setOtherTagText(e.target.value)}
                                placeholder="Type your tag (e.g. Consulting, HR)"
                                className={`w-full px-3 py-3 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition bg-white ${
                                  otherTagOpen && !otherTagText.trim() ? 'border-red-300' : 'border-indigo-200'
                                }`}
                              />
                              <p className="text-xs text-gray-400 mt-1">Separate multiple with commas</p>
                            </div>
                          )}
                          {(tags.length > 0 || otherTagOpen) && (
                            <p className="text-xs text-indigo-600 mt-3 font-medium">
                              {tags.filter((t) => AVAILABLE_TAGS.includes(t)).length + (otherTagOpen && otherTagText.trim() ? otherTagText.split(',').filter((t) => t.trim()).length : 0)} selected
                            </p>
                          )}
                        </div>
                      </StepWrapper>
                    )}
                  </AnimatePresence>
                </div>

                {/* Navigation */}
                <div className="flex items-center justify-between border-t border-gray-100 px-6 py-4 bg-gray-50/50">
                  <button
                    type="button"
                    onClick={() => formStep > 0 && setFormStep(formStep - 1)}
                    disabled={formStep === 0}
                    className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 disabled:opacity-30 disabled:cursor-not-allowed transition font-medium"
                  >
                    <ChevronLeft size={16} /> Back
                  </button>

                  {isLastStep ? (
                    <button
                      type="button"
                      onClick={handleSubmit}
                      disabled={submitting}
                      className="flex items-center gap-2 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white px-6 py-2.5 rounded-xl text-sm font-medium transition shadow-sm"
                    >
                      {submitting ? (
                        <><Loader2 size={16} className="animate-spin" /> Submitting...</>
                      ) : (
                        <><CheckCircle2 size={16} /> Submit</>
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setFormStep(formStep + 1)}
                      className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl text-sm font-medium transition shadow-sm"
                    >
                      Continue <ChevronRight size={16} />
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* ── SUCCESS ── */}
          {phase === 'success' && (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-10 text-center">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 200, delay: 0.1 }}
                  className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-green-100 text-green-600 mb-5"
                >
                  <CheckCircle2 size={40} />
                </motion.div>
                <h2 className="text-xl font-bold text-gray-900 mb-2">Profile Updated!</h2>
                <p className="text-gray-500 text-sm mb-6">
                  Thank you, <strong>{selectedMember?.firstName}</strong>. Your information has been received.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <p className="text-center text-xs text-gray-400 mt-6">
          PowerPoint Tribe &middot; The Baptizing Church
        </p>
      </div>
    </div>
  )
}

function StepWrapper({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 30 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -30 }}
      transition={{ duration: 0.2 }}
      className="space-y-4"
    >
      {children}
    </motion.div>
  )
}

function EditableField({
  label, value, onChange, type = 'text', placeholder = '', icon, hasExisting,
}: {
  label: string; value: string; onChange: (v: string) => void
  type?: string; placeholder?: string; icon?: React.ReactNode; hasExisting: boolean
}) {
  return (
    <div>
      <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 mb-1">
        {label}
        {hasExisting && <Pencil size={11} className="text-indigo-400" />}
      </label>
      <div className="relative">
        {icon && <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">{icon}</span>}
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full ${icon ? 'pl-10' : 'px-3.5'} pr-3.5 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition ${
            hasExisting ? 'border-indigo-200 bg-indigo-50/30' : 'border-gray-200'
          }`}
        />
      </div>
    </div>
  )
}

function EditableDateField({
  label, value, onChange, hasExisting,
}: {
  label: string; value: string; onChange: (v: string) => void; hasExisting: boolean
}) {
  const parseParts = (v: string) => {
    if (!v) return { day: '', month: '', year: '' }
    const parts = v.split('-')
    if (parts.length === 3) return { year: parts[0], month: String(parseInt(parts[1], 10)), day: String(parseInt(parts[2], 10)) }
    return { day: '', month: '', year: '' }
  }

  const [parts, setParts] = useState(() => parseParts(value))
  useEffect(() => { setParts(parseParts(value)) }, [value])

  const handleChange = (field: 'day' | 'month' | 'year', val: string) => {
    const next = { ...parts, [field]: val }
    setParts(next)
    if (next.day && next.month && next.year) onChange(`${next.year}-${next.month.padStart(2, '0')}-${next.day.padStart(2, '0')}`)
    else if (!next.day && !next.month && !next.year) onChange('')
  }

  const currentYear = new Date().getFullYear()
  const daysInMonth = parts.month && parts.year ? new Date(parseInt(parts.year), parseInt(parts.month), 0).getDate() : 31
  const cls = (extra = '') => `w-full px-3 py-3 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition bg-white appearance-none ${hasExisting ? 'border-indigo-200' : 'border-gray-200'} ${extra}`

  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

  return (
    <div>
      <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 mb-1.5">
        <Calendar size={14} className="text-gray-400" /> {label}
        {hasExisting && <Pencil size={11} className="text-indigo-400" />}
      </label>
      <div className="flex gap-2">
        <div className="w-[72px] shrink-0">
          <select value={parts.day} onChange={(e) => handleChange('day', e.target.value)} className={cls('text-center')}>
            <option value="">Day</option>
            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => <option key={d} value={String(d)}>{d}</option>)}
          </select>
        </div>
        <div className="flex-1">
          <select value={parts.month} onChange={(e) => handleChange('month', e.target.value)} className={cls()}>
            <option value="">Month</option>
            {MONTHS.map((m, i) => <option key={i + 1} value={String(i + 1)}>{m}</option>)}
          </select>
        </div>
        <div className="w-[88px] shrink-0">
          <select value={parts.year} onChange={(e) => handleChange('year', e.target.value)} className={cls('text-center')}>
            <option value="">Year</option>
            {Array.from({ length: currentYear - 1940 + 1 }, (_, i) => currentYear - i).map((y) => <option key={y} value={String(y)}>{y}</option>)}
          </select>
        </div>
      </div>
    </div>
  )
}

function YesNoField({ label, value, onChange }: { label: string; value: boolean | null; onChange: (v: boolean | null) => void }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-2">{label}</label>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => onChange(value === true ? null : true)}
          className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition ${
            value === true ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-600 border-gray-200 hover:border-indigo-300'
          }`}
        >Yes</button>
        <button
          type="button"
          onClick={() => onChange(value === false ? null : false)}
          className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition ${
            value === false ? 'bg-gray-700 text-white border-gray-700' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
          }`}
        >No</button>
      </div>
    </div>
  )
}
