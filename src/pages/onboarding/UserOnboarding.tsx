import { useState, useEffect, useRef, lazy, Suspense } from 'react'
import { supabase } from '../../supabase'
import { sendEmailOtp, verifyEmailOtp } from '../../services/emailAuthService'
import CodeSlots, { type CodeSlotsStatus } from '../../components/code-slots/CodeSlots'
import Dropdown from '../../components/dropdown/Dropdown'
import PRESET_COLLEGES from '../../../data/colleges/colleges.json'
import { majors as PRESET_MAJORS } from '../../../data/majors/majors'
import './UserOnboarding.css'

const ImageCropper = lazy(() => import('../../components/image-cropper/ImageCropper'))

interface UserOnboardingProps {
  onComplete?: (username: string) => void
}

type OnboardingStep =
  | 'avatar'
  | 'banner'
  | 'identity'
  | 'contact'
  | 'affiliation'
  | 'interests'
  | 'success'

const RESTRICTED_USERNAMES = new Set([
  'admin', 'administrator', 'root', 'isaac', 'official', 'support', 'help', 'contact',
  'info', 'moderator', 'mod', 'staff', 'team', 'security', 'system', 'api', 'dashboard',
  'login', 'register', 'onboarding', 'settings', 'auth', 'club', 'clubs', 'user', 'users',
  'explore', 'home', 'about', 'events', 'resources', 'gallery', 'null', 'undefined', 'anonymous',
  'test', 'isaacorg', 'isaac_official', 'superadmin', 'dev', 'developer', 'verified'
])

const INDIAN_STATES = [
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam',
  'Bihar', 'Chandigarh', 'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir',
  'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh',
  'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha',
  'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana',
  'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'
]

const GENDER_OPTIONS = ['Male', 'Female', 'Non-Binary', 'Prefer not to say']

