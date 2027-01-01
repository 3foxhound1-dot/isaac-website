import { useState, useEffect, useRef } from 'react'
import { supabase } from '../../supabase'
import { hashPassword, decryptData, verifyTOTPToken } from '../../utils/security'
import { sendEmailOtp, verifyEmailOtp } from '../../services/emailAuthService'
import CodeSlots, { type CodeSlotsStatus } from '../../components/code-slots/CodeSlots'
import Toast from '../../components/toast/Toast'
import './Login.css'
import PageQuote from '../../components/page-quote/PageQuote'
import { clubRegistrationUrl } from '../../forms'
import type { Tables } from '../../types/database.types'
import { readPasskeys } from '../../utils/passkeys'

type Profile = Tables<'profiles'>
type Club = Tables<'clubs'> & { clubName?: string; estYear?: string }

interface LoginProps {
  search?: string
}

function SignInHeader({ club }: { club: boolean }) {
  return (
    <div className="login-header">
      <h1 className="login-title">Sign in</h1>
      <nav className="login-accounts" aria-label="Account type">
        <a href="/login?role=user" aria-current={!club ? 'page' : undefined}>Personal</a>
        <a href="/login?role=club" aria-current={club ? 'page' : undefined}>Club</a>
      </nav>
    </div>
  )
}

