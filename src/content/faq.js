// FAQ answers shown on the home page and the FAQ page. FAQPage structured
// data is generated from the same list, so the markup always matches.
import { LIMITS, expiryList, EXPIRY_OPTIONS, DEFAULT_EXPIRY_MINUTES } from './site.js'

const DEFAULT_EXPIRY = (EXPIRY_OPTIONS.find((o) => o.value === DEFAULT_EXPIRY_MINUTES) || EXPIRY_OPTIONS[0]).long

const ALL = {
  limits: {
    q: 'What are the file size limits?',
    a: `Up to ${LIMITS.maxFiles} files at a time with ${LIMITS.maxTotalMB} MB in total, or up to ${LIMITS.maxTextKB} KB of text. It is free for everyone.`,
  },
  expiry: {
    q: 'How long do transfers stay available?',
    a: `Transfers last ${DEFAULT_EXPIRY} unless you change it. You can pick ${expiryList()}. When the time is up, the files are deleted from storage.`,
  },
  account: {
    q: 'Do I or the receiver need an account?',
    a: 'No. SwiftShare never asks for an account, email or phone number. Anyone can send or receive straight away with a 6-digit code, a QR code or a link.',
  },
  clipboard: {
    q: 'How does the online clipboard work between phone and PC?',
    a: 'Click Share text, paste your note, command or link, and share it. You get a 6-digit code and a QR code. On the other device, open SwiftShare, type the code or scan the QR, and tap Copy.',
  },
  burn: {
    q: 'What is burn after download?',
    a: 'With burn mode on, the first person to open the transfer gets it. Nobody else can open it, and it is deleted from storage as soon as that person finishes downloading.',
  },
  nearby: {
    q: 'What is the Nearby list?',
    a: 'Transfers sent from the same network as you (the same Wi-Fi or office connection) appear in Nearby, so you can open them without typing a code. Password-protected transfers never appear there, and you can hide any transfer from it.',
  },
  password: {
    q: 'What happens if someone guesses the password wrong?',
    a: `File names stay hidden until the right password is entered. After ${LIMITS.passwordAttempts} wrong guesses the transfer locks for ${LIMITS.passwordLockMinutes} minutes.`,
  },
  blocked: {
    q: 'Are any file types blocked?',
    a: 'Yes. Programs and scripts such as .exe, .msi, .bat, .cmd, .ps1, .sh, .apk, .dmg and .jar are blocked so SwiftShare cannot be used to spread malware.',
  },
  encryption: {
    q: 'Are files end-to-end encrypted?',
    a: 'No. Files are encrypted in transit (TLS) and stored in Cloudflare R2 until they are deleted. Our servers could technically read them in that time. For sensitive files, use a password and burn after download, or encrypt the file before uploading.',
  },
  free: {
    q: 'Is SwiftShare free?',
    a: 'Yes. There is no paid plan, no ads and no account. The limits above apply to everyone.',
  },
  privacy: {
    q: 'Do you track me?',
    a: 'There are no ads and no third-party trackers. We count page visits anonymously (page, referrer domain, country, device type), and you can turn that off in Settings. The privacy policy lists everything.',
  },
  devices: {
    q: 'Which devices and browsers work?',
    a: 'Any phone, tablet or computer with a current browser: Chrome, Safari, Edge, Firefox or Samsung Internet on iPhone, Android, Windows, Mac, Linux or ChromeOS.',
  },
}

export const HOME_FAQ = ['clipboard', 'account', 'expiry', 'burn', 'limits'].map((k) => ALL[k])

export const FAQ_PAGE = ['limits', 'expiry', 'account', 'clipboard', 'burn', 'password', 'nearby', 'blocked', 'encryption', 'privacy', 'free', 'devices'].map((k) => ALL[k])

export function faqsFor(key) {
  if (key === 'home') return HOME_FAQ
  if (key === 'faq') return FAQ_PAGE
  return []
}
