// FAQ answers shown on the home page and the FAQ page. FAQPage structured
// data is generated from the same list, so the markup always matches.
import { LIMITS, expiryList } from './site.js'

const ALL = {
  limits: {
    q: 'How much can I send?',
    a: `Up to ${LIMITS.maxFiles} files and ${LIMITS.maxTotalMB} MB in total per transfer, or up to ${LIMITS.maxTextKB} KB of text.`,
  },
  expiry: {
    q: 'How long do transfers stay available?',
    a: `You choose ${expiryList()}. When the timer ends, the files are deleted from storage. With burn after download, they are deleted after the first download.`,
  },
  account: {
    q: 'Do I or the receiver need an account?',
    a: 'No. Neither side signs up, installs an app or gives an email address. You share a 6-digit code, a QR code or a link.',
  },
  clipboard: {
    q: 'How do I copy text from my computer to my phone?',
    a: 'Choose Share text, paste the text and send it. On the phone, scan the QR code or type the code: the text opens with a copy button.',
  },
  burn: {
    q: 'What does burn after download do?',
    a: 'The first person to open the transfer claims it. Nobody else can open it after that, and it is deleted once that person has downloaded it.',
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
