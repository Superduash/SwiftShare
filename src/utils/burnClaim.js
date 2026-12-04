// Burn-after-download helpers shared by the download page.

// Same hash the backend sends in `transfer-claimed` (first 32 hex chars of
// SHA-256), so a tab can tell "I am the claimant" without the server ever
// broadcasting the raw claimant token.
export async function hashClaimantToken(token) {
  if (!token || typeof crypto === 'undefined' || !crypto.subtle) return ''
  try {
    const bytes = new TextEncoder().encode(String(token))
    const digest = await crypto.subtle.digest('SHA-256', bytes)
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32)
  } catch {
    return ''
  }
}

// Tell other tabs of this browser that this code was claimed here.
export function announceLocalBurnClaim(code) {
  try {
    sessionStorage.setItem(`swiftshare:claimed:${code}`, 'true')
  } catch {
    // Ignore storage errors (private mode).
  }
  if (typeof BroadcastChannel === 'undefined') return
  const channel = new BroadcastChannel(`swiftshare:burn:${code}`)
  channel.postMessage('claimed')
  channel.close()
}
