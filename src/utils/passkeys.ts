export type Passkey = {
  credentialId: string
  name?: string
  publicKey?: string
  created?: string
}

// Supabase stores the device list as JSON. Preserve additional device metadata.
export function readPasskeys(value: unknown): Passkey[] {
  if (!Array.isArray(value)) return []
  return value.filter((entry: unknown): entry is Passkey =>
    typeof entry === 'object' && entry !== null &&
    'credentialId' in entry && typeof entry.credentialId === 'string' &&
    (!('name' in entry) || entry.name == null || typeof entry.name === 'string') &&
    (!('created' in entry) || entry.created == null || typeof entry.created === 'string')
  )
}
