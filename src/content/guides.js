// Search landing pages ("guides"). Each one answers a specific, real question
// with its own steps, caveats and an honest "when not to use SwiftShare".
// Rendered by src/pages/GuidePage.jsx and prerendered at build time.
import { LIMITS, LONGEST_EXPIRY, expiryList } from './site.js'

const LIMIT = `${LIMITS.maxFiles} files and ${LIMITS.maxTotalMB} MB`
const UPDATED = '2026-12-04'

export const GUIDE_SECTIONS = {
  send: { label: 'Device guides', base: '/send' },
  alternatives: { label: 'Alternatives', base: '/alternatives' },
  'use-cases': { label: 'Use cases', base: '/use-cases' },
}

export const GUIDES = [
  // ── Device pairs ─────────────────────────────────────────
  {
    section: 'send',
    slug: 'iphone-to-windows',
    title: 'Send files from iPhone to a Windows PC without a cable',
    metaTitle: 'iPhone to Windows PC: send files without a cable or app',
    description: `Move photos, PDFs and notes from an iPhone to a Windows PC in Safari with a 6-digit code. No iTunes, no cable, no account. Up to ${LIMIT}.`,
    intro: [
      'AirDrop only works between Apple devices, so getting a photo or a PDF from an iPhone onto a Windows PC usually means a cable, iCloud, or emailing it to yourself.',
      'SwiftShare does it in two browsers: upload on the iPhone, type the 6-digit code on the PC, download. Nothing to install on either side.',
    ],
    steps: [
      'On the iPhone, open the SwiftShare site in Safari (or any browser) and tap the upload area.',
      'Choose Photo Library, Take Photo or Choose File. Pick up to 10 items.',
      'Tap Send. You get a 6-digit code and a QR code.',
      'On the PC, open SwiftShare, choose Receive and type the code. Or open the link if you sent it to yourself.',
      'Click Download. Several files arrive as one zip, or one by one if you prefer.',
    ],
    notes: [
      {
        title: 'HEIC photos',
        body: 'iPhones save photos as HEIC. When you pick photos in Safari, iOS usually converts them to JPEG. If a file still arrives as .heic, Windows 11 opens it once the free HEIF Image Extensions are installed from the Microsoft Store.',
      },
      {
        title: 'Live Photos and videos',
        body: `Only the still image of a Live Photo is uploaded. Videos count toward the ${LIMITS.maxTotalMB} MB total, so a minute of 4K video is usually too big.`,
      },
      {
        title: 'Keep Safari open',
        body: 'iOS pauses uploads when you switch apps or lock the screen. Stay on the page until the code appears.',
      },
    ],
    whenNot: [
      'You move hundreds of photos every week: iCloud for Windows syncs your whole library automatically.',
      `The files are larger than ${LIMITS.maxTotalMB} MB in total, such as long videos. Use a cable or a cloud drive.`,
      'You need the files to stay available after a few hours. SwiftShare deletes them after ' + expiryList() + '.',
    ],
    faq: [
      { q: 'Do I need iTunes or the Apple Devices app?', a: 'No. Both sides only need a web browser and an internet connection.' },
      { q: 'Do the iPhone and the PC need to be on the same Wi-Fi?', a: 'No. The code works across any networks. Same Wi-Fi only matters for the Nearby list, which shows transfers from your own network.' },
      { q: 'Is the photo quality reduced?', a: 'No. SwiftShare stores the exact file your browser uploads. If iOS converts HEIC to JPEG during selection, that conversion happens on the phone before upload.' },
    ],
    related: ['android-to-mac', 'screenshots-phone-to-pc', 'pc-to-phone'],
  },
  {
    section: 'send',
    slug: 'android-to-mac',
    title: 'Send files from Android to a Mac without a cable',
    metaTitle: 'Android to Mac: transfer files without a cable or app',
    description: `Get photos and documents from an Android phone onto a Mac in the browser with a 6-digit code. No Android File Transfer, no account. Up to ${LIMIT}.`,
    intro: [
      'Macs have no built-in way to receive files from Android: AirDrop is Apple-only, Quick Share has no macOS app, and Google retired Android File Transfer.',
      'With SwiftShare you upload in Chrome on the phone and download on the Mac with a 6-digit code. Both sides are just web pages.',
    ],
    steps: [
      'On the Android phone, open SwiftShare in Chrome and tap the upload area.',
      'Pick files from Photos, Files or Downloads. Up to 10 at a time.',
      'Tap Send and keep the page open until the 6-digit code appears.',
      'On the Mac, open SwiftShare in Safari or Chrome, choose Receive and enter the code.',
      'Click Download. Safari saves to your Downloads folder.',
    ],
    notes: [
      {
        title: 'Multiple downloads in Safari',
        body: 'If you choose to download files separately, Safari may ask once whether SwiftShare can download multiple files. Allow it, or pick the single zip instead.',
      },
      {
        title: 'Photos from Google Photos',
        body: 'Photos that are only in the cloud have to download to the phone first. Chrome does this when you pick them, which can take a moment on mobile data.',
      },
      {
        title: 'Text and links',
        body: `For a link, a code snippet or a Wi-Fi password, use Share text instead of a file. Snippets up to ${LIMITS.maxTextKB} KB open directly in the browser.`,
      },
    ],
    whenNot: [
      'You want to browse the phone\'s storage from the Mac. A USB cable with a file manager app does that.',
      `You are moving a whole camera roll or files over ${LIMITS.maxTotalMB} MB in total.`,
      'You need a permanent shared folder. A cloud drive keeps files; SwiftShare deletes them.',
    ],
    faq: [
      { q: 'Does this work on macOS without installing anything?', a: 'Yes. Any current browser on the Mac can open the code and download the files.' },
      { q: 'Can I send from the Mac back to the phone?', a: 'Yes, the same way in reverse. On the phone, scanning the QR code shown on the Mac is quicker than typing the code.' },
      { q: 'What happens to the files afterwards?', a: `They are deleted when the timer runs out (${expiryList()}), or right after the first download if you turn on burn after download.` },
    ],
    related: ['mac-to-android', 'iphone-to-windows', 'phone-to-phone'],
  },
  {
    section: 'send',
    slug: 'pc-to-phone',
    title: 'Send files from a PC to your phone',
    metaTitle: 'PC to phone: send a file without email or a cable',
    description: 'Upload on a Windows or Linux PC, scan the QR code with your phone camera, and the file opens on the phone. No app, no account, no cable.',
    intro: [
      'The fastest way to get a PDF, a ticket or a photo from a computer onto a phone is to point the phone\'s camera at the screen.',
      'SwiftShare shows a QR code after you upload. Scan it and the download page opens on the phone, with nothing to install.',
    ],
    steps: [
      'On the PC, open SwiftShare and drag your files onto the page, or paste a screenshot with Ctrl+V.',
      'Click Send. A 6-digit code and a QR code appear.',
      'Open the camera on your phone and point it at the QR code. Tap the link that appears.',
      'On the download page, tap Download or tap a file to preview it.',
    ],
    notes: [
      {
        title: 'Where files end up on the phone',
        body: 'On Android, downloads go to the Downloads folder. On iPhone, Safari saves them to Files > Downloads; images can be saved to Photos from the preview.',
      },
      {
        title: 'Phone without a working camera',
        body: 'Type the 6-digit code on the Receive page instead. Codes are digits only, so they are quick to enter on a phone keypad.',
      },
      {
        title: 'Clipboard text',
        body: 'To move a link or a long password, use Share text. The phone shows the text with a copy button, so you do not have to retype it.',
      },
    ],
    whenNot: [
      'You need the same file on your phone every day. A cloud drive or a notes app keeps it synced.',
      `The file is larger than ${LIMITS.maxTotalMB} MB.`,
      'The phone has no internet connection. SwiftShare transfers go through the internet, not Bluetooth.',
    ],
    faq: [
      { q: 'Does the phone need an app to scan the QR code?', a: 'No. The built-in camera on current iPhones and Android phones recognises QR codes.' },
      { q: 'Can someone else scan the code on my screen?', a: 'Anyone who sees the code can open the transfer until it expires. For anything private, add a password or turn on burn after download.' },
      { q: 'Does it work on Linux and ChromeOS?', a: 'Yes. Any browser that can upload a file works.' },
    ],
    related: ['mac-to-android', 'screenshots-phone-to-pc', 'print-from-a-public-computer'],
  },
  {
    section: 'send',
    slug: 'mac-to-android',
    title: 'Send files from a Mac to an Android phone',
    metaTitle: 'Mac to Android: send files without a cable or app',
    description: 'Upload on a Mac, scan the QR code with your Android phone, download. Works in Safari and Chrome with no app on either side. Files delete themselves.',
    intro: [
      'A Mac can AirDrop to an iPhone but not to an Android phone, and plugging an Android phone into a Mac needs extra software.',
      'SwiftShare turns it into a QR scan: upload on the Mac, scan with the phone, tap Download.',
    ],
    steps: [
      'On the Mac, open SwiftShare and drag files onto the page, or press Cmd+V to paste a copied image.',
      'Click Send to get a 6-digit code and a QR code.',
      'On the Android phone, open the camera or Google Lens and scan the QR code.',
      'Tap Download. Files save to the Downloads folder.',
    ],
    notes: [
      {
        title: 'macOS screenshots',
        body: 'Screenshots taken with Cmd+Shift+4 are PNG files on the Desktop. Drag them in directly, or hold Control while taking the screenshot to copy it and paste it into SwiftShare.',
      },
      {
        title: 'Pages, Numbers and Keynote files',
        body: 'Android cannot open Apple iWork files. Export to PDF, Word or Excel on the Mac before sending.',
      },
      {
        title: 'Folders',
        body: 'Upload the files inside the folder, or compress the folder first (right-click > Compress) and send the zip.',
      },
    ],
    whenNot: [
      'You want two-way syncing between the Mac and the phone. A cloud drive does that.',
      `Your files add up to more than ${LIMITS.maxTotalMB} MB.`,
      'The phone is offline. Transfers need an internet connection on both sides.',
    ],
    faq: [
      { q: 'Do I need the Mac and phone on the same network?', a: 'No. The code works over any internet connection.' },
      { q: 'Can I preview before downloading?', a: 'Yes. Images, PDFs, video, audio and text files open in a preview on the download page.' },
      { q: 'Is there a file type limit?', a: 'Executable files such as .exe, .apk and .dmg are blocked to stop malware spreading. Documents, images, media and archives are fine.' },
    ],
    related: ['android-to-mac', 'pc-to-phone', 'phone-to-phone'],
  },
  {
    section: 'send',
    slug: 'phone-to-phone',
    title: 'Send files between an iPhone and an Android phone',
    metaTitle: 'iPhone to Android (and back): share files without an app',
    description: 'Share photos, PDFs and text between iPhone and Android with a QR code. Both phones use the browser. No app, no account, no Bluetooth pairing.',
    intro: [
      'AirDrop and Quick Share are built for phones from the same family, so sending from an iPhone to an Android phone (or back) is still awkward.',
      'With SwiftShare one phone uploads and shows a QR code; the other phone scans it with its camera and downloads.',
    ],
    steps: [
      'On the sending phone, open SwiftShare in the browser and tap the upload area.',
      'Pick photos or files, then tap Send.',
      'Hold up the QR code. The receiving phone scans it with its camera.',
      'On the receiving phone, tap Download, or tap a photo to preview and save it.',
    ],
    notes: [
      {
        title: 'Photos arrive as files',
        body: 'On Android they land in Downloads; on iPhone in Files > Downloads. Open a photo and use Share > Save Image to put it in the photo library.',
      },
      {
        title: 'Video size',
        body: `Phone videos are large: about a minute of 1080p video fits in the ${LIMITS.maxTotalMB} MB limit, 4K usually does not.`,
      },
      {
        title: 'Sending to someone in the room',
        body: 'If both phones are on the same Wi-Fi, the transfer also appears in the Nearby list on the other phone, so they can open it without scanning.',
      },
    ],
    whenNot: [
      'You are switching phones and moving everything. Use the official migration tools (Move to iOS, or Switch to Android).',
      'You want an ongoing chat with photos. A messaging app keeps the history; SwiftShare deletes everything after ' + LONGEST_EXPIRY + ' at most.',
      `The files are more than ${LIMITS.maxTotalMB} MB in total.`,
    ],
    faq: [
      { q: 'Does it use Bluetooth?', a: 'No. Files travel over the internet through our servers, so both phones need a connection but no pairing.' },
      { q: 'Can I send to several people?', a: 'Yes. Anyone with the code can download until it expires, unless you turn on burn after download, which allows one download.' },
      { q: 'Are the photos compressed?', a: 'No. SwiftShare does not resize or re-encode files.' },
    ],
    related: ['iphone-to-windows', 'android-to-mac', 'screenshots-phone-to-pc'],
  },

  // ── Alternatives ────────────────────────────────────────
  {
    section: 'alternatives',
    slug: 'wetransfer',
    title: 'A WeTransfer alternative for small, quick transfers',
    metaTitle: 'WeTransfer alternative for quick transfers, no email needed',
    description: 'When you just need a file on another device in a few seconds, SwiftShare skips the email addresses: a 6-digit code, up to 100 MB, deleted after 5 hours at most.',
    checkedOn: '2026-12-04',
    intro: [
      'WeTransfer is built for sending large files to other people by email. SwiftShare is built for moving a few files between devices, or to someone next to you, in seconds.',
      'Pick by what you are sending: big project files to a client, or a document to your own phone.',
    ],
    compare: {
      columns: ['SwiftShare', 'WeTransfer Free'],
      rows: [
        ['Size per transfer', `${LIMITS.maxTotalMB} MB`, '3 GB'],
        ['Transfers', 'No monthly cap', '10 per 30 days (or 3 GB)'],
        ['How the receiver gets it', '6-digit code, QR or link', 'Link, by email or copied'],
        ['Account', 'None', 'Free account for some features'],
        ['How long files stay', expiryList(), 'Days (see their current plan page)'],
        ['Password, one-time download', 'Yes, free', 'Paid plans'],
      ],
      note: 'WeTransfer figures are from its help center plan-limits page, checked on 4 December 2026. Plans change; check their site for current limits.',
    },
    steps: [
      'Open SwiftShare and drop up to 10 files.',
      'Optional: set a password, burn after download, or a shorter timer.',
      'Send, then give the receiver the 6-digit code, the QR code or the link.',
    ],
    notes: [
      { title: 'Where SwiftShare is quicker', body: 'No email addresses to type, and the receiver can scan a QR code instead of opening an inbox. Codes are digits only, easy to read out loud.' },
      { title: 'Where WeTransfer is better', body: 'Large files (gigabytes), sending to people far away who expect an email, and paid plans that keep files for weeks.' },
    ],
    whenNot: [
      `Your files are bigger than ${LIMITS.maxTotalMB} MB.`,
      'The receiver will download days later. SwiftShare transfers last ' + LONGEST_EXPIRY + ' at most.',
      'You need download receipts by email. SwiftShare shows activity live on the sender page instead.',
    ],
    faq: [
      { q: 'Is SwiftShare free?', a: 'Yes, with no account and no ads. Limits are ' + LIMIT + ' per transfer.' },
      { q: 'Can I send to someone in another country?', a: 'Yes. Send them the link or the code; it works anywhere with an internet connection until it expires.' },
    ],
    related: ['email-yourself', 'usb-cable', 'send-a-password-once'],
  },
  {
    section: 'alternatives',
    slug: 'email-yourself',
    title: 'Stop emailing files to yourself',
    metaTitle: 'Stop emailing files to yourself: a faster way between devices',
    description: 'Emailing yourself a file means attachment limits, a cluttered inbox and logging in on shared computers. A 6-digit code moves it in seconds and then deletes it.',
    intro: [
      'Emailing a file to yourself works, but it leaves copies in two mailboxes, hits attachment limits, and means signing in to your email on whatever computer you are using.',
      'SwiftShare moves the file with a code instead, and deletes it afterwards.',
    ],
    compare: {
      columns: ['SwiftShare', 'Email to yourself'],
      rows: [
        ['Size limit', `${LIMITS.maxTotalMB} MB per transfer`, 'About 25 MB in Gmail; often 20 MB in Outlook'],
        ['Sign-in needed', 'No', 'Yes, on both devices'],
        ['Leftover copies', 'Deleted after ' + expiryList(), 'Stays in Sent and Inbox until you delete it'],
        ['On a shared computer', 'Type a code, nothing to log out of', 'Must sign in and remember to sign out'],
      ],
      note: 'Email limits are the commonly documented defaults for Gmail and classic Outlook personal accounts, checked on 4 December 2026. Work accounts can differ.',
    },
    steps: [
      'On the device with the file, open SwiftShare and drop the file in.',
      'On the other device, open SwiftShare and type the 6-digit code, or scan the QR code.',
      'Download. The transfer deletes itself when the timer ends.',
    ],
    notes: [
      { title: 'Attachments are bigger than they look', body: 'Email encodes attachments as text, which adds about a third to their size, so a 20 MB file can already be too big for a 25 MB limit.' },
      { title: 'Text, too', body: 'For a link, an address or a password, Share text is quicker than an email draft and leaves nothing behind.' },
    ],
    whenNot: [
      'You want a permanent record of the file. Email (or a cloud drive) keeps it; SwiftShare does not.',
      'You are sending to someone who expects an email with context. Write the email and attach the file, or include a SwiftShare link.',
    ],
    faq: [
      { q: 'Is it safer than email?', a: 'It leaves fewer copies. Transfers are encrypted in transit and deleted on a timer, and you can add a password. Files are not end-to-end encrypted, the same as most email.' },
      { q: 'What if I close the tab before the other device downloads?', a: 'Nothing changes. The transfer stays available until the timer ends or you delete it.' },
    ],
    related: ['print-from-a-public-computer', 'wetransfer', 'pc-to-phone'],
  },
  {
    section: 'alternatives',
    slug: 'usb-cable',
    title: 'Transfer files without a USB cable',
    metaTitle: 'No USB cable? Move files between phone and computer online',
    description: 'No cable, wrong connector or a computer that will not detect your phone? Move files through the browser with a 6-digit code. Up to 100 MB, nothing to install.',
    intro: [
      'Cables go missing, connectors do not match, and some computers refuse to show a phone\'s storage without drivers or extra apps.',
      'For a handful of files, a browser transfer is quicker than solving any of that.',
    ],
    compare: {
      columns: ['SwiftShare', 'USB cable'],
      rows: [
        ['Setup', 'Open a web page', 'Right cable, drivers or a file app, trust prompts'],
        ['Speed for large files', 'Limited by your internet upload speed', 'Usually much faster'],
        ['Size limit', `${LIMITS.maxTotalMB} MB per transfer`, 'None'],
        ['Works offline', 'No', 'Yes'],
      ],
    },
    steps: [
      'Open SwiftShare on the device that has the files and upload them.',
      'Open SwiftShare on the other device and enter the code, or scan the QR code.',
      'Download the files, separately or as one zip.',
    ],
    notes: [
      { title: 'Upload speed matters most', body: 'Home connections often upload much slower than they download. On a 10 Mbit/s upload, 100 MB takes a bit under two minutes.' },
      { title: 'Same room, same Wi-Fi', body: 'Devices on the same network see each other\'s transfers in the Nearby list, so you can skip typing the code.' },
    ],
    whenNot: [
      'You are backing up a phone or moving gigabytes of video. A cable is faster and has no size limit.',
      'There is no internet connection where you are.',
    ],
    faq: [
      { q: 'Do my files go through a server?', a: 'Yes. They are uploaded to cloud storage over an encrypted connection and deleted when the transfer ends. It is not a direct device-to-device connection.' },
      { q: 'Is there a daily limit?', a: 'There is no daily quota for normal use. Rate limits stop automated abuse.' },
    ],
    related: ['android-to-mac', 'iphone-to-windows', 'email-yourself'],
  },

  // ── Use cases ────────────────────────────────────────────
  {
    section: 'use-cases',
    slug: 'print-from-a-public-computer',
    title: 'Print a document from a library or copy-shop computer',
    metaTitle: 'Print from a public computer without logging in to email',
    description: 'Get a file from your phone onto a library or print-shop computer without signing in to email or cloud accounts. Type a 6-digit code, print, done.',
    intro: [
      'Printing at a library, hotel or copy shop usually means signing in to your email on a computer anyone can use afterwards.',
      'With SwiftShare you upload from your phone and type a 6-digit code on the public computer. There is no account to sign out of.',
    ],
    steps: [
      'On your phone, open SwiftShare and upload the document. Turn on burn after download so it can only be opened once.',
      'Choose the 10-minute timer: you only need it long enough to print.',
      'On the public computer, open SwiftShare, choose Receive and type the code.',
      'Open or download the file and print it.',
      'Delete the downloaded file from the computer\'s Downloads folder before you leave.',
    ],
    notes: [
      { title: 'Why burn after download helps', body: 'Once the computer downloads the file, the transfer is deleted. If someone later finds the code in the browser history, there is nothing left to open.' },
      { title: 'PDF is safest', body: 'Public computers may not have Word or Pages. Export to PDF on your phone first so the layout prints as you expect.' },
    ],
    whenNot: [
      'The print shop offers its own upload or email address for print jobs. That skips the public computer entirely.',
      'The document is highly sensitive (passport scans, contracts). Avoid public computers where possible: they can keep copies you cannot see.',
    ],
    faq: [
      { q: 'Does the public computer keep a copy?', a: 'The browser saves the downloaded file like any download. Delete it from Downloads and empty the recycle bin if you can.' },
      { q: 'Can I add a password too?', a: 'Yes. A password plus burn after download means the file opens once, for someone who knows the password.' },
    ],
    related: ['email-yourself', 'send-a-password-once', 'pc-to-phone'],
  },
  {
    section: 'use-cases',
    slug: 'send-a-password-once',
    title: 'Share a password or secret so it can only be read once',
    metaTitle: 'Share a password once: self-destructing text link',
    description: 'Send a Wi-Fi password, API key or login as text that deletes itself after it is opened once. Add a second password and a 10-minute timer for extra safety.',
    intro: [
      'Passwords sent in chat or email stay in message history for years. A one-time note is gone as soon as the other person reads it.',
      'SwiftShare text shares can burn after the first view and expire after 10 minutes, so a leaked link later is worthless.',
    ],
    steps: [
      'Open SwiftShare and choose Share text.',
      'Paste the secret. Turn on burn after download and choose the 10-minute timer.',
      'Optionally add a password and tell it to the receiver another way (a call, or a different app).',
      'Send the link or code. When they open it, the text is shown once and then deleted.',
      'If they say it did not work, someone else may have opened it first: change the secret.',
    ],
    notes: [
      { title: 'What "once" means here', body: 'The first browser that opens the text claims it. Anyone else who opens the link afterwards sees that it was already opened, and the text is deleted after a short grace period.' },
      { title: 'Link previews', body: 'Some chat apps open links to build a preview. SwiftShare only reveals burn text to a real browser page, so a preview bot does not use up the one view.' },
      { title: 'Wrong guesses are limited', body: `If you add a password, ${LIMITS.passwordAttempts} wrong guesses lock the transfer for ${LIMITS.passwordLockMinutes} minutes.` },
    ],
    whenNot: [
      'Your team shares secrets regularly. A password manager with shared vaults keeps an audit trail and rotates access properly.',
      'You need end-to-end encryption. SwiftShare encrypts in transit, but the server can technically read stored text until it is deleted.',
    ],
    faq: [
      { q: 'Can the sender see whether it was opened?', a: 'Yes. The sender page shows when the transfer is opened and when it is burned.' },
      { q: 'How long can the secret be?', a: `Up to ${LIMITS.maxTextKB} KB of text, enough for keys, certificates and config files.` },
    ],
    related: ['print-from-a-public-computer', 'wetransfer', 'email-yourself'],
  },
  {
    section: 'use-cases',
    slug: 'screenshots-phone-to-pc',
    title: 'Move screenshots from your phone to your computer',
    metaTitle: 'Get phone screenshots onto your PC or Mac in seconds',
    description: 'Upload a batch of phone screenshots and download them on your computer as one zip with a 6-digit code. No cloud sync to wait for, no account.',
    intro: [
      'Bug reports, receipts and chat captures start as phone screenshots, but you need them on the computer to attach or edit.',
      `SwiftShare moves up to ${LIMITS.maxFiles} screenshots at once and gives you a single zip on the computer.`,
    ],
    steps: [
      'On the phone, open SwiftShare and tap the upload area. Choose the screenshots from your photo library.',
      'Tap Send and note the 6-digit code.',
      'On the computer, open SwiftShare, choose Receive and type the code.',
      'Download all as a zip, or preview each image first and download only what you need.',
    ],
    notes: [
      { title: 'Paste on the computer side', body: 'Going the other way? On a computer, take a screenshot to the clipboard and press Ctrl+V (Cmd+V on a Mac) on the SwiftShare page to upload it directly.' },
      { title: 'Private information in screenshots', body: 'Screenshots often show names, messages or account numbers. Use burn after download so the transfer cannot be opened again.' },
    ],
    whenNot: [
      'You take screenshots all day for work. Automatic photo sync (iCloud Photos, Google Photos) puts them on the computer without any steps.',
      `You are sending more than ${LIMITS.maxFiles} files at once. Split them into two transfers, or zip them on the phone first.`,
    ],
    faq: [
      { q: 'Are screenshots compressed?', a: 'No. They arrive exactly as the phone uploaded them, usually PNG or JPEG.' },
      { q: 'Can I open them on the computer without downloading?', a: 'Yes. Click a file on the download page to preview it in the browser.' },
    ],
    related: ['iphone-to-windows', 'android-to-mac', 'pc-to-phone'],
  },
]

export const GUIDE_UPDATED = UPDATED

export function guidePath(guide) {
  return `${GUIDE_SECTIONS[guide.section].base}/${guide.slug}`
}

export function findGuide(section, slug) {
  return GUIDES.find((g) => g.section === section && g.slug === slug) || null
}

export function guideBySlug(slug) {
  return GUIDES.find((g) => g.slug === slug) || null
}