export default function Login({ search }: LoginProps = {}) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [registrationNotice] = useState(() => sessionStorage.getItem('isaac_reg_success_msg') || '')
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(registrationNotice ? { message: registrationNotice, type: 'success' } : null)
  const [showForgotPassword, setShowForgotPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  // 2FA Verification states
  const [show2FAVerify, setShow2FAVerify] = useState(false)
  const [twoFactorCode, setTwoFactorCode] = useState('')
  const [pendingClub, setPendingClub] = useState<Club | null>(null)
  const [pendingPassword, setPendingPassword] = useState('')
  const [pendingUserLogin, setPendingUserLogin] = useState<{
    userDoc: Profile;
    userDocId: string;
    email?: string;
    photoURL?: string;
    displayName?: string;
    twoFactorSecret: string;
  } | null>(null)
  const [isErrorShake, setIsErrorShake] = useState(false)

  // Club Login & Verification states
  const [clubUnregistered, setClubUnregistered] = useState(false)


  // Mandatory First Login Password Change states
  const [firstLoginClub, setFirstLoginClub] = useState<Club | null>(null)
  const [newPermanentPassword, setNewPermanentPassword] = useState('')
  const [confirmPermanentPassword, setConfirmPermanentPassword] = useState('')
  const [permPassError, setPermPassError] = useState('')
  const [isSettingPermPass, setIsSettingPermPass] = useState(false)

  // Forgot Password states
  const [forgotStep, setForgotStep] = useState<'email' | 'otp' | 'reset'>('email')
  const [forgotEmail, setForgotEmail] = useState('')
  const [forgotOtp, setForgotOtp] = useState('')
  const [forgotNewPass, setForgotNewPass] = useState('')
  const [forgotConfirmPass, setForgotConfirmPass] = useState('')
  const [forgotError, setForgotError] = useState('')
  const [forgotClubDoc, setForgotClubDoc] = useState<Club | null>(null)
  const [forgotCooldown, setForgotCooldown] = useState(0)
  const [isForgotLoading, setIsForgotLoading] = useState(false)

  // User Email OTP Verification for new OAuth registrations
  const [showUserEmailOtpVerify, setShowUserEmailOtpVerify] = useState(false)
  const [pendingNewUser, setPendingNewUser] = useState<{
    uid: string
    email: string
    displayName: string
    photoURL: string
  } | null>(null)
  const [userOtpCode, setUserOtpCode] = useState('')
  const [userOtpStatus, setUserOtpStatus] = useState<CodeSlotsStatus>('idle')
  const [userOtpError, setUserOtpError] = useState('')
  const [userOtpCooldown, setUserOtpCooldown] = useState(0)
  const [isVerifyingUserOtp, setIsVerifyingUserOtp] = useState(false)
  const [isSendingUserOtp, setIsSendingUserOtp] = useState(false)
  const hasSentUserOtpRef = useRef<string | null>(null)

  useEffect(() => {
    if (forgotCooldown <= 0) return
    const timer = setInterval(() => {
      setForgotCooldown((prev) => Math.max(0, prev - 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [forgotCooldown])

  useEffect(() => {
    if (userOtpCooldown <= 0) return
    const timer = setInterval(() => {
      setUserOtpCooldown((prev) => Math.max(0, prev - 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [userOtpCooldown])

  // Guard: If club is already logged in, they can never access login
  useEffect(() => {
    const isLoggedIn = localStorage.getItem('isaac_logged_in') === 'true'
    const role = localStorage.getItem('isaac_role') || ''
    const clubUsername = localStorage.getItem('isaac_username') || ''
    if (isLoggedIn && role === 'Club Admin') {
      window.history.replaceState(null, '', `/club/${clubUsername}?dashboard=true`)
      window.dispatchEvent(new PopStateEvent('popstate'))
    }
  }, [])

  const checkUserIsCompleted = (userDoc: Profile) => {
    if (!userDoc) return false
    if (userDoc.status === 'completed') return true
    if (userDoc.onboarded === true || String(userDoc.onboarded) === 'true') return true
    if (userDoc.username && String(userDoc.username).trim().length > 0) return true
    if (userDoc.fullname && userDoc.dob) return true
    if (userDoc.first_name && userDoc.last_name) return true
    return false
  }

  const performFullUserLogin = (userDoc: Profile, userDocId: string, email?: string | null, photoURL?: string | null, displayName?: string | null) => {
    localStorage.setItem('isaac_logged_in', 'true')
    localStorage.setItem('isaac_uid', userDocId || userDoc.id || '')
    localStorage.setItem('isaac_email', email || userDoc.email || '')
    localStorage.setItem('isaac_username', userDoc.username || (displayName || 'user').toLowerCase().replace(/[^a-z0-9]/g, '_'))
    localStorage.setItem('isaac_fullname', userDoc.fullname || displayName || 'ISAAC User')
    localStorage.setItem('isaac_institution', userDoc.institution || 'ISAAC Synergy Network')
    localStorage.setItem('isaac_state', userDoc.state || 'India')
    localStorage.setItem('isaac_bio', userDoc.bio || 'Exploring coordinates and studying spectral signatures of distant nebulae.')
    localStorage.setItem('isaac_avatar', userDoc.avatar || photoURL || '')
    localStorage.setItem('isaac_role', userDoc.role || 'Member')
    localStorage.setItem('isaac_onboarded', 'true')
    if (userDoc.banner) {
      localStorage.setItem('isaac_banner', userDoc.banner)
    }

    if (userDoc.passkeys && Array.isArray(userDoc.passkeys) && userDoc.passkeys.length > 0) {
      localStorage.setItem('isaac_has_passkey', 'true')
    }

    window.history.pushState(null, '', '/dashboard?role=user')
    window.dispatchEvent(new Event('popstate'))
  }

  // Load registration success toast message if redirected from onboarding
  useEffect(() => {
    sessionStorage.removeItem('isaac_reg_success_msg')

    // Check if user just redirected back from Supabase OAuth
    const checkAuthSession = async () => {
      try {
        const hasOAuthParams = window.location.hash.includes('access_token') || 
                               window.location.search.includes('code=') ||
                               window.location.search.includes('error=')

        // If user is just visiting /login and didn't redirect from OAuth, don't auto-login
        if (!hasOAuthParams && localStorage.getItem('isaac_logged_in') !== 'true') {
          return
        }

        const { data: { session } } = await supabase.auth.getSession()
        if (session?.user) {
          const user = session.user
          const uid = user.id
          const email = (user.email || '').trim().toLowerCase()
          const displayName = user.user_metadata?.full_name || user.user_metadata?.name || 'Stargazer'
          const photoURL = user.user_metadata?.avatar_url || ''

          if (hasOAuthParams) {
            window.history.replaceState(null, '', '/login')
          }

          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', uid)
            .maybeSingle()

          let matchedProfile = profile
          if (!matchedProfile && email) {
            const { data: emailProfile } = await supabase
              .from('profiles')
              .select('*')
              .eq('email', email)
              .maybeSingle()
            if (emailProfile) {
              matchedProfile = emailProfile
            }
          }

          if (matchedProfile && checkUserIsCompleted(matchedProfile)) {
            if (matchedProfile.two_factor_enabled && matchedProfile.two_factor_secret) {
              setPendingUserLogin({
                userDoc: matchedProfile,
                userDocId: matchedProfile.id,
                email,
                displayName: matchedProfile.fullname || displayName,
                twoFactorSecret: matchedProfile.two_factor_secret
              })
              setShow2FAVerify(true)
              return
            }
            performFullUserLogin(matchedProfile, matchedProfile.id, email, matchedProfile.avatar || photoURL, matchedProfile.fullname || displayName)
          } else {
            // New user: Must verify email OTP first before onboarding!
            const newUserData = {
              uid,
              email,
              displayName,
              photoURL
            }
            setPendingNewUser(newUserData)
            setShowUserEmailOtpVerify(true)
            setUserOtpCode('')
            setUserOtpStatus('idle')
            setUserOtpError('')
            setUserOtpCooldown(60)

            // Guard against duplicate OTP sends (StrictMode or multiple effect passes)
            const now = Date.now()
            const lastSentKey = `isaac_otp_sent_${email}`
            const lastSentTime = parseInt(sessionStorage.getItem(lastSentKey) || '0', 10)
            if (hasSentUserOtpRef.current === email || (now - lastSentTime < 25000)) {
              return
            }

            hasSentUserOtpRef.current = email
            sessionStorage.setItem(lastSentKey, String(now))

            // Auto-send verification OTP
            sendEmailOtp(email, 'User Account Email Verification')
              .then((res) => {
                if (res.success) {
                  setToast({ message: `Verification code transmitted to ${email}`, type: 'info' })
                } else {
                  setUserOtpError(res.message || 'Failed to dispatch verification code.')
                }
              })
              .catch((err) => {
                console.error('Error sending OTP:', err)
                setUserOtpError('Could not send verification code. Please retry.')
              })
          }
        }
      } catch (e) {
        console.warn('OAuth session check:', e)
      }
    }
    checkAuthSession()
  }, [])


  const handleVerifyUserOtp = async (codeToVerify?: string) => {
    const code = (codeToVerify || userOtpCode).trim()
    if (code.length !== 6 || !pendingNewUser) {
      setUserOtpError('Please enter a complete 6-digit code.')
      return
    }

    setIsVerifyingUserOtp(true)
    setUserOtpError('')
    try {
      const result = await verifyEmailOtp(pendingNewUser.email, code)
      if (result.success) {
        setUserOtpStatus('success')
        setToast({ message: 'Email verified successfully! Opening onboarding...', type: 'success' })

        localStorage.setItem('isaac_logged_in', 'true')
        localStorage.setItem('isaac_email_verified', 'true')
        localStorage.setItem('isaac_uid', pendingNewUser.uid)
        localStorage.setItem('isaac_email', pendingNewUser.email)
        localStorage.setItem('isaac_fullname', pendingNewUser.displayName)
        localStorage.setItem('isaac_avatar', pendingNewUser.photoURL || '')
        localStorage.setItem('isaac_onboarded', 'false')

        window.history.pushState(null, '', '/onboarding?role=user')
        window.dispatchEvent(new PopStateEvent('popstate'))
      } else {
        setUserOtpStatus('error')
        setUserOtpError(result.message || 'Invalid or expired verification code.')
      }
    } catch (err) {
      console.error('OTP verification error:', err)
      setUserOtpStatus('error')
      setUserOtpError('Verification failed. Please check your code.')
    } finally {
      setIsVerifyingUserOtp(false)
    }
  }

  const handleResendUserOtp = async () => {
    if (userOtpCooldown > 0 || !pendingNewUser || isSendingUserOtp) return
    setIsSendingUserOtp(true)
    setUserOtpError('')
    try {
      const res = await sendEmailOtp(pendingNewUser.email, 'User Account Email Verification')
      if (res.success) {
        setUserOtpCooldown(60)
        setUserOtpStatus('idle')
        setUserOtpCode('')
        sessionStorage.setItem(`isaac_otp_sent_${pendingNewUser.email}`, String(Date.now()))
        setToast({ message: `New verification code transmitted to ${pendingNewUser.email}`, type: 'info' })
      } else {
        setUserOtpError(res.message || 'Failed to resend code.')
      }
    } catch {
      setUserOtpError('Error resending code. Please retry.')
    } finally {
      setIsSendingUserOtp(false)
    }
  }

  const handleCancelUserOtp = async () => {
    setShowUserEmailOtpVerify(false)
    setPendingNewUser(null)
    setUserOtpCode('')
    setUserOtpError('')
    hasSentUserOtpRef.current = null
    try {
      await supabase.auth.signOut()
    } catch (e) {
      console.warn('Sign out on cancel:', e)
    }
    const cookieConsent = localStorage.getItem('isaac_cookie_consent')
    localStorage.clear()
    if (cookieConsent) {
      localStorage.setItem('isaac_cookie_consent', cookieConsent)
    }
    sessionStorage.clear()
  }

  const handleGoogleLogin = async () => {
    setIsLoading(true)
    setError('')
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/login`
        }
      })
      if (error) throw error
    } catch (err) {
      console.error('Google Auth Error:', err)
      setToast({ message: (err instanceof Error && err.message) || 'Google Authentication failed', type: 'error' })
      setIsLoading(false)
    }
  }

  const handleGithubLogin = async () => {
    setIsLoading(true)
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'github',
        options: {
          redirectTo: `${window.location.origin}/login`
        }
      })
      if (error) throw error
    } catch (err) {
      console.error('GitHub Auth Error:', err)
      setToast({ message: (err instanceof Error && err.message) || 'GitHub Authentication failed', type: 'error' })
      setIsLoading(false)
    }
  }

  const performFullLogin = (clubDoc: Club) => {
    localStorage.setItem('isaac_logged_in', 'true')
    localStorage.setItem('isaac_role', 'Club Admin')
    localStorage.setItem('isaac_club_id', clubDoc.id)
    localStorage.setItem('isaac_verified', String(clubDoc.verified === true))
    localStorage.setItem('isaac_username', clubDoc.username || `club_${(clubDoc.club_name || clubDoc.clubName || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '_')}`)
    localStorage.setItem('isaac_fullname', clubDoc.club_name || clubDoc.clubName || '')
    localStorage.setItem('isaac_institution', clubDoc.institution || '')
    localStorage.setItem('isaac_lat', clubDoc.latitude !== undefined ? String(clubDoc.latitude) : '')
    localStorage.setItem('isaac_lng', clubDoc.longitude !== undefined ? String(clubDoc.longitude) : '')
    localStorage.setItem('isaac_state', clubDoc.state || '')
    localStorage.setItem('isaac_bio', clubDoc.description || '')
    localStorage.setItem('isaac_logo', clubDoc.logo || '')
    localStorage.setItem('isaac_banner', clubDoc.banner || '')
    localStorage.setItem('isaac_onboarded', 'true')

    // Save socials
    localStorage.setItem('isaac_social_instagram', clubDoc.instagram || '')
    localStorage.setItem('isaac_social_linkedin', clubDoc.linkedin || '')
    localStorage.setItem('isaac_social_youtube', clubDoc.youtube || '')
    localStorage.setItem('isaac_social_facebook', clubDoc.facebook || '')
    localStorage.setItem('isaac_social_discord', clubDoc.discord || '')
    localStorage.setItem('isaac_social_github', clubDoc.github || '')
    localStorage.setItem('isaac_est_year', clubDoc.est_year || clubDoc.estYear || '')

    const targetUsername = clubDoc.username || username.trim().toLowerCase()
    window.history.pushState(null, '', `/club/${targetUsername}?dashboard=true`)
    window.dispatchEvent(new PopStateEvent('popstate'))
  }

  const handleClubSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setToast(null)
    setShowForgotPassword(false)
    setClubUnregistered(false)

    const cleanUser = username.trim().toLowerCase()
    const cleanPass = password.trim()

    if (!cleanUser) {
      setToast({ message: 'Please enter your club username or identifier.', type: 'error' })
      setIsErrorShake(true)
      setTimeout(() => setIsErrorShake(false), 500)
      return
    }

    if (!cleanPass) {
      setToast({ message: 'Please enter your password.', type: 'error' })
      setIsErrorShake(true)
      setTimeout(() => setIsErrorShake(false), 500)
      return
    }

    setIsLoading(true)

    try {
      const { data: clubsList, error: queryErr } = await supabase
        .from('clubs')
        .select('*')
        .or(`rep_email.ilike.${cleanUser},club_email.ilike.${cleanUser},username.ilike.${cleanUser}`)

      if (queryErr || !clubsList || clubsList.length === 0) {
        setClubUnregistered(true)
        setIsErrorShake(true)
        setTimeout(() => setIsErrorShake(false), 500)
        setToast({
          message: 'We couldn’t find this club. Check the username or register your club.',
          type: 'error'
        })
        setIsLoading(false)
        return
      }

      let authenticated = false
      let clubDoc: Club | null = null
      const inputHash = await hashPassword(cleanPass)

      for (const data of clubsList) {
        const dbPassword = data.password_hash || ''
        const rawPhone = data.rep_phone || ''
        const cleanDbPhone = rawPhone.replace(/\D/g, '')
        const last10DbPhone = cleanDbPhone.slice(-10)

        const cleanInputPhone = cleanPass.replace(/\D/g, '')
        const last10InputPhone = cleanInputPhone.slice(-10)

        if (dbPassword) {
          if (dbPassword.length === 64) {
            // Hashed password check
            if (dbPassword === inputHash) {
              authenticated = true
              clubDoc = data
              break
            }
          } else {
            // Plaintext password migration
            if (dbPassword === cleanPass) {
              authenticated = true
              clubDoc = data
              try {
                await supabase.from('clubs').update({ password_hash: inputHash }).eq('id', data.id)
              } catch (migrateErr) {
                console.error('Failed to migrate password to hashed format:', migrateErr)
              }
              break
            }
          }
        } else {
          // Phone fallback
          if (last10DbPhone === last10InputPhone && last10InputPhone.length === 10) {
            authenticated = true
            clubDoc = data
            try {
              await supabase.from('clubs').update({ password_hash: inputHash }).eq('id', data.id)
            } catch (migrateErr) {
              console.error('Failed to migrate phone credential to hashed format:', migrateErr)
            }
            break
          }
        }
      }

      if (authenticated && clubDoc) {
        if (clubDoc.must_change_password) {
          setFirstLoginClub(clubDoc)
          setIsLoading(false)
          return
        }
        if (clubDoc.two_factor_enabled) {
          setPendingClub(clubDoc)
          setPendingPassword(cleanPass)
          setShow2FAVerify(true)
          setIsLoading(false)
          return
        }
        performFullLogin(clubDoc)
      } else {
        setToast({ message: 'Access authorization failed: Invalid key (Password mismatch).', type: 'error' })
        setShowForgotPassword(true)
        setIsErrorShake(true)
        setTimeout(() => setIsErrorShake(false), 500)
      }
    } catch (err) {
      console.error('Club login error:', err)
      setToast({ message: 'Network authentication link error. Please try again.', type: 'error' })
    } finally {
      setIsLoading(false)
    }
  }

  const handle2FAVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setToast(null)

    const code = twoFactorCode.trim()
    if (!code || code.length !== 6) {
      setToast({ message: 'Please enter a valid 6-digit verification code.', type: 'error' })
      return
    }

    setIsLoading(true)

    if (pendingUserLogin) {
      try {
        const isValid = verifyTOTPToken(code, pendingUserLogin.twoFactorSecret)
        if (isValid) {
          performFullUserLogin(
            pendingUserLogin.userDoc,
            pendingUserLogin.userDocId,
            pendingUserLogin.email,
            pendingUserLogin.photoURL,
            pendingUserLogin.displayName
          )
        } else {
          setToast({ message: 'Invalid authentication code. Please check your authenticator app.', type: 'error' })
          setIsErrorShake(true)
          setTimeout(() => setIsErrorShake(false), 500)
        }
      } catch (err) {
        console.error('User 2FA verification error:', err)
        setToast({ message: 'An error occurred during verification. Please try again.', type: 'error' })
      } finally {
        setIsLoading(false)
      }
      return
    }

    if (!pendingClub || !pendingPassword) {
      setToast({ message: 'Authentication context lost. Please try logging in again.', type: 'error' })
      setShow2FAVerify(false)
      setIsLoading(false)
      return
    }

    try {
      const passHash = await hashPassword(pendingPassword)
      let decryptedSecret = ''
      try {
        decryptedSecret = await decryptData(pendingClub.two_factor_secret ?? '', passHash)
      } catch (decryptErr) {
        console.error("2FA secret decryption failed:", decryptErr)
        setToast({ message: 'Authentication encryption failure. Access denied.', type: 'error' })
        setIsLoading(false)
        return
      }

      const isValid = verifyTOTPToken(code, decryptedSecret)
      if (isValid) {
        performFullLogin(pendingClub)
      } else {
        setToast({ message: 'Invalid authentication code. Please check your authenticator app.', type: 'error' })
        setIsErrorShake(true)
        setTimeout(() => setIsErrorShake(false), 500)
      }
    } catch (err) {
      console.error('2FA verification error:', err)
      setToast({ message: 'An error occurred during verification. Please try again.', type: 'error' })
    } finally {
      setIsLoading(false)
    }
  }

  const handleUserPasskeyLogin = async () => {
    setIsLoading(true)
    setError('')
    try {
      const challenge = window.crypto.getRandomValues(new Uint8Array(32))
      const requestOptions: PublicKeyCredentialRequestOptions = {
        challenge,
        rpId: window.location.hostname,
        userVerification: 'preferred'
      }

      const assertion = (await navigator.credentials.get({
        publicKey: requestOptions
      })) as PublicKeyCredential

      if (!assertion) {
        throw new Error('No passkey credential returned.')
      }

      const credentialId = assertion.id

      const cachedUid = localStorage.getItem('isaac_uid') || localStorage.getItem('isaac_last_uid')
      let matchingUser: Profile | null = null
      let userDocId: string = ''

      if (cachedUid) {
        const { data } = await supabase.from('profiles').select('*').eq('id', cachedUid).maybeSingle()
        if (data) {
          const registered = readPasskeys(data.passkeys)
          const found = registered.find(pk => pk.credentialId === credentialId)
          if (found) {
            matchingUser = data
            userDocId = data.id
          }
        }
      }

      if (!matchingUser) {
        const { data: allProfiles } = await supabase.from('profiles').select('*')
        if (allProfiles) {
          for (const userDoc of allProfiles) {
            const registered = readPasskeys(userDoc.passkeys)
            const found = registered.find(pk => pk.credentialId === credentialId)
            if (found) {
              matchingUser = userDoc
              userDocId = userDoc.id
              break
            }
          }
        }
      }

      if (!matchingUser) {
        throw new Error('Passkey credential not registered on any active account.')
      }

      // Successful User Passkey Auth -> Passkeys serve as strong 2FA, directly perform full login
      performFullUserLogin(matchingUser, userDocId, matchingUser.email, matchingUser.avatar, matchingUser.fullname)
    } catch (err) {
      console.error('User passkey login failed:', err)
      let displayError = (err instanceof Error && err.message) || 'Passkey login failed.'
      if (err instanceof Error && err.name === 'NotAllowedError' || displayError.includes('not allowed')) {
        displayError = 'Passkey authentication was cancelled.'
      }
      setToast({ message: displayError, type: 'error' })
    } finally {
      setIsLoading(false)
    }
  }

  const handleSetPermanentPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPermPassError('')
    if (!newPermanentPassword || newPermanentPassword.length < 8) {
      setPermPassError('Password must be at least 8 characters long.')
      return
    }
    if (newPermanentPassword !== confirmPermanentPassword) {
      setPermPassError('Passwords do not match.')
      return
    }
    if (!firstLoginClub) return

    setIsSettingPermPass(true)
    try {
      const newHash = await hashPassword(newPermanentPassword)
      const { error: updateErr } = await supabase
        .from('clubs')
        .update({
          password_hash: newHash,
          must_change_password: false,
        })
        .eq('id', firstLoginClub.id)

      if (updateErr) throw updateErr

      setFirstLoginClub(null)
      setPassword('')
      setNewPermanentPassword('')
      setConfirmPermanentPassword('')
      setToast({
        message: 'Permanent password established! Please sign in using your new credentials.',
        type: 'success'
      })
    } catch (err) {
      console.error('Failed to update permanent password:', err)
      setPermPassError((err instanceof Error && err.message) || 'Failed to update password. Please try again.')
    } finally {
      setIsSettingPermPass(false)
    }
  }

  const handleForgotSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    setForgotError('')
    const clean = forgotEmail.trim().toLowerCase()
    if (!clean || !clean.includes('@')) {
      setForgotError('Please enter a valid registered email address.')
      return
    }

    setIsForgotLoading(true)
    try {
      const { data: matched, error: qErr } = await supabase
        .from('clubs')
        .select('*')
        .or(`club_email.ilike.${clean},rep_email.ilike.${clean}`)

      if (qErr || !matched || matched.length === 0) {
        setForgotError('No registered club found matching this email address.')
        setIsForgotLoading(false)
        return
      }

      setForgotClubDoc(matched[0])
      const res = await sendEmailOtp(clean, 'Password Reset Authorization')
      if (res.success) {
        setForgotStep('otp')
        setForgotCooldown(60)
        setToast({ message: `Verification code sent to ${clean}`, type: 'info' })
      } else {
        setForgotError(res.message)
      }
    } catch (err) {
      console.error('Forgot password OTP send error:', err)
      setForgotError('Failed to dispatch recovery code. Please retry.')
    } finally {
      setIsForgotLoading(false)
    }
  }

  const handleForgotVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    setForgotError('')
    if (forgotOtp.length !== 6) {
      setForgotError('Please enter a 6-digit verification code.')
      return
    }

    setIsForgotLoading(true)
    try {
      const res = await verifyEmailOtp(forgotEmail, forgotOtp)
      if (res.success) {
        setForgotStep('reset')
      } else {
        setForgotError(res.message)
      }
    } catch (err) {
      console.error('Forgot OTP verify error:', err)
      setForgotError('Verification failed. Please try again.')
    } finally {
      setIsForgotLoading(false)
    }
  }

  const handleForgotResetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setForgotError('')
    if (!forgotNewPass || forgotNewPass.length < 8) {
      setForgotError('New password must be at least 8 characters long.')
      return
    }
    if (forgotNewPass !== forgotConfirmPass) {
      setForgotError('Passwords do not match.')
      return
    }
    if (!forgotClubDoc) {
      setForgotError('Session context lost. Please restart password recovery.')
      return
    }

    setIsForgotLoading(true)
    try {
      const newHash = await hashPassword(forgotNewPass)
      const { error: updateErr } = await supabase
        .from('clubs')
        .update({
          password_hash: newHash,
          must_change_password: false,
        })
        .eq('id', forgotClubDoc.id)

      if (updateErr) throw updateErr

      setShowForgotPassword(false)
      setForgotStep('email')
      setForgotEmail('')
      setForgotOtp('')
      setForgotNewPass('')
      setForgotConfirmPass('')
      setForgotClubDoc(null)
      setPassword('')
      setToast({
        message: 'Password reset successfully! Please sign in using your new credentials.',
        type: 'success'
      })
    } catch (err) {
      console.error('Failed to reset password:', err)
      setForgotError((err instanceof Error && err.message) || 'Failed to update password. Please try again.')
    } finally {
      setIsForgotLoading(false)
    }
  }

  // Check URL query parameters for 'role' or 'roll'
  const [currentRoll, setCurrentRoll] = useState(() => {
    const searchStr = search !== undefined ? search : window.location.search
    const params = new URLSearchParams(searchStr)
    return params.get('role') || params.get('roll') || 'user'
  })

  useEffect(() => {
    const checkRoll = () => {
      const searchStr = search !== undefined ? search : window.location.search
      const params = new URLSearchParams(searchStr)
      const roll = params.get('role') || params.get('roll')
      if (!roll) {
        window.history.replaceState(null, '', '/login?role=user')
        setCurrentRoll('user')
      } else {
        setCurrentRoll(roll)
      }
    }

    checkRoll()

    window.addEventListener('popstate', checkRoll)
    return () => window.removeEventListener('popstate', checkRoll)
  }, [search])

  const isClubMode = currentRoll === 'club'

  return (
    <>
    <main className="login-page-container">
      <figure className="login-landscape">
        <picture>
          <source media="(max-width: 760px)" srcSet="/images/programme/starry-night-small.webp" />
          <img src="/images/programme/starry-night.webp" alt="" fetchPriority="high" />
        </picture>
        <figcaption>
          <cite>The Starry Night</cite>
          <span>Vincent van Gogh, 1889</span>
        </figcaption>
      </figure>
      <div className="login-forms">
        {firstLoginClub ? (
          /* Card: Mandatory First-Access Setup */
          <div className="login-panel">
            <div className="login-header">
              <h1 className="login-title">Set your password</h1>
              <p className="login-subtitle">
                Welcome, <strong>{firstLoginClub.club_name}</strong>.<br />
                Choose a password for your club account.
              </p>
            </div>

            <form className="club-login-form" onSubmit={handleSetPermanentPassword}>
              <div className="input-group">
                <label className="input-label" htmlFor="first-password">New password</label>
                <input
                  id="first-password" name="first-password" autoComplete="new-password"
                  type="password"
                  className="login-input"
                  placeholder="Minimum 8 characters"
                  value={newPermanentPassword}
                  onChange={(e) => {
                    setNewPermanentPassword(e.target.value)
                    if (permPassError) setPermPassError('')
                  }}
                  autoFocus
                />
              </div>

              <div className="input-group">
                <label className="input-label" htmlFor="first-confirm">Confirm new password</label>
                <input
                  id="first-confirm" name="first-confirm" autoComplete="new-password"
                  type="password"
                  className="login-input"
                  placeholder="Repeat new password"
                  value={confirmPermanentPassword}
                  onChange={(e) => {
                    setConfirmPermanentPassword(e.target.value)
                    if (permPassError) setPermPassError('')
                  }}
                />
              </div>

              {permPassError && (
                <div role="alert" className="login-error-message">
                  <span>{permPassError}</span>
                </div>
              )}

              <button type="submit" className="club-submit-btn" disabled={isSettingPermPass}>
                {isSettingPermPass ? 'Saving…' : 'Save and sign in again'}
              </button>

              <button
                type="button"
                className="club-register-btn"
                onClick={() => {
                  setFirstLoginClub(null)
                  setNewPermanentPassword('')
                  setConfirmPermanentPassword('')
                  setPermPassError('')
                }}
                disabled={isSettingPermPass}
              >
                Cancel
              </button>
            </form>
          </div>
        ) : showForgotPassword ? (
          /* Card: Forgot Password / Key Recovery */
          <div className="login-panel">
            <div className="login-header">
              <h1 className="login-title">Reset password</h1>
              <p className="login-subtitle">
                {forgotStep === 'email' && 'Enter the email address registered to your club or its representative.'}
                {forgotStep === 'otp' && `Enter the six-digit code sent to ${forgotEmail}`}
                {forgotStep === 'reset' && 'Choose a new password for your club.'}
              </p>
            </div>

            {forgotStep === 'email' && (
              <form className="club-login-form" onSubmit={handleForgotSendOtp}>
                <div className="input-group">
                  <label className="input-label" htmlFor="recovery-email">Registered email</label>
                  <input
                    id="recovery-email" name="recovery-email" autoComplete="email"
                    type="email"
                    className="login-input"
                    placeholder="club@example.org"
                    value={forgotEmail}
                    onChange={(e) => {
                      setForgotEmail(e.target.value)
                      if (forgotError) setForgotError('')
                    }}
                    autoFocus
                  />
                </div>

                {forgotError && (
                  <div role="alert" className="login-error-message">
                    <span>{forgotError}</span>
                  </div>
                )}

                <button type="submit" className="club-submit-btn" disabled={isForgotLoading}>
                  {isForgotLoading ? 'Sending Verification Code...' : 'Send verification code'}
                </button>

                <button
                  type="button"
                  className="club-register-btn"
                  onClick={() => {
                    setShowForgotPassword(false)
                    setForgotStep('email')
                    setForgotError('')
                  }}
                  disabled={isForgotLoading}
                >
                  Back to sign in
                </button>
              </form>
            )}

            {forgotStep === 'otp' && (
              <form className="club-login-form" onSubmit={handleForgotVerifyOtp}>
                <div className="input-group">
                  <label className="input-label" htmlFor="recovery-code">Verification code</label>
                  <input
                    id="recovery-code" name="recovery-code" autoComplete="one-time-code"
                    type="text"
                    maxLength={6}
                    pattern="\d*"
                    inputMode="numeric"
                    className="login-input"
                    placeholder="000000"
                    style={{ textAlign: 'center', letterSpacing: '8px', fontSize: '20px', fontFamily: 'D-Din-Bold' }}
                    value={forgotOtp}
                    onChange={(e) => {
                      setForgotOtp(e.target.value.replace(/\D/g, ''))
                      if (forgotError) setForgotError('')
                    }}
                    autoFocus
                  />
                </div>

                {forgotError && (
                  <div role="alert" className="login-error-message">
                    <span>{forgotError}</span>
                  </div>
                )}

                <button type="submit" className="club-submit-btn" disabled={isForgotLoading || forgotOtp.length !== 6}>
                  {isForgotLoading ? 'Verifying Code...' : 'Verify code'}
                </button>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                  <button
                    type="button"
                    className="forgot-password-btn"
                    disabled={forgotCooldown > 0 || isForgotLoading}
                    onClick={() => handleForgotSendOtp()}
                  >
                    {forgotCooldown > 0 ? `Resend in ${forgotCooldown}s` : 'Resend code'}
                  </button>
                  <button
                    type="button"
                    className="forgot-password-btn"
                    onClick={() => {
                      setForgotStep('email')
                      setForgotError('')
                    }}
                  >
                    Change email
                  </button>
                </div>
              </form>
            )}

            {forgotStep === 'reset' && (
              <form className="club-login-form" onSubmit={handleForgotResetPassword}>
                <div className="input-group">
                  <label className="input-label" htmlFor="reset-password">New password</label>
                  <input
                    id="reset-password" name="reset-password" autoComplete="new-password"
                    type="password"
                    className="login-input"
                    placeholder="Minimum 8 characters"
                    value={forgotNewPass}
                    onChange={(e) => {
                      setForgotNewPass(e.target.value)
                      if (forgotError) setForgotError('')
                    }}
                    autoFocus
                  />
                </div>

                <div className="input-group">
                  <label className="input-label" htmlFor="reset-confirm">Confirm new password</label>
                  <input
                    id="reset-confirm" name="reset-confirm" autoComplete="new-password"
                    type="password"
                    className="login-input"
                    placeholder="Repeat new password"
                    value={forgotConfirmPass}
                    onChange={(e) => {
                      setForgotConfirmPass(e.target.value)
                      if (forgotError) setForgotError('')
                    }}
                  />
                </div>

                {forgotError && (
                  <div role="alert" className="login-error-message">
                    <span>{forgotError}</span>
                  </div>
                )}

                <button type="submit" className="club-submit-btn" disabled={isForgotLoading}>
                  {isForgotLoading ? 'Saving…' : 'Update password'}
                </button>
              </form>
            )}
          </div>
        ) : show2FAVerify ? (
          /* 2FA Verification Card (User & Club) */
          <div className="login-panel">
            <div className="login-header">
              <h1 className="login-title">Verify your sign-in</h1>
              <p className="login-subtitle">Enter the six-digit code from your authenticator app.</p>
            </div>

            <form className="club-login-form" onSubmit={handle2FAVerify}>
              <div className="input-group">
                <label className="input-label" htmlFor="authenticator-code">Verification code</label>
                <input
                  id="authenticator-code" name="authenticator-code" autoComplete="one-time-code"
                  type="text"
                  maxLength={6}
                  pattern="\d*"
                  inputMode="numeric"
                  className={`login-input ${isErrorShake ? 'shake-animation' : ''} ${error ? 'error-border' : ''}`}
                  placeholder="000000"
                  style={{ textAlign: 'center', letterSpacing: '8px', fontSize: '20px', fontFamily: 'D-Din-Bold' }}
                  value={twoFactorCode}
                  onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, ''))}
                  autoFocus
                />
              </div>

              {error && (
                <div role="alert" className="login-error-message">
                  <span>{error}</span>
                </div>
              )}

              <button type="submit" className="club-submit-btn" disabled={isLoading}>
                {isLoading ? 'Verifying Code...' : 'Verify and sign in'}
              </button>
              <button
                type="button"
                className="club-register-btn"
                onClick={() => {
                  setShow2FAVerify(false)
                  setTwoFactorCode('')
                  setPendingClub(null)
                  setPendingPassword('')
                  setPendingUserLogin(null)
                  setError('')
                }}
                disabled={isLoading}
              >
                Cancel
              </button>
            </form>
          </div>
        ) : showUserEmailOtpVerify ? (
          /* Card: New User Email OTP Verification Gateway */
          <div className="login-panel">
            <div className="login-header">
              <h1 className="login-title">Verify your email</h1>
              <p className="login-subtitle">
                Enter the six-digit code sent to<br />
                <strong style={{ color: '#fcfeed' }}>{pendingNewUser?.email}</strong>
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', marginTop: '12px' }}>
              <CodeSlots
                length={6}
                value={userOtpCode}
                onChange={(val) => {
                  setUserOtpCode(val)
                  setUserOtpStatus('idle')
                  setUserOtpError('')
                }}
                onComplete={(val) => handleVerifyUserOtp(val)}
                status={userOtpStatus}
                digitColor="#050608"
              />

              {userOtpError && (
                <div role="alert" className="login-error-message" style={{ width: '100%', textAlign: 'center' }}>
                  <span>{userOtpError}</span>
                </div>
              )}

              <button
                type="button"
                className="club-submit-btn"
                style={{ width: '100%', marginTop: '6px' }}
                onClick={() => handleVerifyUserOtp(userOtpCode)}
                disabled={userOtpCode.length !== 6 || isVerifyingUserOtp}
              >
                {isVerifyingUserOtp ? 'Verifying Code...' : 'Verify and continue'}
              </button>

              <div className="otp-actions-row">
                <button
                  type="button"
                  className="otp-action-link"
                  onClick={handleResendUserOtp}
                  disabled={userOtpCooldown > 0 || isSendingUserOtp}
                >
                  {userOtpCooldown > 0 ? `Resend code in ${userOtpCooldown}s` : 'Resend code'}
                </button>

                <button
                  type="button"
                  className="otp-action-link cancel-link"
                  onClick={handleCancelUserOtp}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        ) : !isClubMode ? (
          <div className="login-panel">
            <SignInHeader club={false} />
            <div className="login-actions">
              <button className="social-login-btn google" disabled={isLoading} onClick={handleGoogleLogin}>
                <svg viewBox="0 0 24 24" width="18" height="18" className="social-icon">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                </svg>
                Continue with Google
              </button>

              <button className="social-login-btn github" disabled={isLoading} onClick={handleGithubLogin}>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" className="social-icon">
                  <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"/>
                </svg>
                Continue with GitHub
              </button>

              <button
                type="button"
                className="club-passkey-btn"
                onClick={handleUserPasskeyLogin}
                disabled={isLoading}
              >
                <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2.5" fill="none" className="passkey-btn-icon">
                  <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" />
                </svg>
                Use a passkey
              </button>
            </div>
          </div>
        ) : (
          <div className="login-panel">
            <SignInHeader club />
            {registrationNotice && <p className="login-notice" role="status">{registrationNotice}</p>}
            <form className="club-login-form" onSubmit={handleClubSubmit}>
              <div className="input-group">
                <label className="input-label" htmlFor="club-username">Club username or email</label>
                <input
                  id="club-username" name="club-username" autoComplete="username"
                  type="text"
                  className={`login-input ${isErrorShake && (!username.trim() || clubUnregistered) ? 'shake-animation' : ''} ${clubUnregistered ? 'error-border' : ''}`}
                  autoCapitalize="none"
                  spellCheck={false}
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value)
                    if (clubUnregistered) setClubUnregistered(false)
                  }}
                />
              </div>

              <div className="input-group">
                <label className="input-label" htmlFor="club-password">Password</label>
                <div className="login-password">
                  <input
                    id="club-password" name="club-password" autoComplete="current-password"
                    type={showPassword ? 'text' : 'password'}
                    className={`login-input ${isErrorShake && (!password.trim() || (!clubUnregistered && showForgotPassword)) ? 'shake-animation' : ''} ${(showForgotPassword || (toast && toast.type === 'error' && !clubUnregistered && username.trim())) ? 'error-border' : ''}`}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button type="button" aria-controls="club-password"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword(visible => !visible)}>
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              {clubUnregistered && (
                <div className="club-unregistered-alert" role="alert">
                  <div className="club-unregistered-text">
                    We couldn’t find this club. Check the username or register your club.
                  </div>
                </div>
              )}

              <div className="login-recover">
                <button
                  type="button"
                  className="forgot-password-btn"
                  onClick={() => {
                    setShowPassword(false)
                    setShowForgotPassword(true)
                    setForgotStep('email')
                    setForgotEmail(username.includes('@') ? username : '')
                    setForgotError('')
                  }}
                >
                  Forgot password?
                </button>
              </div>

              <button type="submit" className="club-submit-btn" disabled={isLoading}>
                {isLoading ? 'Signing in…' : 'Sign in'}
              </button>

              <a className="login-register-text-link" href={clubRegistrationUrl} target="_blank" rel="noopener noreferrer">
                Register your club <span aria-hidden="true">↗</span>
              </a>
            </form>
          </div>
        )}
      </div>

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </main>
    <PageQuote id="login" band surface="ink" />
    </>
  )
}
