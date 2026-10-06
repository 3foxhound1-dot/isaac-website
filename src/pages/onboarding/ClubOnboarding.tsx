import { useState, useEffect, useRef, useCallback, lazy, Suspense } from 'react'
import { supabase } from '../../supabase'
import {
  sendEmailOtp,
  verifyEmailOtp,
  generateTempPassword,
  dispatchClubCredentialsEmail
} from '../../services/emailAuthService'
import { hashPassword } from '../../utils/security'
import Dropdown from '../../components/dropdown/Dropdown'
import MapPicker, { type ReverseAddressDetails } from '../../components/map-picker/MapPicker'
import CodeSlots, { type CodeSlotsStatus } from '../../components/code-slots/CodeSlots'
import PRESET_COLLEGES from '../../../data/colleges/colleges.json'
import './ClubOnboarding.css'

const ImageCropper = lazy(() => import('../../components/image-cropper/ImageCropper'))

const DRAFT_KEY = 'isaac_club_onboarding_draft'

type OnboardingStep =
  | 'logo'
  | 'banner'
  | 'identity'
  | 'institution'
  | 'contact'
  | 'representative'
  | 'faculty'
  | 'about'
  | 'online'
  | 'location'
  | 'verification'
  | 'declaration'
  | 'success'

const RESTRICTED_USERNAMES = new Set([
  'admin', 'administrator', 'root', 'isaac', 'official', 'support', 'help', 'contact',
  'info', 'moderator', 'mod', 'staff', 'team', 'security', 'system', 'api', 'dashboard',
  'login', 'register', 'onboarding', 'settings', 'auth', 'club', 'clubs', 'user', 'users',
  'explore', 'home', 'about', 'events', 'resources', 'gallery', 'null', 'undefined', 'anonymous',
  'test', 'isaacorg', 'isaac_official', 'superadmin', 'dev', 'developer', 'verified'
])

const CLUB_TYPE_OPTIONS = [
  'College Club',
  'University Club',
  'School Club',
  'Independent / Community Club',
  'Other'
]

const DESIGNATION_OPTIONS = [
  'President',
  'Vice President',
  'Secretary',
  'Faculty Coordinator',
  'Club Head',
  'Other'
]

const PRIMARY_ACTIVITIES = [
  'Stargazing',
  'Astrophotography',
  'Astronomy',
  'Astrophysics',
  'Research',
  'Workshops',
  'Outreach',
  'Telescope Making',
  'Radio Astronomy',
  'Rocketry',
  'Satellite Development',
  'Space Technology',
  'Hackathons',
  'Other'
]

const PROOF_DOCUMENT_TYPES = [
  'College / Institution Approval Letter',
  'Faculty Recommendation Letter',
  'Club Registration / Constitution',
  'Official Club Document',
  'Other Accepted Proof'
]

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa',
  'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala',
  'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland',
  'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Andaman and Nicobar Islands',
  'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Lakshadweep', 'Delhi',
  'Puducherry', 'Jammu and Kashmir', 'Ladakh'
]

// Strip invisible unicode, zero-width characters, bidirectional overrides, and rogue control characters
const stripInvisible = (str: string) => {
  return str
    .normalize('NFKD')
    .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u2028-\u202F\u2060-\u206F\uFEFF]/g, '')
}

// Sanitize username: lowercase, letters, numbers, and underscore only, max 30 chars
const sanitizeUsername = (raw: string) => {
  return stripInvisible(raw)
    .replace(/\s+/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 30)
}

// Sanitize year: strict digits only, max 4
const sanitizeYear = (raw: string) => {
  return stripInvisible(raw).replace(/\D/g, '').slice(0, 4)
}

const isValidEmail = (email: string) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
}

const isValidPhone = (phone: string) => {
  const digits = phone.replace(/\D/g, '')
  return digits.length >= 10 && digits.length <= 15
}

interface ClubDraft {
  hasStarted: boolean
  currentStep: OnboardingStep
  logo: string | null
  rawLogoSrc: string | null
  banner: string | null
  rawBannerSrc: string | null
  clubName: string
  clubUsername: string
  clubAcronym: string
  establishedYear: string
  clubType: string
  otherClubType: string
  institution: string
  institutionWebsite: string
  clubEmail: string
  clubEmailVerified: boolean
  officialClubPhone: string
  repFirstName: string
  repMiddleName: string
  repLastName: string
  repDesignation: string
  repCustomDesignation: string
  repEmail: string
  repEmailVerified: boolean
  repPhone: string
  facultyName: string
  facultyEmail: string
  facultyPhone: string
  description: string
  visionMission: string
  mottoTagline: string
  activities: string[]
  customActivity: string
  areasOfInterest: string
  website: string
  instagram: string
  linkedin: string
  youtube: string
  facebook: string
  discord: string
  github: string
  otherSocialLink: string
  latitude: number | null
  longitude: number | null
  city: string
  state: string
  country: string
  zipCode: string
  address: string
  proofClubType: string
  proofClubFileName: string | null
  proofRepFileName: string | null
  additionalDocFileName: string | null
  confirmAccurate: boolean
  agreeTerms: boolean
  updatedAt: number
}

interface ClubOnboardingProps {
  onComplete?: (username: string) => void
}

