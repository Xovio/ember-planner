import { App as NativeApp } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import { buildAuthUrl, postToken, type TokenResponse } from '@shared/gsync/client'
import { GoogleAuthError } from '@shared/gsync/errors'

/**
 * Google sign-in on Android: consent in a Custom Tab, back into the app through the custom URI
 * scheme of the package name (registered in AndroidManifest.xml), code exchange with PKCE.
 * Needs an OAuth client of type "Android" with "custom URI scheme" enabled (docs/GOOGLE-SETUP.md).
 */
export const ANDROID_REDIRECT = 'de.ember.planner:/oauth2redirect'

const base64url = (bytes: Uint8Array): string => {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** RFC 7636 verifier: base64url of 32 random bytes */
export const createVerifier = (): string => base64url(crypto.getRandomValues(new Uint8Array(32)))

export async function challengeFor(verifier: string): Promise<string> {
  return base64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))))
}

/** what came back through the redirect: the code, or a German error */
export function parseRedirect(url: string, state: string): { code: string } | { error: string } | null {
  if (!url.startsWith(ANDROID_REDIRECT)) return null
  const q = new URL(url.replace(ANDROID_REDIRECT, 'https://redirect.invalid/')).searchParams
  if (q.get('state') !== state)
    return {
      error: 'Diese Antwort gehört nicht zu der Anmeldung aus Ember Planner.'
    }
  const err = q.get('error')
  if (err)
    return {
      error: err === 'access_denied' ? 'Zugriff wurde nicht erlaubt.' : `Google meldet: ${err}`
    }
  const code = q.get('code')
  return code ? { code } : { error: 'Google hat keinen Anmeldecode geschickt.' }
}

export async function signInAndroid(opts: {
  clientId: string
  extraScopes?: readonly string[]
  signal?: AbortSignal
  timeoutMs?: number
}): Promise<TokenResponse> {
  const verifier = createVerifier()
  const state = base64url(crypto.getRandomValues(new Uint8Array(16)))
  const url = buildAuthUrl({
    clientId: opts.clientId,
    redirectUri: ANDROID_REDIRECT,
    challenge: await challengeFor(verifier),
    state,
    extraScopes: opts.extraScopes
  })

  const code = await new Promise<string>((resolve, reject) => {
    let done = false
    const handle = NativeApp.addListener('appUrlOpen', ({ url: back }) => {
      const r = parseRedirect(back, state)
      if (!r) return
      finish(() => ('code' in r ? resolve(r.code) : reject(new GoogleAuthError(r.error))))
    })
    const timer = setTimeout(
      () =>
        finish(() => reject(new GoogleAuthError('Die Anmeldung hat zu lange gedauert. Bitte noch einmal versuchen.'))),
      opts.timeoutMs ?? 5 * 60_000
    )
    const finish = (then: () => void): void => {
      if (done) return
      done = true
      clearTimeout(timer)
      void handle.then((h) => h.remove())
      void Browser.close().catch(() => undefined)
      then()
    }
    opts.signal?.addEventListener('abort', () => finish(() => reject(new GoogleAuthError('Anmeldung abgebrochen.'))))
    Browser.open({ url }).catch((err) => finish(() => reject(err)))
  })

  return postToken({
    client_id: opts.clientId,
    code,
    code_verifier: verifier,
    redirect_uri: ANDROID_REDIRECT,
    grant_type: 'authorization_code'
  })
}
