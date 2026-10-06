import { supabase } from '../supabase'

export interface OtpResult {
  success: boolean
  message: string
  isSandboxNotice?: boolean
  code?: string
}

/**
 * Generate a cryptographically secure 6-digit numeric OTP
 */
export function generateSixDigitOtp(): string {
  const array = new Uint32Array(1)
  window.crypto.getRandomValues(array)
  const num = 100000 + (array[0] % 900000)
  return num.toString()
}

/**
 * Generate a secure temporary password for initial onboarding
 */
export function generateTempPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
  let part1 = ''
  let part2 = ''
  const randValues = new Uint8Array(8)
  window.crypto.getRandomValues(randValues)
  for (let i = 0; i < 4; i++) {
    part1 += chars[randValues[i] % chars.length]
    part2 += chars[randValues[i + 4] % chars.length]
  }
  return `ISS-${part1}-${part2}`
}

/**
 * Send an astronomical branded 6-digit OTP code to an email
 */
export async function sendEmailOtp(
  email: string,
  purpose: 'Official Club Email Verification' | 'Representative Email Verification' | 'Password Reset Authorization' | 'User Account Email Verification' | string
): Promise<OtpResult> {
  const cleanEmail = email.trim().toLowerCase()
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { success: false, message: 'Please provide a valid email address.' }
  }

  const code = generateSixDigitOtp()
  try {
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString() // 10 minutes

    // 1. Store verification code in Supabase
    const { error: dbError } = await supabase.from('email_verifications').insert([
      {
        email: cleanEmail,
        code: code,
        expires_at: expiresAt,
        verified: false,
      }
    ])

    if (dbError) {
      console.error('Failed to store OTP in database:', dbError)
      return { success: false, message: 'Failed to initiate verification. Please retry.' }
    }

    // 2. Dispatch branded email via Supabase Edge Function
    const htmlBody = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: #000000ff; color: #fcfeed; margin: 0; padding: 32px 16px; }
            .container { max-width: 540px; margin: 0 auto; background: #000000ff; border: 1px solid rgba(255,255,255,0.12); border-radius: 8px; padding: 36px 28px; }
            .badge { display: inline-block; font-size: 11px; letter-spacing: 2px; text-transform: uppercase; color: #38bdf8; background: rgba(56,189,248,0.1); border: 1px solid rgba(56,189,248,0.25); padding: 4px 10px; border-radius: 4px; margin-bottom: 20px; font-weight: 600; }
            .title { font-size: 22px; font-weight: 700; letter-spacing: 0.5px; margin: 0 0 12px 0; color: #fcfeed; }
            .text { font-size: 14px; line-height: 1.6; color: rgba(252,254,237,0.75); margin: 0 0 24px 0; }
            .otp-box { background: rgba(255,255,255,0.03); border: 1px dashed rgba(56,189,248,0.4); border-radius: 8px; text-align: center; padding: 24px 12px; margin-bottom: 24px; }
            .otp-code { font-family: ui-monospace, 'Cascadia Code', monospace; font-size: 36px; font-weight: 800; letter-spacing: 12px; color: #ffffff; text-shadow: 0 0 16px rgba(56,189,248,0.6); }
            .footer { font-size: 11.5px; color: rgba(252,254,237,0.4); border-top: 1px solid rgba(255,255,255,0.06); padding-top: 18px; line-height: 1.5; }
          </style>
        </head>
        <body>
          <div class="container">
            <span class="badge">ISAAC Security Gateway</span>
            <h1 class="title">${purpose}</h1>
            <p class="text">
              We received a request to authorize this email address on the Indian Synergy of Astronomy & Astrophysics Clubs (ISAAC) network.
            </p>
            <div class="otp-box">
              <div class="otp-code">${code}</div>
            </div>
            <p class="text" style="font-size: 12.5px; margin-bottom: 20px;">
              This authentication key will expire in <strong>10 minutes</strong>. If you did not initiate this request, you can safely disregard this transmission.
            </p>
            <div class="footer">
              ISAAC — Observational Astronomy & Collegiate Scientific Ecosystem Across India.<br>
              Automated transmission. Please do not reply directly to this address.
            </div>
          </div>
        </body>
      </html>
    `

    const { data: invokeData, error: invokeErr } = await supabase.functions.invoke('send-email', {
      body: {
        to: cleanEmail,
        subject: `[ISAAC] ${code} is your authentication verification code`,
        html: htmlBody,
        text: `Your ISAAC verification code is: ${code}. It expires in 10 minutes.`,
      }
    })

    if (invokeData?.isSandboxRestriction) {
      console.warn('Resend Sandbox restriction:', invokeData.error)
      return {
        success: true,
        isSandboxNotice: true,
        code,
        message: `[Resend Free Sandbox] In test mode, emails can only be delivered to your registered Resend account. Test OTP: ${code}`
      }
    }

    if (invokeErr) {
      console.warn('Edge function invoke error / fallback:', invokeErr)
      return {
        success: true,
        isSandboxNotice: true,
        code,
        message: `[Sandbox Mode] Verification code generated: ${code}`
      }
    }

    if (invokeData && invokeData.success === false) {
      return { success: false, message: invokeData.error || 'Could not deliver verification email.' }
    }

    return { success: true, message: `Verification code dispatched to ${cleanEmail}.` }
  } catch (err: any) {
    console.error('sendEmailOtp error:', err)
    return {
      success: true,
      isSandboxNotice: true,
      code,
      message: `[Dev Fallback] Verification code: ${code}`
    }
  }
}

/**
 * Verify a 6-digit OTP code against the database
 */
export async function verifyEmailOtp(email: string, code: string): Promise<OtpResult> {
  const cleanEmail = email.trim().toLowerCase()
  const cleanCode = code.trim().replace(/\D/g, '')

  if (!cleanCode || cleanCode.length !== 6) {
    return { success: false, message: 'Please enter a complete 6-digit verification code.' }
  }

  try {
    const now = new Date().toISOString()
    const { data, error } = await supabase
      .from('email_verifications')
      .select('*')
      .eq('email', cleanEmail)
      .eq('code', cleanCode)
      .eq('verified', false)
      .gte('expires_at', now)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (error || !data) {
      return { success: false, message: 'Invalid or expired verification code. Please request a new one.' }
    }

    // Mark as verified
    await supabase
      .from('email_verifications')
      .update({ verified: true })
      .eq('id', data.id)

    return { success: true, message: 'Email address verified successfully!' }
  } catch (err: any) {
    console.error('verifyEmailOtp error:', err)
    return { success: false, message: 'Failed to verify code. Please try again.' }
  }
}

/**
 * Send temporary access credentials to both Club Email & Representative Email
 */
export async function dispatchClubCredentialsEmail(params: {
  clubName: string
  identifier: string // Representative email
  tempPassword: string
  clubEmail: string
  repEmail: string
}): Promise<void> {
  const { clubName, identifier, tempPassword, clubEmail, repEmail } = params
  const recipients = Array.from(new Set([clubEmail.trim().toLowerCase(), repEmail.trim().toLowerCase()])).filter(Boolean)

  if (recipients.length === 0) return

  const origin = window.location.origin
  const loginUrl = `${origin}/login?role=club`

  const htmlBody = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: #000000ff; color: #fcfeed; margin: 0; padding: 32px 16px; }
          .container { max-width: 580px; margin: 0 auto; background: #000000ff; border: 1px solid rgba(255,255,255,0.12); border-radius: 8px; padding: 36px 30px; }
          .badge { display: inline-block; font-size: 11px; letter-spacing: 2px; text-transform: uppercase; color: #22c55e; background: rgba(34,197,94,0.1); border: 1px solid rgba(34,197,94,0.3); padding: 4px 10px; border-radius: 4px; margin-bottom: 20px; font-weight: 600; }
          .title { font-size: 22px; font-weight: 700; letter-spacing: 0.5px; margin: 0 0 12px 0; color: #fcfeed; }
          .text { font-size: 14px; line-height: 1.6; color: rgba(252,254,237,0.75); margin: 0 0 20px 0; }
          .cred-box { background: rgba(255,255,255,0.02); border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; padding: 20px; margin: 24px 0; }
          .cred-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid rgba(255,255,255,0.05); }
          .cred-row:last-child { border-bottom: none; }
          .cred-label { font-size: 12px; color: rgba(252,254,237,0.5); text-transform: uppercase; letter-spacing: 1px; font-weight: 600; }
          .cred-value { font-family: ui-monospace, 'Cascadia Code', monospace; font-size: 13.5px; color: #fcfeed; font-weight: 600; word-break: break-all; }
          .btn { display: inline-block; background: #fcfeed; color: #000000; font-weight: 700; font-size: 13px; letter-spacing: 1.5px; text-transform: uppercase; padding: 14px 28px; border-radius: 4px; text-decoration: none; margin-top: 10px; }
          .alert-box { background: rgba(234,179,8,0.08); border-left: 3px solid #eab308; padding: 12px 16px; margin: 20px 0; border-radius: 0 4px 4px 0; }
          .alert-text { font-size: 12.5px; color: rgba(252,254,237,0.85); margin: 0; line-height: 1.5; }
          .footer { font-size: 11.5px; color: rgba(252,254,237,0.4); border-top: 1px solid rgba(255,255,255,0.06); padding-top: 18px; margin-top: 28px; line-height: 1.5; }
        </style>
      </head>
      <body>
        <div class="container">
          <span class="badge">Application Approved & Enrolled</span>
          <h1 class="title">Welcome to ISAAC, ${clubName}</h1>
          <p class="text">
            Your collegiate astronomy chapter has been registered on the national network. Use your designated gateway credentials below to access your Club Administration Dashboard.
          </p>

          <div class="cred-box">
            <div class="cred-row">
              <span class="cred-label">Login Identifier</span>
              <span class="cred-value">${identifier}</span>
            </div>
            <div class="cred-row">
              <span class="cred-label">Temporary Access Key</span>
              <span class="cred-value">${tempPassword}</span>
            </div>
            <div class="cred-row">
              <span class="cred-label">Portal Gateway</span>
              <span class="cred-value"><a href="${loginUrl}" style="color: #38bdf8; text-decoration: none;">${loginUrl}</a></span>
            </div>
          </div>

          <div class="alert-box">
            <p class="alert-text">
              <strong>Mandatory First-Access Protocol:</strong> For security safeguards, you will be prompted to replace this temporary access key with your permanent encrypted password immediately upon your first sign in.
            </p>
          </div>

          <div style="text-align: center; margin: 28px 0 10px 0;">
            <a href="${loginUrl}" class="btn">Launch Member Gateway</a>
          </div>

          <div class="footer">
            Delivered to registered official club email and chapter representative.<br>
            ISAAC — Indian Synergy of Astronomy & Astrophysics Clubs.
          </div>
        </div>
      </body>
    </html>
  `

  const uniqueRecipients = Array.from(new Set(recipients.filter(Boolean)))
  await Promise.allSettled(
    uniqueRecipients.map((toEmail) =>
      supabase.functions.invoke('send-email', {
        body: {
          to: toEmail,
          subject: `[ISAAC] Access Credentials for ${clubName}`,
          html: htmlBody,
          text: `Welcome to ISAAC, ${clubName}! Access Identifier: ${identifier} | Temporary Access Key: ${tempPassword} | Login URL: ${loginUrl}. You will be prompted to change your password on first login.`,
        }
      })
    )
  )
}
