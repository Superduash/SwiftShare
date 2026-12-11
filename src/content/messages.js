// Shared UI and toast messages.
// Voice rules: plain verbs, sentence case, no exclamation marks, no emoji, no em dashes.
import { LIMITS } from './site.js'

export const MESSAGES = {
  // Clipboard / copy
  copiedLink: 'Link copied',
  copiedCode: 'Code copied',
  copiedText: 'Text copied',
  copiedImage: 'Image copied',
  copiedFileText: 'File content copied',
  copiedFilename: 'Filename copied (direct copy supports images and text)',
  copiedFilenameShort: 'Filename copied',
  copyFailed: 'Could not copy',

  // Text sharing & editing
  textShared: 'Text shared',
  textUpdated: 'Text updated',
  textPasted: 'Text pasted',
  textEmpty: 'Enter some text first',
  textTooLarge: `Text is too large (max ${LIMITS.maxTextKB} KB)`,
  textLoadFailed: 'Could not load text',
  textSaveFailed: 'Could not save changes',
  textShareFailed: 'Could not share text',

  // Passwords
  enterPassword: 'Enter a password',
  enterPasswordToOpen: 'Enter the password to open this transfer',
  wrongPassword: 'Wrong password',
  passwordVerified: 'Password accepted',
  verifyFailed: 'Could not verify password. Try again.',
  verifyOffline: 'You are offline. Reconnect to verify the password.',

  // Downloads & burn
  burnClaimed: 'This burn transfer was already claimed',
  downloadFailed: 'Download failed. Try again.',
  downloadBlockedHint: 'Transfer saved, but it may be unreachable. Try again if the link fails.',

  // Camera / QR
  cameraGranted: 'Camera access allowed',
  cameraUnsupported: 'Camera is not supported in this browser',
  cameraDenied: 'Camera access is blocked in site settings',
  cameraFailed: 'Could not open camera',
  qrNotFound: 'QR code not found',
  qrExportFailed: 'Could not export QR code',
  qrDownloaded: 'QR code saved',

  // Settings / history
  historyCleared: 'Transfer history cleared',
  rateLimited: 'Too many requests. Wait a moment.',
  updateReady: 'Update ready. Reload to use it.',

  // Admin
  adminSignedIn: 'Signed in',
  adminSignedOut: 'Signed out',
  adminSessionExpired: 'Session expired. Sign in again.',
  adminSessionEnded: 'Admin session ended',
  adminInactive: 'Signed out after 30 minutes of inactivity',
  adminAllSessionsEnded: 'All sessions ended',
  admin2faEnabled: 'Two-factor authentication enabled',
  admin2faDisabled: 'Two-factor authentication disabled',
}
