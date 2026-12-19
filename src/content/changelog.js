// Release notes shown on /changelog, newest first.
// Style: one plain-language title, then 2 to 4 points about what changed for
// people using SwiftShare. Past tense for fixes, present tense for features.
// No marketing words, no internal-only chores.

export const RELEASES = [
  {
    version: '0.8.6',
    date: 'December 19, 2026',
    title: 'Shared links work properly again',
    changes: [
      'Download, sender and admin links returned a "Page not found" status before the app loaded. They now open normally, and link previews show SwiftShare instead of an error.',
      'Old pages like /online-clipboard and /how-it-works now forward to the home page, which has its online clipboard heading, short explainer and FAQ back.',
      'After an update, the app reloads itself once instead of stopping at an "Update ready" screen.',
      'Visits are counted like video views: one per person per page every 30 minutes, so reloading doesn\'t add more.',
    ],
  },
  {
    version: '0.8.5',
    date: 'December 11, 2026',
    title: 'Security fixes and faster pages',
    changes: [
      'Password-protected transfers lock for 15 minutes after 5 wrong guesses, and burn-after-download transfers can only be opened by one person.',
      'Expiry times and privacy details now say the same thing everywhere: 10 minutes, 1 hour or 5 hours.',
      'Added a "Don\'t count my visits" switch in Settings.',
      'Pages load faster, and all 12 themes have readable text contrast.',
    ],
  },
  {
    version: '0.8.4',
    date: 'October 14, 2026',
    title: 'One code format',
    changes: [
      'Every transfer now uses a 6-digit number code. Transfers that already had an older code keep working until they expire.',
      'Cards and buttons no longer flicker when the app first opens.',
    ],
  },
  {
    version: '0.8.3',
    date: 'October 14, 2026',
    title: '6-digit codes',
    changes: [
      'Codes are 6 digits, so phones show the number keypad when you type them.',
      'The sender sees the code spaced out (482 910) for easier reading. Copying it skips the space.',
      'Too many wrong codes from one device pause lookups for 5 minutes.',
    ],
  },
  {
    version: '0.8.2',
    date: 'October 1, 2026',
    title: 'Nearby works on phone hotspots',
    changes: [
      'Nearby now finds transfers on mobile hotspots as well as Wi-Fi.',
      'The refresh button in Nearby checks again straight away.',
    ],
  },
  {
    version: '0.8.1',
    date: 'October 1, 2026',
    title: 'Better QR scanning',
    changes: [
      'If the camera can\'t start, you can scan a QR code from a photo or screenshot instead.',
      'Fixed a white flash when the app opens in dark mode.',
      'Switches in Settings line up properly.',
    ],
  },
  {
    version: '0.8.0',
    date: 'September 30, 2026',
    title: 'Twelve themes and a built-in QR scanner',
    changes: [
      'Six dark themes, each with a light partner: Sunset and Sunrise, Dark and Light, Midnight and Sakura, Lavender and Lilac, Forest and Mint, Volcanic and Ember.',
      'Random theme on reload stays in the mode you picked, dark or light.',
      'Scan a code with your camera on the Receive page. The camera is only requested when you tap Scan, and the flashlight can be turned on where supported.',
    ],
  },
  {
    version: '0.7.8 to 0.7.9',
    date: 'September 30, 2026',
    title: 'Anonymous visit counts',
    changes: [
      'SwiftShare counts page visits without cookies or third-party trackers, so we can see which pages people use.',
    ],
  },
  {
    version: '0.7.5 to 0.7.7',
    date: 'June 21 to 22, 2026',
    title: 'Steadier uploads',
    changes: [
      'Burn-after-download transfers can no longer be opened by two people at the same moment.',
      'The app reloads itself when a new version is out instead of showing a broken page.',
    ],
  },
  {
    version: '0.7.0 to 0.7.4',
    date: 'June 19 to 20, 2026',
    title: 'Install as an app, and Nearby',
    changes: [
      'Install SwiftShare on your phone or computer from the browser.',
      'Transfers sent on the same Wi-Fi show up in Nearby, so you can open them without a code.',
      'The sender sees live updates when someone views or downloads their files.',
    ],
  },
  {
    version: '0.6.0 to 0.6.2',
    date: 'June 19, 2026',
    title: 'Cancel or extend your transfer',
    changes: [
      'The sender can cancel a transfer or give it more time, without an account.',
      'The countdown stays accurate when you switch tabs or your phone sleeps.',
    ],
  },
  {
    version: '0.4.0 to 0.5.0',
    date: 'June 15, 2026',
    title: 'Several files at once',
    changes: [
      'Send up to 10 files in one transfer, preview them in the browser, and download them one by one or as a ZIP.',
      'Upload progress shows a steady time remaining.',
    ],
  },
  {
    version: '0.3.0',
    date: 'June 14, 2026',
    title: 'Clearer status',
    changes: [
      'A banner tells you when the server is waking up or the connection drops.',
      'Bigger touch targets and a better drop area on phones.',
    ],
  },
  {
    version: '0.0.1 to 0.0.2',
    date: 'June 14, 2026',
    title: 'SwiftShare becomes a file sharing app',
    changes: [
      'Send files with a short code, no sign-up.',
      'Burn after download: the first person to open a transfer is the only one who can.',
    ],
  },
  {
    version: '0.0.0',
    date: 'April 6 to 7, 2026',
    title: 'First version',
    changes: [
      'Upload a file, get a code, download it on another device.',
    ],
  },
]
