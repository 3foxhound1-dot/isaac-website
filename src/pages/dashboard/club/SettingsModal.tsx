import { readPasskeys, type Passkey } from '../../../utils/passkeys'
import { useState, useEffect, useEffectEvent, useRef } from 'react'
import { createPortal } from 'react-dom'
import type { Map as ClubMap } from '@maptiler/sdk'
import { supabase } from '../../../supabase'
import Dropdown from '../../../components/dropdown/Dropdown'
import ImageCropper from '../../../components/image-cropper/ImageCropper'
import QRCode from 'qrcode'
import {
  hashPassword,
  encryptData,
  decryptData,
  generateTOTPSecret,
  generateTOTPURI,
  verifyTOTPToken,
  arrayBufferToBase64,
  base64ToArrayBuffer
} from '../../../utils/security'
import Toast, { type ToastType } from '../../../components/toast/Toast'
import { deleteClubAccount } from '../../../services/clubAccountService'
import './SettingsModal.css'

interface SettingsModalProps {
  isOpen: boolean
  onClose: () => void
  clubId: string
  onSaveSuccess: () => void
}

const COUNTRIES = [
  { name: 'India', code: '+91', iso: 'IND', length: 10, format: 'XXXXX XXXXX' },
  { name: 'United States', code: '+1', iso: 'USA', length: 10, format: 'XXX-XXX-XXXX' },
  { name: 'United Kingdom', code: '+44', iso: 'GBR', length: 10, format: 'XXXX XXXXXX' },
  { name: 'Australia', code: '+61', iso: 'AUS', length: 9, format: 'XXX XXX XXX' },
  { name: 'Canada', code: '+1', iso: 'CAN', length: 10, format: 'XXX-XXX-XXXX' },
  { name: 'Germany', code: '+49', iso: 'DEU', length: 11, format: 'XXXX XXXXXXX' },
  { name: 'France', code: '+33', iso: 'FRA', length: 9, format: 'X XX XX XX XX' },
  { name: 'Japan', code: '+81', iso: 'JPN', length: 10, format: 'XX-XXXX-XXXX' },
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

const parseSocialUsername = (val: string, platform: string): string => {
  let path = val.trim()
  if (!path) return ''
  try {
    if (path.startsWith('http://') || path.startsWith('https://')) {
      const url = new URL(path)
      let pathname = url.pathname
      if (platform === 'youtube' && pathname.startsWith('/c/')) {
        pathname = pathname.substring(3)
      } else if (platform === 'youtube' && pathname.startsWith('/@')) {
        pathname = pathname.substring(2)
      }
      const parts = pathname.split('/').filter(Boolean)
      return parts[0] || ''
    }
  } catch {
    // Treat as raw handle/text if URL parsing fails
  }
  if (path.startsWith('@')) {
    path = path.substring(1)
  }
  return path
}

export default function SettingsModal({ isOpen, onClose, clubId: clubIdProp, onSaveSuccess }: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState('Profile')
  const [loading, setLoading] = useState(true)
  // Resolved club row id (prop may be empty right after onboarding / hard refresh)
  const [clubId, setClubId] = useState(clubIdProp)
  const [isSaving, setIsSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Form states
  const [clubName, setClubName] = useState('')
  const [clubCollege, setClubCollege] = useState('')
  const [clubEstYear, setClubEstYear] = useState('')
  const [clubUsername, setClubUsername] = useState('')
  const [clubLogo, setClubLogo] = useState<string | null>(null)
  const [clubBanner, setClubBanner] = useState<string | null>(null)

  // Representative Info
  const [repFirstName, setRepFirstName] = useState('')
  const [repMiddleName, setRepMiddleName] = useState('')
  const [repLastName, setRepLastName] = useState('')
  const [repDesignation, setRepDesignation] = useState('')
  const [repCustomDesignation, setRepCustomDesignation] = useState('')
  const [repEmail, setRepEmail] = useState('')
  const [repCountry, setRepCountry] = useState(COUNTRIES[0])
  const [repPhone, setRepPhone] = useState('')

  // Contact Info
  const [clubEmail, setClubEmail] = useState('')
  const [clubCity, setClubCity] = useState('')
  const [clubState, setClubState] = useState('')
  const [clubAddress, setClubAddress] = useState('')
  const [clubZip, setClubZip] = useState('')
  const [clubLat, setClubLat] = useState(20.5937)
  const [clubLng, setClubLng] = useState(78.9629)

  // Socials
  const [socialWebsite, setSocialWebsite] = useState('')
  const [socialInstagram, setSocialInstagram] = useState('')
  const [socialLinkedIn, setSocialLinkedIn] = useState('')
  const [socialYouTube, setSocialYouTube] = useState('')
  const [socialFacebook, setSocialFacebook] = useState('')
  const [socialDiscord, setSocialDiscord] = useState('')
  const [socialGitHub, setSocialGitHub] = useState('')

  // Description & Activities
  const [clubDescription, setClubDescription] = useState('')
  const [clubActivities, setClubActivities] = useState<string[]>([])
  const [clubCustomActivity, setClubCustomActivity] = useState('')

  // Password Reset states
  const [dbPassword, setDbPassword] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isResetting, setIsResetting] = useState(false)
  const [warningField, setWarningField] = useState<'current' | 'new' | 'confirm' | null>(null)
  const warningTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const triggerCopyPasteWarning = (field: 'current' | 'new' | 'confirm') => {
    if (warningTimeoutRef.current) {
      clearTimeout(warningTimeoutRef.current)
    }
    setWarningField(field)
    warningTimeoutRef.current = setTimeout(() => {
      setWarningField(null)
    }, 2500)
  }

  useEffect(() => {
    return () => {
      if (warningTimeoutRef.current) {
        clearTimeout(warningTimeoutRef.current)
      }
    }
  }, [])

  const [currentPasswordValid, setCurrentPasswordValid] = useState<boolean | null>(null)
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  // Two-Factor Authentication (2FA) states
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false)
  const [twoFactorSetupStep, setTwoFactorSetupStep] = useState<'idle' | 'verify_password' | 'scan_verify'>('idle')
  const [twoFactorPassword, setTwoFactorPassword] = useState('')
  const [showTwoFactorPassword, setShowTwoFactorPassword] = useState(false)
  const [twoFactorPasswordValid, setTwoFactorPasswordValid] = useState<boolean | null>(null)
  const [twoFactorSecret, setTwoFactorSecret] = useState('')
  const [twoFactorQR, setTwoFactorQR] = useState('')
  const [twoFactorToken, setTwoFactorToken] = useState('')
  const [twoFactorError, setTwoFactorError] = useState('')
  const [twoFactorSuccess, setTwoFactorSuccess] = useState('')
  const [isEnabling2FA, setIsEnabling2FA] = useState(false)
  const [isDisabling2FA, setIsDisabling2FA] = useState(false)
  const [showCopySuccess, setShowCopySuccess] = useState(false)
  const [showDisableVerify, setShowDisableVerify] = useState(false)
  const [is2FAShake, setIs2FAShake] = useState(false)
  const [passkeys, setPasskeys] = useState<Passkey[]>([])
  const [isRegisteringPasskey, setIsRegisteringPasskey] = useState(false)
  const [showPasskeyNameModal, setShowPasskeyNameModal] = useState(false)
  const [tempPasskeyName, setTempPasskeyName] = useState('')
  const [pendingPasskeyCred, setPendingPasskeyCred] = useState<{ credentialId: string, publicKey: string } | null>(null)
  const [pendingDeleteCredId, setPendingDeleteCredId] = useState<string | null>(null)
  const [showDeletePasswordModal, setShowDeletePasswordModal] = useState(false)
  const [deletePasswordInput, setDeletePasswordInput] = useState('')
  const [deletePasswordError, setDeletePasswordError] = useState('')
  const [isVerifyingDeletePassword, setIsVerifyingDeletePassword] = useState(false)
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null)

  // Danger Zone / Account Deletion states
  const [showDeleteAccountModal, setShowDeleteAccountModal] = useState(false)
  const [deleteAccountPassword, setDeleteAccountPassword] = useState('')
  const [deleteConfirmPhrase, setDeleteConfirmPhrase] = useState('')
  const [isDeletingAccount, setIsDeletingAccount] = useState(false)
  const [deleteAccountError, setDeleteAccountError] = useState('')

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault()
    setDeleteAccountError('')

    const targetId = clubId || localStorage.getItem('isaac_club_id') || ''
    if (!targetId) {
      setDeleteAccountError('Club identification missing. Please refresh and try again.')
      return
    }

    if (!deleteAccountPassword.trim()) {
      setDeleteAccountError('Please enter your account password.')
      return
    }

    const expectedPhrase = `delete ${clubUsername.trim() || 'club'}`
    if (deleteConfirmPhrase.trim().toLowerCase() !== expectedPhrase.toLowerCase()) {
      setDeleteAccountError(`Confirmation phrase must be exactly "${expectedPhrase}".`)
      return
    }

    setIsDeletingAccount(true)
    try {
      const res = await deleteClubAccount(targetId, deleteAccountPassword)
      if (res.success) {
        setToast({
          message: 'Club account and all associated onboarding records were permanently wiped.',
          type: 'success'
        })
        setShowDeleteAccountModal(false)
        setTimeout(() => {
          window.location.href = '/'
        }, 900)
      } else {
        setDeleteAccountError(res.message)
      }
    } catch (err) {
      setDeleteAccountError((err instanceof Error && err.message) || 'Failed to complete deletion.')
    } finally {
      setIsDeletingAccount(false)
    }
  }

  // Real-time verification of current password with debounce
  useEffect(() => {
    if (!currentPassword) return
    let active = true

    const timer = setTimeout(async () => {
      const cleanDbPhone = repPhone.replace(/\D/g, '').slice(-10)
      let isCorrect: boolean
      if (dbPassword) {
        if (dbPassword.length === 64) {
          isCorrect = (dbPassword === await hashPassword(currentPassword))
        } else {
          isCorrect = (dbPassword === currentPassword)
        }
      } else {
        isCorrect = (currentPassword.replace(/\D/g, '').slice(-10) === cleanDbPhone)
      }

      if (active) setCurrentPasswordValid(isCorrect)
    }, 600)

    return () => { active = false; clearTimeout(timer) }
  }, [currentPassword, dbPassword, repPhone])

  // New password requirements validation mapping
  const requirements = {
    minLength: newPassword.length >= 8,
    uppercase: /[A-Z]/.test(newPassword),
    lowercase: /[a-z]/.test(newPassword),
    number: /\d/.test(newPassword),
    special: /[@$!%*?&#]/.test(newPassword)
  }

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault()
    setToast(null)

    // Validate current password synchronously on submit
    const cleanDbPhone = repPhone.replace(/\D/g, '').slice(-10)
    let isCurrentCorrect: boolean
    if (dbPassword) {
      if (dbPassword.length === 64) {
        isCurrentCorrect = (dbPassword === await hashPassword(currentPassword))
      } else {
        isCurrentCorrect = (dbPassword === currentPassword)
      }
    } else {
      isCurrentCorrect = (currentPassword.replace(/\D/g, '').slice(-10) === cleanDbPhone)
    }

    if (!isCurrentCorrect) {
      setCurrentPasswordValid(false)
      return
    } else {
      setCurrentPasswordValid(true)
    }

    // Strong password check
    if (!requirements.minLength || !requirements.uppercase || !requirements.lowercase || !requirements.number || !requirements.special) {
      return
    }

    if (newPassword !== confirmPassword) {
      return
    }

    try {
      setIsResetting(true)
      const hashedNew = await hashPassword(newPassword.trim())

      // If 2FA is active, we must decrypt with old credentials and re-encrypt with new ones
      const { data } = await supabase.from('clubs').select('*').eq('id', clubId).maybeSingle()

      if (data && data.two_factor_enabled && data.two_factor_secret) {
        const oldPassHash = dbPassword.length === 64 ? dbPassword : await hashPassword(currentPassword)
        const decryptedSecret = await decryptData(data.two_factor_secret, oldPassHash)
        const reEncryptedSecret = await encryptData(decryptedSecret, hashedNew)

        const { error: pwErr } = await supabase.from('clubs').update({
          password_hash: hashedNew,
          two_factor_secret: reEncryptedSecret
        }).eq('id', clubId)
        if (pwErr) throw pwErr
      } else {
        const { error: pwErr } = await supabase.from('clubs').update({ password_hash: hashedNew }).eq('id', clubId)
        if (pwErr) throw pwErr
      }

      setDbPassword(hashedNew)
      setToast({ message: "Password updated successfully! Use your new password on your next login.", type: "success" })
      setCurrentPassword('')
      setCurrentPasswordValid(null)
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      console.error("Failed to reset password:", err)
      setToast({ message: "Failed to reset password. Please try again.", type: "error" })
    } finally {
      setIsResetting(false)
    }
  }

  // Two-Factor Authentication (2FA) handlers
  const handleInitiate2FA = () => {
    setToast(null)
    setTwoFactorError('')
    setTwoFactorSuccess('')
    setTwoFactorPassword('')
    setTwoFactorPasswordValid(null)
    setTwoFactorSetupStep('verify_password')
  }

  const handleVerifyPasswordFor2FA = async (e: React.FormEvent) => {
    e.preventDefault()
    setToast(null)
    setTwoFactorError('')

    const cleanDbPhone = repPhone.replace(/\D/g, '').slice(-10)
    let isCorrect: boolean
    if (dbPassword) {
      if (dbPassword.length === 64) {
        isCorrect = (dbPassword === await hashPassword(twoFactorPassword))
      } else {
        isCorrect = (dbPassword === twoFactorPassword)
      }
    } else {
      isCorrect = (twoFactorPassword.replace(/\D/g, '').slice(-10) === cleanDbPhone)
    }

    if (!isCorrect) {
      setTwoFactorPasswordValid(false)
      setToast({ message: 'Current password is incorrect.', type: 'error' })
      setIs2FAShake(true)
      setTimeout(() => setIs2FAShake(false), 500)
      return
    }

    setTwoFactorPasswordValid(true)
    setIsEnabling2FA(true)

    try {
      // 1. Ensure password is hashed in Supabase
      let passHash = dbPassword
      if (!dbPassword || dbPassword.length !== 64) {
        passHash = await hashPassword(twoFactorPassword)
        await supabase.from('clubs').update({ password_hash: passHash }).eq('id', clubId)
        setDbPassword(passHash)
      }

      // 2. Generate TOTP secret and QR code URI
      const secret = generateTOTPSecret()
      const label = repEmail || clubUsername
      const uri = generateTOTPURI(secret, label, "ISAAC")
      const qrUrl = await QRCode.toDataURL(uri)

      setTwoFactorSecret(secret)
      setTwoFactorQR(qrUrl)
      setTwoFactorToken('')
      setTwoFactorSetupStep('scan_verify')
    } catch (err) {
      console.error('Failed to initiate 2FA setup:', err)
      setToast({ message: 'Could not generate 2FA credentials. Please try again.', type: 'error' })
    } finally {
      setIsEnabling2FA(false)
    }
  }

  const handleEnable2FA = async (e: React.FormEvent) => {
    e.preventDefault()
    setToast(null)
    setTwoFactorError('')

    const token = twoFactorToken.trim()
    if (!token || token.length !== 6) {
      setToast({ message: 'Please enter a valid 6-digit code.', type: 'error' })
      return
    }

    setIsEnabling2FA(true)

    try {
      const isValid = verifyTOTPToken(token, twoFactorSecret)
      if (!isValid) {
        setToast({ message: 'Invalid verification code. Please check your app and try again.', type: 'error' })
        setIs2FAShake(true)
        setTimeout(() => setIs2FAShake(false), 500)
        setIsEnabling2FA(false)
        return
      }

      // Encrypt the secret using the hashed password
      const passHash = dbPassword || await hashPassword(twoFactorPassword)
      const encryptedSecret = await encryptData(twoFactorSecret, passHash)

      await supabase.from('clubs').update({
        two_factor_enabled: true,
        two_factor_secret: encryptedSecret
      }).eq('id', clubId)

      setTwoFactorEnabled(true)
      setToast({ message: 'Two-factor authentication has been successfully enabled on your account!', type: 'success' })
      setTwoFactorSetupStep('idle')
      setTwoFactorPassword('')
      setTwoFactorSecret('')
      setTwoFactorQR('')
      setTwoFactorToken('')
    } catch (err) {
      console.error('Failed to enable 2FA:', err)
      setToast({ message: 'An error occurred. Failed to enable 2FA.', type: 'error' })
    } finally {
      setIsEnabling2FA(false)
    }
  }

  const handleDisable2FA = async (e: React.FormEvent) => {
    e.preventDefault()
    setToast(null)
    setTwoFactorError('')

    const cleanDbPhone = repPhone.replace(/\D/g, '').slice(-10)
    let isCorrect: boolean
    if (dbPassword) {
      if (dbPassword.length === 64) {
        isCorrect = (dbPassword === await hashPassword(twoFactorPassword))
      } else {
        isCorrect = (dbPassword === twoFactorPassword)
      }
    } else {
      isCorrect = (twoFactorPassword.replace(/\D/g, '').slice(-10) === cleanDbPhone)
    }

    if (!isCorrect) {
      setTwoFactorPasswordValid(false)
      setToast({ message: 'Current password is incorrect.', type: 'error' })
      setIs2FAShake(true)
      setTimeout(() => setIs2FAShake(false), 500)
      return
    }

    setTwoFactorPasswordValid(true)
    setIsDisabling2FA(true)

    try {
      await supabase.from('clubs').update({
        two_factor_enabled: false,
        two_factor_secret: null
      }).eq('id', clubId)

      setTwoFactorEnabled(false)
      setToast({ message: 'Two-factor authentication has been disabled.', type: 'success' })
      setShowDisableVerify(false)
      setTwoFactorPassword('')
    } catch (err) {
      console.error('Failed to disable 2FA:', err)
      setToast({ message: 'An error occurred. Failed to disable 2FA.', type: 'error' })
    } finally {
      setIsDisabling2FA(false)
    }
  }

  const handleRegisterPasskey = async () => {
    setToast(null)
    setTwoFactorError('')
    setTwoFactorSuccess('')
    setIsRegisteringPasskey(true)

    if (passkeys.length >= 3) {
      setToast({ message: "Maximum limit of 3 registered passkeys reached. Please remove an existing device first.", type: 'error' })
      setIsRegisteringPasskey(false)
      return
    }

    try {
      // 1. Generate challenge and creation options
      const challenge = window.crypto.getRandomValues(new Uint8Array(32))
      const rpId = window.location.hostname
      const userIdBytes = new TextEncoder().encode(clubId)

      const creationOptions: PublicKeyCredentialCreationOptions = {
        challenge,
        rp: {
          name: "ISAAC Website",
          id: rpId
        },
        user: {
          id: userIdBytes,
          name: clubUsername || "club_user",
          displayName: clubName || "Club Member"
        },
        pubKeyCredParams: [
          { type: "public-key", alg: -7 } // ES256 (ECDSA P-256)
        ],
        authenticatorSelection: {
          residentKey: "required", // discoverable credential
          userVerification: "preferred"
        },
        timeout: 60000
      }

      // 2. Call WebAuthn API
      const credential = await navigator.credentials.create({
        publicKey: creationOptions
      }) as PublicKeyCredential

      if (!credential) {
        throw new Error("No credential was generated by the authenticator.")
      }

      // 3. Extract properties
      const response = credential.response as AuthenticatorAttestationResponse
      const publicKeyBuffer = response.getPublicKey()
      if (!publicKeyBuffer) {
        throw new Error("Authenticator did not return a public key.")
      }

      const publicKeyBase64 = arrayBufferToBase64(publicKeyBuffer)
      const credentialId = credential.id

      // 4. Trigger name input overlay modal
      setPendingPasskeyCred({ credentialId, publicKey: publicKeyBase64 })
      setTempPasskeyName(`Passkey (${new Date().toLocaleDateString()})`)
      setShowPasskeyNameModal(true)
    } catch (err) {
      console.error("Passkey registration failed:", err)
      let displayError = (err instanceof Error && err.message) || "Failed to register passkey. Make sure biometrics are configured on your device."
      if (err instanceof Error && err.name === 'NotAllowedError' || displayError.includes('not allowed') || displayError.includes('timed out')) {
        displayError = "Wait, did you just reject passkey check? Bruhh...Try again!"
      }
      setToast({ message: displayError, type: 'error' })
    } finally {
      setIsRegisteringPasskey(false)
    }
  }

  const handleSavePasskeyWithCustomName = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!pendingPasskeyCred) return

    setToast(null)
    setTwoFactorError('')
    setTwoFactorSuccess('')

    try {
      const name = tempPasskeyName.trim() || `Passkey (${new Date().toLocaleDateString()})`
      const updatedPasskeys = [
        ...passkeys,
        {
          credentialId: pendingPasskeyCred.credentialId,
          publicKey: pendingPasskeyCred.publicKey,
          name: name,
          created: new Date().toISOString()
        }
      ]

      await supabase.from('clubs').update({ passkeys: updatedPasskeys }).eq('id', clubId)

      setPasskeys(updatedPasskeys)
      setToast({ message: `Successfully registered passkey "${name}"!`, type: 'success' })
      setShowPasskeyNameModal(false)
      setPendingPasskeyCred(null)
    } catch (err) {
      console.error("Failed to save passkey:", err)
      setToast({ message: "Failed to save passkey. Please try again.", type: 'error' })
    }
  }

  const executePasskeyDeletion = async (credentialId: string) => {
    try {
      const updatedPasskeys = passkeys.filter(pk => pk.credentialId !== credentialId)
      await supabase.from('clubs').update({ passkeys: updatedPasskeys }).eq('id', clubId)
      setPasskeys(updatedPasskeys)
      setToast({ message: "Passkey removed successfully.", type: 'success' })
    } catch (err) {
      console.error("Failed to delete passkey:", err)
      setToast({ message: "Failed to remove passkey. Please try again.", type: 'error' })
    }
  }

  const handleDeletePasskey = async (credentialId: string) => {
    if (!confirm("Are you sure you want to remove this passkey? You will no longer be able to log in with this biometric device.")) {
      return
    }

    setToast(null)
    setTwoFactorError('')
    setTwoFactorSuccess('')

    // Try to verify using the passkey itself first (same device check)
    try {
      const challenge = window.crypto.getRandomValues(new Uint8Array(32))
      const requestOptions: PublicKeyCredentialRequestOptions = {
        challenge,
        rpId: window.location.hostname,
        allowCredentials: [
          {
            type: 'public-key',
            id: base64ToArrayBuffer(credentialId)
          }
        ],
        userVerification: "preferred"
      }

      // Prompt user for local biometrics
      const assertion = await navigator.credentials.get({
        publicKey: requestOptions
      })

      if (assertion) {
        // Verified: they are on the same device!
        await executePasskeyDeletion(credentialId)
        return
      }
    } catch (err) {
      console.log("Biometric verification failed/canceled. Falling back to password validation.", err)
    }

    // Fallback: different device or biometric cancel -> Prompt for account password
    setPendingDeleteCredId(credentialId)
    setDeletePasswordInput('')
    setDeletePasswordError('')
    setShowDeletePasswordModal(true)
  }

  const handleVerifyDeletePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!pendingDeleteCredId) return

    setDeletePasswordError('')
    setIsVerifyingDeletePassword(true)

    try {
      const cleanDbPhone = repPhone.replace(/\D/g, '').slice(-10)
      let isCorrect = false
      if (dbPassword) {
        if (dbPassword.length === 64) {
          isCorrect = (dbPassword === await hashPassword(deletePasswordInput))
        } else {
          isCorrect = (dbPassword === deletePasswordInput)
        }
      } else {
        isCorrect = (deletePasswordInput.replace(/\D/g, '').slice(-10) === cleanDbPhone)
      }

      if (!isCorrect) {
        setDeletePasswordError('Incorrect password. Access denied.')
        setIs2FAShake(true)
        setTimeout(() => setIs2FAShake(false), 500)
        setIsVerifyingDeletePassword(false)
        return
      }

      // Deletion allowed!
      await executePasskeyDeletion(pendingDeleteCredId)
      setShowDeletePasswordModal(false)
      setPendingDeleteCredId(null)
    } catch (err) {
      console.error("Password verification delete error:", err)
      setDeletePasswordError("Verification failed. Please try again.")
    } finally {
      setIsVerifyingDeletePassword(false)
    }
  }

  const handleCopySecretToClipboard = () => {
    navigator.clipboard.writeText(twoFactorSecret)
    setToast({ message: "Secret key copied to clipboard!", type: 'success' })
    setShowCopySuccess(true)
    setTimeout(() => {
      setShowCopySuccess(false)
    }, 2000)
  }

  // Cropper states
  const [cropperSrc, setCropperSrc] = useState('')
  const [showCropper, setShowCropper] = useState(false)
  const [cropperType, setCropperType] = useState<'logo' | 'banner'>('logo')

  // Map elements
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<ClubMap | null>(null)
  const [isResolvingAddress, setIsResolvingAddress] = useState(false)
  const [geocodingError, setGeocodingError] = useState<string | null>(null)

  // Fetch full club data from Supabase when modal opens
  useEffect(() => {
    if (!isOpen) return

    const loadFullClubData = async () => {
      try {
        setLoading(true)
        const idToUse = clubIdProp || localStorage.getItem('isaac_club_id') || ''
        const usernameToUse = (localStorage.getItem('isaac_username') || '').trim().toLowerCase()

        if (!idToUse && !usernameToUse) {
          setToast({ message: 'Club session not found. Please log in again.', type: 'error' })
          return
        }

        let query = supabase.from('clubs').select('*')
        query = idToUse ? query.eq('id', idToUse) : query.ilike('username', usernameToUse)
        const { data, error } = await query.maybeSingle()

        if (error) {
          console.error("Error loading club details from Supabase:", error)
          setToast({ message: 'Failed to load club details. Please retry.', type: 'error' })
          return
        }

        if (data) {
          setClubId(data.id)
          localStorage.setItem('isaac_club_id', data.id)
          setClubName(data.club_name || '')
          setClubCollege(data.institution || '')
          setClubEstYear(data.est_year || '')
          setClubUsername(data.username || '')
          setClubLogo(data.logo || null)
          setClubBanner(data.banner || null)
          setDbPassword(data.password_hash || '')
          setTwoFactorEnabled(data.two_factor_enabled || false)
          setPasskeys(readPasskeys(data.passkeys))

          setRepFirstName(data.rep_first_name || '')
          setRepMiddleName(data.rep_middle_name || '')
          setRepLastName(data.rep_last_name || '')
          setRepDesignation(data.rep_designation || '')
          setRepCustomDesignation(data.rep_custom_designation || '')
          setRepEmail(data.rep_email || '')
          setRepPhone(data.rep_phone || '')

          if (data.country) {
            const countryMatch = COUNTRIES.find(c => c.name.toLowerCase() === data.country?.toLowerCase())
            if (countryMatch) setRepCountry(countryMatch)
          }

          setClubEmail(data.club_email || '')
          setClubAddress(data.address || '')
          setClubCity(data.city || '')
          setClubState(data.state || '')
          setClubZip(data.zip_code || '')

          setClubLat(data.latitude || 20.5937)
          setClubLng(data.longitude || 78.9629)

          setSocialWebsite(data.website || '')
          setSocialInstagram(data.instagram || '')
          setSocialLinkedIn(data.linkedin || '')
          setSocialYouTube(data.youtube || '')
          setSocialFacebook(data.facebook || '')
          setSocialDiscord(data.discord || '')
          setSocialGitHub(data.github || '')

          setClubDescription(data.description || '')
          setClubActivities(data.activities || [])
          setClubCustomActivity(data.custom_activity || '')
        }
      } catch (err) {
        console.error("Error loading full club details:", err)
      } finally {
        setLoading(false)
      }
    }

    loadFullClubData()
  }, [isOpen, clubIdProp])
  const initialMapCenter = useEffectEvent((): [number, number] => [clubLng, clubLat])

  // Initialize Map container when modal completes data loading
  useEffect(() => {
    const container = mapContainerRef.current
    if (loading || !isOpen || activeTab !== 'Profile' || !container) return
    const controller = new AbortController()
    let lookup: AbortController | undefined
    let resizeTimer: number | undefined
    async function mountMap(element: HTMLDivElement) {
      const maptilersdk = await import('./settingsMap')
      if (controller.signal.aborted) return
      const apiKey = import.meta.env.VITE_MAPTILER_API_KEY || 'YOUR_MAPTILER_API_KEY'
      maptilersdk.config.apiKey = apiKey

      const map = new maptilersdk.Map({
        container: element,
        style: maptilersdk.MapStyle.STREETS.DARK,
        center: initialMapCenter(),
        zoom: 12,
        minZoom: 2,
        maxZoom: 18,
        navigationControl: false,
        geolocateControl: false,
      })

      mapRef.current = map

      const geolocate = new maptilersdk.GeolocateControl({
        positionOptions: { enableHighAccuracy: true },
        trackUserLocation: false,
        showUserLocation: true,
        showAccuracyCircle: false
      })
      const nav = new maptilersdk.NavigationControl({ showCompass: false })

      map.addControl(geolocate, 'bottom-right')
      map.addControl(nav, 'bottom-right')

      // Listen to map movements to reverse-geocode new location coordinate
      map.on('moveend', () => {
        lookup?.abort()
        lookup = new AbortController()
        const { signal } = lookup
        const center = map.getCenter()
        setClubLat(center.lat)
        setClubLng(center.lng)

        setIsResolvingAddress(true)
        setGeocodingError(null)

        fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${center.lat}&lon=${center.lng}&zoom=18&addressdetails=1`, {
          signal,
          headers: { 'Accept-Language': 'en' }
        })
          .then(res => {
            if (!res.ok) throw new Error("Reverse geocoding error")
            return res.json()
          })
          .then(data => {
            if (!signal.aborted && data && data.address) {
              const addr = data.address
              const city = addr.city || addr.town || addr.village || addr.suburb || addr.county || ''
              const postcode = addr.postcode || ''
              const state = addr.state || ''

              if (city) setClubCity(city)
              if (postcode) setClubZip(postcode.replace(/\D/g, ''))

              if (state) {
                const matchedState = INDIAN_STATES.find(
                  s => s.toLowerCase() === state.toLowerCase()
                )
                if (matchedState) {
                  setClubState(matchedState)
                }
              }

              const road = addr.road || ''
              const suburb = addr.suburb || addr.neighbourhood || ''
              const addressParts = [road, suburb, city, state].filter(Boolean)
              const formattedAddress = addressParts.join(', ')
              if (formattedAddress) {
                setClubAddress(formattedAddress)
              }
            }
          })
          .catch(err => {
            if (signal.aborted) return
            console.error("Nominatim reverse geocode failed:", err)
            setGeocodingError("Failed to fetch address. Please fill inputs manually.")
          })
          .finally(() => {
            if (lookup?.signal === signal) setIsResolvingAddress(false)
          })
      })

      // Fix sizes after render transitions complete
      resizeTimer = window.setTimeout(() => {
        if (mapRef.current) mapRef.current.resize()
      }, 400)
    }
    void mountMap(container).catch(err => {
      if (controller.signal.aborted) return
      setGeocodingError('Map unavailable. Please enter the address manually.')
      console.error("Map initialization failed inside SettingsModal:", err)
    })

    return () => {
      controller.abort()
      lookup?.abort()
      window.clearTimeout(resizeTimer)
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }
    }
  }, [loading, isOpen, activeTab])

  const toggleActivity = (activity: string) => {
    setClubActivities(prev =>
      prev.includes(activity) ? prev.filter(a => a !== activity) : [...prev, activity]
    )
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrors({})

    // Validation checks
    const newErrors: Record<string, string> = {}
    if (!clubName.trim()) newErrors.clubName = 'Club name is required'
    if (!clubCollege.trim()) newErrors.clubCollege = 'College name is required'
    if (!clubUsername.trim()) newErrors.clubUsername = 'Username is required'
    if (!repFirstName.trim()) newErrors.repFirstName = 'First name is required'
    if (!repLastName.trim()) newErrors.repLastName = 'Last name is required'
    if (!repDesignation) newErrors.repDesignation = 'Designation is required'
    if (repDesignation === 'Other' && !repCustomDesignation.trim()) newErrors.repCustomDesignation = 'Please specify designation'
    if (!repPhone.trim()) newErrors.repPhone = 'Phone number is required'
    if (!clubEmail.trim()) newErrors.clubEmail = 'Club email is required'
    if (!clubCity.trim()) newErrors.clubCity = 'City is required'
    if (!clubState) newErrors.clubState = 'State is required'
    if (!clubDescription.trim()) newErrors.clubDescription = 'Description is required'
    if (clubActivities.length === 0) newErrors.clubActivities = 'Please select at least one activity'
    if (clubActivities.includes('Other') && !clubCustomActivity.trim()) newErrors.clubCustomActivity = 'Please specify custom activities'

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    try {
      setIsSaving(true)
      let logoUrl = clubLogo
      let bannerUrl = clubBanner

      const safeUsername = (clubUsername.trim() || localStorage.getItem('isaac_username') || 'club').replace(/[^a-zA-Z0-9_-]/g, '_')

      // Upload files if updated locally (starts with data:image/)
      if (clubLogo && clubLogo.startsWith('data:image/')) {
        try {
          const res = await fetch(clubLogo)
          const blob = await res.blob()
          const path = `logos/${safeUsername}-${Date.now()}.png`
          const { error: upErr } = await supabase.storage.from('club-assets').upload(path, blob, {
            upsert: true,
            contentType: blob.type || 'image/png'
          })
          if (upErr) throw upErr
          const { data: pubData } = supabase.storage.from('club-assets').getPublicUrl(path)
          logoUrl = pubData.publicUrl
        } catch (imgErr) {
          console.error("Logo upload failed:", imgErr)
          setToast({ message: "Failed to upload club logo. Please try again.", type: 'error' })
          setIsSaving(false)
          return
        }
      }

      if (clubBanner && clubBanner.startsWith('data:image/')) {
        try {
          const res = await fetch(clubBanner)
          const blob = await res.blob()
          const path = `banners/${safeUsername}-${Date.now()}.png`
          const { error: upErr } = await supabase.storage.from('club-assets').upload(path, blob, {
            upsert: true,
            contentType: blob.type || 'image/png'
          })
          if (upErr) throw upErr
          const { data: pubData } = supabase.storage.from('club-assets').getPublicUrl(path)
          bannerUrl = pubData.publicUrl
        } catch (imgErr) {
          console.error("Banner upload failed:", imgErr)
          setToast({ message: "Failed to upload club banner. Please try again.", type: 'error' })
          setIsSaving(false)
          return
        }
      }

      const targetId = clubId || localStorage.getItem('isaac_club_id') || ''
      let updateQuery = supabase
        .from('clubs')
        .update({
          club_name: clubName.trim(),
          institution: clubCollege.trim(),
          short_name: clubName.trim(),
          est_year: clubEstYear.trim(),
          username: clubUsername.trim(),
          logo: logoUrl,
          banner: bannerUrl,
          rep_first_name: repFirstName.trim(),
          rep_middle_name: repMiddleName.trim(),
          rep_last_name: repLastName.trim(),
          rep_designation: repDesignation,
          rep_custom_designation: repCustomDesignation.trim(),
          rep_email: repEmail, // read only
          rep_phone: repPhone.trim(),
          country: repCountry.name,
          club_email: clubEmail.trim(),
          address: clubAddress.trim(),
          city: clubCity.trim(),
          state: clubState,
          zip_code: clubZip.trim(),
          latitude: Number(clubLat) || 0,
          longitude: Number(clubLng) || 0,
          website: socialWebsite.trim(),
          instagram: socialInstagram.trim(),
          linkedin: socialLinkedIn.trim(),
          youtube: socialYouTube.trim(),
          facebook: socialFacebook.trim(),
          discord: socialDiscord.trim(),
          github: socialGitHub.trim(),
          description: clubDescription.trim(),
          activities: clubActivities,
          custom_activity: clubCustomActivity.trim(),
        })

      if (targetId) {
        updateQuery = updateQuery.eq('id', targetId)
      } else {
        updateQuery = updateQuery.ilike('username', safeUsername)
      }

      const { error: updateErr } = await updateQuery

      if (updateErr) throw updateErr

      // Synchronize client local storage values
      localStorage.setItem('isaac_fullname', clubName.trim())
      localStorage.setItem('isaac_username', clubUsername.trim())
      localStorage.setItem('isaac_institution', clubCollege.trim())
      if (logoUrl) localStorage.setItem('isaac_logo', logoUrl)
      if (bannerUrl) localStorage.setItem('isaac_banner', bannerUrl)
      localStorage.setItem('isaac_est_year', clubEstYear.trim())

      // Update social storage items
      localStorage.setItem('isaac_social_instagram', socialInstagram.trim())
      localStorage.setItem('isaac_social_linkedin', socialLinkedIn.trim())
      localStorage.setItem('isaac_social_youtube', socialYouTube.trim())
      localStorage.setItem('isaac_social_facebook', socialFacebook.trim())
      localStorage.setItem('isaac_social_discord', socialDiscord.trim())
      localStorage.setItem('isaac_social_github', socialGitHub.trim())

      onSaveSuccess()
      onClose()
    } catch (err) {
      console.error("Failed to update club profile:", err)
      alert("Failed to update profile. Please try again.")
    } finally {
      setIsSaving(false)
    }
  }
  if (!isOpen) return null

  return createPortal(
    <div className="settings-modal-overlay">
      <div className="settings-modal-container" onClick={(e) => e.stopPropagation()}>
        {/* Left Side: Sidebar */}
        <div className="settings-modal-sidebar">
          <div className="settings-sidebar-header">
            <h3 className="settings-sidebar-title">Settings</h3>
            <button className="settings-close-icon-btn" onClick={onClose} aria-label="Close settings">
              <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2.5" fill="none">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
          <div className="settings-sidebar-menu">
            <button
              className={`settings-menu-item ${activeTab === 'Profile' ? 'active' : ''}`}
              onClick={() => setActiveTab('Profile')}
            >
              <svg className="settings-menu-item-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
              Profile
            </button>
            <button
              className={`settings-menu-item ${activeTab === 'Password' ? 'active' : ''}`}
              onClick={() => setActiveTab('Password')}
            >
              <svg className="settings-menu-item-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              Password Reset
            </button>
            <button
              className={`settings-menu-item ${activeTab === 'TwoFactor' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('TwoFactor')
                setTwoFactorSetupStep('idle')
                setTwoFactorError('')
                setTwoFactorSuccess('')
                setShowDisableVerify(false)
              }}
            >
              <svg className="settings-menu-item-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="M9 11l2 2 4-4" />
              </svg>
              Security & Passkeys
            </button>
            <button
              className={`settings-menu-item settings-menu-item--danger ${activeTab === 'DangerZone' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('DangerZone')
                setDeleteAccountError('')
                setDeleteAccountPassword('')
                setDeleteConfirmPhrase('')
                setShowDeleteAccountModal(false)
              }}
            >
              <svg className="settings-menu-item-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                <line x1="10" y1="11" x2="10" y2="17" />
                <line x1="14" y1="11" x2="14" y2="17" />
              </svg>
              Delete Account
            </button>
          </div>
        </div>

        {/* Right Side: Content pane */}
        <div className="settings-modal-content-panel">
          <div className="settings-content-header">
            <h2 className="settings-content-title">
              {activeTab === 'Profile'
                ? 'Edit Profile'
                : activeTab === 'Password'
                ? 'Password Reset'
                : activeTab === 'TwoFactor'
                ? 'Security & Passkeys'
                : activeTab === 'DangerZone'
                ? 'Danger Zone'
                : 'Settings'}
            </h2>
          </div>

          <div className="settings-content-body">
            {loading ? (
              <div className="settings-loading-overlay">
                <div className="orbit-loader" />
              </div>
            ) : activeTab === 'Profile' ? (
              <form className="settings-edit-form" onSubmit={handleSave}>
                {/* Image upload section (logo + banner) */}
                <div className="settings-upload-zone">
                  <div
                    className="settings-banner-zone"
                    onClick={() => document.getElementById('settings-banner-input')?.click()}
                  >
                    {clubBanner ? (
                      <img src={clubBanner} alt="Club Banner" className="settings-banner-img" />
                    ) : (
                      <div className="settings-banner-placeholder">
                        <span>Click to upload hero banner image</span>
                      </div>
                    )}
                    <input
                      type="file"
                      id="settings-banner-input"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) {
                          const reader = new FileReader()
                          reader.onload = () => {
                            setCropperSrc(reader.result as string)
                            setCropperType('banner')
                            setShowCropper(true)
                          }
                          reader.readAsDataURL(file)
                        }
                        e.target.value = ''
                      }}
                    />
                  </div>

                  <div className="settings-logo-zone-wrapper">
                    <div
                      className={`settings-logo-zone ${errors.clubLogo ? 'error-border' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation()
                        document.getElementById('settings-logo-input')?.click()
                      }}
                    >
                      {clubLogo ? (
                        <img src={clubLogo} alt="Club Logo" className="settings-logo-img" />
                      ) : (
                        <div className="settings-logo-placeholder">
                          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                            <circle cx="12" cy="13" r="4" />
                          </svg>
                        </div>
                      )}
                      <input
                        type="file"
                        id="settings-logo-input"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={(e) => {
                          const file = e.target.files?.[0]
                          if (file) {
                            const reader = new FileReader()
                            reader.onload = () => {
                              setCropperSrc(reader.result as string)
                              setCropperType('logo')
                              setShowCropper(true)
                            }
                            reader.readAsDataURL(file)
                          }
                          e.target.value = ''
                        }}
                      />
                    </div>
                    <span className="settings-upload-hint-text">
                      Click banner or logo avatar to upload and adjust crop bounding boxes.
                    </span>
                  </div>
                </div>

                {/* SECTION 1: Club Info */}
                <div className="settings-section-divider">
                  <span className="settings-divider-num">01</span>
                  <span className="settings-divider-label">Club Information</span>
                  <div className="settings-divider-line" />
                </div>

                <div className="settings-form-row">
                  <div className="settings-form-group settings-flex-1">
                    <label className="settings-form-label">Club Name *</label>
                    <input
                      type="text"
                      name="clubName"
                      className={`settings-form-input ${errors.clubName ? 'error-border' : ''}`}
                      value={clubName}
                      onChange={(e) => setClubName(e.target.value)}
                    />
                    {errors.clubName && <span className="settings-error-text">{errors.clubName}</span>}
                  </div>

                  <div className="settings-form-group settings-flex-1">
                    <label className="settings-form-label">College / Institution *</label>
                    <input
                      type="text"
                      name="clubCollege"
                      className={`settings-form-input ${errors.clubCollege ? 'error-border' : ''}`}
                      value={clubCollege}
                      onChange={(e) => setClubCollege(e.target.value)}
                    />
                    {errors.clubCollege && <span className="settings-error-text">{errors.clubCollege}</span>}
                  </div>
                </div>

                <div className="settings-form-row">
                  <div className="settings-form-group settings-flex-1">
                    <label className="settings-form-label">Year Established</label>
                    <input
                      type="number"
                      className="settings-form-input"
                      value={clubEstYear}
                      min="1800"
                      max="2100"
                      onChange={(e) => setClubEstYear(e.target.value)}
                    />
                  </div>

                  <div className="settings-form-group settings-flex-1">
                    <label className="settings-form-label">Club Username *</label>
                    <div className={`settings-username-wrapper ${errors.clubUsername ? 'error-border' : ''}`}>
                      <span className="settings-username-prefix">@</span>
                      <input
                        type="text"
                        name="clubUsername"
                        className="settings-form-input"
                        value={clubUsername}
                        onChange={(e) => setClubUsername(e.target.value.toLowerCase().replace(/[^a-z0-9._]/g, ''))}
                      />
                    </div>
                    {errors.clubUsername && <span className="settings-error-text">{errors.clubUsername}</span>}
                  </div>
                </div>

                {/* SECTION 2: Club Representative */}
                <div className="settings-section-divider">
                  <span className="settings-divider-num">02</span>
                  <span className="settings-divider-label">Club Representative</span>
                  <div className="settings-divider-line" />
                </div>

                <div className="settings-form-row">
                  <div className="settings-form-group settings-flex-1">
                    <label className="settings-form-label">First Name *</label>
                    <input
                      type="text"
                      name="repFirstName"
                      className={`settings-form-input ${errors.repFirstName ? 'error-border' : ''}`}
                      value={repFirstName}
                      onChange={(e) => setRepFirstName(e.target.value.replace(/[^a-zA-Z]/g, ''))}
                    />
                    {errors.repFirstName && <span className="settings-error-text">{errors.repFirstName}</span>}
                  </div>

                  <div className="settings-form-group settings-flex-1">
                    <label className="settings-form-label">Middle Name</label>
                    <input
                      type="text"
                      className="settings-form-input"
                      value={repMiddleName}
                      onChange={(e) => setRepMiddleName(e.target.value.replace(/[^a-zA-Z]/g, ''))}
                    />
                  </div>

                  <div className="settings-form-group settings-flex-1">
                    <label className="settings-form-label">Last Name *</label>
                    <input
                      type="text"
                      name="repLastName"
                      className={`settings-form-input ${errors.repLastName ? 'error-border' : ''}`}
                      value={repLastName}
                      onChange={(e) => setRepLastName(e.target.value.replace(/[^a-zA-Z]/g, ''))}
                    />
                    {errors.repLastName && <span className="settings-error-text">{errors.repLastName}</span>}
                  </div>
                </div>

                <div className="settings-form-row">
                  <div className="settings-form-group settings-flex-1">
                    <label className="settings-form-label">Designation *</label>
                    <Dropdown
                      options={['President', 'Vice President', 'Faculty Coordinator', 'Secretary', 'Other']}
                      value={repDesignation}
                      onChange={(val) => {
                        setRepDesignation(val)
                        if (val !== 'Other') setRepCustomDesignation('')
                      }}
                      placeholder="Select Designation"
                      getOptionLabel={(val) => val}
                      getOptionValue={(val) => val}
                      error={!!errors.repDesignation}
                    />
                    {errors.repDesignation && <span className="settings-error-text">{errors.repDesignation}</span>}
                  </div>

                  {repDesignation === 'Other' && (
                    <div className="settings-form-group settings-flex-1">
                      <label className="settings-form-label">Specify Designation *</label>
                      <input
                        type="text"
                        name="repCustomDesignation"
                        className="settings-form-input"
                        value={repCustomDesignation}
                        onChange={(e) => setRepCustomDesignation(e.target.value)}
                        required
                      />
                      {errors.repCustomDesignation && <span className="settings-error-text">{errors.repCustomDesignation}</span>}
                    </div>
                  )}
                </div>

                <div className="settings-form-row">
                  <div className="settings-form-group settings-flex-1">
                    <label className="settings-form-label">Representative Email Address (Read-Only)</label>
                    <input
                      type="email"
                      className="settings-form-input"
                      value={repEmail}
                      disabled
                    />
                  </div>

                  <div className="settings-form-group settings-flex-1">
                    <label className="settings-form-label">Phone Number *</label>
                    <div className="settings-phone-row">
                      <Dropdown
                        options={COUNTRIES}
                        value={repCountry}
                        onChange={(country) => {
                          setRepCountry(country)
                          setRepPhone('')
                        }}
                        searchable
                        searchPlaceholder="Search code..."
                        getOptionLabel={(c) => `${c.name} ${c.code} ${c.iso}`}
                        getOptionValue={(c) => c.name}
                        renderTrigger={(val) => val ? (
                          <>
                            <span className="country-iso" style={{ marginRight: '6px' }}>{val.iso}</span>
                            <span className="code">{val.code}</span>
                          </>
                        ) : null}
                        renderOption={(c) => (
                          <span style={{ display: 'flex', width: '100%', alignItems: 'center' }}>
                            <span className="country-iso" style={{ marginRight: '10px' }}>{c.iso}</span>
                            <span>{c.name}</span>
                            <span className="opt-code" style={{ marginLeft: 'auto' }}>{c.code}</span>
                          </span>
                        )}
                        className="settings-country-code-selector settings-country-selector"
                      />
                      <input
                        type="text"
                        name="repPhone"
                        className={`settings-form-input settings-phone-field ${errors.repPhone ? 'error-border' : ''}`}
                        placeholder={repCountry.format}
                        value={repPhone}
                        onChange={(e) => setRepPhone(e.target.value.replace(/\D/g, ''))}
                      />
                    </div>
                    {errors.repPhone && <span className="settings-error-text">{errors.repPhone}</span>}
                  </div>
                </div>

                {/* SECTION 3: Club Contact Info */}
                <div className="settings-section-divider">
                  <span className="settings-divider-num">03</span>
                  <span className="settings-divider-label">Club Contact Information</span>
                  <div className="settings-divider-line" />
                </div>

                {/* Map location selector */}
                <div className="settings-map-group">
                  <label className="settings-form-label">Adjust Club Map Location *</label>
                  <div className="settings-map-wrapper">
                    <div ref={mapContainerRef} className="settings-map-container" />

                    <div className="settings-map-center-pin">
                      <svg viewBox="0 0 24 24" width="36" height="36" fill="currentColor" className="pin-icon">
                        <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
                      </svg>
                    </div>

                    <div className="settings-map-status-overlay">
                      {isResolvingAddress ? (
                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span className="status-spinner" /> Resolving address...
                        </span>
                      ) : geocodingError ? (
                        <span style={{ color: '#ef4444' }}>{geocodingError}</span>
                      ) : clubCity || clubState ? (
                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5">
                            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                            <circle cx="12" cy="10" r="3" />
                          </svg>
                          {[clubCity, clubState].filter(Boolean).join(', ')}
                        </span>
                      ) : (
                        <span>Drag map to adjust coordinates</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="settings-form-row">
                  <div className="settings-form-group settings-flex-1">
                    <label className="settings-form-label">Official Club Email *</label>
                    <input
                      type="email"
                      name="clubEmail"
                      className={`settings-form-input ${errors.clubEmail ? 'error-border' : ''}`}
                      placeholder="club@institution.edu"
                      value={clubEmail}
                      onChange={(e) => setClubEmail(e.target.value)}
                    />
                    {errors.clubEmail && <span className="settings-error-text">{errors.clubEmail}</span>}
                  </div>

                  <div className="settings-form-group settings-flex-1">
                    <label className="settings-form-label">Zip / Pin Code</label>
                    <input
                      type="text"
                      className="settings-form-input"
                      value={clubZip}
                      onChange={(e) => setClubZip(e.target.value.replace(/\D/g, ''))}
                    />
                  </div>
                </div>

                <div className="settings-form-row">
                  <div className="settings-form-group settings-flex-1">
                    <label className="settings-form-label">City *</label>
                    <input
                      type="text"
                      name="clubCity"
                      className={`settings-form-input ${errors.clubCity ? 'error-border' : ''}`}
                      value={clubCity}
                      onChange={(e) => setClubCity(e.target.value)}
                    />
                    {errors.clubCity && <span className="settings-error-text">{errors.clubCity}</span>}
                  </div>

                  <div className="settings-form-group settings-flex-1">
                    <label className="settings-form-label">State *</label>
                    <Dropdown
                      options={INDIAN_STATES}
                      value={clubState}
                      onChange={setClubState}
                      searchable
                      searchPlaceholder="Search states..."
                      placeholder="Select State"
                      getOptionLabel={(val) => val}
                      getOptionValue={(val) => val}
                      error={!!errors.clubState}
                    />
                    {errors.clubState && <span className="settings-error-text">{errors.clubState}</span>}
                  </div>
                </div>

                <div className="settings-form-group">
                  <label className="settings-form-label">Postal Address</label>
                  <textarea
                    className="settings-form-input textarea-field"
                    rows={2}
                    value={clubAddress}
                    onChange={(e) => setClubAddress(e.target.value)}
                  />
                </div>

                {/* SECTION 4: Social Presence */}
                <div className="settings-section-divider">
                  <span className="settings-divider-num">04</span>
                  <span className="settings-divider-label">Social Presence</span>
                  <div className="settings-divider-line" />
                </div>

                <div className="settings-form-row">
                  <div className="settings-form-group settings-flex-1">
                    <label className="settings-form-label">Website</label>
                    <input
                      type="text"
                      className="settings-form-input"
                      placeholder="https://..."
                      value={socialWebsite}
                      onChange={(e) => setSocialWebsite(e.target.value)}
                    />
                  </div>

                  <div className="settings-form-group settings-flex-1">
                    <label className="settings-form-label">Instagram</label>
                    <input
                      type="text"
                      className="settings-form-input"
                      placeholder="e.g. stargazers_society"
                      value={socialInstagram}
                      onChange={(e) => setSocialInstagram(parseSocialUsername(e.target.value, 'instagram'))}
                    />
                  </div>
                </div>

                <div className="settings-form-row">
                  <div className="settings-form-group settings-flex-1">
                    <label className="settings-form-label">LinkedIn</label>
                    <input
                      type="text"
                      className="settings-form-input"
                      placeholder="e.g. stargazers-society"
                      value={socialLinkedIn}
                      onChange={(e) => setSocialLinkedIn(parseSocialUsername(e.target.value, 'linkedin'))}
                    />
                  </div>

                  <div className="settings-form-group settings-flex-1">
                    <label className="settings-form-label">YouTube</label>
                    <input
                      type="text"
                      className="settings-form-input"
                      placeholder="e.g. stargazers_society"
                      value={socialYouTube}
                      onChange={(e) => setSocialYouTube(parseSocialUsername(e.target.value, 'youtube'))}
                    />
                  </div>
                </div>

                <div className="settings-form-row">
                  <div className="settings-form-group settings-flex-1">
                    <label className="settings-form-label">Facebook</label>
                    <input
                      type="text"
                      className="settings-form-input"
                      placeholder="e.g. stargazers.society"
                      value={socialFacebook}
                      onChange={(e) => setSocialFacebook(parseSocialUsername(e.target.value, 'facebook'))}
                    />
                  </div>

                  <div className="settings-form-group settings-flex-1">
                    <label className="settings-form-label">Discord</label>
                    <input
                      type="text"
                      className="settings-form-input"
                      placeholder="e.g. invite_code"
                      value={socialDiscord}
                      onChange={(e) => setSocialDiscord(parseSocialUsername(e.target.value, 'discord'))}
                    />
                  </div>
                </div>

                <div className="settings-form-group">
                  <label className="settings-form-label">GitHub</label>
                  <input
                    type="text"
                    className="settings-form-input"
                    placeholder="e.g. stargazers-society"
                    value={socialGitHub}
                    onChange={(e) => setSocialGitHub(parseSocialUsername(e.target.value, 'github'))}
                  />
                </div>

                {/* SECTION 5: About the Club */}
                <div className="settings-section-divider">
                  <span className="settings-divider-num">05</span>
                  <span className="settings-divider-label">About the Club</span>
                  <div className="settings-divider-line" />
                </div>

                <div className="settings-form-group">
                  <label className="settings-form-label">Short Description *</label>
                  <textarea
                    name="clubDescription"
                    className={`settings-form-input textarea-field ${errors.clubDescription ? 'error-border' : ''}`}
                    rows={3}
                    placeholder="Brief intro about your club..."
                    value={clubDescription}
                    onChange={(e) => setClubDescription(e.target.value)}
                  />
                  {errors.clubDescription && <span className="settings-error-text">{errors.clubDescription}</span>}
                </div>

                <div className="settings-form-group">
                  <label className="settings-form-label">Primary Activities *</label>
                  <div className="settings-activities-grid">
                    {[
                      'Stargazing', 'Astrophotography', 'Rocketry', 'Satellite Development',
                      'Radio Astronomy', 'Workshops', 'Hackathons', 'Research',
                      'Outreach', 'Telescope Making', 'Space Technology', 'Other'
                    ].map((act) => {
                      const isChecked = clubActivities.includes(act)
                      return (
                        <label key={act} className={`settings-activity-card ${isChecked ? 'active' : ''}`}>
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleActivity(act)}
                            style={{ display: 'none' }}
                          />
                          <span className="settings-activity-icon">
                            {isChecked ? (
                              <svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="3">
                                <polyline points="20 6 9 17 4 12" />
                              </svg>
                            ) : null}
                          </span>
                          <span className="settings-activity-label">{act}</span>
                        </label>
                      )
                    })}
                  </div>
                  {errors.clubActivities && <span className="settings-error-text">{errors.clubActivities}</span>}
                </div>

                {clubActivities.includes('Other') && (
                  <div className="settings-form-group">
                    <label className="settings-form-label">Specify Other Activities *</label>
                    <input
                      type="text"
                      name="clubCustomActivity"
                      className="settings-form-input"
                      value={clubCustomActivity}
                      onChange={(e) => setClubCustomActivity(e.target.value)}
                      required
                    />
                    {errors.clubCustomActivity && <span className="settings-error-text">{errors.clubCustomActivity}</span>}
                  </div>
                )}
              </form>
            ) : activeTab === 'Password' ? (
              <form className="settings-edit-form" onSubmit={handlePasswordReset}>
                <div className="settings-section-divider">
                  <span className="settings-divider-num">01</span>
                  <span className="settings-divider-label">Password Reset Authorization</span>
                </div>


                <div className="settings-form-group">
                  <label className="settings-form-label">Current Password *</label>
                  {!dbPassword && (
                    <span className="settings-field-hint">No password set yet — use your registered representative phone number.</span>
                  )}
                  <div className="password-input-wrapper">
                    <input
                      type={showCurrentPassword ? "text" : "password"}
                      className={`settings-form-input ${currentPasswordValid === false ? 'error-border' :
                          currentPasswordValid === true ? 'success-border' : ''
                        }`}
                      placeholder="Enter current password"
                      value={currentPassword}
                      onChange={(e) => { setCurrentPassword(e.target.value); setCurrentPasswordValid(null) }}
                      onCopy={(e) => {
                        e.preventDefault()
                        triggerCopyPasteWarning('current')
                      }}
                      onPaste={(e) => {
                        e.preventDefault()
                        triggerCopyPasteWarning('current')
                      }}
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    >
                      {showCurrentPassword ? (
                        <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                          <line x1="1" y1="1" x2="23" y2="23" />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      )}
                    </button>
                    {warningField === 'current' && (
                      <div className="copypaste-tooltip">Really bruh..? Type it Dude!</div>
                    )}
                  </div>
                  {currentPasswordValid === false && <span className="settings-error-text">Current password is incorrect.</span>}
                </div>

                <div className="settings-form-row">
                  <div className="settings-form-group settings-flex-1">
                    <label className="settings-form-label">New Password *</label>
                    <div className="password-input-wrapper">
                      <input
                        type={showNewPassword ? "text" : "password"}
                        className="settings-form-input"
                        placeholder="Enter strong password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        onCopy={(e) => {
                          e.preventDefault()
                          triggerCopyPasteWarning('new')
                        }}
                        onPaste={(e) => {
                          e.preventDefault()
                          triggerCopyPasteWarning('new')
                        }}
                      />
                      <button
                        type="button"
                        className="password-toggle-btn"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                      >
                        {showNewPassword ? (
                          <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                            <line x1="1" y1="1" x2="23" y2="23" />
                          </svg>
                        ) : (
                          <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                        )}
                      </button>
                      {warningField === 'new' && (
                        <div className="copypaste-tooltip">Really bruh..? Type it Dude!</div>
                      )}
                    </div>
                  </div>

                  <div className="settings-form-group settings-flex-1">
                    <label className="settings-form-label">Confirm Password *</label>
                    <div className="password-input-wrapper">
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        className={`settings-form-input ${confirmPassword
                            ? (confirmPassword === newPassword ? 'success-border' : 'error-border')
                            : ''
                          }`}
                        placeholder="Confirm new password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        onCopy={(e) => {
                          e.preventDefault()
                          triggerCopyPasteWarning('confirm')
                        }}
                        onPaste={(e) => {
                          e.preventDefault()
                          triggerCopyPasteWarning('confirm')
                        }}
                      />
                      <button
                        type="button"
                        className="password-toggle-btn"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      >
                        {showConfirmPassword ? (
                          <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                            <line x1="1" y1="1" x2="23" y2="23" />
                          </svg>
                        ) : (
                          <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                        )}
                      </button>
                      {warningField === 'confirm' && (
                        <div className="copypaste-tooltip">Really bruh..? Type it Dude!</div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="settings-form-group">
                  <label className="settings-form-label">Password Requirements</label>
                  <div className="password-requirements-list">
                    <div className={`requirement-item ${requirements.minLength ? 'satisfied' : ''}`}>
                      <span className="requirement-bullet">●</span> Min 8 characters
                    </div>
                    <div className={`requirement-item ${requirements.uppercase ? 'satisfied' : ''}`}>
                      <span className="requirement-bullet">●</span> One uppercase letter (A-Z)
                    </div>
                    <div className={`requirement-item ${requirements.lowercase ? 'satisfied' : ''}`}>
                      <span className="requirement-bullet">●</span> One lowercase letter (a-z)
                    </div>
                    <div className={`requirement-item ${requirements.number ? 'satisfied' : ''}`}>
                      <span className="requirement-bullet">●</span> One number (0-9)
                    </div>
                    <div className={`requirement-item ${requirements.special ? 'satisfied' : ''}`}>
                      <span className="requirement-bullet">●</span> One special character (@$!%*?&#)
                    </div>
                  </div>
                </div>

                <div className="settings-content-footer" style={{ padding: '24px 0 0 0', borderTop: 'none' }}>
                  <button
                    type="submit"
                    className="settings-btn settings-btn-save"
                    disabled={isResetting}
                  >
                    {isResetting ? 'Updating Password...' : 'Reset Password'}
                  </button>
                </div>
              </form>
            ) : activeTab === 'TwoFactor' ? (
              <div className="security-panel">
                {/* ── Two-Factor Authentication ── */}
                <section className="security-card">
                  <div className="security-card-header">
                    <div className="security-card-heading">
                      <h3 className="security-card-title">Two-Factor Authentication</h3>
                      <p className="security-card-desc">
                        Require a 6-digit code from an authenticator app (Google Authenticator, Authy, 1Password) on every club login.
                      </p>
                    </div>
                    <span className={`security-status-pill ${twoFactorEnabled ? 'on' : 'off'}`}>
                      {twoFactorEnabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>

                  {twoFactorEnabled ? (
                    showDisableVerify ? (
                      <form className="security-inline-form" onSubmit={handleDisable2FA}>
                        <label className="settings-form-label" htmlFor="twofa-disable-password">Confirm Password to Disable *</label>
                        <div className="password-input-wrapper">
                          <input
                            id="twofa-disable-password"
                            type={showTwoFactorPassword ? 'text' : 'password'}
                            className={`settings-form-input ${is2FAShake ? 'shake-animation' : ''} ${twoFactorPasswordValid === false ? 'error-border' : ''}`}
                            placeholder="Enter current password"
                            value={twoFactorPassword}
                            onChange={(e) => setTwoFactorPassword(e.target.value)}
                            autoFocus
                            required
                          />
                          <button type="button" className="password-toggle-btn" onClick={() => setShowTwoFactorPassword(!showTwoFactorPassword)} aria-label="Toggle password visibility">
                            <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                              <circle cx="12" cy="12" r="3" />
                            </svg>
                          </button>
                        </div>
                        <div className="security-actions">
                          <button
                            type="button"
                            className="settings-btn settings-btn-cancel"
                            onClick={() => { setShowDisableVerify(false); setTwoFactorPassword(''); setTwoFactorPasswordValid(null) }}
                          >
                            Cancel
                          </button>
                          <button type="submit" className="settings-btn settings-btn-danger" disabled={isDisabling2FA}>
                            {isDisabling2FA ? 'Disabling...' : 'Disable 2FA'}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="security-actions">
                        <button
                          type="button"
                          className="settings-btn settings-btn-danger"
                          onClick={() => { setShowDisableVerify(true); setTwoFactorPassword(''); setTwoFactorPasswordValid(null) }}
                        >
                          Disable 2FA
                        </button>
                      </div>
                    )
                  ) : twoFactorSetupStep === 'idle' ? (
                    <div className="security-actions">
                      <button type="button" className="settings-btn settings-btn-save" onClick={handleInitiate2FA}>
                        Set Up 2FA
                      </button>
                    </div>
                  ) : twoFactorSetupStep === 'verify_password' ? (
                    <form className="security-inline-form" onSubmit={handleVerifyPasswordFor2FA}>
                      <label className="settings-form-label" htmlFor="twofa-verify-password">Confirm Current Password *</label>
                      {!dbPassword && (
                        <span className="settings-field-hint">No password set yet — use your registered representative phone number.</span>
                      )}
                      <div className="password-input-wrapper">
                        <input
                          id="twofa-verify-password"
                          type={showTwoFactorPassword ? 'text' : 'password'}
                          className={`settings-form-input ${is2FAShake ? 'shake-animation' : ''} ${twoFactorPasswordValid === false ? 'error-border' : ''}`}
                          placeholder="Enter current password"
                          value={twoFactorPassword}
                          onChange={(e) => setTwoFactorPassword(e.target.value)}
                          autoFocus
                          required
                        />
                        <button type="button" className="password-toggle-btn" onClick={() => setShowTwoFactorPassword(!showTwoFactorPassword)} aria-label="Toggle password visibility">
                          <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                        </button>
                      </div>
                      <div className="security-actions">
                        <button type="button" className="settings-btn settings-btn-cancel" onClick={() => { setTwoFactorSetupStep('idle'); setTwoFactorPassword('') }}>
                          Cancel
                        </button>
                        <button type="submit" className="settings-btn settings-btn-save" disabled={isEnabling2FA}>
                          {isEnabling2FA ? 'Generating...' : 'Continue'}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <form className="security-inline-form" onSubmit={handleEnable2FA}>
                      <div className="security-qr-row">
                        {twoFactorQR && <img src={twoFactorQR} alt="Authenticator setup QR code" className="security-qr-img" />}
                        <ol className="security-qr-steps">
                          <li>Scan the QR code with your authenticator app.</li>
                          <li>
                            Or enter this key manually:
                            <button type="button" className="security-secret-chip" onClick={handleCopySecretToClipboard}>
                              <code>{twoFactorSecret}</code>
                              <span>{showCopySuccess ? 'Copied' : 'Copy'}</span>
                            </button>
                          </li>
                          <li>Enter the 6-digit code shown in the app below.</li>
                        </ol>
                      </div>
                      <input
                        id="twofa-token"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        className={`settings-form-input security-otp-input ${is2FAShake ? 'shake-animation' : ''}`}
                        placeholder="000000"
                        value={twoFactorToken}
                        onChange={(e) => setTwoFactorToken(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        autoFocus
                        required
                      />
                      <div className="security-actions">
                        <button
                          type="button"
                          className="settings-btn settings-btn-cancel"
                          onClick={() => { setTwoFactorSetupStep('idle'); setTwoFactorSecret(''); setTwoFactorQR(''); setTwoFactorToken('') }}
                        >
                          Cancel
                        </button>
                        <button type="submit" className="settings-btn settings-btn-save" disabled={isEnabling2FA || twoFactorToken.length !== 6}>
                          {isEnabling2FA ? 'Verifying...' : 'Verify & Enable'}
                        </button>
                      </div>
                    </form>
                  )}
                  {twoFactorError && <span className="settings-error-text">{twoFactorError}</span>}
                  {twoFactorSuccess && <span className="settings-success-text">{twoFactorSuccess}</span>}
                </section>

                {/* ── Passkeys ── */}
                <section className="security-card">
                  <div className="security-card-header">
                    <div className="security-card-heading">
                      <h3 className="security-card-title">Passkeys</h3>
                      <p className="security-card-desc">
                        Sign in with Face ID, Touch ID, Windows Hello or a hardware key instead of typing your password. Up to 3 devices.
                      </p>
                    </div>
                    <span className={`security-status-pill ${passkeys.length > 0 ? 'on' : 'off'}`}>
                      {passkeys.length}/3
                    </span>
                  </div>

                  {passkeys.length === 0 ? (
                    <p className="security-empty">No passkeys registered yet.</p>
                  ) : (
                    <ul className="passkey-list">
                      {passkeys.map(pk => (
                        <li key={pk.credentialId} className="passkey-item">
                          <div className="passkey-item-info">
                            <span className="passkey-item-name">{pk.name}</span>
                            <span className="passkey-item-date">
                              Added {pk.created ? new Date(pk.created).toLocaleDateString() : '—'}
                            </span>
                          </div>
                          <button type="button" className="settings-btn settings-btn-cancel passkey-remove-btn" onClick={() => handleDeletePasskey(pk.credentialId)}>
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="security-actions">
                    <button
                      type="button"
                      className="settings-btn settings-btn-save"
                      onClick={handleRegisterPasskey}
                      disabled={isRegisteringPasskey || passkeys.length >= 3 || typeof window.PublicKeyCredential === 'undefined'}
                    >
                      {isRegisteringPasskey ? 'Waiting for device...' : 'Add Passkey'}
                    </button>
                  </div>
                </section>
              </div>
            ) : activeTab === 'DangerZone' ? (
              <div className="settings-danger-zone">
                <div className="danger-zone-hero">
                  <div className="danger-zone-badge">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                      <line x1="12" y1="9" x2="12" y2="13" />
                      <line x1="12" y1="17" x2="12.01" y2="17" />
                    </svg>
                    <span>Permanent Action</span>
                  </div>
                  <h3 className="danger-zone-title">Delete Club Account</h3>
                  <p className="danger-zone-subtitle">
                    Once you delete this club account, all of its onboarding records, uploaded media assets, and registry identity are permanently purged from the database. This action is irreversible.
                  </p>
                </div>

                <div className="danger-zone-breakdown-card">
                  <h4 className="danger-breakdown-title">What will be permanently deleted:</h4>
                  <ul className="danger-breakdown-list">
                    <li>
                      <span className="danger-bullet red">✕</span>
                      <div>
                        <strong>Club Onboarding Profile & Registry Data</strong>
                        <p>Club name ({clubName || 'club'}), username (@{clubUsername || 'username'}), official contact details, college/institution, location coordinates, representative details, and activities.</p>
                      </div>
                    </li>
                    <li>
                      <span className="danger-bullet red">✕</span>
                      <div>
                        <strong>Hosted Cloud Media & Proof Documents</strong>
                        <p>Club logo, hero banner, proof of establishment, representative authorization documents, and any additional files uploaded to storage.</p>
                      </div>
                    </li>
                    <li>
                      <span className="danger-bullet red">✕</span>
                      <div>
                        <strong>Security & Authentication Credentials</strong>
                        <p>Encrypted password hashes, 2FA authenticator secrets, passkeys, and OTP verification records for {clubEmail || 'official email'} and {repEmail || 'representative email'}.</p>
                      </div>
                    </li>
                    <li>
                      <span className="danger-bullet red">✕</span>
                      <div>
                        <strong>Active Session & Local Drafts</strong>
                        <p>Your logged-in session will be terminated and all cached onboarding drafts will be removed.</p>
                      </div>
                    </li>
                  </ul>
                </div>

                <div className="danger-zone-action-box">
                  <div className="danger-action-info">
                    <h4>Ready to proceed?</h4>
                    <p>You will be prompted to authenticate with your password and confirm the club username.</p>
                  </div>
                  <button
                    type="button"
                    className="settings-btn settings-btn-danger"
                    onClick={() => {
                      setDeleteAccountError('')
                      setDeleteAccountPassword('')
                      setDeleteConfirmPhrase('')
                      setShowDeleteAccountModal(true)
                    }}
                  >
                    Delete This Club
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          {!loading && activeTab === 'Profile' && (
            <div className="settings-content-footer">
              <button
                type="button"
                className="settings-btn settings-btn-cancel"
                onClick={onClose}
                disabled={isSaving}
              >
                Cancel
              </button>
              <button
                type="button"
                className="settings-btn settings-btn-save"
                onClick={handleSave}
                disabled={isSaving}
              >
                {isSaving ? 'Saving Changes...' : 'Save Changes'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Embedded Cropper Component */}
      {showCropper && (
        <ImageCropper
          imageSrc={cropperSrc}
          onCropComplete={(croppedImg) => {
            if (cropperType === 'logo') {
              setClubLogo(croppedImg)
            } else {
              setClubBanner(croppedImg)
            }
            setShowCropper(false)
          }}
          onCancel={() => setShowCropper(false)}
          aspect={cropperType === 'logo' ? 1 : 3.2}
          circularCrop={cropperType === 'logo'}
          title={cropperType === 'logo' ? 'ADJUST LOGO CROP' : 'ADJUST BANNER CROP'}
        />
      )}

      {/* Embedded Passkey Naming Modal Overlay */}
      {showPasskeyNameModal && (
        <div className="settings-modal-overlay" style={{ zIndex: 100005 }}>
          <div className="passkey-name-modal">
            <h3 className="passkey-modal-title">Register Passkey</h3>
            <p className="passkey-modal-desc">Provide a friendly name for this biometric credential to identify it later.</p>
            <form onSubmit={handleSavePasskeyWithCustomName} className="passkey-modal-form">
              <div className="settings-form-group" style={{ marginBottom: 0 }}>
                <label className="settings-form-label">Device Name *</label>
                <input
                  type="text"
                  className="settings-form-input"
                  placeholder="e.g. My MacBook Air, Phone"
                  value={tempPasskeyName}
                  onChange={(e) => setTempPasskeyName(e.target.value)}
                  autoFocus
                  required
                />
              </div>
              <div className="passkey-modal-actions">
                <button
                  type="button"
                  className="settings-btn settings-btn-cancel"
                  onClick={() => {
                    setShowPasskeyNameModal(false)
                    setPendingPasskeyCred(null)
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="settings-btn settings-btn-save"
                >
                  Save Passkey
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Embedded Passkey Deletion Password Verification Overlay */}
      {showDeletePasswordModal && (
        <div className="settings-modal-overlay" style={{ zIndex: 100005 }}>
          <div className="passkey-name-modal">
            <h3 className="passkey-modal-title">Verify Identity</h3>
            <p className="passkey-modal-desc">To remove a passkey of a different device, please confirm your current representative password.</p>
            <form onSubmit={handleVerifyDeletePassword} className="passkey-modal-form">
              <div className="settings-form-group" style={{ marginBottom: 0 }}>
                <label className="settings-form-label">Representative Password *</label>
                <input
                  type="password"
                  className={`settings-form-input ${is2FAShake ? 'shake-animation' : ''} ${deletePasswordError ? 'error-border' : ''}`}
                  placeholder="Enter current access key"
                  value={deletePasswordInput}
                  onChange={(e) => setDeletePasswordInput(e.target.value)}
                  autoFocus
                  required
                />
                {deletePasswordError && (
                  <span className="settings-error-text" style={{ marginTop: '8px', display: 'block', color: '#ff3333', fontSize: '12px' }}>
                    {deletePasswordError}
                  </span>
                )}
              </div>
              <div className="passkey-modal-actions">
                <button
                  type="button"
                  className="settings-btn settings-btn-cancel"
                  onClick={() => {
                    setShowDeletePasswordModal(false)
                    setPendingDeleteCredId(null)
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="settings-btn settings-btn-danger"
                  disabled={isVerifyingDeletePassword}
                >
                  {isVerifyingDeletePassword ? 'Confirming...' : 'Verify & Delete'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Club Account Confirmation Modal Overlay */}
      {showDeleteAccountModal && (
        <div className="settings-modal-overlay" style={{ zIndex: 100005 }}>
          <div className="passkey-name-modal danger-account-modal">
            <div className="danger-modal-icon-wrapper">
              <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2.2">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                <line x1="10" y1="11" x2="10" y2="17" />
                <line x1="14" y1="11" x2="14" y2="17" />
              </svg>
            </div>
            <h3 className="passkey-modal-title" style={{ color: '#ff453a' }}>Confirm Account Destruction</h3>
            <p className="passkey-modal-desc">
              You are about to permanently delete <strong>{clubName || clubUsername}</strong>. To confirm, please verify your credentials below.
            </p>

            <form onSubmit={handleDeleteAccount} className="passkey-modal-form">
              <div className="settings-form-group">
                <label className="settings-form-label">Representative Password *</label>
                <input
                  type="password"
                  className="settings-form-input"
                  placeholder="Enter your account password"
                  value={deleteAccountPassword}
                  onChange={(e) => {
                    setDeleteAccountPassword(e.target.value)
                    if (deleteAccountError) setDeleteAccountError('')
                  }}
                  autoFocus
                  required
                />
              </div>

              <div className="settings-form-group" style={{ marginBottom: 0 }}>
                <label className="settings-form-label">
                  To confirm, type <span className="danger-code-snippet">delete {clubUsername}</span> below *
                </label>
                <input
                  type="text"
                  className="settings-form-input"
                  placeholder={`delete ${clubUsername}`}
                  value={deleteConfirmPhrase}
                  onChange={(e) => {
                    setDeleteConfirmPhrase(e.target.value)
                    if (deleteAccountError) setDeleteAccountError('')
                  }}
                  required
                />
              </div>

              {deleteAccountError && (
                <span className="settings-error-text" style={{ marginTop: '10px', display: 'block', color: '#ff453a', fontSize: '12px' }}>
                  {deleteAccountError}
                </span>
              )}

              <div className="passkey-modal-actions" style={{ marginTop: '20px' }}>
                <button
                  type="button"
                  className="settings-btn settings-btn-cancel"
                  onClick={() => setShowDeleteAccountModal(false)}
                  disabled={isDeletingAccount}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="settings-btn settings-btn-danger"
                  disabled={
                    isDeletingAccount ||
                    !deleteAccountPassword.trim() ||
                    deleteConfirmPhrase.trim().toLowerCase() !== `delete ${clubUsername.trim()}`.toLowerCase()
                  }
                >
                  {isDeletingAccount ? 'Permanently Deleting...' : 'I understand, delete this club'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>,
    document.body
  )
}