export default function ClubOnboarding({ onComplete }: ClubOnboardingProps) {
  // Load draft safely
  const loadDraft = <T,>(key: keyof ClubDraft, fallback: T): T => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        if (parsed[key] !== undefined) return parsed[key]
      }
    } catch {
      // ignore
    }
    return fallback
  }

  const [hasStarted, setHasStarted] = useState<boolean>(() => loadDraft('hasStarted', false))
  const [currentStep, setCurrentStep] = useState<OnboardingStep>(() => loadDraft('currentStep', 'logo'))

  // Assets
  const [logo, setLogo] = useState<string | null>(() => loadDraft('logo', null))
  const [rawLogoSrc, setRawLogoSrc] = useState<string | null>(() => loadDraft('rawLogoSrc', null))
  const [banner, setBanner] = useState<string | null>(() => loadDraft('banner', null))
  const [rawBannerSrc, setRawBannerSrc] = useState<string | null>(() => loadDraft('rawBannerSrc', null))

  // Step 3: Identity
  const [clubName, setClubName] = useState<string>(() => loadDraft('clubName', ''))
  const [clubUsername, setClubUsername] = useState<string>(() => loadDraft('clubUsername', ''))
  const [clubAcronym, setClubAcronym] = useState<string>(() => loadDraft('clubAcronym', ''))
  const [establishedYear, setEstablishedYear] = useState<string>(() => loadDraft('establishedYear', ''))
  const [clubType, setClubType] = useState<string>(() => loadDraft('clubType', ''))
  const [otherClubType, setOtherClubType] = useState<string>(() => loadDraft('otherClubType', ''))
  const [usernameManuallyEdited, setUsernameManuallyEdited] = useState(false)

  // Step 4: Institution
  const [institution, setInstitution] = useState<string>(() => loadDraft('institution', ''))
  const [institutionWebsite, setInstitutionWebsite] = useState<string>(() => loadDraft('institutionWebsite', ''))

  // Step 5: Contact
  const [clubEmail, setClubEmail] = useState<string>(() => loadDraft('clubEmail', ''))
  const [clubEmailVerified, setClubEmailVerified] = useState<boolean>(() => loadDraft('clubEmailVerified', false))
  const [officialClubPhone, setOfficialClubPhone] = useState<string>(() => loadDraft('officialClubPhone', ''))
  const [clubOtpCode, setClubOtpCode] = useState('')
  const [clubOtpStatus, setClubOtpStatus] = useState<CodeSlotsStatus>('idle')
  const [isSendingClubOtp, setIsSendingClubOtp] = useState(false)
  const [isVerifyingClubOtp, setIsVerifyingClubOtp] = useState(false)
  const [clubOtpSent, setClubOtpSent] = useState(false)
  const [clubOtpError, setClubOtpError] = useState<string | null>(null)
  const [clubOtpNotice, setClubOtpNotice] = useState<string | null>(null)
  const [clubOtpCooldown, setClubOtpCooldown] = useState(0)

  // Step 6: Representative
  const [repFirstName, setRepFirstName] = useState<string>(() => loadDraft('repFirstName', ''))
  const [repMiddleName, setRepMiddleName] = useState<string>(() => loadDraft('repMiddleName', ''))
  const [repLastName, setRepLastName] = useState<string>(() => loadDraft('repLastName', ''))
  const [repDesignation, setRepDesignation] = useState<string>(() => loadDraft('repDesignation', ''))
  const [repCustomDesignation, setRepCustomDesignation] = useState<string>(() => loadDraft('repCustomDesignation', ''))
  const [repEmail, setRepEmail] = useState<string>(() => loadDraft('repEmail', ''))
  const [repEmailVerified, setRepEmailVerified] = useState<boolean>(() => loadDraft('repEmailVerified', false))
  const [repPhone, setRepPhone] = useState<string>(() => loadDraft('repPhone', ''))
  const [repOtpCode, setRepOtpCode] = useState('')
  const [repOtpStatus, setRepOtpStatus] = useState<CodeSlotsStatus>('idle')
  const [isSendingRepOtp, setIsSendingRepOtp] = useState(false)
  const [isVerifyingRepOtp, setIsVerifyingRepOtp] = useState(false)
  const [repOtpSent, setRepOtpSent] = useState(false)
  const [repOtpError, setRepOtpError] = useState<string | null>(null)
  const [repOtpNotice, setRepOtpNotice] = useState<string | null>(null)
  const [repOtpCooldown, setRepOtpCooldown] = useState(0)

  // Step 7: Faculty
  const [facultyName, setFacultyName] = useState<string>(() => loadDraft('facultyName', ''))
  const [facultyEmail, setFacultyEmail] = useState<string>(() => loadDraft('facultyEmail', ''))
  const [facultyPhone, setFacultyPhone] = useState<string>(() => loadDraft('facultyPhone', ''))

  // Step 8: About
  const [description, setDescription] = useState<string>(() => loadDraft('description', ''))
  const [visionMission, setVisionMission] = useState<string>(() => loadDraft('visionMission', ''))
  const [mottoTagline, setMottoTagline] = useState<string>(() => loadDraft('mottoTagline', ''))
  const [activities, setActivities] = useState<string[]>(() => loadDraft('activities', []))
  const [customActivity, setCustomActivity] = useState<string>(() => loadDraft('customActivity', ''))
  const [areasOfInterest, setAreasOfInterest] = useState<string>(() => loadDraft('areasOfInterest', ''))

  // Step 9: Online Presence
  const [website, setWebsite] = useState<string>(() => loadDraft('website', ''))
  const [instagram, setInstagram] = useState<string>(() => loadDraft('instagram', ''))
  const [linkedin, setLinkedin] = useState<string>(() => loadDraft('linkedin', ''))
  const [youtube, setYoutube] = useState<string>(() => loadDraft('youtube', ''))
  const [facebook, setFacebook] = useState<string>(() => loadDraft('facebook', ''))
  const [discord, setDiscord] = useState<string>(() => loadDraft('discord', ''))
  const [github, setGithub] = useState<string>(() => loadDraft('github', ''))
  const [otherSocialLink, setOtherSocialLink] = useState<string>(() => loadDraft('otherSocialLink', ''))

  // Step 10: Location & Mapping
  const [latitude, setLatitude] = useState<number | null>(() => loadDraft('latitude', 20.5937))
  const [longitude, setLongitude] = useState<number | null>(() => loadDraft('longitude', 78.9629))
  const [city, setCity] = useState<string>(() => loadDraft('city', ''))
  const [state, setState] = useState<string>(() => loadDraft('state', ''))
  const [country, setCountry] = useState<string>(() => loadDraft('country', 'India'))
  const [zipCode, setZipCode] = useState<string>(() => loadDraft('zipCode', ''))
  const [address, setAddress] = useState<string>(() => loadDraft('address', ''))

  // Step 11: Verification
  const [proofClubType, setProofClubType] = useState<string>(() => loadDraft('proofClubType', ''))
  const [proofClubFileName, setProofClubFileName] = useState<string | null>(() => loadDraft('proofClubFileName', null))
  const [proofClubFile, setProofClubFile] = useState<File | null>(null)
  const [proofRepFileName, setProofRepFileName] = useState<string | null>(() => loadDraft('proofRepFileName', null))
  const [proofRepFile, setProofRepFile] = useState<File | null>(null)
  const [additionalDocFileName, setAdditionalDocFileName] = useState<string | null>(() => loadDraft('additionalDocFileName', null))
  const [additionalDocFile, setAdditionalDocFile] = useState<File | null>(null)

  // Step 12: Declaration
  const [confirmAccurate, setConfirmAccurate] = useState<boolean>(() => loadDraft('confirmAccurate', false))
  const [agreeTerms, setAgreeTerms] = useState<boolean>(() => loadDraft('agreeTerms', false))

  // UI & Live Validation States
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid' | 'reserved'>('idle')
  const [usernameMessage, setUsernameMessage] = useState<string>('')
  const usernameCheckTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [clubNameStatus, setClubNameStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle')
  const [clubNameMessage, setClubNameMessage] = useState<string>('')
  const clubNameCheckTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [isValidatingIdentity, setIsValidatingIdentity] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitProgress, setSubmitProgress] = useState(0)
  const [submitStatusText, setSubmitStatusText] = useState('')

  // Guard: If club is already logged in & onboarded, redirect immediately to dashboard
  useEffect(() => {
    const isLoggedIn = localStorage.getItem('isaac_logged_in') === 'true'
    const role = localStorage.getItem('isaac_role') || ''
    const isOnboarded = localStorage.getItem('isaac_onboarded') === 'true'
    const storedUsername = localStorage.getItem('isaac_username') || clubUsername || ''
    if (isLoggedIn && role === 'Club Admin' && isOnboarded) {
      window.history.replaceState(null, '', `/club/${storedUsername}?dashboard=true`)
      window.dispatchEvent(new PopStateEvent('popstate'))
    }
  }, [clubUsername])

  const goToLoginPortal = () => {
    sessionStorage.setItem(
      'isaac_reg_success_msg',
      `Registration submitted! Access credentials have been dispatched to ${repEmail} and ${clubEmail}. Please check your inbox and sign in below.`
    )
    window.history.pushState(null, '', '/login?role=club')
    window.dispatchEvent(new PopStateEvent('popstate'))
  }

  // OTP Cooldown Timers
  useEffect(() => {
    if (clubOtpCooldown <= 0) return
    const timer = setInterval(() => {
      setClubOtpCooldown((prev) => Math.max(0, prev - 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [clubOtpCooldown])

  useEffect(() => {
    if (repOtpCooldown <= 0) return
    const timer = setInterval(() => {
      setRepOtpCooldown((prev) => Math.max(0, prev - 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [repOtpCooldown])

  const handleSendClubOtp = async () => {
    const cleanClub = stripInvisible(clubEmail).trim().toLowerCase()
    const cleanRep = stripInvisible(repEmail).trim().toLowerCase()

    if (!isValidEmail(cleanClub)) {
      setErrors((prev) => ({ ...prev, clubEmail: 'Please enter a valid email address first.' }))
      return
    }

    if (cleanRep && cleanClub === cleanRep) {
      setErrors((prev) => ({ ...prev, clubEmail: 'Official club email cannot be the same as representative email.' }))
      setClubOtpError('Official club email cannot be the same as representative email.')
      return
    }

    setClubOtpError(null)
    setClubOtpNotice(null)
    setClubOtpStatus('idle')
    setIsSendingClubOtp(true)
    const res = await sendEmailOtp(cleanClub, 'Official Club Email Verification')
    setIsSendingClubOtp(false)

    if (res.success) {
      setClubOtpSent(true)
      setClubOtpCooldown(60)
      if (res.isSandboxNotice) {
        setClubOtpNotice(res.message)
        if (res.code) setClubOtpCode(res.code)
      } else {
        setClubOtpNotice(null)
      }
    } else {
      setClubOtpError(res.message)
    }
  }

  const handleVerifyClubOtp = async (codeToVerify?: string) => {
    const code = codeToVerify || clubOtpCode
    if (code.length !== 6) {
      setClubOtpError('Please enter a 6-digit verification code.')
      setClubOtpStatus('error')
      return false
    }
    setClubOtpError(null)
    setIsVerifyingClubOtp(true)
    const res = await verifyEmailOtp(clubEmail, code)
    setIsVerifyingClubOtp(false)
    if (res.success) {
      setClubOtpStatus('success')
      setTimeout(() => {
        setClubEmailVerified(true)
        setClubOtpSent(false)
        setClubOtpCode('')
        setClubOtpNotice(null)
        setClubOtpStatus('idle')
        if (errors.clubEmail) setErrors((prev) => ({ ...prev, clubEmail: '' }))
      }, 700)
      return true
    } else {
      setClubOtpStatus('error')
      setClubOtpError(res.message)
      return false
    }
  }

  const handleSendRepOtp = async () => {
    const cleanRep = stripInvisible(repEmail).trim().toLowerCase()
    const cleanClub = stripInvisible(clubEmail).trim().toLowerCase()

    if (!isValidEmail(cleanRep)) {
      setErrors((prev) => ({ ...prev, repEmail: 'Please enter a valid email address first.' }))
      return
    }

    if (cleanClub && cleanRep === cleanClub) {
      setErrors((prev) => ({ ...prev, repEmail: 'Representative email cannot be the same as official club email.' }))
      setRepOtpError('Representative email cannot be the same as official club email.')
      return
    }

    setRepOtpError(null)
    setRepOtpNotice(null)
    setRepOtpStatus('idle')
    setIsSendingRepOtp(true)
    const res = await sendEmailOtp(cleanRep, 'Representative Email Verification')
    setIsSendingRepOtp(false)

    if (res.success) {
      setRepOtpSent(true)
      setRepOtpCooldown(60)
      if (res.isSandboxNotice) {
        setRepOtpNotice(res.message)
        if (res.code) setRepOtpCode(res.code)
      } else {
        setRepOtpNotice(null)
      }
    } else {
      setRepOtpError(res.message)
    }
  }

  const handleVerifyRepOtp = async (codeToVerify?: string) => {
    const code = codeToVerify || repOtpCode
    if (code.length !== 6) {
      setRepOtpError('Please enter a 6-digit verification code.')
      setRepOtpStatus('error')
      return false
    }
    setRepOtpError(null)
    setIsVerifyingRepOtp(true)
    const res = await verifyEmailOtp(repEmail, code)
    setIsVerifyingRepOtp(false)
    if (res.success) {
      setRepOtpStatus('success')
      setTimeout(() => {
        setRepEmailVerified(true)
        setRepOtpSent(false)
        setRepOtpCode('')
        setRepOtpNotice(null)
        setRepOtpStatus('idle')
        if (errors.repEmail) setErrors((prev) => ({ ...prev, repEmail: '' }))
      }, 700)
      return true
    } else {
      setRepOtpStatus('error')
      setRepOtpError(res.message)
      return false
    }
  }

  const [showCropper, setShowCropper] = useState(false)
  const [cropperMode, setCropperMode] = useState<'logo' | 'banner'>('logo')
  const [isDraggingLogo, setIsDraggingLogo] = useState(false)
  const [isDraggingBanner, setIsDraggingBanner] = useState(false)
  const [fileError, setFileError] = useState<string | null>(null)
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine)

  const logoInputRef = useRef<HTMLInputElement>(null)
  const bannerInputRef = useRef<HTMLInputElement>(null)
  const proofClubInputRef = useRef<HTMLInputElement>(null)
  const proofRepInputRef = useRef<HTMLInputElement>(null)
  const additionalDocInputRef = useRef<HTMLInputElement>(null)

  // Connectivity Listener
  useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  // Auto-save progress locally on every field change
  useEffect(() => {
    try {
      const draft: ClubDraft = {
        hasStarted,
        currentStep,
        logo,
        rawLogoSrc,
        banner,
        rawBannerSrc,
        clubName,
        clubUsername,
        clubAcronym,
        establishedYear,
        clubType,
        otherClubType,
        institution,
        institutionWebsite,
        clubEmail,
        clubEmailVerified,
        officialClubPhone,
        repFirstName,
        repMiddleName,
        repLastName,
        repDesignation,
        repCustomDesignation,
        repEmail,
        repEmailVerified,
        repPhone,
        facultyName,
        facultyEmail,
        facultyPhone,
        description,
        visionMission,
        mottoTagline,
        activities,
        customActivity,
        areasOfInterest,
        website,
        instagram,
        linkedin,
        youtube,
        facebook,
        discord,
        github,
        otherSocialLink,
        latitude,
        longitude,
        city,
        state,
        country,
        zipCode,
        address,
        proofClubType,
        proofClubFileName,
        proofRepFileName,
        additionalDocFileName,
        confirmAccurate,
        agreeTerms,
        updatedAt: Date.now()
      }
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
    } catch (err) {
      console.warn('Failed to save draft locally:', err)
    }
  }, [
    hasStarted, currentStep, logo, rawLogoSrc, banner, rawBannerSrc,
    clubName, clubUsername, clubAcronym, establishedYear, clubType, otherClubType,
    institution, institutionWebsite, clubEmail, clubEmailVerified, officialClubPhone,
    repFirstName, repMiddleName, repLastName, repDesignation, repCustomDesignation, repEmail, repEmailVerified, repPhone,
    facultyName, facultyEmail, facultyPhone, description, visionMission, mottoTagline,
    activities, customActivity, areasOfInterest, website, instagram, linkedin, youtube, facebook, discord, github, otherSocialLink,
    latitude, longitude, city, state, country, zipCode, address,
    proofClubType, proofClubFileName, proofRepFileName, additionalDocFileName,
    confirmAccurate, agreeTerms
  ])

  // Real-time Instagram-style username availability checker
  const checkUsernameLive = useCallback((uname: string) => {
    if (usernameCheckTimerRef.current) {
      clearTimeout(usernameCheckTimerRef.current)
    }

    if (!uname) {
      setUsernameStatus('idle')
      setUsernameMessage('')
      return
    }

    if (uname.length < 3) {
      setUsernameStatus('invalid')
      setUsernameMessage('Username must be at least 3 characters.')
      return
    }

    if (uname.length > 30) {
      setUsernameStatus('invalid')
      setUsernameMessage('Username cannot exceed 30 characters.')
      return
    }

    if (!/^[a-z0-9_]+$/.test(uname)) {
      setUsernameStatus('invalid')
      setUsernameMessage('Only lowercase letters, numbers, and underscores are allowed.')
      return
    }

    if (uname.startsWith('_') || uname.endsWith('_')) {
      setUsernameStatus('invalid')
      setUsernameMessage('Username cannot start or end with an underscore.')
      return
    }

    if (uname.includes('__')) {
      setUsernameStatus('invalid')
      setUsernameMessage('Username cannot contain consecutive underscores.')
      return
    }

    if (RESTRICTED_USERNAMES.has(uname)) {
      setUsernameStatus('reserved')
      setUsernameMessage('This username is reserved and cannot be used.')
      return
    }

    setUsernameStatus('checking')
    setUsernameMessage('Checking availability...')

    usernameCheckTimerRef.current = setTimeout(async () => {
      try {
        const clean = uname.trim().toLowerCase()
        const { data: clubData } = await supabase
          .from('clubs')
          .select('id')
          .ilike('username', clean)
          .maybeSingle()

        if (clubData) {
          setUsernameStatus('taken')
          setUsernameMessage('Username is already taken.')
          return
        }

        const { data: profileData } = await supabase
          .from('profiles')
          .select('id')
          .ilike('username', clean)
          .maybeSingle()

        if (profileData) {
          setUsernameStatus('taken')
          setUsernameMessage('Username is already taken.')
          return
        }

        setUsernameStatus('available')
        setUsernameMessage('Username is available.')
      } catch (err) {
        console.warn('Username check network error:', err)
        setUsernameStatus('idle')
        setUsernameMessage('')
      }
    }, 350)
  }, [])

  // Real-time Club Name uniqueness checker
  const checkClubNameLive = useCallback((name: string) => {
    if (clubNameCheckTimerRef.current) {
      clearTimeout(clubNameCheckTimerRef.current)
    }

    const trimmed = stripInvisible(name).trim()
    if (!trimmed || trimmed.length < 2) {
      setClubNameStatus('idle')
      setClubNameMessage('')
      return
    }

    setClubNameStatus('checking')
    clubNameCheckTimerRef.current = setTimeout(async () => {
      try {
        const { data, error } = await supabase
          .from('clubs')
          .select('id')
          .ilike('club_name', trimmed)
          .maybeSingle()

        if (error) {
          setClubNameStatus('idle')
          return
        }

        if (data) {
          setClubNameStatus('taken')
          setClubNameMessage('A club with this name is already registered.')
        } else {
          setClubNameStatus('available')
          setClubNameMessage('Club name is available.')
        }
      } catch {
        setClubNameStatus('idle')
      }
    }, 400)
  }, [])

  const handleClubNameChange = (val: string) => {
    const cleaned = stripInvisible(val)
    setClubName(cleaned)
    if (errors.clubName) setErrors((prev) => ({ ...prev, clubName: '' }))
    checkClubNameLive(cleaned)

    if (!usernameManuallyEdited || !clubUsername) {
      const suggested = sanitizeUsername(cleaned)
      setClubUsername(suggested)
      if (suggested) {
        checkUsernameLive(suggested)
      }
    }
  }

  const handleUsernameChange = (val: string) => {
    setUsernameManuallyEdited(true)
    const cleaned = sanitizeUsername(val)
    setClubUsername(cleaned)
    if (errors.clubUsername) setErrors((prev) => ({ ...prev, clubUsername: '' }))
    checkUsernameLive(cleaned)
  }

  const handleYearChange = (val: string) => {
    const cleaned = sanitizeYear(val)
    setEstablishedYear(cleaned)
    if (errors.establishedYear) setErrors((prev) => ({ ...prev, establishedYear: '' }))
  }

  // Activity toggle
  const toggleActivity = (act: string) => {
    setActivities((prev) => {
      const next = prev.includes(act) ? prev.filter((a) => a !== act) : [...prev, act]
      if (errors.activities && next.length > 0) {
        setErrors((e) => ({ ...e, activities: '' }))
      }
      return next
    })
  }

  // Map Picker change
  const handleMapChange = (lat: number, lng: number, details?: ReverseAddressDetails) => {
    setLatitude(lat)
    setLongitude(lng)
    if (details) {
      if (details.city) setCity(details.city)
      if (details.state) setState(details.state)
      if (details.country) setCountry(details.country)
      if (details.postcode) setZipCode(details.postcode)
      if (details.address) setAddress(details.address)
    }
    if (errors.location) setErrors((e) => ({ ...e, location: '' }))
  }

  // Document File Uploads
  const handleDocUpload = (file: File, type: 'proofClub' | 'proofRep' | 'additional') => {
    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
    if (!allowed.includes(file.type)) {
      setErrors((prev) => ({ ...prev, [type]: 'Please upload a PDF or image file (PDF, PNG, JPG).' }))
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, [type]: 'File size exceeds 10MB limit.' }))
      return
    }

    if (type === 'proofClub') {
      setProofClubFile(file)
      setProofClubFileName(file.name)
      if (errors.proofClub) setErrors((prev) => ({ ...prev, proofClub: '' }))
    } else if (type === 'proofRep') {
      setProofRepFile(file)
      setProofRepFileName(file.name)
    } else {
      setAdditionalDocFile(file)
      setAdditionalDocFileName(file.name)
    }
  }

  // --- Step Validation Logic ---

  const handleValidateIdentity = async () => {
    const newErrors: Record<string, string> = {}
    const trimmedName = stripInvisible(clubName).trim()
    const currentYear = new Date().getFullYear()

    if (!trimmedName) {
      newErrors.clubName = 'Club name is required.'
    } else if (trimmedName.length < 2) {
      newErrors.clubName = 'Club name must be at least 2 characters.'
    } else if (clubNameStatus === 'taken') {
      newErrors.clubName = 'A club with this name is already registered.'
    }

    if (!clubUsername.trim()) {
      newErrors.clubUsername = 'Club username is required.'
    } else if (clubUsername.length < 3) {
      newErrors.clubUsername = 'Username must be at least 3 characters.'
    } else if (clubUsername.length > 30) {
      newErrors.clubUsername = 'Username cannot exceed 30 characters.'
    } else if (!/^[a-z0-9_]+$/.test(clubUsername)) {
      newErrors.clubUsername = 'Only lowercase letters, numbers, and underscores are allowed.'
    } else if (clubUsername.startsWith('_') || clubUsername.endsWith('_')) {
      newErrors.clubUsername = 'Username cannot start or end with an underscore.'
    } else if (clubUsername.includes('__')) {
      newErrors.clubUsername = 'Username cannot contain consecutive underscores.'
    } else if (RESTRICTED_USERNAMES.has(clubUsername)) {
      newErrors.clubUsername = 'This username is reserved and cannot be used.'
    } else if (usernameStatus === 'taken') {
      newErrors.clubUsername = 'Username is already taken.'
    } else if (usernameStatus === 'invalid' && usernameMessage) {
      newErrors.clubUsername = usernameMessage
    }

    if (establishedYear.trim()) {
      const yr = parseInt(establishedYear, 10)
      if (establishedYear.length !== 4 || isNaN(yr)) {
        newErrors.establishedYear = 'Please enter a valid 4-digit year.'
      } else if (yr < 1800) {
        newErrors.establishedYear = 'Year established cannot be earlier than 1800.'
      } else if (yr > currentYear) {
        newErrors.establishedYear = `Year established cannot be in the future (max ${currentYear}).`
      }
    }

    if (!clubType) {
      newErrors.clubType = 'Please select a club type.'
    } else if (clubType === 'Other' && !otherClubType.trim()) {
      newErrors.otherClubType = 'Please specify your club type.'
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    setIsValidatingIdentity(true)
    try {
      const { data: nameCheck } = await supabase
        .from('clubs')
        .select('id')
        .ilike('club_name', trimmedName)
        .maybeSingle()
      if (nameCheck) {
        setClubNameStatus('taken')
        setErrors({ clubName: 'A club with this name is already registered.' })
        return
      }

      const { data: userClubCheck } = await supabase
        .from('clubs')
        .select('id')
        .ilike('username', clubUsername)
        .maybeSingle()
      if (userClubCheck) {
        setUsernameStatus('taken')
        setErrors({ clubUsername: 'Username is already taken.' })
        return
      }

      const { data: userProfileCheck } = await supabase
        .from('profiles')
        .select('id')
        .ilike('username', clubUsername)
        .maybeSingle()
      if (userProfileCheck) {
        setUsernameStatus('taken')
        setErrors({ clubUsername: 'Username is already taken.' })
        return
      }

      setErrors({})
      setCurrentStep('institution')
    } catch (err) {
      console.warn('Final verification check issue:', err)
    } finally {
      setIsValidatingIdentity(false)
    }
  }

  const handleValidateInstitution = () => {
    const newErrors: Record<string, string> = {}
    const trimmed = stripInvisible(institution).trim()
    if (!trimmed) {
      newErrors.institution = 'Please select or specify your college or institution.'
    } else if (trimmed === 'Other') {
      newErrors.customInstitution = 'Please specify your college or institution name.'
    }
    setErrors(newErrors)
    if (Object.keys(newErrors).length === 0) {
      setCurrentStep('contact')
    }
  }

  const handleValidateContact = () => {
    const newErrors: Record<string, string> = {}
    const cleanMail = stripInvisible(clubEmail).trim().toLowerCase()
    const cleanRep = stripInvisible(repEmail).trim().toLowerCase()

    if (!cleanMail) {
      newErrors.clubEmail = 'Official club email is required.'
    } else if (!isValidEmail(cleanMail)) {
      newErrors.clubEmail = 'Please enter a valid email address.'
    } else if (cleanRep && cleanMail === cleanRep) {
      newErrors.clubEmail = 'Official club email cannot be the same as representative email.'
    } else if (!clubEmailVerified) {
      newErrors.clubEmail = 'Please verify your official club email with the 6-digit OTP code before proceeding.'
    }

    if (officialClubPhone.trim() && !isValidPhone(officialClubPhone)) {
      newErrors.officialClubPhone = 'Please enter a valid phone number (10-15 digits).'
    }

    setErrors(newErrors)
    if (Object.keys(newErrors).length === 0) {
      setCurrentStep('representative')
    }
  }

  const handleValidateRepresentative = () => {
    const newErrors: Record<string, string> = {}
    if (!stripInvisible(repFirstName).trim()) {
      newErrors.repFirstName = 'First name is required.'
    }
    if (!stripInvisible(repLastName).trim()) {
      newErrors.repLastName = 'Last name is required.'
    }
    if (!repDesignation) {
      newErrors.repDesignation = 'Please select representative designation.'
    } else if (repDesignation === 'Other' && !stripInvisible(repCustomDesignation).trim()) {
      newErrors.repCustomDesignation = 'Please specify designation.'
    }

    const cleanRepMail = stripInvisible(repEmail).trim().toLowerCase()
    const cleanClubMail = stripInvisible(clubEmail).trim().toLowerCase()

    if (!cleanRepMail) {
      newErrors.repEmail = 'Representative email is required.'
    } else if (!isValidEmail(cleanRepMail)) {
      newErrors.repEmail = 'Please enter a valid email address.'
    } else if (cleanClubMail && cleanRepMail === cleanClubMail) {
      newErrors.repEmail = 'Representative email cannot be the same as official club email.'
    } else if (!repEmailVerified) {
      newErrors.repEmail = 'Please verify your representative email with the 6-digit OTP code before proceeding.'
    }

    if (!stripInvisible(repPhone).trim()) {
      newErrors.repPhone = 'Representative phone number is required.'
    } else if (!isValidPhone(repPhone)) {
      newErrors.repPhone = 'Please enter a valid phone number (10-15 digits).'
    }

    setErrors(newErrors)
    if (Object.keys(newErrors).length === 0) {
      setCurrentStep('faculty')
    }
  }

  const handleValidateFaculty = () => {
    const newErrors: Record<string, string> = {}
    if (facultyEmail.trim() && !isValidEmail(facultyEmail)) {
      newErrors.facultyEmail = 'Please enter a valid faculty email address.'
    }
    if (facultyPhone.trim() && !isValidPhone(facultyPhone)) {
      newErrors.facultyPhone = 'Please enter a valid phone number.'
    }

    setErrors(newErrors)
    if (Object.keys(newErrors).length === 0) {
      setCurrentStep('about')
    }
  }

  const handleValidateAbout = () => {
    const newErrors: Record<string, string> = {}
    const trimmedDesc = stripInvisible(description).trim()
    if (!trimmedDesc) {
      newErrors.description = 'Club description is required.'
    } else if (trimmedDesc.length < 20) {
      newErrors.description = 'Description must be at least 20 characters.'
    }

    if (activities.length === 0) {
      newErrors.activities = 'Please select at least one primary activity.'
    } else if (activities.includes('Other') && !stripInvisible(customActivity).trim()) {
      newErrors.customActivity = 'Please specify custom activity.'
    }

    setErrors(newErrors)
    if (Object.keys(newErrors).length === 0) {
      setCurrentStep('online')
    }
  }

  const handleValidateOnline = () => {
    setErrors({})
    setCurrentStep('location')
  }

  const handleValidateLocation = () => {
    const newErrors: Record<string, string> = {}
    if (latitude === null || longitude === null) {
      newErrors.location = 'Please pin your club location on the map.'
    }
    if (!stripInvisible(city).trim()) {
      newErrors.city = 'City is required.'
    }
    if (!stripInvisible(state).trim()) {
      newErrors.state = 'State / Region is required.'
    }

    setErrors(newErrors)
    if (Object.keys(newErrors).length === 0) {
      setCurrentStep('verification')
    }
  }

  const handleValidateVerification = () => {
    const newErrors: Record<string, string> = {}
    if (!proofClubType) {
      newErrors.proofClubType = 'Please select the proof document type.'
    }
    if (!proofClubFile && !proofClubFileName) {
      newErrors.proofClub = 'Please upload a proof of club or affiliation document.'
    }

    setErrors(newErrors)
    if (Object.keys(newErrors).length === 0) {
      setCurrentStep('declaration')
    }
  }

  // Final Registration Submission with Offline Fallback
  const handleFinalSubmit = async () => {
    const newErrors: Record<string, string> = {}
    if (!logo) {
      newErrors.logo = 'Club logo is mandatory.'
      setCurrentStep('logo')
      setFileError('Club logo is required to complete registration.')
      setErrors(newErrors)
      return
    }
    if (!confirmAccurate) {
      newErrors.confirmAccurate = 'Please confirm the accuracy of the provided information.'
    }
    if (!agreeTerms) {
      newErrors.agreeTerms = "Please agree to ISAAC's Terms & Privacy Policy."
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    const cleanClub = stripInvisible(clubEmail).trim().toLowerCase()
    const cleanRep = stripInvisible(repEmail).trim().toLowerCase()

    if (cleanClub === cleanRep) {
      newErrors.repEmail = 'Representative email cannot be the same as official club email.'
      setCurrentStep('representative')
      setErrors(newErrors)
      return
    }

    if (!clubEmailVerified) {
      newErrors.clubEmail = 'Official club email must be verified with the 6-digit OTP code.'
      setCurrentStep('contact')
      setErrors(newErrors)
      return
    }
    if (!repEmailVerified) {
      newErrors.repEmail = 'Representative email must be verified with the 6-digit OTP code.'
      setCurrentStep('representative')
      setErrors(newErrors)
      return
    }

    setIsSubmitting(true)
    setSubmitError(null)

    const tempPassword = generateTempPassword()
    const passwordHash = await hashPassword(tempPassword)

    const payload = {
      club_name: stripInvisible(clubName).trim(),
      username: sanitizeUsername(clubUsername),
      short_name: stripInvisible(clubAcronym).trim() || null,
      est_year: sanitizeYear(establishedYear) || null,
      club_type: clubType === 'Other' ? stripInvisible(otherClubType).trim() : clubType,
      institution: stripInvisible(institution).trim(),
      institution_website: stripInvisible(institutionWebsite).trim() || null,
      club_email: stripInvisible(clubEmail).trim().toLowerCase(),
      club_email_verified: true,
      official_club_phone: stripInvisible(officialClubPhone).trim() || null,
      rep_first_name: stripInvisible(repFirstName).trim(),
      rep_middle_name: stripInvisible(repMiddleName).trim() || null,
      rep_last_name: stripInvisible(repLastName).trim(),
      rep_designation: repDesignation === 'Other' ? stripInvisible(repCustomDesignation).trim() : repDesignation,
      rep_custom_designation: repDesignation === 'Other' ? stripInvisible(repCustomDesignation).trim() : null,
      rep_email: stripInvisible(repEmail).trim().toLowerCase(),
      rep_email_verified: true,
      rep_phone: stripInvisible(repPhone).trim(),
      faculty_name: stripInvisible(facultyName).trim() || null,
      faculty_email: stripInvisible(facultyEmail).trim().toLowerCase() || null,
      faculty_phone: stripInvisible(facultyPhone).trim() || null,
      description: stripInvisible(description).trim(),
      vision_mission: stripInvisible(visionMission).trim() || null,
      motto_tagline: stripInvisible(mottoTagline).trim() || null,
      activities: activities,
      custom_activity: stripInvisible(customActivity).trim() || null,
      areas_of_interest: stripInvisible(areasOfInterest).trim() || null,
      website: stripInvisible(website).trim() || null,
      instagram: stripInvisible(instagram).trim() || null,
      linkedin: stripInvisible(linkedin).trim() || null,
      youtube: stripInvisible(youtube).trim() || null,
      facebook: stripInvisible(facebook).trim() || null,
      discord: stripInvisible(discord).trim() || null,
      github: stripInvisible(github).trim() || null,
      other_social_link: stripInvisible(otherSocialLink).trim() || null,
      latitude: latitude ?? 20.5937,
      longitude: longitude ?? 78.9629,
      city: stripInvisible(city).trim(),
      state: stripInvisible(state).trim(),
      country: stripInvisible(country).trim() || 'India',
      zip_code: stripInvisible(zipCode).trim() || null,
      address: stripInvisible(address).trim() || null,
      proof_club_type: proofClubType,
      status: 'pending',
      verified: false,
      must_change_password: true,
      password_hash: passwordHash,
    }

    const delay = (ms: number) => new Promise((res) => setTimeout(res, ms))

    if (navigator.onLine) {
      try {
        let logoUrl = null
        let bannerUrl = null
        let proofClubDocUrl = null
        let proofRepDocUrl = null
        let additionalDocUrl = null

        // Stage 1: Upload Logo
        setSubmitStatusText('Uploading Club Logo...')
        setSubmitProgress(18)
        await delay(250)

        if (logo && logo.startsWith('data:image/')) {
          const logoBlob = await (await fetch(logo)).blob()
          const logoPath = `logos/${payload.username}-${Date.now()}.png`
          const { error: logoErr } = await supabase.storage
            .from('club-assets')
            .upload(logoPath, logoBlob, { contentType: 'image/png', upsert: true })
          if (!logoErr) {
            const { data } = supabase.storage.from('club-assets').getPublicUrl(logoPath)
            logoUrl = data.publicUrl
          }
        }
        setSubmitProgress(35)
        await delay(200)

        // Stage 2: Upload Banner
        setSubmitStatusText('Uploading Club Banner...')
        setSubmitProgress(50)
        await delay(250)

        if (banner && banner.startsWith('data:image/')) {
          const bannerBlob = await (await fetch(banner)).blob()
          const bannerPath = `banners/${payload.username}-${Date.now()}.png`
          const { error: bannerErr } = await supabase.storage
            .from('club-assets')
            .upload(bannerPath, bannerBlob, { contentType: 'image/png', upsert: true })
          if (!bannerErr) {
            const { data } = supabase.storage.from('club-assets').getPublicUrl(bannerPath)
            bannerUrl = data.publicUrl
          }
        }
        setSubmitProgress(65)
        await delay(200)

        // Stage 3: Upload Proof Documents
        setSubmitStatusText('Uploading Verification Proof...')
        setSubmitProgress(78)
        await delay(250)

        if (proofClubFile) {
          const safeName = proofClubFile.name.replace(/[^a-zA-Z0-9.-]/g, '_')
          const proofPath = `documents/${payload.username}-proof-${Date.now()}-${safeName}`
          const { error: proofErr } = await supabase.storage
            .from('club-assets')
            .upload(proofPath, proofClubFile, { contentType: proofClubFile.type, upsert: true })
          if (!proofErr) {
            const { data } = supabase.storage.from('club-assets').getPublicUrl(proofPath)
            proofClubDocUrl = data.publicUrl
          }
        }

        if (proofRepFile) {
          const safeName = proofRepFile.name.replace(/[^a-zA-Z0-9.-]/g, '_')
          const repProofPath = `documents/${payload.username}-rep-${Date.now()}-${safeName}`
          const { error: repErr } = await supabase.storage
            .from('club-assets')
            .upload(repProofPath, proofRepFile, { contentType: proofRepFile.type, upsert: true })
          if (!repErr) {
            const { data } = supabase.storage.from('club-assets').getPublicUrl(repProofPath)
            proofRepDocUrl = data.publicUrl
          }
        }

        if (additionalDocFile) {
          const safeName = additionalDocFile.name.replace(/[^a-zA-Z0-9.-]/g, '_')
          const addDocPath = `documents/${payload.username}-add-${Date.now()}-${safeName}`
          const { error: addErr } = await supabase.storage
            .from('club-assets')
            .upload(addDocPath, additionalDocFile, { contentType: additionalDocFile.type, upsert: true })
          if (!addErr) {
            const { data } = supabase.storage.from('club-assets').getPublicUrl(addDocPath)
            additionalDocUrl = data.publicUrl
          }
        }
        setSubmitProgress(88)
        await delay(200)

        // Stage 4: Register in database
        setSubmitStatusText('Saving Registry & Encrypted Credentials...')
        setSubmitProgress(94)

        const { error: insertErr } = await supabase
          .from('clubs')
          .insert({
            ...payload,
            logo: logoUrl,
            banner: bannerUrl,
            proof_club_doc_url: proofClubDocUrl,
            proof_rep_doc_url: proofRepDocUrl,
            additional_doc_url: additionalDocUrl
          })
          .select()
          .maybeSingle()

        if (insertErr) {
          throw insertErr
        }

        // Stage 5: Dispatch secure credentials transmission to both emails
        setSubmitStatusText('Dispatching Access Credentials...')
        setSubmitProgress(98)
        await delay(300)

        try {
          await dispatchClubCredentialsEmail({
            clubName: payload.club_name,
            identifier: payload.rep_email,
            tempPassword,
            clubEmail: payload.club_email,
            repEmail: payload.rep_email,
          })
        } catch (mailErr) {
          console.error('Failed to dispatch credentials email:', mailErr)
        }

        setSubmitStatusText('Registration Complete!')
        setSubmitProgress(100)
        await delay(300)

        // Clean draft storage
        localStorage.removeItem(DRAFT_KEY)
        sessionStorage.setItem(
          'isaac_reg_success_msg',
          `Registration submitted! Access credentials have been dispatched to ${payload.rep_email} and ${payload.club_email}. Please check your inbox and sign in below.`
        )

        // Advance to success screen (Do NOT auto-login, require credentials login)
        setCurrentStep('success')
        if (onComplete) onComplete(payload.username)
      } catch (err: any) {
        console.error('Final registration failed:', err)
        setSubmitError(err.message || 'Database registration failed. Please review your information.')
      } finally {
        setIsSubmitting(false)
      }
    } else {
      // Offline fallback: simulate upload progress and store to queue
      try {
        setSubmitStatusText('Saving Club Data Locally...')
        setSubmitProgress(35)
        await delay(300)
        setSubmitStatusText('Queueing Assets for Automatic Sync...')
        setSubmitProgress(75)
        await delay(300)

        localStorage.setItem(
          'isaac_club_pending_submission',
          JSON.stringify({
            payload,
            logo,
            banner,
            submittedAt: Date.now()
          })
        )

        // Set logged-in session for Club Admin
        localStorage.setItem('isaac_logged_in', 'true')
        localStorage.setItem('isaac_role', 'Club Admin')
        localStorage.setItem('isaac_username', payload.username)
        localStorage.setItem('isaac_fullname', payload.club_name)
        localStorage.setItem('isaac_institution', payload.institution)
        localStorage.setItem('isaac_email', payload.rep_email)
        localStorage.setItem('isaac_est_year', payload.est_year || '')
        localStorage.setItem('isaac_onboarded', 'true')

        setSubmitStatusText('Complete!')
        setSubmitProgress(100)
        await delay(250)

        localStorage.removeItem(DRAFT_KEY)
        setCurrentStep('success')
      } catch (e) {
        console.warn('Could not store offline payload:', e)
      } finally {
        setIsSubmitting(false)
      }
    }
  }

  // File processing for Logo and Banner Cropper
  const processImageFile = (file: File, mode: 'logo' | 'banner') => {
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
      if (mode === 'logo') {
        setRawLogoSrc(reader.result as string)
      } else {
        setRawBannerSrc(reader.result as string)
      }
      setCropperMode(mode)
      setShowCropper(true)
    }
    reader.readAsDataURL(file)
  }


  return (
    <div className="club-onboarding-container">
      {!hasStarted ? (
        /* ── WELCOME SCREEN ── */
        <div className="club-welcome-screen">
          <div className="club-welcome-content">
            <h1 className="club-welcome-title">
              <span>Welcome to ISAAC.</span>
              <span className="club-welcome-subtitle">Let’s get your club on board.</span>
            </h1>
            <button
              type="button"
              className="club-start-btn"
              onClick={() => {
                setHasStarted(true)
                setCurrentStep('logo')
              }}
            >
              <span>Let's Start</span>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" className="club-start-arrow">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </button>
          </div>
        </div>
      ) : currentStep === 'success' ? (
        /* ── SUCCESS SCREEN ── */
        <div className="club-step-screen" key="step-success">
          <div className="club-step-container club-success-container">
            <div className="club-success-icon-wrap">
              <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="#38ef7d" strokeWidth="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </div>
            <h1 className="club-step-title">Registration Submitted!</h1>
            <p className="club-step-desc">
              Your club application for <strong>{clubName}</strong> is now registered.
              {!isOnline && (
                <span className="club-offline-alert">
                  <br />
                  Note: You are currently offline. Your application is saved securely and will automatically sync once your connection is restored.
                </span>
              )}
            </p>
            <div className="club-credentials-notice">
              <div className="club-credentials-notice-icon">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                  <polyline points="22,6 12,13 2,6" />
                </svg>
              </div>
              <div className="club-credentials-notice-content">
                <span className="club-credentials-notice-title">Security Credentials Dispatched</span>
                <p className="club-credentials-notice-desc">
                  Your club management access key and login credentials have been dispatched to both registered addresses: <strong>{clubEmail}</strong> and <strong>{repEmail}</strong>.<br />
                  Please inspect your inbox (and spam folder) for your access details.
                </p>
              </div>
            </div>

            <div className="club-success-summary-card">
              <div className="club-success-row">
                <span className="club-success-label">Club Handle:</span>
                <span className="club-success-value">@{clubUsername}</span>
              </div>
              <div className="club-success-row">
                <span className="club-success-label">Institution:</span>
                <span className="club-success-value">{institution}</span>
              </div>
              <div className="club-success-row">
                <span className="club-success-label">Representative:</span>
                <span className="club-success-value">{repFirstName} {repLastName}</span>
              </div>
              <div className="club-success-row">
                <span className="club-success-label">First Login Requirement:</span>
                <span className="club-success-badge" style={{ color: '#eab308', background: 'rgba(234,179,8,0.1)', borderColor: 'rgba(234,179,8,0.3)' }}>Set Permanent Password</span>
              </div>
            </div>

            <button
              type="button"
              className="club-nav-btn club-nav-continue"
              style={{ marginTop: 16, width: '100%', justifyContent: 'center' }}
              onClick={goToLoginPortal}
            >
              <span>Proceed to Login Portal</span>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </button>
          </div>
        </div>
      ) : (
        /* ── ACTIVE STEP CONTENT ── */
        <div className="club-step-wrapper">

          {/* ── STEP 1: LOGO ── */}
          {currentStep === 'logo' && (
            <div className="club-step-screen" key="step-logo">
              <div className="club-step-container">
                <div className="club-step-header">
                  <h1 className="club-step-title">Let's Start with your Club Logo First</h1>
                  <div className="club-guidelines-box">
                    <span className="club-guidelines-title">Logo Guidelines (Required)</span>
                    <div className="club-guidelines-specs">
                      <span>Square Aspect (1:1)</span>
                      <span className="club-guidelines-dot">•</span>
                      <span>Min 400 × 400px</span>
                      <span className="club-guidelines-dot">•</span>
                      <span>PNG, JPG, SVG or WEBP</span>
                      <span className="club-guidelines-dot">•</span>
                      <span>Max 5MB</span>
                    </div>
                  </div>
                </div>

                <div className="club-logo-layout">
                  <div
                    className={`club-dropzone ${isDraggingLogo ? 'dragging' : ''}`}
                    onDragOver={(e) => { e.preventDefault(); setIsDraggingLogo(true) }}
                    onDragLeave={(e) => { e.preventDefault(); setIsDraggingLogo(false) }}
                    onDrop={(e) => {
                      e.preventDefault()
                      setIsDraggingLogo(false)
                      const f = e.dataTransfer.files?.[0]
                      if (f) processImageFile(f, 'logo')
                    }}
                    onClick={() => logoInputRef.current?.click()}
                  >
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const f = e.target.files?.[0]
                        if (f) processImageFile(f, 'logo')
                      }}
                    />
                    <div className="club-dropzone-icon">
                      <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.6">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="17 8 12 3 7 8" />
                        <line x1="12" y1="3" x2="12" y2="15" />
                      </svg>
                    </div>
                    <span className="club-dropzone-title">Click to upload or drag & drop</span>
                    <span className="club-dropzone-sub">Upload your official astronomy club crest or emblem</span>
                  </div>

                  <div className="club-logo-preview-column">
                    <div className="club-logo-preview-card">
                      {logo ? (
                        <img src={logo} alt="Club Logo Preview" className="club-logo-preview-img" />
                      ) : (
                        <div className="club-preview-placeholder">
                          <span className="club-preview-text">Logo Preview</span>
                        </div>
                      )}
                    </div>
                    {logo && (
                      <div className="club-preview-actions">
                        <button type="button" className="club-preview-btn" onClick={() => { setCropperMode('logo'); setShowCropper(true); }}>
                          <span>Adjust Crop</span>
                        </button>
                        <button type="button" className="club-preview-btn club-preview-btn-remove" onClick={() => { setLogo(null); setRawLogoSrc(null); setFileError(null); }}>
                          <span>Remove</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {fileError && <span className="club-error-text">{fileError}</span>}

                <div className="club-step-footer">
                  <div />
                  <button
                    type="button"
                    className="club-nav-btn club-nav-continue"
                    onClick={() => {
                      if (!logo) {
                        setFileError('Club logo is required to proceed.')
                        return
                      }
                      setFileError(null)
                      setCurrentStep('banner')
                    }}
                  >
                    <span>Continue</span>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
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
            <div className="club-step-screen" key="step-banner">
              <div className="club-step-container">
                <div className="club-step-header">
                  <h1 className="club-step-title">Club Banner</h1>
                  <div className="club-guidelines-box">
                    <span className="club-guidelines-title">Banner Guidelines (Optional)</span>
                    <div className="club-guidelines-specs">
                      <span>Widescreen (16:9 or 3.2:1)</span>
                      <span className="club-guidelines-dot">•</span>
                      <span>Min 1200 × 400px</span>
                      <span className="club-guidelines-dot">•</span>
                      <span>Max 5MB</span>
                    </div>
                  </div>
                </div>

                <div className="club-banner-layout">
                  <div
                    className={`club-dropzone club-banner-dropzone ${isDraggingBanner ? 'dragging' : ''}`}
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
                    <div className="club-dropzone-icon">
                      <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.6">
                        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                        <circle cx="8.5" cy="8.5" r="1.5" />
                        <polyline points="21 15 16 10 5 21" />
                      </svg>
                    </div>
                    <span className="club-dropzone-title">Upload club cover banner</span>
                    <span className="club-dropzone-sub">Optional header showcase for observatory or night sky events</span>
                  </div>

                  <div className="club-banner-preview-wrapper">
                    {banner ? (
                      <div className="club-banner-preview-card">
                        <img src={banner} alt="Banner Preview" className="club-banner-preview-img" />
                      </div>
                    ) : (
                      <div className="club-banner-placeholder">
                        <span>Banner Preview</span>
                      </div>
                    )}
                    {banner && (
                      <div className="club-preview-actions">
                        <button type="button" className="club-preview-btn" onClick={() => { setCropperMode('banner'); setShowCropper(true); }}>
                          <span>Adjust Crop</span>
                        </button>
                        <button type="button" className="club-preview-btn club-preview-btn-remove" onClick={() => { setBanner(null); setRawBannerSrc(null); }}>
                          <span>Remove</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="club-step-footer">
                  <button type="button" className="club-nav-btn club-nav-back" onClick={() => setCurrentStep('logo')}>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="19" y1="12" x2="5" y2="12" />
                      <polyline points="12 19 5 12 12 5" />
                    </svg>
                    <span>Back</span>
                  </button>
                  <button type="button" className="club-nav-btn club-nav-continue" onClick={() => setCurrentStep('identity')}>
                    <span>{banner ? 'Continue' : 'Skip & Continue'}</span>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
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
            <div className="club-step-screen" key="step-identity">
              <div className="club-step-container">
                <div className="club-step-header">
                  <h1 className="club-step-title">Club Identity</h1>
                  <p className="club-step-desc">Enter foundational details and classifications for your club.</p>
                </div>

                <div className="club-form-grid">
                  <div className="club-form-group club-col-span-2">
                    <label className="club-form-label">
                      Club Name <span className="club-required-star">*</span>
                    </label>
                    <div className={`club-input-with-status ${errors.clubName || clubNameStatus === 'taken' ? 'input-error' : ''}`}>
                      <input
                        type="text"
                        className="club-form-input"
                        placeholder="e.g. Orion Astronomy Club"
                        value={clubName}
                        onChange={(e) => handleClubNameChange(e.target.value)}
                        maxLength={80}
                      />
                      <div className="club-input-inline-status">
                        {clubNameStatus === 'checking' && <span className="club-status-spinner" />}
                        {clubNameStatus === 'available' && clubName.trim().length >= 2 && !errors.clubName && (
                          <svg className="club-status-icon available" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        )}
                        {(clubNameStatus === 'taken' || errors.clubName) && (
                          <svg className="club-status-icon error" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5">
                            <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                          </svg>
                        )}
                      </div>
                    </div>
                    {errors.clubName ? (
                      <span className="club-error-text">{errors.clubName}</span>
                    ) : clubNameStatus === 'taken' ? (
                      <span className="club-error-text">{clubNameMessage || 'A club with this name is already registered.'}</span>
                    ) : clubNameStatus === 'available' && clubName.trim().length >= 2 ? (
                      <span className="club-field-status available">Club name is available.</span>
                    ) : null}
                  </div>

                  <div className="club-form-group club-col-span-2">
                    <label className="club-form-label">
                      Club Username <span className="club-required-star">*</span>
                    </label>
                    <div className={`club-username-input-wrap ${errors.clubUsername || usernameStatus === 'taken' || usernameStatus === 'invalid' || usernameStatus === 'reserved' ? 'input-error' : ''}`}>
                      <span className="club-username-prefix">isaac.org/club/</span>
                      <input
                        type="text"
                        className="club-form-input club-username-field"
                        placeholder="orion_astronomy"
                        value={clubUsername}
                        onChange={(e) => handleUsernameChange(e.target.value)}
                        maxLength={30}
                        autoComplete="off"
                        spellCheck={false}
                      />
                      <div className="club-input-inline-status">
                        {usernameStatus === 'checking' && <span className="club-status-spinner" />}
                        {usernameStatus === 'available' && !errors.clubUsername && (
                          <svg className="club-status-icon available" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        )}
                        {(usernameStatus === 'taken' || usernameStatus === 'invalid' || usernameStatus === 'reserved' || errors.clubUsername) && (
                          <svg className="club-status-icon error" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5">
                            <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                          </svg>
                        )}
                      </div>
                    </div>
                    {errors.clubUsername ? (
                      <span className="club-error-text">{errors.clubUsername}</span>
                    ) : usernameStatus === 'checking' ? (
                      <span className="club-field-status checking">{usernameMessage}</span>
                    ) : usernameStatus === 'available' ? (
                      <span className="club-field-status available">{usernameMessage}</span>
                    ) : usernameStatus === 'taken' || usernameStatus === 'invalid' || usernameStatus === 'reserved' ? (
                      <span className="club-error-text">{usernameMessage}</span>
                    ) : (
                      <span className="club-field-hint">Only lowercase letters, numbers, and underscores (3-30 chars).</span>
                    )}
                  </div>

                  <div className="club-form-group">
                    <label className="club-form-label">
                      Club Acronym / Short Name <span className="club-optional-tag">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      className="club-form-input"
                      placeholder="e.g. OAC"
                      value={clubAcronym}
                      maxLength={15}
                      onChange={(e) => setClubAcronym(stripInvisible(e.target.value).slice(0, 15))}
                    />
                  </div>

                  <div className="club-form-group">
                    <label className="club-form-label">
                      Year Established <span className="club-optional-tag">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={4}
                      className={`club-form-input ${errors.establishedYear ? 'input-error' : ''}`}
                      placeholder={`e.g. ${new Date().getFullYear() - 3}`}
                      value={establishedYear}
                      onChange={(e) => handleYearChange(e.target.value)}
                    />
                    {errors.establishedYear && <span className="club-error-text">{errors.establishedYear}</span>}
                  </div>

                  <div className="club-form-group club-col-span-2">
                    <label className="club-form-label">
                      Club Type <span className="club-required-star">*</span>
                    </label>
                    <Dropdown<string>
                      options={CLUB_TYPE_OPTIONS}
                      value={clubType || null}
                      onChange={(val) => {
                        setClubType(val)
                        if (errors.clubType) setErrors((prev) => ({ ...prev, clubType: '' }))
                      }}
                      placeholder="Select your club type"
                      error={!!errors.clubType}
                      className="club-custom-dropdown"
                    />
                    {errors.clubType && <span className="club-error-text">{errors.clubType}</span>}
                  </div>

                  {clubType === 'Other' && (
                    <div className="club-form-group club-col-span-2 club-other-type-animate">
                      <label className="club-form-label">
                        Please specify club type <span className="club-required-star">*</span>
                      </label>
                      <input
                        type="text"
                        className={`club-form-input ${errors.otherClubType ? 'input-error' : ''}`}
                        placeholder="e.g. Independent Astronomy Society, Observatory, Non-profit"
                        value={otherClubType}
                        maxLength={100}
                        onChange={(e) => {
                          const cleaned = stripInvisible(e.target.value)
                          setOtherClubType(cleaned)
                          if (errors.otherClubType) setErrors((prev) => ({ ...prev, otherClubType: '' }))
                        }}
                      />
                      {errors.otherClubType && <span className="club-error-text">{errors.otherClubType}</span>}
                    </div>
                  )}
                </div>

                <div className="club-step-footer">
                  <button type="button" className="club-nav-btn club-nav-back" onClick={() => setCurrentStep('banner')}>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />
                    </svg>
                    <span>Back</span>
                  </button>
                  <button type="button" className="club-nav-btn club-nav-continue" onClick={handleValidateIdentity} disabled={isValidatingIdentity}>
                    <span>{isValidatingIdentity ? 'Verifying...' : 'Continue'}</span>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 4: INSTITUTION / AFFILIATION ── */}
          {currentStep === 'institution' && (
            <div className="club-step-screen" key="step-institution">
              <div className="club-step-container">
                <div className="club-step-header">
                  <h1 className="club-step-title">Institution / Affiliation</h1>
                  <p className="club-step-desc">Enter the college, university, or academic institute your club belongs to.</p>
                </div>

                <div className="club-form-grid">
                  <div className="club-form-group club-col-span-2">
                    <label className="club-form-label">
                      College / Institution Name <span className="club-required-star">*</span>
                    </label>
                    <Dropdown<string>
                      options={PRESET_COLLEGES}
                      value={PRESET_COLLEGES.includes(institution) ? institution : (institution ? 'Other' : null)}
                      onChange={(val) => {
                        setInstitution(val)
                        if (errors.institution) setErrors((prev) => ({ ...prev, institution: '' }))
                      }}
                      placeholder="Select or search your college/institution"
                      searchable={true}
                      searchPlaceholder="Search 450+ colleges..."
                      hasOtherOption={true}
                      otherLabel="Other (Specify Institution Below)"
                      onOtherSelect={() => {
                        setInstitution('Other')
                        if (errors.institution) setErrors((prev) => ({ ...prev, institution: '' }))
                      }}
                      error={!!errors.institution}
                      className="club-custom-dropdown"
                    />
                    {errors.institution && <span className="club-error-text">{errors.institution}</span>}
                  </div>

                  {(institution === 'Other' || (!PRESET_COLLEGES.includes(institution) && institution.trim().length > 0)) && (
                    <div className="club-form-group club-col-span-2 club-other-type-animate">
                      <label className="club-form-label">
                        Specify College / Institution Name <span className="club-required-star">*</span>
                      </label>
                      <input
                        type="text"
                        className={`club-form-input ${errors.customInstitution ? 'input-error' : ''}`}
                        placeholder="e.g. Indian Institute of Technology Bombay"
                        value={institution === 'Other' ? '' : institution}
                        onChange={(e) => {
                          const cleaned = stripInvisible(e.target.value)
                          setInstitution(cleaned || 'Other')
                          if (errors.customInstitution || errors.institution) {
                            setErrors((prev) => ({ ...prev, customInstitution: '', institution: '' }))
                          }
                        }}
                        autoFocus={institution === 'Other'}
                      />
                      {errors.customInstitution && <span className="club-error-text">{errors.customInstitution}</span>}
                    </div>
                  )}

                  <div className="club-form-group club-col-span-2">
                    <label className="club-form-label">
                      Institution Website <span className="club-optional-tag">(Optional)</span>
                    </label>
                    <input
                      type="url"
                      className="club-form-input"
                      placeholder="https://www.iitb.ac.in"
                      value={institutionWebsite}
                      onChange={(e) => setInstitutionWebsite(stripInvisible(e.target.value))}
                    />
                  </div>
                </div>

                <div className="club-step-footer">
                  <button type="button" className="club-nav-btn club-nav-back" onClick={() => setCurrentStep('identity')}>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />
                    </svg>
                    <span>Back</span>
                  </button>
                  <button type="button" className="club-nav-btn club-nav-continue" onClick={handleValidateInstitution}>
                    <span>Continue</span>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 5: CONTACT INFORMATION ── */}
          {currentStep === 'contact' && (
            <div className="club-step-screen" key="step-contact">
              <div className="club-step-container">
                <div className="club-step-header">
                  <h1 className="club-step-title">Club Contact Information</h1>
                  <p className="club-step-desc">Official channels for public outreach, network coordination, and inquiries.</p>
                </div>

                <div className="club-form-grid">
                  <div className="club-form-group club-col-span-2">
                    <label className="club-form-label">
                      Official Club Email <span className="club-required-star">*</span>
                    </label>
                    <input
                      type="email"
                      className={`club-form-input ${errors.clubEmail ? 'input-error' : ''}`}
                      placeholder="astronomy@institution.edu"
                      value={clubEmail}
                      disabled={clubEmailVerified}
                      onChange={(e) => {
                        const val = stripInvisible(e.target.value)
                        setClubEmail(val)
                        if (clubEmailVerified) setClubEmailVerified(false)
                        if (clubOtpSent) setClubOtpSent(false)
                        setClubOtpError(null)
                        setClubOtpNotice(null)
                        const cleanRep = stripInvisible(repEmail).trim().toLowerCase()
                        if (val.trim() && cleanRep && val.trim().toLowerCase() === cleanRep) {
                          setErrors((prev) => ({ ...prev, clubEmail: 'Official club email cannot be the same as representative email.' }))
                        } else if (errors.clubEmail) {
                          setErrors((prev) => ({ ...prev, clubEmail: '' }))
                        }
                      }}
                    />
                    {errors.clubEmail && <span className="club-error-text">{errors.clubEmail}</span>}

                    {/* Email Verification Box */}
                    <div className="club-otp-wrapper">
                      {clubEmailVerified ? (
                        <div className="club-verified-pill">
                          <span className="club-verified-pill-text">
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                            Official Club Email Verified
                          </span>
                          <button
                            type="button"
                            className="club-change-email-btn"
                            onClick={() => {
                              setClubEmailVerified(false)
                              setClubOtpSent(false)
                              setClubOtpNotice(null)
                              setClubOtpError(null)
                            }}
                          >
                            Change Email
                          </button>
                        </div>
                      ) : (
                        !clubOtpSent ? (
                          <div className="club-otp-send-action">
                            <span className="club-otp-hint">A 6-digit verification code will be sent to this email address.</span>
                            <button
                              type="button"
                              className="club-otp-trigger-btn"
                              disabled={
                                !isValidEmail(clubEmail) ||
                                isSendingClubOtp ||
                                clubOtpCooldown > 0 ||
                                (!!repEmail.trim() && clubEmail.trim().toLowerCase() === repEmail.trim().toLowerCase())
                              }
                              onClick={handleSendClubOtp}
                            >
                              {isSendingClubOtp ? 'Dispatching...' : clubOtpCooldown > 0 ? `Resend in ${clubOtpCooldown}s` : 'Send Verification Code'}
                            </button>
                            {clubOtpError && <span className="club-otp-error-msg" style={{ width: '100%', marginTop: '8px' }}>{clubOtpError}</span>}
                          </div>
                        ) : (
                          <div className="club-otp-input-card">
                            <div className="club-otp-hint">
                              Enter the 6-digit code sent to <strong>{clubEmail}</strong>:
                            </div>
                            <div className="club-otp-slots-container">
                              <CodeSlots
                                length={6}
                                value={clubOtpCode}
                                status={clubOtpStatus}
                                onChange={(code) => {
                                  setClubOtpCode(code)
                                  if (clubOtpStatus !== 'idle') setClubOtpStatus('idle')
                                  if (clubOtpError) setClubOtpError(null)
                                }}
                                onComplete={async (code) => {
                                  await handleVerifyClubOtp(code)
                                }}
                                accentColor="#fcfeed"
                                inkColor="#fcfeed"
                                slotColor="rgba(255, 255, 255, 0.08)"
                                digitColor="#050608"
                                dangerColor="#ff453a"
                                slotSize={44}
                                gap={8}
                                radius={10}
                                disabled={isVerifyingClubOtp || clubOtpStatus === 'success'}
                                autoFocus
                              />
                              <div className="club-otp-slots-actions">
                                <button
                                  type="button"
                                  className="club-otp-verify-btn"
                                  disabled={clubOtpCode.length !== 6 || isVerifyingClubOtp || clubOtpStatus === 'success'}
                                  onClick={() => handleVerifyClubOtp()}
                                >
                                  {isVerifyingClubOtp ? 'Verifying...' : clubOtpStatus === 'success' ? 'Verified!' : 'Verify'}
                                </button>
                                <button
                                  type="button"
                                  className="club-otp-resend-btn"
                                  disabled={clubOtpCooldown > 0 || isSendingClubOtp || clubOtpStatus === 'success'}
                                  onClick={handleSendClubOtp}
                                >
                                  {clubOtpCooldown > 0 ? `Resend in ${clubOtpCooldown}s` : 'Resend Code'}
                                </button>
                              </div>
                            </div>
                            {clubOtpNotice && <div className="club-otp-notice-msg">{clubOtpNotice}</div>}
                            {clubOtpError && <span className="club-otp-error-msg">{clubOtpError}</span>}
                          </div>
                        )
                      )}
                    </div>
                  </div>

                  <div className="club-form-group club-col-span-2">
                    <label className="club-form-label">
                      Official Club Phone Number <span className="club-optional-tag">(Optional)</span>
                    </label>
                    <input
                      type="tel"
                      className={`club-form-input ${errors.officialClubPhone ? 'input-error' : ''}`}
                      placeholder="+91 98765 43210"
                      value={officialClubPhone}
                      onChange={(e) => {
                        setOfficialClubPhone(stripInvisible(e.target.value))
                        if (errors.officialClubPhone) setErrors((prev) => ({ ...prev, officialClubPhone: '' }))
                      }}
                    />
                    {errors.officialClubPhone && <span className="club-error-text">{errors.officialClubPhone}</span>}
                  </div>
                </div>

                <div className="club-step-footer">
                  <button type="button" className="club-nav-btn club-nav-back" onClick={() => setCurrentStep('institution')}>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />
                    </svg>
                    <span>Back</span>
                  </button>
                  <button type="button" className="club-nav-btn club-nav-continue" onClick={handleValidateContact}>
                    <span>Continue</span>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 6: REPRESENTATIVE ── */}
          {currentStep === 'representative' && (
            <div className="club-step-screen" key="step-representative">
              <div className="club-step-container">
                <div className="club-step-header">
                  <h1 className="club-step-title">Club Representative</h1>
                  <p className="club-step-desc">Enter the primary student head or coordinator managing this club registration.</p>
                </div>

                <div className="club-form-grid">
                  <div className="club-form-group">
                    <label className="club-form-label">
                      First Name <span className="club-required-star">*</span>
                    </label>
                    <input
                      type="text"
                      className={`club-form-input ${errors.repFirstName ? 'input-error' : ''}`}
                      placeholder="e.g. Aryan"
                      value={repFirstName}
                      onChange={(e) => {
                        setRepFirstName(stripInvisible(e.target.value))
                        if (errors.repFirstName) setErrors((prev) => ({ ...prev, repFirstName: '' }))
                      }}
                    />
                    {errors.repFirstName && <span className="club-error-text">{errors.repFirstName}</span>}
                  </div>

                  <div className="club-form-group">
                    <label className="club-form-label">
                      Middle Name <span className="club-optional-tag">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      className="club-form-input"
                      placeholder="e.g. Kumar"
                      value={repMiddleName}
                      onChange={(e) => setRepMiddleName(stripInvisible(e.target.value))}
                    />
                  </div>

                  <div className="club-form-group club-col-span-2">
                    <label className="club-form-label">
                      Last Name <span className="club-required-star">*</span>
                    </label>
                    <input
                      type="text"
                      className={`club-form-input ${errors.repLastName ? 'input-error' : ''}`}
                      placeholder="e.g. Sharma"
                      value={repLastName}
                      onChange={(e) => {
                        setRepLastName(stripInvisible(e.target.value))
                        if (errors.repLastName) setErrors((prev) => ({ ...prev, repLastName: '' }))
                      }}
                    />
                    {errors.repLastName && <span className="club-error-text">{errors.repLastName}</span>}
                  </div>

                  <div className="club-form-group club-col-span-2">
                    <label className="club-form-label">
                      Designation <span className="club-required-star">*</span>
                    </label>
                    <Dropdown<string>
                      options={DESIGNATION_OPTIONS}
                      value={repDesignation || null}
                      onChange={(val) => {
                        setRepDesignation(val)
                        if (errors.repDesignation) setErrors((prev) => ({ ...prev, repDesignation: '' }))
                      }}
                      placeholder="Select representative role"
                      error={!!errors.repDesignation}
                      className="club-custom-dropdown"
                    />
                    {errors.repDesignation && <span className="club-error-text">{errors.repDesignation}</span>}
                  </div>

                  {repDesignation === 'Other' && (
                    <div className="club-form-group club-col-span-2 club-other-type-animate">
                      <label className="club-form-label">
                        Please specify designation <span className="club-required-star">*</span>
                      </label>
                      <input
                        type="text"
                        className={`club-form-input ${errors.repCustomDesignation ? 'input-error' : ''}`}
                        placeholder="e.g. Technical Director, Convener"
                        value={repCustomDesignation}
                        onChange={(e) => {
                          setRepCustomDesignation(stripInvisible(e.target.value))
                          if (errors.repCustomDesignation) setErrors((prev) => ({ ...prev, repCustomDesignation: '' }))
                        }}
                      />
                      {errors.repCustomDesignation && <span className="club-error-text">{errors.repCustomDesignation}</span>}
                    </div>
                  )}

                  <div className="club-form-group club-col-span-2">
                    <label className="club-form-label">
                      Representative Email <span className="club-required-star">*</span>
                    </label>
                    <input
                      type="email"
                      className={`club-form-input ${errors.repEmail ? 'input-error' : ''}`}
                      placeholder="rep@institution.edu"
                      value={repEmail}
                      disabled={repEmailVerified}
                      onChange={(e) => {
                        const val = stripInvisible(e.target.value)
                        setRepEmail(val)
                        if (repEmailVerified) setRepEmailVerified(false)
                        if (repOtpSent) setRepOtpSent(false)
                        setRepOtpError(null)
                        setRepOtpNotice(null)
                        const cleanClub = stripInvisible(clubEmail).trim().toLowerCase()
                        if (val.trim() && cleanClub && val.trim().toLowerCase() === cleanClub) {
                          setErrors((prev) => ({ ...prev, repEmail: 'Representative email cannot be the same as official club email.' }))
                        } else if (errors.repEmail) {
                          setErrors((prev) => ({ ...prev, repEmail: '' }))
                        }
                      }}
                    />
                    {errors.repEmail && <span className="club-error-text">{errors.repEmail}</span>}

                    {/* Representative Email Verification Box */}
                    <div className="club-otp-wrapper">
                      {repEmailVerified ? (
                        <div className="club-verified-pill">
                          <span className="club-verified-pill-text">
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                            Representative Email Verified
                          </span>
                          <button
                            type="button"
                            className="club-change-email-btn"
                            onClick={() => {
                              setRepEmailVerified(false)
                              setRepOtpSent(false)
                              setRepOtpNotice(null)
                              setRepOtpError(null)
                            }}
                          >
                            Change Email
                          </button>
                        </div>
                      ) : (
                        !repOtpSent ? (
                          <div className="club-otp-send-action">
                            <span className="club-otp-hint">A 6-digit verification code will be sent to the representative.</span>
                            <button
                              type="button"
                              className="club-otp-trigger-btn"
                              disabled={
                                !isValidEmail(repEmail) ||
                                isSendingRepOtp ||
                                repOtpCooldown > 0 ||
                                (!!clubEmail.trim() && repEmail.trim().toLowerCase() === clubEmail.trim().toLowerCase())
                              }
                              onClick={handleSendRepOtp}
                            >
                              {isSendingRepOtp ? 'Dispatching...' : repOtpCooldown > 0 ? `Resend in ${repOtpCooldown}s` : 'Send Verification Code'}
                            </button>
                            {repOtpError && <span className="club-otp-error-msg" style={{ width: '100%', marginTop: '8px' }}>{repOtpError}</span>}
                          </div>
                        ) : (
                          <div className="club-otp-input-card">
                            <div className="club-otp-hint">
                              Enter the 6-digit code sent to <strong>{repEmail}</strong>:
                            </div>
                            <div className="club-otp-slots-container">
                              <CodeSlots
                                length={6}
                                value={repOtpCode}
                                status={repOtpStatus}
                                onChange={(code) => {
                                  setRepOtpCode(code)
                                  if (repOtpStatus !== 'idle') setRepOtpStatus('idle')
                                  if (repOtpError) setRepOtpError(null)
                                }}
                                onComplete={async (code) => {
                                  await handleVerifyRepOtp(code)
                                }}
                                accentColor="#fcfeed"
                                inkColor="#fcfeed"
                                slotColor="rgba(255, 255, 255, 0.08)"
                                digitColor="#050608"
                                dangerColor="#ff453a"
                                slotSize={44}
                                gap={8}
                                radius={10}
                                disabled={isVerifyingRepOtp || repOtpStatus === 'success'}
                                autoFocus
                              />
                              <div className="club-otp-slots-actions">
                                <button
                                  type="button"
                                  className="club-otp-verify-btn"
                                  disabled={repOtpCode.length !== 6 || isVerifyingRepOtp || repOtpStatus === 'success'}
                                  onClick={() => handleVerifyRepOtp()}
                                >
                                  {isVerifyingRepOtp ? 'Verifying...' : repOtpStatus === 'success' ? 'Verified!' : 'Verify'}
                                </button>
                                <button
                                  type="button"
                                  className="club-otp-resend-btn"
                                  disabled={repOtpCooldown > 0 || isSendingRepOtp || repOtpStatus === 'success'}
                                  onClick={handleSendRepOtp}
                                >
                                  {repOtpCooldown > 0 ? `Resend in ${repOtpCooldown}s` : 'Resend Code'}
                                </button>
                              </div>
                            </div>
                            {repOtpNotice && <div className="club-otp-notice-msg">{repOtpNotice}</div>}
                            {repOtpError && <span className="club-otp-error-msg">{repOtpError}</span>}
                          </div>
                        )
                      )}
                    </div>
                  </div>

                  <div className="club-form-group club-col-span-2">
                    <label className="club-form-label">
                      Representative Phone Number <span className="club-required-star">*</span>
                    </label>
                    <input
                      type="tel"
                      className={`club-form-input ${errors.repPhone ? 'input-error' : ''}`}
                      placeholder="+91 98765 43210"
                      value={repPhone}
                      onChange={(e) => {
                        setRepPhone(stripInvisible(e.target.value))
                        if (errors.repPhone) setErrors((prev) => ({ ...prev, repPhone: '' }))
                      }}
                    />
                    {errors.repPhone && <span className="club-error-text">{errors.repPhone}</span>}
                  </div>
                </div>

                <div className="club-step-footer">
                  <button type="button" className="club-nav-btn club-nav-back" onClick={() => setCurrentStep('contact')}>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />
                    </svg>
                    <span>Back</span>
                  </button>
                  <button type="button" className="club-nav-btn club-nav-continue" onClick={handleValidateRepresentative}>
                    <span>Continue</span>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 7: FACULTY / INSTITUTIONAL CONTACT ── */}
          {currentStep === 'faculty' && (
            <div className="club-step-screen" key="step-faculty">
              <div className="club-step-container">
                <div className="club-step-header">
                  <h1 className="club-step-title">Faculty / Institutional Contact</h1>
                  <p className="club-step-desc">Faculty advisor or academic mentor overseeing the club. (Optional)</p>
                </div>

                <div className="club-form-grid">
                  <div className="club-form-group club-col-span-2">
                    <label className="club-form-label">
                      Faculty Coordinator Name <span className="club-optional-tag">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      className="club-form-input"
                      placeholder="e.g. Dr. Rajesh K. Varma"
                      value={facultyName}
                      onChange={(e) => setFacultyName(stripInvisible(e.target.value))}
                    />
                  </div>

                  <div className="club-form-group">
                    <label className="club-form-label">
                      Faculty Coordinator Email <span className="club-optional-tag">(Optional)</span>
                    </label>
                    <input
                      type="email"
                      className={`club-form-input ${errors.facultyEmail ? 'input-error' : ''}`}
                      placeholder="faculty@institution.edu"
                      value={facultyEmail}
                      onChange={(e) => {
                        setFacultyEmail(stripInvisible(e.target.value))
                        if (errors.facultyEmail) setErrors((prev) => ({ ...prev, facultyEmail: '' }))
                      }}
                    />
                    {errors.facultyEmail && <span className="club-error-text">{errors.facultyEmail}</span>}
                  </div>

                  <div className="club-form-group">
                    <label className="club-form-label">
                      Faculty Phone Number <span className="club-optional-tag">(Optional)</span>
                    </label>
                    <input
                      type="tel"
                      className={`club-form-input ${errors.facultyPhone ? 'input-error' : ''}`}
                      placeholder="+91 98765 43210"
                      value={facultyPhone}
                      onChange={(e) => {
                        setFacultyPhone(stripInvisible(e.target.value))
                        if (errors.facultyPhone) setErrors((prev) => ({ ...prev, facultyPhone: '' }))
                      }}
                    />
                    {errors.facultyPhone && <span className="club-error-text">{errors.facultyPhone}</span>}
                  </div>
                </div>

                <div className="club-step-footer">
                  <button type="button" className="club-nav-btn club-nav-back" onClick={() => setCurrentStep('representative')}>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />
                    </svg>
                    <span>Back</span>
                  </button>
                  <button type="button" className="club-nav-btn club-nav-continue" onClick={handleValidateFaculty}>
                    <span>{facultyName || facultyEmail ? 'Continue' : 'Skip & Continue'}</span>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 8: ABOUT THE CLUB ── */}
          {currentStep === 'about' && (
            <div className="club-step-screen" key="step-about">
              <div className="club-step-container">
                <div className="club-step-header">
                  <h1 className="club-step-title">About the Club</h1>
                  <p className="club-step-desc">Detail your astronomy activities, goals, and community focus.</p>
                </div>

                <div className="club-form-grid">
                  <div className="club-form-group club-col-span-2">
                    <label className="club-form-label">
                      Short Club Description <span className="club-required-star">*</span>
                    </label>
                    <textarea
                      className={`club-form-textarea ${errors.description ? 'input-error' : ''}`}
                      placeholder="Describe your club, member count, recurring stargazing sessions, research equipment, and events..."
                      rows={4}
                      value={description}
                      onChange={(e) => {
                        setDescription(stripInvisible(e.target.value))
                        if (errors.description) setErrors((prev) => ({ ...prev, description: '' }))
                      }}
                    />
                    <div className="club-textarea-footer">
                      {errors.description && <span className="club-error-text">{errors.description}</span>}
                      <span className="club-char-count">{description.length} / 600</span>
                    </div>
                  </div>

                  <div className="club-form-group">
                    <label className="club-form-label">
                      Vision / Mission <span className="club-optional-tag">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      className="club-form-input"
                      placeholder="e.g. Promoting amateur astronomy across academia"
                      value={visionMission}
                      onChange={(e) => setVisionMission(stripInvisible(e.target.value))}
                    />
                  </div>

                  <div className="club-form-group">
                    <label className="club-form-label">
                      Club Motto / Tagline <span className="club-optional-tag">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      className="club-form-input"
                      placeholder="e.g. Ad Astra Per Aspera"
                      value={mottoTagline}
                      onChange={(e) => setMottoTagline(stripInvisible(e.target.value))}
                    />
                  </div>

                  <div className="club-form-group club-col-span-2">
                    <label className="club-form-label">
                      Primary Activities <span className="club-required-star">*</span>
                    </label>
                    <div className="club-activities-chips-grid">
                      {PRIMARY_ACTIVITIES.map((act) => {
                        const isSelected = activities.includes(act)
                        return (
                          <button
                            key={act}
                            type="button"
                            className={`club-activity-chip ${isSelected ? 'selected' : ''}`}
                            onClick={() => toggleActivity(act)}
                          >
                            <span>{act}</span>
                            {isSelected && (
                              <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="3">
                                <polyline points="20 6 9 17 4 12" />
                              </svg>
                            )}
                          </button>
                        )
                      })}
                    </div>
                    {errors.activities && <span className="club-error-text">{errors.activities}</span>}
                  </div>

                  {activities.includes('Other') && (
                    <div className="club-form-group club-col-span-2 club-other-type-animate">
                      <label className="club-form-label">
                        Please specify custom activity <span className="club-required-star">*</span>
                      </label>
                      <input
                        type="text"
                        className={`club-form-input ${errors.customActivity ? 'input-error' : ''}`}
                        placeholder="e.g. Meteor Shower Expeditions, Planetarium Shows"
                        value={customActivity}
                        onChange={(e) => {
                          setCustomActivity(stripInvisible(e.target.value))
                          if (errors.customActivity) setErrors((prev) => ({ ...prev, customActivity: '' }))
                        }}
                      />
                      {errors.customActivity && <span className="club-error-text">{errors.customActivity}</span>}
                    </div>
                  )}

                  <div className="club-form-group club-col-span-2">
                    <label className="club-form-label">
                      Areas of Interest <span className="club-optional-tag">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      className="club-form-input"
                      placeholder="e.g. Deep Sky Imaging, Exoplanet Transit Analysis, Lunar Cartography"
                      value={areasOfInterest}
                      onChange={(e) => setAreasOfInterest(stripInvisible(e.target.value))}
                    />
                  </div>
                </div>

                <div className="club-step-footer">
                  <button type="button" className="club-nav-btn club-nav-back" onClick={() => setCurrentStep('faculty')}>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />
                    </svg>
                    <span>Back</span>
                  </button>
                  <button type="button" className="club-nav-btn club-nav-continue" onClick={handleValidateAbout}>
                    <span>Continue</span>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 9: ONLINE PRESENCE ── */}
          {currentStep === 'online' && (
            <div className="club-step-screen" key="step-online">
              <div className="club-step-container">
                <div className="club-step-header">
                  <h1 className="club-step-title">Online Presence</h1>
                  <p className="club-step-desc">Connect your digital channels, social media, and community servers. (All Optional)</p>
                </div>

                <div className="club-form-grid">
                  <div className="club-form-group">
                    <label className="club-form-label">Website</label>
                    <input
                      type="url"
                      className="club-form-input"
                      placeholder="https://astronomy.club"
                      value={website}
                      onChange={(e) => setWebsite(stripInvisible(e.target.value))}
                    />
                  </div>

                  <div className="club-form-group">
                    <label className="club-form-label">Instagram</label>
                    <input
                      type="text"
                      className="club-form-input"
                      placeholder="@orion_astronomy"
                      value={instagram}
                      onChange={(e) => setInstagram(stripInvisible(e.target.value))}
                    />
                  </div>

                  <div className="club-form-group">
                    <label className="club-form-label">LinkedIn</label>
                    <input
                      type="text"
                      className="club-form-input"
                      placeholder="linkedin.com/company/orion"
                      value={linkedin}
                      onChange={(e) => setLinkedin(stripInvisible(e.target.value))}
                    />
                  </div>

                  <div className="club-form-group">
                    <label className="club-form-label">YouTube</label>
                    <input
                      type="text"
                      className="club-form-input"
                      placeholder="@OrionAstronomy"
                      value={youtube}
                      onChange={(e) => setYoutube(stripInvisible(e.target.value))}
                    />
                  </div>

                  <div className="club-form-group">
                    <label className="club-form-label">Facebook</label>
                    <input
                      type="text"
                      className="club-form-input"
                      placeholder="facebook.com/orionclub"
                      value={facebook}
                      onChange={(e) => setFacebook(stripInvisible(e.target.value))}
                    />
                  </div>

                  <div className="club-form-group">
                    <label className="club-form-label">Discord</label>
                    <input
                      type="text"
                      className="club-form-input"
                      placeholder="discord.gg/astronomy"
                      value={discord}
                      onChange={(e) => setDiscord(stripInvisible(e.target.value))}
                    />
                  </div>

                  <div className="club-form-group">
                    <label className="club-form-label">GitHub</label>
                    <input
                      type="text"
                      className="club-form-input"
                      placeholder="github.com/orion-astro"
                      value={github}
                      onChange={(e) => setGithub(stripInvisible(e.target.value))}
                    />
                  </div>

                  <div className="club-form-group">
                    <label className="club-form-label">Other Social / Community Link</label>
                    <input
                      type="text"
                      className="club-form-input"
                      placeholder="Telegram, Linktree, Reddit, etc."
                      value={otherSocialLink}
                      onChange={(e) => setOtherSocialLink(stripInvisible(e.target.value))}
                    />
                  </div>
                </div>

                <div className="club-step-footer">
                  <button type="button" className="club-nav-btn club-nav-back" onClick={() => setCurrentStep('about')}>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />
                    </svg>
                    <span>Back</span>
                  </button>
                  <button type="button" className="club-nav-btn club-nav-continue" onClick={handleValidateOnline}>
                    <span>Continue</span>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 10: LOCATION / MAPPING ── */}
          {currentStep === 'location' && (
            <div className="club-step-screen" key="step-location">
              <div className="club-step-container">
                <div className="club-step-header">
                  <h1 className="club-step-title">Location / Mapping</h1>
                  <p className="club-step-desc">
                    Pin your club or observatory on the interactive map. Highest accuracy coordinates and regional details are detected automatically.
                  </p>
                </div>

                {/* Map Picker with Auto Geocoding */}
                <div className="club-form-group club-col-span-2">
                  <MapPicker
                    latitude={latitude}
                    longitude={longitude}
                    onChange={handleMapChange}
                  />
                  {errors.location && <span className="club-error-text">{errors.location}</span>}
                </div>

                {/* Regional Details Grid */}
                <div className="club-form-grid">
                  <div className="club-form-group">
                    <label className="club-form-label">
                      City <span className="club-required-star">*</span>
                    </label>
                    <input
                      type="text"
                      className={`club-form-input ${errors.city ? 'input-error' : ''}`}
                      placeholder="e.g. Mumbai"
                      value={city}
                      onChange={(e) => {
                        setCity(stripInvisible(e.target.value))
                        if (errors.city) setErrors((prev) => ({ ...prev, city: '' }))
                      }}
                    />
                    {errors.city && <span className="club-error-text">{errors.city}</span>}
                  </div>

                  <div className="club-form-group">
                    <label className="club-form-label">
                      State / Region <span className="club-required-star">*</span>
                    </label>
                    <Dropdown<string>
                      options={INDIAN_STATES}
                      value={state || null}
                      onChange={(val) => {
                        setState(val)
                        if (errors.state) setErrors((prev) => ({ ...prev, state: '' }))
                      }}
                      placeholder="Select State"
                      searchable={true}
                      searchPlaceholder="Search states..."
                      error={!!errors.state}
                      className="club-custom-dropdown"
                    />
                    {errors.state && <span className="club-error-text">{errors.state}</span>}
                  </div>

                  <div className="club-form-group">
                    <label className="club-form-label">Pincode / Zip Code</label>
                    <input
                      type="text"
                      className="club-form-input"
                      placeholder="e.g. 400076"
                      value={zipCode}
                      onChange={(e) => setZipCode(stripInvisible(e.target.value).slice(0, 10))}
                    />
                  </div>

                  <div className="club-form-group">
                    <label className="club-form-label">Country</label>
                    <input
                      type="text"
                      className="club-form-input"
                      value={country}
                      onChange={(e) => setCountry(stripInvisible(e.target.value))}
                    />
                  </div>

                  <div className="club-form-group club-col-span-2">
                    <label className="club-form-label">Campus / Street Address</label>
                    <input
                      type="text"
                      className="club-form-input"
                      placeholder="Department of Physics, Main Academic Block, Campus Road"
                      value={address}
                      onChange={(e) => setAddress(stripInvisible(e.target.value))}
                    />
                  </div>
                </div>

                <div className="club-step-footer">
                  <button type="button" className="club-nav-btn club-nav-back" onClick={() => setCurrentStep('online')}>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />
                    </svg>
                    <span>Back</span>
                  </button>
                  <button type="button" className="club-nav-btn club-nav-continue" onClick={handleValidateLocation}>
                    <span>Continue</span>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 11: VERIFICATION ── */}
          {currentStep === 'verification' && (
            <div className="club-step-screen" key="step-verification">
              <div className="club-step-container">
                <div className="club-step-header">
                  <h1 className="club-step-title">Verification Documents</h1>
                  <p className="club-step-desc">
                    Upload official academic proof or organizational letters to obtain the Verified Club badge on the ISAAC network.
                  </p>
                </div>

                <div className="club-form-grid">
                  {/* Proof Type Selector */}
                  <div className="club-form-group club-col-span-2">
                    <label className="club-form-label">
                      Proof of Club / Affiliation Document Type <span className="club-required-star">*</span>
                    </label>
                    <Dropdown<string>
                      options={PROOF_DOCUMENT_TYPES}
                      value={proofClubType || null}
                      onChange={(val) => {
                        setProofClubType(val)
                        if (errors.proofClubType) setErrors((prev) => ({ ...prev, proofClubType: '' }))
                      }}
                      placeholder="Select proof document type"
                      error={!!errors.proofClubType}
                      className="club-custom-dropdown"
                    />
                    {errors.proofClubType && <span className="club-error-text">{errors.proofClubType}</span>}
                  </div>

                  {/* Primary Club Proof Upload */}
                  <div className="club-form-group club-col-span-2">
                    <label className="club-form-label">
                      Upload Proof of Club Document <span className="club-required-star">*</span>
                    </label>
                    <div
                      className="club-doc-dropzone"
                      onClick={() => proofClubInputRef.current?.click()}
                    >
                      <input
                        ref={proofClubInputRef}
                        type="file"
                        accept=".pdf,image/png,image/jpeg,image/webp"
                        style={{ display: 'none' }}
                        onChange={(e) => {
                          const f = e.target.files?.[0]
                          if (f) handleDocUpload(f, 'proofClub')
                        }}
                      />
                      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                        <line x1="12" y1="18" x2="12" y2="12" />
                        <line x1="9" y1="15" x2="15" y2="15" />
                      </svg>
                      <span className="club-doc-dropzone-title">
                        {proofClubFileName || 'Click or drag PDF / Image approval letter'}
                      </span>
                      <span className="club-doc-dropzone-sub">Max size 10MB</span>
                    </div>
                    {errors.proofClub && <span className="club-error-text">{errors.proofClub}</span>}
                  </div>

                  {/* Proof of Representative Affiliation */}
                  <div className="club-form-group club-col-span-2">
                    <label className="club-form-label">
                      Proof of Representative / Faculty Affiliation <span className="club-optional-tag">(Optional)</span>
                    </label>
                    <div
                      className="club-doc-dropzone"
                      onClick={() => proofRepInputRef.current?.click()}
                    >
                      <input
                        ref={proofRepInputRef}
                        type="file"
                        accept=".pdf,image/png,image/jpeg,image/webp"
                        style={{ display: 'none' }}
                        onChange={(e) => {
                          const f = e.target.files?.[0]
                          if (f) handleDocUpload(f, 'proofRep')
                        }}
                      />
                      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <rect x="3" y="4" width="18" height="16" rx="2" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                        <line x1="3" y1="10" x2="21" y2="10" />
                      </svg>
                      <span className="club-doc-dropzone-title">
                        {proofRepFileName || 'Student ID card, faculty endorsement, or NOC (Optional)'}
                      </span>
                      <span className="club-doc-dropzone-sub">Max size 10MB</span>
                    </div>
                  </div>

                  {/* Additional Supporting Document */}
                  <div className="club-form-group club-col-span-2">
                    <label className="club-form-label">
                      Additional Supporting Document <span className="club-optional-tag">(Optional)</span>
                    </label>
                    <div
                      className="club-doc-dropzone"
                      onClick={() => additionalDocInputRef.current?.click()}
                    >
                      <input
                        ref={additionalDocInputRef}
                        type="file"
                        accept=".pdf,image/png,image/jpeg,image/webp"
                        style={{ display: 'none' }}
                        onChange={(e) => {
                          const f = e.target.files?.[0]
                          if (f) handleDocUpload(f, 'additional')
                        }}
                      />
                      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                      </svg>
                      <span className="club-doc-dropzone-title">
                        {additionalDocFileName || 'Event report, club constitution, or awards (Optional)'}
                      </span>
                      <span className="club-doc-dropzone-sub">Max size 10MB</span>
                    </div>
                  </div>
                </div>

                <div className="club-step-footer">
                  <button type="button" className="club-nav-btn club-nav-back" onClick={() => setCurrentStep('location')}>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />
                    </svg>
                    <span>Back</span>
                  </button>
                  <button type="button" className="club-nav-btn club-nav-continue" onClick={handleValidateVerification}>
                    <span>Continue</span>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 12: DECLARATION & SUBMISSION ── */}
          {currentStep === 'declaration' && (
            <div className="club-step-screen" key="step-declaration">
              <div className="club-step-container">
                <div className="club-step-header">
                  <h1 className="club-step-title">Declaration & Submission</h1>
                  <p className="club-step-desc">Please review your commitment before submitting your official club application.</p>
                </div>

                <div className="club-declaration-box">
                  <label className="club-checkbox-item">
                    <input
                      type="checkbox"
                      className="club-checkbox-input"
                      checked={confirmAccurate}
                      onChange={(e) => {
                        setConfirmAccurate(e.target.checked)
                        if (errors.confirmAccurate) setErrors((prev) => ({ ...prev, confirmAccurate: '' }))
                      }}
                    />
                    <span className="club-checkbox-text">
                      I confirm that the information provided is accurate and belongs to a legitimate astronomy club or society. <span className="club-required-star">*</span>
                    </span>
                  </label>
                  {errors.confirmAccurate && <span className="club-error-text">{errors.confirmAccurate}</span>}

                  <label className="club-checkbox-item">
                    <input
                      type="checkbox"
                      className="club-checkbox-input"
                      checked={agreeTerms}
                      onChange={(e) => {
                        setAgreeTerms(e.target.checked)
                        if (errors.agreeTerms) setErrors((prev) => ({ ...prev, agreeTerms: '' }))
                      }}
                    />
                    <span className="club-checkbox-text">
                      I agree to ISAAC's Terms of Service and Privacy Policy. <span className="club-required-star">*</span>
                    </span>
                  </label>
                  {errors.agreeTerms && <span className="club-error-text">{errors.agreeTerms}</span>}
                </div>

                {submitError && (
                  <div className="club-submit-error-banner">
                    <span>{submitError}</span>
                  </div>
                )}

                <div className="club-step-footer">
                  <button type="button" className="club-nav-btn club-nav-back" onClick={() => setCurrentStep('verification')} disabled={isSubmitting}>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />
                    </svg>
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    className={`club-nav-btn club-nav-submit ${isSubmitting ? 'is-uploading' : ''}`}
                    onClick={handleFinalSubmit}
                    disabled={isSubmitting || !confirmAccurate || !agreeTerms}
                  >
                    {isSubmitting && (
                      <div
                        className="club-btn-progress-fill"
                        style={{ width: `${submitProgress}%` }}
                      />
                    )}
                    <div className="club-btn-content">
                      {isSubmitting ? (
                        <>
                          <span className="club-btn-status-text">{submitStatusText || 'Uploading...'}</span>
                          <span className="club-btn-pct">{submitProgress}%</span>
                        </>
                      ) : (
                        <>
                          <span>Register Club</span>
                          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                            <polyline points="20 6 9 17 4 12" />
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

      {/* Lazy-Loaded Image Cropper Modal */}
      {showCropper && (cropperMode === 'logo' ? rawLogoSrc : rawBannerSrc) && (
        <Suspense fallback={null}>
          <ImageCropper
            imageSrc={cropperMode === 'logo' ? rawLogoSrc! : rawBannerSrc!}
            onCropComplete={(croppedImage) => {
              if (cropperMode === 'logo') {
                setLogo(croppedImage)
                setFileError(null)
              } else {
                setBanner(croppedImage)
              }
              setShowCropper(false)
            }}
            onCancel={() => setShowCropper(false)}
            aspect={cropperMode === 'logo' ? 1 : 3.2}
            circularCrop={false}
            title={cropperMode === 'logo' ? 'ADJUST CLUB LOGO CROP' : 'ADJUST CLUB BANNER CROP'}
          />
        </Suspense>
      )}
    </div>
  )
}