const BANNER_PRESETS = [
  { id: 'deep-cosmos', name: 'Deep Cosmos', url: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?q=80&w=1600&auto=format&fit=crop' },
  { id: 'carina-nebula', name: 'Carina Nebula', url: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?q=80&w=1600&auto=format&fit=crop' },
  { id: 'dark-sky', name: 'Dark Sky Hanle', url: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=1600&auto=format&fit=crop' },
  { id: 'milky-way', name: 'Milky Way Core', url: 'https://images.unsplash.com/photo-1447433589675-4aaa569f3e05?q=80&w=1600&auto=format&fit=crop' }
]

const DEGREE_OPTIONS = [
  'B.Tech / B.E (Engineering)',
  'B.Sc (Sciences / Physics / Math)',
  'BS-MS Dual Degree',
  'M.Sc (Physics / Astrophysics)',
  'M.Tech / M.E',
  'Ph.D / Research Scholar',
  'High School / Junior College',
  'Other'
]

const YEAR_OPTIONS = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  '5th Year / Dual Degree',
  'Research Scholar / Postdoc'
]

const PASSING_YEARS = ['2023', '2024', '2025', '2026', '2027', '2028', '2029', '2030', '2031', '2032+']

const ASTRONOMICAL_INTERESTS = [
  { id: 'deep-sky', label: 'Deep Sky & Nebulae' },
  { id: 'planetary', label: 'Planetary & Lunar' },
  { id: 'astrophotography', label: 'Astrophotography' },
  { id: 'solar', label: 'Solar Astronomy' },
  { id: 'radio', label: 'Radio Astronomy' },
  { id: 'spectroscopy', label: 'Spectroscopy' },
  { id: 'comets', label: 'Comets & Asteroids' },
  { id: 'optics', label: 'Telescope Making & Optics' },
  { id: 'orbital', label: 'Orbital Mechanics & Satellites' },
  { id: 'outreach', label: 'Public Outreach & Star Parties' }
]

const EXPERIENCE_LEVELS = [
  {
    id: 'novice',
    title: 'Stargazer / Novice',
    desc: 'Observing night skies with naked eyes, binoculars, or mobile sky charts.'
  },
  {
    id: 'intermediate',
    title: 'Intermediate Observer',
    desc: 'Regularly viewing planetary targets, star clusters, and deep-sky objects.'
  },
  {
    id: 'advanced',
    title: 'Astrophotographer / Advanced',
    desc: 'Equatorial mounts, stacked long-exposures, narrowband filter imaging.'
  },
  {
    id: 'researcher',
    title: 'Scientific Researcher',
    desc: 'Photometry, spectroscopy, variable star analysis, astronomical research.'
  }
]

const GEAR_OPTIONS = [
  'Naked-Eye & Star Charts',
  'Astronomy Binoculars (10x50 / 7x50)',
  'Refractor Telescope',
  'Dobsonian / Reflector Telescope',
  'Schmidt-Cassegrain / Mak-Cass (SCT)',
  'DSLR / Mirrorless Camera',
  'Dedicated Cooled Astro-Camera',
  'Motorized Star Tracker / GoTo Mount',
  'Solar Filter / Solar Telescope',
  'Access to University / Club Observatory'
]

export default function UserOnboarding({ onComplete }: UserOnboardingProps) {
  const [hasStarted, setHasStarted] = useState(false)
  const [currentStep, setCurrentStep] = useState<OnboardingStep>('avatar')

  // User Identifiers
  const [uid, setUid] = useState<string>(() => {
    return localStorage.getItem('isaac_uid') || window.crypto.randomUUID()
  })

  // ── Step 1: Avatar ──
  const [avatar, setAvatar] = useState<string | null>(() => {
    const saved = localStorage.getItem('isaac_avatar')
    return saved && saved !== '/test/shrvan.png' ? saved : null
  })
  const [rawAvatarSrc, setRawAvatarSrc] = useState<string | null>(null)
  const [isDraggingAvatar, setIsDraggingAvatar] = useState(false)

  // ── Step 2: Banner ──
  const [banner, setBanner] = useState<string | null>(() => {
    return localStorage.getItem('isaac_banner') || BANNER_PRESETS[0].url
  })
  const [rawBannerSrc, setRawBannerSrc] = useState<string | null>(null)
  const [selectedBannerPreset, setSelectedBannerPreset] = useState<string>(BANNER_PRESETS[0].id)
  const [isDraggingBanner, setIsDraggingBanner] = useState(false)

  // ── Step 3: Identity ──
  const [username, setUsername] = useState('')
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle')
  const [usernameErrorMsg, setUsernameErrorMsg] = useState('')
  const [usernameSuggestions, setUsernameSuggestions] = useState<string[]>([])

  const [firstName, setFirstName] = useState(() => {
    const raw = localStorage.getItem('isaac_fullname') || ''
    const parts = raw.trim().split(/\s+/)
    return parts[0] || ''
  })
  const [middleName, setMiddleName] = useState('')
  const [lastName, setLastName] = useState(() => {
    const raw = localStorage.getItem('isaac_fullname') || ''
    const parts = raw.trim().split(/\s+/)
    return parts.length > 1 ? parts.slice(1).join(' ') : ''
  })
  const [dob, setDob] = useState('')
  const [gender, setGender] = useState('Prefer not to say')
  const [state, setState] = useState('Maharashtra')

  // ── Step 4: Contact & Verification ──
  const [email, setEmail] = useState(() => {
    return localStorage.getItem('isaac_email') || ''
  })
  const [emailVerified, setEmailVerified] = useState(() => {
    return localStorage.getItem('isaac_email_verified') === 'true'
  })
  const [otpSent, setOtpSent] = useState(false)
  const [otpCode, setOtpCode] = useState('')
  const [otpStatus, setOtpStatus] = useState<CodeSlotsStatus>('idle')
  const [otpCooldown, setOtpCooldown] = useState(0)
  const [isSendingOtp, setIsSendingOtp] = useState(false)
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false)
  const [otpNotice, setOtpNotice] = useState<string | null>(null)
  const [otpError, setOtpError] = useState<string | null>(null)

  // Submit Progress States (in-button progress bar)
  const [submitProgress, setSubmitProgress] = useState(0)
  const [submitStatusText, setSubmitStatusText] = useState('')

  const [contactNumber, setContactNumber] = useState('')
  const [isWaSame, setIsWaSame] = useState(true)
  const [whatsappNumber, setWhatsappNumber] = useState('')

  // ── Step 5: Affiliation ──
  const [role, setRole] = useState<'Student' | 'Amateur Astronomer' | 'Academic / Professional'>('Student')
  const [college, setCollege] = useState<string>('')
  const [otherCollege, setOtherCollege] = useState('')
  const [degree, setDegree] = useState<string>(DEGREE_OPTIONS[0])
  const [otherDegree, setOtherDegree] = useState('')
  const [major, setMajor] = useState<string>(PRESET_MAJORS[0])
  const [otherMajor, setOtherMajor] = useState('')
  const [currentYear, setCurrentYear] = useState(YEAR_OPTIONS[0])
  const [passingYear, setPassingYear] = useState(PASSING_YEARS[3])
  const [organization, setOrganization] = useState('')
  const [specialization, setSpecialization] = useState('')

  // ── Step 6: Interests & Bio ──
  const [selectedInterests, setSelectedInterests] = useState<string[]>(['deep-sky', 'astrophotography'])
  const [experienceLevel, setExperienceLevel] = useState('intermediate')
  const [selectedEquipment, setSelectedEquipment] = useState<string[]>([
    'Naked-Eye & Star Charts',
    'Astronomy Binoculars (10x50 / 7x50)'
  ])
  const [bio, setBio] = useState('Observing constellations, tracking variable stars, and exploring deep sky astrophotography.')

  // UI & Cropper states
  const [fileError, setFileError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [cropperState, setCropperState] = useState<{
    open: boolean
    imageSrc: string
    target: 'avatar' | 'banner'
    aspect: number
    circularCrop: boolean
    title: string
  }>({
    open: false,
    imageSrc: '',
    target: 'avatar',
    aspect: 1,
    circularCrop: true,
    title: 'CROP AVATAR'
  })

  const avatarInputRef = useRef<HTMLInputElement>(null)
  const bannerInputRef = useRef<HTMLInputElement>(null)

  // Guard: If club is logged in, forbid access and redirect immediately
  useEffect(() => {
    const isLoggedIn = localStorage.getItem('isaac_logged_in') === 'true'
    const userRole = localStorage.getItem('isaac_role') || ''
    const clubUser = localStorage.getItem('isaac_username') || ''
    if (isLoggedIn && userRole === 'Club Admin') {
      window.history.replaceState(null, '', `/club/${clubUser}?dashboard=true`)
      window.dispatchEvent(new PopStateEvent('popstate'))
    }
  }, [])

  // Auto-fill initial email/name from Supabase Auth session if missing
  useEffect(() => {
    const checkSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        if (session?.user) {
          if (session.user.id) setUid(session.user.id)
          if (session.user.email && !email) {
            setEmail(session.user.email)
          }
          const metaName = session.user.user_metadata?.full_name || session.user.user_metadata?.name || ''
          if (metaName && (!firstName && !lastName)) {
            const parts = metaName.trim().split(/\s+/)
            setFirstName(parts[0] || '')
            if (parts.length > 1) setLastName(parts.slice(1).join(' '))
          }
          if (session.user.user_metadata?.avatar_url && avatar === '/test/shrvan.png') {
            setAvatar(session.user.user_metadata.avatar_url)
          }
        }
      } catch (err) {
        console.warn('User session check warning:', err)
      }
    }
    checkSession()
  }, [])

  // OTP cooldown timer
  useEffect(() => {
    if (otpCooldown <= 0) return
    const timer = setInterval(() => {
      setOtpCooldown((prev) => Math.max(0, prev - 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [otpCooldown])

  // Sync WhatsApp number if `isWaSame` is checked
  useEffect(() => {
    if (isWaSame) {
      setWhatsappNumber(contactNumber)
    }
  }, [isWaSame, contactNumber])

  // Debounced username availability checker
  useEffect(() => {
    const clean = username.trim().toLowerCase()
    if (!clean) {
      setUsernameStatus('idle')
      setUsernameErrorMsg('')
      setUsernameSuggestions([])
      return
    }

    if (clean.length < 3) {
      setUsernameStatus('invalid')
      setUsernameErrorMsg('Username must be at least 3 characters.')
      return
    }

    if (clean.length > 20) {
      setUsernameStatus('invalid')
      setUsernameErrorMsg('Username cannot exceed 20 characters.')
      return
    }

    if (!/^[a-z0-9_]+$/.test(clean)) {
      setUsernameStatus('invalid')
      setUsernameErrorMsg('Only lowercase letters, numbers, and underscores allowed.')
      return
    }

    if (RESTRICTED_USERNAMES.has(clean)) {
      setUsernameStatus('taken')
      setUsernameErrorMsg('This handle is reserved for system protocol.')
      return
    }

    setUsernameStatus('checking')
    setUsernameErrorMsg('')

    const timer = setTimeout(async () => {
      try {
        const { data: profileMatch } = await supabase
          .from('profiles')
          .select('id, username')
          .eq('username', clean)
          .maybeSingle()

        if (profileMatch && profileMatch.id !== uid) {
          setUsernameStatus('taken')
          setUsernameErrorMsg('This handle is already claimed.')
          generateSuggestions(clean)
          return
        }

        const { data: clubMatch } = await supabase
          .from('clubs')
          .select('id, username')
          .eq('username', clean)
          .maybeSingle()

        if (clubMatch) {
          setUsernameStatus('taken')
          setUsernameErrorMsg('This handle belongs to a registered club.')
          generateSuggestions(clean)
          return
        }

        setUsernameStatus('available')
        setUsernameErrorMsg('')
        setUsernameSuggestions([])
      } catch (err) {
        console.warn('Username uniqueness query error:', err)
        setUsernameStatus('available')
      }
    }, 300)

    return () => clearTimeout(timer)
  }, [username, uid])

  const generateSuggestions = (base: string) => {
    const cleanBase = base.replace(/[^a-z0-9]/g, '') || 'stargazer'
    const rnd = Math.floor(10 + Math.random() * 89)
    setUsernameSuggestions([
      `${cleanBase}_astro`,
      `${cleanBase}_${rnd}`,
      `cosmic_${cleanBase}`.substring(0, 20)
    ])
  }

  // File processing for Avatar & Banner Cropper
  const processImageFile = (file: File, mode: 'avatar' | 'banner') => {
    if (!file.type.startsWith('image/')) {
      setFileError('Please upload a valid image file (PNG, JPG, WEBP, or SVG).')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setFileError('File size exceeds 5MB. Please choose a smaller image.')
      return
    }
    setFileError(null)
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        if (mode === 'avatar') {
          setRawAvatarSrc(reader.result)
          setCropperState({
            open: true,
            imageSrc: reader.result,
            target: 'avatar',
            aspect: 1,
            circularCrop: true,
            title: 'CROP AVATAR'
          })
        } else {
          setRawBannerSrc(reader.result)
          setCropperState({
            open: true,
            imageSrc: reader.result,
            target: 'banner',
            aspect: 3.2 / 1,
            circularCrop: false,
            title: 'CROP COSMIC BANNER'
          })
        }
      }
    }
    reader.readAsDataURL(file)
  }

  const handleCropperComplete = (croppedBase64: string) => {
    if (cropperState.target === 'avatar') {
      setAvatar(croppedBase64)
    } else {
      setBanner(croppedBase64)
      setSelectedBannerPreset('')
    }
    setCropperState((prev) => ({ ...prev, open: false }))
  }

  // OTP handlers
  const handleSendOtp = async () => {
    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setOtpError('Please enter a valid email address.')
      return
    }

    setIsSendingOtp(true)
    setOtpError(null)
    setOtpNotice(null)

    try {
      const res = await sendEmailOtp(cleanEmail, 'User Account Email Verification')
      if (res.success) {
        setOtpSent(true)
        setOtpCooldown(60)
        setOtpStatus('idle')
        setOtpCode('')
        if (res.isSandboxNotice) {
          setOtpNotice(res.message)
        }
      } else {
        setOtpError(res.message || 'Failed to dispatch verification code.')
      }
    } catch (err: any) {
      setOtpError(err.message || 'Failed to dispatch verification code.')
    } finally {
      setIsSendingOtp(false)
    }
  }

  const handleVerifyOtp = async (codeToVerify?: string) => {
    const cleanCode = (codeToVerify || otpCode).trim().replace(/\D/g, '')
    if (cleanCode.length !== 6) {
      setOtpStatus('error')
      setOtpError('Please enter a complete 6-digit verification code.')
      return
    }

    setIsVerifyingOtp(true)
    setOtpError(null)

    try {
      const cleanEmail = email.trim().toLowerCase()
      const res = await verifyEmailOtp(cleanEmail, cleanCode)
      if (res.success) {
        setOtpStatus('success')
        setEmailVerified(true)
        setOtpNotice(null)
      } else {
        setOtpStatus('error')
        setOtpError(res.message || 'Invalid or expired code.')
      }
    } catch (err: any) {
      setOtpStatus('error')
      setOtpError('Verification failed. Please retry.')
    } finally {
      setIsVerifyingOtp(false)
    }
  }

  // Upload helper for storage bucket
  const uploadImageIfDataUrl = async (dataUrl: string | null, folder: 'avatars' | 'banners', safeName: string) => {
    if (!dataUrl || !dataUrl.startsWith('data:image/')) return dataUrl
    try {
      const res = await fetch(dataUrl)
      const blob = await res.blob()
      const ext = blob.type.includes('png') ? 'png' : 'jpg'
      const filePath = `${folder}/${safeName}_${Date.now()}.${ext}`

      const { error: uploadErr } = await supabase.storage
        .from('user-assets')
        .upload(filePath, blob, {
          upsert: true,
          contentType: blob.type || 'image/jpeg'
        })

      if (uploadErr) {
        console.warn(`Storage upload warning (${folder}):`, uploadErr)
        return dataUrl
      }

      const { data: pubData } = supabase.storage.from('user-assets').getPublicUrl(filePath)
      return pubData.publicUrl || dataUrl
    } catch (err) {
      console.warn(`Image upload fallback (${folder}):`, err)
      return dataUrl
    }
  }

  // Final submission
  const handleFinalSubmit = async () => {
    setIsSubmitting(true)
    setFormError(null)
    setSubmitProgress(12)
    setSubmitStatusText('Compiling Profile Credentials...')

    try {
      const safeHandle = username.trim().toLowerCase()
      const fullName = [firstName.trim(), middleName.trim(), lastName.trim()].filter(Boolean).join(' ')
      const formattedContact = `+91 ${contactNumber.trim().replace(/\D/g, '')}`
      const formattedWhatsApp = isWaSame
        ? formattedContact
        : `+91 ${whatsappNumber.trim().replace(/\D/g, '')}`

      const resolvedCollege = college === 'Other' ? otherCollege.trim() : college.trim()
      const resolvedDegree = degree === 'Other' ? otherDegree.trim() : degree.trim()
      const resolvedMajor = major === 'Other' ? otherMajor.trim() : major.trim()

      const finalInstitution = role === 'Student' ? resolvedCollege : organization.trim()
      const finalMajor = role === 'Student' ? resolvedMajor : specialization.trim()

      const delay = (ms: number) => new Promise((res) => setTimeout(res, ms))

      // Stage 1: Upload Avatar
      setSubmitStatusText('Uploading Profile Avatar...')
      setSubmitProgress(28)
      await delay(200)
      const finalAvatarUrl = await uploadImageIfDataUrl(avatar, 'avatars', safeHandle)
      setSubmitProgress(52)
      await delay(150)

      // Stage 2: Upload Banner
      setSubmitStatusText('Uploading Cosmic Banner...')
      setSubmitProgress(68)
      await delay(200)
      const finalBannerUrl = await uploadImageIfDataUrl(banner, 'banners', safeHandle)
      setSubmitProgress(82)
      await delay(150)

      const preferences = {
        interests: selectedInterests,
        experience_level: experienceLevel,
        equipment: selectedEquipment,
        bannerPreset: selectedBannerPreset,
        avatarBlurEnabled: true,
        blurFadeStart: 180
      }

      const profilePayload = {
        id: uid,
        username: safeHandle,
        fullname: fullName,
        first_name: firstName.trim(),
        middle_name: middleName.trim() || null,
        last_name: lastName.trim(),
        dob: dob || null,
        gender: gender || null,
        email: email.trim().toLowerCase(),
        contact: formattedContact,
        whatsapp: formattedWhatsApp,
        is_student: role === 'Student',
        role: role,
        institution: finalInstitution,
        degree: role === 'Student' ? resolvedDegree : null,
        major: finalMajor,
        current_year: role === 'Student' ? currentYear : null,
        passing_year: role === 'Student' ? passingYear : null,
        state: state.trim() || 'India',
        bio: bio.trim(),
        avatar: finalAvatarUrl,
        banner: finalBannerUrl,
        preferences: preferences,
        status: 'completed',
        onboarded: true,
        updated_at: new Date().toISOString()
      }

      // Stage 3: Upsert to database
      setSubmitStatusText('Saving Profile to Database...')
      setSubmitProgress(92)
      await delay(200)

      const { error: dbErr } = await supabase
        .from('profiles')
        .upsert(profilePayload, { onConflict: 'id' })

      if (dbErr) {
        throw new Error(dbErr.message || 'Failed to save profile document.')
      }

      // Save local session state
      localStorage.setItem('isaac_logged_in', 'true')
      localStorage.setItem('isaac_uid', uid)
      localStorage.setItem('isaac_username', safeHandle)
      localStorage.setItem('isaac_fullname', fullName)
      localStorage.setItem('isaac_firstname', firstName.trim())
      localStorage.setItem('isaac_middlename', middleName.trim())
      localStorage.setItem('isaac_lastname', lastName.trim())
      localStorage.setItem('isaac_dob', dob)
      localStorage.setItem('isaac_sex', gender)
      localStorage.setItem('isaac_email', email.trim().toLowerCase())
      localStorage.setItem('isaac_contact', formattedContact)
      localStorage.setItem('isaac_whatsapp', formattedWhatsApp)
      localStorage.setItem('isaac_institution', finalInstitution)
      localStorage.setItem('isaac_college', finalInstitution)
      localStorage.setItem('isaac_major', finalMajor)
      localStorage.setItem('isaac_degree', role === 'Student' ? resolvedDegree : '')
      localStorage.setItem('isaac_current_year', role === 'Student' ? currentYear : '')
      localStorage.setItem('isaac_passing_year', role === 'Student' ? passingYear : '')
      localStorage.setItem('isaac_role', role)
      localStorage.setItem('isaac_state', state.trim())
      localStorage.setItem('isaac_bio', bio.trim())
      localStorage.setItem('isaac_avatar', finalAvatarUrl || '')
      localStorage.setItem('isaac_banner', finalBannerUrl || '')
      localStorage.setItem('isaac_onboarded', 'true')

      // Stage 4: 100% complete -> Direct dashboard redirect, NO dialog/confirmation
      setSubmitStatusText('Profile Activated!')
      setSubmitProgress(100)
      await delay(300)

      window.history.pushState(null, '', '/dashboard?role=user')
      window.dispatchEvent(new PopStateEvent('popstate'))
      if (onComplete) onComplete(safeHandle)
    } catch (err: any) {
      setFormError(err.message || 'Failed to complete registration. Please retry.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleLaunchDashboard = () => {
    const finalUser = username.trim().toLowerCase()
    if (onComplete) {
      onComplete(finalUser)
    }
    window.history.pushState(null, '', '/dashboard?role=user')
    window.dispatchEvent(new PopStateEvent('popstate'))
  }

  // Step Validation & Progression
  const handleContinue = () => {
    setFormError(null)

    if (currentStep === 'avatar') {
      setCurrentStep('banner')
      return
    }

    if (currentStep === 'banner') {
      setCurrentStep('identity')
      return
    }

    if (currentStep === 'identity') {
      if (!username.trim() || usernameStatus !== 'available') {
        setFormError('Please choose an available username.')
        return
      }
      if (!firstName.trim() || !lastName.trim()) {
        setFormError('Please enter both your first and last name.')
        return
      }
      if (!dob) {
        setFormError('Please select your Date of Birth.')
        return
      }
      setCurrentStep('contact')
      return
    }

    if (currentStep === 'contact') {
      if (!email.trim() || !email.includes('@')) {
        setFormError('Please provide a valid email address.')
        return
      }
      if (!emailVerified) {
        setFormError('Please verify your email address using the 6-digit code.')
        return
      }
      if (!contactNumber.trim() || contactNumber.replace(/\D/g, '').length < 10) {
        setFormError('Please enter a valid 10-digit phone number.')
        return
      }
      setCurrentStep('affiliation')
      return
    }

    if (currentStep === 'affiliation') {
      if (role === 'Student') {
        const finalCol = college === 'Other' ? otherCollege.trim() : college.trim()
        if (!finalCol) {
          setFormError('Please select or specify your educational institution.')
          return
        }
        const finalMaj = major === 'Other' ? otherMajor.trim() : major.trim()
        if (!finalMaj) {
          setFormError('Please select or specify your academic major.')
          return
        }
      } else {
        if (!organization.trim()) {
          setFormError('Please enter your affiliated organization or "Independent".')
          return
        }
      }
      setCurrentStep('interests')
      return
    }

    if (currentStep === 'interests') {
      if (selectedInterests.length === 0) {
        setFormError('Please select at least one astronomical area of interest.')
        return
      }
      handleFinalSubmit()
      return
    }
  }

  const handleBack = () => {
    setFormError(null)
    if (currentStep === 'banner') setCurrentStep('avatar')
    else if (currentStep === 'identity') setCurrentStep('banner')
    else if (currentStep === 'contact') setCurrentStep('identity')
    else if (currentStep === 'affiliation') setCurrentStep('contact')
    else if (currentStep === 'interests') setCurrentStep('affiliation')
  }

  // Chip togglers
  const toggleInterest = (id: string) => {
    setSelectedInterests((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const toggleGear = (item: string) => {
    setSelectedEquipment((prev) =>
      prev.includes(item) ? prev.filter((g) => g !== item) : [...prev, item]
    )
  }

  return (
    <div className="user-onboarding-container">
      {/* ── WELCOME SCREEN ── */}
      {!hasStarted ? (
        <div className="user-welcome-screen">
          <div className="user-welcome-content">
            <h1 className="user-welcome-title">
              <span>Welcome to ISAAC.</span>
              <span className="user-welcome-subtitle">Let’s get your profile on board.</span>
            </h1>
            <button
              type="button"
              className="user-start-btn"
              onClick={() => {
                setHasStarted(true)
                setCurrentStep('avatar')
              }}
            >
              <span>Let's Start</span>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" className="user-start-arrow">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </button>
          </div>
        </div>
      ) : currentStep === 'success' ? (
        /* ── SUCCESS SCREEN ── */
        <div className="user-step-screen" key="step-success">
          <div className="user-step-container user-success-container">
            <div className="user-success-icon-wrap">
              <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="#38ef7d" strokeWidth="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </div>
            <h1 className="user-step-title">Passport Activated!</h1>
            <p className="user-step-desc">
              Your Voyager profile is authenticated and active across the ISAAC telescope network.
            </p>

            <div className="user-credentials-notice">
              <div className="user-credentials-notice-icon">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
              </div>
              <div className="user-credentials-notice-content">
                <span className="user-credentials-notice-title">Security Key Verified</span>
                <p className="user-credentials-notice-desc">
                  Your primary address <strong>{email}</strong> has been cryptographically confirmed. You can now access observations and national star parties.
                </p>
              </div>
            </div>

            <div className="user-success-summary-card">
              <div className="user-success-row">
                <span className="user-success-label">Voyager Handle:</span>
                <span className="user-success-value">@{username}</span>
              </div>
              <div className="user-success-row">
                <span className="user-success-label">Name:</span>
                <span className="user-success-value">{firstName} {lastName}</span>
              </div>
              <div className="user-success-row">
                <span className="user-success-label">Role:</span>
                <span className="user-success-value">{role}</span>
              </div>
              <div className="user-success-row">
                <span className="user-success-label">Institution / Affiliation:</span>
                <span className="user-success-value">
                  {role === 'Student' ? (college === 'Other' ? otherCollege : college) : organization}
                </span>
              </div>
            </div>

            <button
              type="button"
              className="user-nav-btn user-nav-continue"
              style={{ marginTop: 16, width: '100%', justifyContent: 'center' }}
              onClick={handleLaunchDashboard}
            >
              <span>Proceed to User Dashboard</span>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </button>
          </div>
        </div>
      ) : (
        /* ── ACTIVE STEP CONTENT ── */
        <div className="user-step-wrapper" style={{ width: '100%' }}>
          {/* ── STEP 1: AVATAR ── */}
          {currentStep === 'avatar' && (
            <div className="user-step-screen" key="step-avatar">
              <div className="user-step-container">
                <div className="user-step-header">
                  <h1 className="user-step-title">Let's Start with your Profile Avatar First</h1>
                  <div className="user-guidelines-box">
                    <span className="user-guidelines-title">Avatar Guidelines (Required)</span>
                    <div className="user-guidelines-specs">
                      <span>Square Aspect (1:1)</span>
                      <span className="user-guidelines-dot">•</span>
                      <span>Min 400 × 400px</span>
                      <span className="user-guidelines-dot">•</span>
                      <span>PNG, JPG, SVG or WEBP</span>
                      <span className="user-guidelines-dot">•</span>
                      <span>Max 5MB</span>
                    </div>
                  </div>
                </div>

                {fileError && <div className="user-file-error">{fileError}</div>}

                <div className="user-logo-layout">
                  <div
                    className={`user-dropzone ${isDraggingAvatar ? 'dragging' : ''}`}
                    onDragOver={(e) => { e.preventDefault(); setIsDraggingAvatar(true) }}
                    onDragLeave={(e) => { e.preventDefault(); setIsDraggingAvatar(false) }}
                    onDrop={(e) => {
                      e.preventDefault()
                      setIsDraggingAvatar(false)
                      const f = e.dataTransfer.files?.[0]
                      if (f) processImageFile(f, 'avatar')
                    }}
                    onClick={() => avatarInputRef.current?.click()}
                  >
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const f = e.target.files?.[0]
                        if (f) processImageFile(f, 'avatar')
                      }}
                    />
                    <div className="user-dropzone-icon">
                      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="17 8 12 3 7 8" />
                        <line x1="12" y1="3" x2="12" y2="15" />
                      </svg>
                    </div>
                    <span className="user-dropzone-title">Upload your Avatar</span>
                    <p className="user-dropzone-sub">Drag and drop your image here, or click to browse files</p>
                  </div>

                  <div className="user-logo-preview-column">
                    <div className="user-logo-preview-card">
                      {avatar ? (
                        <img src={avatar} alt="Avatar Preview" className="user-logo-preview-img avatar-circle" />
                      ) : (
                        <div className="user-preview-placeholder">
                          <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.5">
                            <circle cx="12" cy="8" r="5" />
                            <path d="M20 21a8 8 0 1 0-16 0" />
                          </svg>
                          <span>No Avatar</span>
                        </div>
                      )}
                    </div>
                    <div className="user-preview-actions">
                      <button
                        type="button"
                        className="user-preview-btn"
                        onClick={() => {
                          if (rawAvatarSrc) {
                            setCropperState({
                              open: true,
                              imageSrc: rawAvatarSrc,
                              target: 'avatar',
                              aspect: 1,
                              circularCrop: true,
                              title: 'CROP AVATAR'
                            })
                          } else {
                            avatarInputRef.current?.click()
                          }
                        }}
                      >
                        Crop / Edit
                      </button>
                      {avatar && (
                        <button
                          type="button"
                          className="user-preview-btn user-preview-btn-remove"
                          onClick={() => setAvatar(null)}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="user-step-footer">
                  <div />
                  <button
                    type="button"
                    className="user-nav-btn user-nav-continue"
                    onClick={handleContinue}
                  >
                    <span>Continue</span>
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="5" y1="12" x2="19" y2="12" />
                      <polyline points="12 5 19 12 12 19" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 2: BANNER ── */}
          {currentStep === 'banner' && (
            <div className="user-step-screen" key="step-banner">
              <div className="user-step-container">
                <div className="user-step-header">
                  <h1 className="user-step-title">Now Upload your Cosmic Profile Banner</h1>
                  <div className="user-guidelines-box">
                    <span className="user-guidelines-title">Banner Guidelines (Optional)</span>
                    <div className="user-guidelines-specs">
                      <span>Widescreen Aspect (~3.2:1)</span>
                      <span className="user-guidelines-dot">•</span>
                      <span>Min 1200 × 400px</span>
                      <span className="user-guidelines-dot">•</span>
                      <span>PNG, JPG or WEBP</span>
                      <span className="user-guidelines-dot">•</span>
                      <span>Max 5MB</span>
                    </div>
                  </div>
                </div>

                {fileError && <div className="user-file-error">{fileError}</div>}

                <div className="user-banner-layout">
                  <div
                    className={`user-banner-dropzone ${isDraggingBanner ? 'drag-active' : ''}`}
                    onDragOver={(e) => { e.preventDefault(); setIsDraggingBanner(true) }}
                    onDragLeave={(e) => { e.preventDefault(); setIsDraggingBanner(false) }}
                    onDrop={(e) => {
                      e.preventDefault()
                      setIsDraggingBanner(false)
                      const f = e.dataTransfer.files?.[0]
                      if (f) processImageFile(f, 'banner')
                    }}
                    onClick={() => bannerInputRef.current?.click()}
                  >
                    <input
                      ref={bannerInputRef}
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const f = e.target.files?.[0]
                        if (f) processImageFile(f, 'banner')
                      }}
                    />
                    <span className="user-dropzone-title">Upload your Banner</span>
                    <p className="user-dropzone-sub">Drag and drop your image here, or click to browse</p>
                  </div>

                  <div className="user-banner-preview-wrapper">
                    <div className="user-banner-preview-card">
                      {banner ? (
                        <img src={banner} alt="Banner Preview" className="user-banner-preview-img" />
                      ) : (
                        <div className="user-banner-empty-preview">
                          <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" strokeWidth="1.5">
                            <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                            <circle cx="8.5" cy="8.5" r="1.5" />
                            <polyline points="21 15 16 10 5 21" />
                          </svg>
                          <span>No Banner Selected</span>
                        </div>
                      )}
                    </div>
                    {banner && (
                      <div className="user-preview-actions" style={{ maxWidth: 300, margin: '4px auto 0' }}>
                        <button
                          type="button"
                          className="user-preview-btn"
                          onClick={() => {
                            if (rawBannerSrc) {
                              setCropperState({
                                open: true,
                                imageSrc: rawBannerSrc,
                                target: 'banner',
                                aspect: 3.2 / 1,
                                circularCrop: false,
                                title: 'CROP COSMIC BANNER'
                              })
                            } else {
                              bannerInputRef.current?.click()
                            }
                          }}
                        >
                          Crop / Edit
                        </button>
                        <button
                          type="button"
                          className="user-preview-btn user-preview-btn-remove"
                          onClick={() => {
                            setBanner(null)
                            setSelectedBannerPreset('')
                          }}
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="user-preset-banners-container">
                    <span className="user-preset-label">Or Choose a Celestial Preset:</span>
                    <div className="user-activities-chips-grid">
                      {BANNER_PRESETS.map((p) => (
                        <div
                          key={p.id}
                          className={`user-activity-chip ${selectedBannerPreset === p.id ? 'selected' : ''}`}
                          onClick={() => {
                            setSelectedBannerPreset(p.id)
                            setBanner(p.url)
                          }}
                        >
                          <span>{p.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="user-step-footer">
                  <button type="button" className="user-nav-btn user-nav-back" onClick={handleBack}>
                    ← Back
                  </button>
                  <button type="button" className="user-nav-btn user-nav-continue" onClick={handleContinue}>
                    <span>Continue</span>
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="5" y1="12" x2="19" y2="12" />
                      <polyline points="12 5 19 12 12 19" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 3: IDENTITY ── */}
          {currentStep === 'identity' && (
            <div className="user-step-screen" key="step-identity">
              <div className="user-step-container">
                <div className="user-step-header">
                  <h1 className="user-step-title">Personal & Stargazer Identity</h1>
                  <p className="user-step-desc">Establish your official identifier across the nationwide astrophysics registry.</p>
                </div>

                {formError && <div className="user-file-error">{formError}</div>}

                <div className="user-form-grid">
                  {/* Username with prefix */}
                  <div className="user-form-group user-col-span-2">
                    <label className="user-form-label">
                      Voyager Username <span className="user-required-star">*</span>
                    </label>
                    <div className={`user-username-input-wrap ${usernameStatus === 'taken' || usernameStatus === 'invalid' ? 'input-error' : ''}`}>
                      <span className="user-username-prefix">@</span>
                      <input
                        type="text"
                        className="user-username-field"
                        placeholder="unique_handle"
                        value={username}
                        onChange={(e) => setUsername(e.target.value.toLowerCase().trim())}
                        autoFocus
                      />
                      <div className="user-input-inline-status">
                        {usernameStatus === 'checking' && <div className="user-status-spinner" />}
                        {usernameStatus === 'available' && (
                          <div className="user-status-icon available">
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                          </div>
                        )}
                        {(usernameStatus === 'taken' || usernameStatus === 'invalid') && (
                          <div className="user-status-icon error">
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <line x1="18" y1="6" x2="6" y2="18" />
                              <line x1="6" y1="6" x2="18" y2="18" />
                            </svg>
                          </div>
                        )}
                      </div>
                    </div>
                    {usernameStatus === 'available' && (
                      <span className="user-field-status available">✓ @{username} is available</span>
                    )}
                    {usernameErrorMsg && (
                      <span className="user-error-text">{usernameErrorMsg}</span>
                    )}
                    {usernameSuggestions.length > 0 && (
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 4, flexWrap: 'wrap' }}>
                        <span className="user-field-hint">Available suggestions:</span>
                        {usernameSuggestions.map((sug) => (
                          <button
                            key={sug}
                            type="button"
                            className="user-preview-btn"
                            style={{ padding: '2px 8px', fontSize: 11 }}
                            onClick={() => setUsername(sug)}
                          >
                            @{sug}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* First Name */}
                  <div className="user-form-group">
                    <label className="user-form-label">
                      First Name <span className="user-required-star">*</span>
                    </label>
                    <input
                      type="text"
                      className="user-form-input"
                      placeholder="e.g. Neil"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                    />
                  </div>

                  {/* Middle Name */}
                  <div className="user-form-group">
                    <label className="user-form-label">
                      Middle Name <span className="user-optional-tag">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      className="user-form-input"
                      placeholder="e.g. Alden"
                      value={middleName}
                      onChange={(e) => setMiddleName(e.target.value)}
                    />
                  </div>

                  {/* Last Name */}
                  <div className="user-form-group">
                    <label className="user-form-label">
                      Last Name <span className="user-required-star">*</span>
                    </label>
                    <input
                      type="text"
                      className="user-form-input"
                      placeholder="e.g. Armstrong"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                    />
                  </div>

                  {/* Date of Birth */}
                  <div className="user-form-group">
                    <label className="user-form-label">
                      Date of Birth <span className="user-required-star">*</span>
                    </label>
                    <input
                      type="date"
                      className="user-form-input"
                      value={dob}
                      max={new Date().toISOString().split('T')[0]}
                      onChange={(e) => setDob(e.target.value)}
                    />
                  </div>

                  {/* Gender */}
                  <div className="user-form-group">
                    <label className="user-form-label">Gender Identity</label>
                    <Dropdown
                      options={GENDER_OPTIONS}
                      value={gender}
                      onChange={(val) => setGender(val)}
                      className="user-custom-dropdown"
                    />
                  </div>

                  {/* State / Territory */}
                  <div className="user-form-group">
                    <label className="user-form-label">State / Territory</label>
                    <Dropdown
                      options={INDIAN_STATES}
                      value={state}
                      onChange={(val) => setState(val)}
                      searchable
                      searchPlaceholder="Search state..."
                      className="user-custom-dropdown"
                    />
                  </div>
                </div>

                <div className="user-step-footer">
                  <button type="button" className="user-nav-btn user-nav-back" onClick={handleBack}>
                    ← Back
                  </button>
                  <button type="button" className="user-nav-btn user-nav-continue" onClick={handleContinue}>
                    <span>Continue</span>
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="5" y1="12" x2="19" y2="12" />
                      <polyline points="12 5 19 12 12 19" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 4: CONTACT & VERIFICATION ── */}
          {currentStep === 'contact' && (
            <div className="user-step-screen" key="step-contact">
              <div className="user-step-container">
                <div className="user-step-header">
                  <h1 className="user-step-title">Communications & Security Verification</h1>
                  <p className="user-step-desc">Verify your email address using cryptographic OTP transmission.</p>
                </div>

                {formError && <div className="user-file-error">{formError}</div>}

                <div className="user-form-grid">
                  {/* Email & OTP Section */}
                  <div className="user-form-group user-col-span-2">
                    <label className="user-form-label">
                      Primary Email Address <span className="user-required-star">*</span>
                    </label>
                    <input
                      type="email"
                      className="user-form-input"
                      placeholder="stargazer@domain.com"
                      value={email}
                      disabled={emailVerified}
                      onChange={(e) => {
                        setEmail(e.target.value)
                        setEmailVerified(false)
                        setOtpSent(false)
                      }}
                    />

                    <div className="user-otp-wrapper">
                      {emailVerified ? (
                        <div className="user-verified-pill">
                          <span className="user-verified-pill-text">
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                              <polyline points="22 4 12 14.01 9 11.01" />
                            </svg>
                            Email Verified & Linked to Profile
                          </span>
                          <button
                            type="button"
                            className="user-change-email-btn"
                            onClick={() => {
                              setEmailVerified(false)
                              setOtpSent(false)
                            }}
                          >
                            Change Email
                          </button>
                        </div>
                      ) : !otpSent ? (
                        <div className="user-otp-send-action">
                          <span className="user-otp-hint">A 6-digit verification code will be sent to this inbox</span>
                          <button
                            type="button"
                            className="user-otp-trigger-btn"
                            disabled={isSendingOtp || !email.includes('@')}
                            onClick={handleSendOtp}
                          >
                            {isSendingOtp ? 'Sending...' : 'Send Verification Key'}
                          </button>
                        </div>
                      ) : (
                        <div className="user-otp-input-card">
                          <span className="user-otp-hint">
                            Enter the 6-digit verification key sent to <strong>{email}</strong>:
                          </span>

                          {otpNotice && (
                            <div className="user-otp-notice-msg">{otpNotice}</div>
                          )}

                          <div className="user-otp-slots-container">
                            <CodeSlots
                              length={6}
                              value={otpCode}
                              status={otpStatus}
                              onChange={(val) => {
                                setOtpCode(val)
                                setOtpStatus('idle')
                              }}
                              onComplete={async (code) => {
                                await handleVerifyOtp(code)
                              }}
                              accentColor="#fcfeed"
                              inkColor="#fcfeed"
                              slotColor="rgba(255, 255, 255, 0.08)"
                              digitColor="#050608"
                              dangerColor="#ff453a"
                              slotSize={44}
                              gap={8}
                              radius={10}
                              caret
                              autoFocus
                            />

                            <div className="user-otp-slots-actions">
                              <button
                                type="button"
                                className="user-otp-verify-btn"
                                disabled={isVerifyingOtp || otpCode.replace(/\D/g, '').length !== 6}
                                onClick={() => handleVerifyOtp()}
                              >
                                {isVerifyingOtp ? 'Verifying...' : 'Verify'}
                              </button>
                              <button
                                type="button"
                                className="user-otp-resend-btn"
                                disabled={otpCooldown > 0 || isSendingOtp}
                                onClick={handleSendOtp}
                              >
                                {otpCooldown > 0 ? `Resend (${otpCooldown}s)` : 'Resend Key'}
                              </button>
                            </div>
                          </div>

                          {otpError && <span className="user-otp-error-msg">{otpError}</span>}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Phone Number */}
                  <div className="user-form-group">
                    <label className="user-form-label">
                      Phone Number <span className="user-required-star">*</span>
                    </label>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <span
                        className="user-form-input"
                        style={{ width: 68, textAlign: 'center', flexShrink: 0, padding: '12px 6px', color: 'rgba(252,254,237,0.7)' }}
                      >
                        +91
                      </span>
                      <input
                        type="tel"
                        className="user-form-input"
                        placeholder="98765 43210"
                        maxLength={10}
                        value={contactNumber}
                        onChange={(e) => setContactNumber(e.target.value.replace(/\D/g, ''))}
                      />
                    </div>
                  </div>

                  {/* WhatsApp Number */}
                  <div className="user-form-group">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label className="user-form-label">WhatsApp Number</label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, cursor: 'pointer', color: 'rgba(252,254,237,0.75)' }}>
                        <input
                          type="checkbox"
                          checked={isWaSame}
                          onChange={(e) => setIsWaSame(e.target.checked)}
                        />
                        Same as phone
                      </label>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <span
                        className="user-form-input"
                        style={{ width: 68, textAlign: 'center', flexShrink: 0, padding: '12px 6px', color: 'rgba(252,254,237,0.7)' }}
                      >
                        +91
                      </span>
                      <input
                        type="tel"
                        className="user-form-input"
                        placeholder="WhatsApp contact"
                        maxLength={10}
                        disabled={isWaSame}
                        value={isWaSame ? contactNumber : whatsappNumber}
                        onChange={(e) => setWhatsappNumber(e.target.value.replace(/\D/g, ''))}
                      />
                    </div>
                  </div>
                </div>

                <div className="user-step-footer">
                  <button type="button" className="user-nav-btn user-nav-back" onClick={handleBack}>
                    ← Back
                  </button>
                  <button type="button" className="user-nav-btn user-nav-continue" onClick={handleContinue}>
                    <span>Continue</span>
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="5" y1="12" x2="19" y2="12" />
                      <polyline points="12 5 19 12 12 19" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 5: AFFILIATION ── */}
          {currentStep === 'affiliation' && (
            <div className="user-step-screen" key="step-affiliation">
              <div className="user-step-container">
                <div className="user-step-header">
                  <h1 className="user-step-title">Stargazer Track & Affiliation</h1>
                  <p className="user-step-desc">Select your community track to tailor your observatory and event permissions.</p>
                </div>

                {formError && <div className="user-file-error">{formError}</div>}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 16, width: '100%' }}>
                  <div className="user-role-selection-grid">
                    <div
                      className={`user-role-card ${role === 'Student' ? 'selected' : ''}`}
                      onClick={() => setRole('Student')}
                    >
                      <span className="user-role-card-title">Student Researcher</span>
                      <p className="user-role-card-desc">Enrolled in school, college, university, or research degree.</p>
                    </div>

                    <div
                      className={`user-role-card ${role === 'Amateur Astronomer' ? 'selected' : ''}`}
                      onClick={() => setRole('Amateur Astronomer')}
                    >
                      <span className="user-role-card-title">Amateur Astronomer</span>
                      <p className="user-role-card-desc">Independent astrophotographer, stargazer, or society member.</p>
                    </div>

                    <div
                      className={`user-role-card ${role === 'Academic / Professional' ? 'selected' : ''}`}
                      onClick={() => setRole('Academic / Professional')}
                    >
                      <span className="user-role-card-title">Academic / Professional</span>
                      <p className="user-role-card-desc">Astrophysicist, academic educator, or optics/space engineer.</p>
                    </div>
                  </div>

                  {role === 'Student' ? (
                    <div className="user-form-grid">
                      {/* College */}
                      <div className="user-form-group user-col-span-2">
                        <label className="user-form-label">
                          Educational Institution <span className="user-required-star">*</span>
                        </label>
                        <Dropdown
                          options={[...(PRESET_COLLEGES as string[]), 'Other']}
                          value={college}
                          onChange={(val) => setCollege(val)}
                          searchable
                          searchPlaceholder="Search or filter colleges..."
                          placeholder="Select enrolled institution"
                          className="user-custom-dropdown"
                        />
                        {college === 'Other' && (
                          <input
                            type="text"
                            className="user-form-input"
                            style={{ marginTop: 8 }}
                            placeholder="Type full college or school name..."
                            value={otherCollege}
                            onChange={(e) => setOtherCollege(e.target.value)}
                            autoFocus
                          />
                        )}
                      </div>

                      {/* Degree */}
                      <div className="user-form-group">
                        <label className="user-form-label">Degree Program</label>
                        <Dropdown
                          options={DEGREE_OPTIONS}
                          value={degree}
                          onChange={(val) => setDegree(val)}
                          className="user-custom-dropdown"
                        />
                        {degree === 'Other' && (
                          <input
                            type="text"
                            className="user-form-input"
                            style={{ marginTop: 8 }}
                            placeholder="Specify degree program..."
                            value={otherDegree}
                            onChange={(e) => setOtherDegree(e.target.value)}
                            autoFocus
                          />
                        )}
                      </div>

                      {/* Major */}
                      <div className="user-form-group">
                        <label className="user-form-label">
                          Major / Branch <span className="user-required-star">*</span>
                        </label>
                        <Dropdown
                          options={[...(PRESET_MAJORS as readonly string[]), 'Other']}
                          value={major}
                          onChange={(val) => setMajor(val)}
                          searchable
                          searchPlaceholder="Search branches..."
                          className="user-custom-dropdown"
                        />
                        {major === 'Other' && (
                          <input
                            type="text"
                            className="user-form-input"
                            style={{ marginTop: 8 }}
                            placeholder="Specify academic branch / major..."
                            value={otherMajor}
                            onChange={(e) => setOtherMajor(e.target.value)}
                            autoFocus
                          />
                        )}
                      </div>

                      {/* Current Year */}
                      <div className="user-form-group">
                        <label className="user-form-label">Current Academic Year</label>
                        <Dropdown
                          options={YEAR_OPTIONS}
                          value={currentYear}
                          onChange={(val) => setCurrentYear(val)}
                          className="user-custom-dropdown"
                        />
                      </div>

                      {/* Expected Passing Year */}
                      <div className="user-form-group">
                        <label className="user-form-label">Expected Graduation Year</label>
                        <Dropdown
                          options={PASSING_YEARS}
                          value={passingYear}
                          onChange={(val) => setPassingYear(val)}
                          className="user-custom-dropdown"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="user-form-grid">
                      <div className="user-form-group user-col-span-2">
                        <label className="user-form-label">
                          Organization / Affiliated Society <span className="user-required-star">*</span>
                        </label>
                        <input
                          type="text"
                          className="user-form-input"
                          placeholder="e.g. Bangalore Astronomical Society or Independent"
                          value={organization}
                          onChange={(e) => setOrganization(e.target.value)}
                        />
                      </div>
                      <div className="user-form-group user-col-span-2">
                        <label className="user-form-label">Specialization / Domain</label>
                        <input
                          type="text"
                          className="user-form-input"
                          placeholder="e.g. Deep Sky Astrophotography, Variable Star Photometry"
                          value={specialization}
                          onChange={(e) => setSpecialization(e.target.value)}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="user-step-footer">
                  <button type="button" className="user-nav-btn user-nav-back" onClick={handleBack}>
                    ← Back
                  </button>
                  <button type="button" className="user-nav-btn user-nav-continue" onClick={handleContinue}>
                    <span>Continue</span>
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="5" y1="12" x2="19" y2="12" />
                      <polyline points="12 5 19 12 12 19" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 6: INTERESTS & BIO ── */}
          {currentStep === 'interests' && (
            <div className="user-step-screen" key="step-interests">
              <div className="user-step-container">
                <div className="user-step-header">
                  <h1 className="user-step-title">Astronomy Profile & Observation Gear</h1>
                  <p className="user-step-desc">Select your key astronomy interests and instruments to connect with matching chapters.</p>
                </div>

                {formError && <div className="user-file-error">{formError}</div>}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 20, width: '100%' }}>
                  {/* Astronomical Interests */}
                  <div className="user-form-group">
                    <label className="user-form-label">
                      Primary Astronomical Interests <span className="user-required-star">*</span>
                    </label>
                    <div className="user-activities-chips-grid">
                      {ASTRONOMICAL_INTERESTS.map((interest) => {
                        const isSelected = selectedInterests.includes(interest.id)
                        return (
                          <div
                            key={interest.id}
                            className={`user-activity-chip ${isSelected ? 'selected' : ''}`}
                            onClick={() => toggleInterest(interest.id)}
                          >
                            <span>{interest.label}</span>
                            {isSelected && <span style={{ fontSize: 11 }}>✓</span>}
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  {/* Experience Level */}
                  <div className="user-form-group">
                    <label className="user-form-label">Observational Experience Level</label>
                    <div className="user-experience-selection-grid">
                      {EXPERIENCE_LEVELS.map((lvl) => {
                        const isSelected = experienceLevel === lvl.id
                        return (
                          <div
                            key={lvl.id}
                            className={`user-experience-card ${isSelected ? 'selected' : ''}`}
                            onClick={() => setExperienceLevel(lvl.id)}
                          >
                            <span className="user-experience-title">{lvl.title}</span>
                            <p className="user-experience-desc">{lvl.desc}</p>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  {/* Gear Owned */}
                  <div className="user-form-group">
                    <label className="user-form-label">Equipment Owned or Accessed</label>
                    <div className="user-activities-chips-grid">
                      {GEAR_OPTIONS.map((gear) => {
                        const isSelected = selectedEquipment.includes(gear)
                        return (
                          <div
                            key={gear}
                            className={`user-activity-chip ${isSelected ? 'selected' : ''}`}
                            onClick={() => toggleGear(gear)}
                          >
                            <span>{gear}</span>
                            {isSelected && <span style={{ fontSize: 11 }}>✓</span>}
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  {/* Bio */}
                  <div className="user-form-group">
                    <label className="user-form-label">Stargazer Bio & Motto</label>
                    <textarea
                      className="user-form-textarea"
                      maxLength={280}
                      placeholder="Briefly describe your astronomical pursuits or favorite observational targets..."
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                    />
                    <div className="user-textarea-footer">
                      <span className="user-char-count">{bio.length} / 280</span>
                    </div>
                  </div>
                </div>

                <div className="user-step-footer">
                  <button type="button" className="user-nav-btn user-nav-back" onClick={handleBack} disabled={isSubmitting}>
                    ← Back
                  </button>
                  <button
                    type="button"
                    className={`user-nav-btn user-nav-continue user-nav-submit ${isSubmitting ? 'is-uploading' : ''}`}
                    onClick={handleContinue}
                    disabled={isSubmitting}
                  >
                    {isSubmitting && (
                      <div
                        className="user-btn-progress-fill"
                        style={{ width: `${submitProgress}%` }}
                      />
                    )}
                    <div className="user-btn-content">
                      {isSubmitting ? (
                        <>
                          <span className="user-btn-status-text">{submitStatusText || 'Activating Profile...'}</span>
                          <span className="user-btn-pct">{submitProgress}%</span>
                        </>
                      ) : (
                        <>
                          <span>Complete Registration</span>
                          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
                            <line x1="5" y1="12" x2="19" y2="12" />
                            <polyline points="12 5 19 12 12 19" />
                          </svg>
                        </>
                      )}
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── MODAL: IMAGE CROPPER ── */}
      {cropperState.open && (
        <Suspense fallback={null}>
          <ImageCropper
            imageSrc={cropperState.imageSrc}
            aspect={cropperState.aspect}
            circularCrop={cropperState.circularCrop}
            title={cropperState.title}
            onCropComplete={handleCropperComplete}
            onCancel={() => setCropperState((prev) => ({ ...prev, open: false }))}
          />
        </Suspense>
      )}
    </div>
  )
}
