import { useMemo } from 'react'
import { Copy } from 'lucide-react'
import toast from 'react-hot-toast'
import { getMultiDownloadGuide } from '../utils/multiDownload'
import { copyToClipboard } from '../utils/clipboard'

// Browser-specific steps for re-allowing multiple downloads after they were blocked.
export default function MultiDownloadGuide() {
  const guide = useMemo(() => getMultiDownloadGuide(), [])

  const copyUrl = async () => {
    const ok = await copyToClipboard(guide.settingsUrl)
    if (ok !== false) toast.success('Copied. Paste it into a new tab.')
    else toast.error('Could not copy')
  }

  return (
    <div className="text-[11px] leading-relaxed space-y-1.5" style={{ color: 'var(--text-3)' }}>
      <p className="font-semibold" style={{ color: 'var(--text-2)' }}>
        Re-allow in {guide.name}:
      </p>
      <ol className="list-decimal pl-4 space-y-1">
        {guide.steps.map((step) => <li key={step}>{step}</li>)}
      </ol>
      {guide.settingsUrl && (
        <button
          type="button"
          onClick={copyUrl}
          className="mt-1 inline-flex items-center gap-1.5 px-2 py-1 rounded-lg font-mono text-[10px] border transition-colors hover:border-[var(--accent)]"
          style={{ borderColor: 'var(--border)', color: 'var(--text-2)', background: 'var(--bg-sunken)' }}
          title="Browsers don’t let websites open this page. Copy it and paste it into a new tab."
        >
          <Copy size={11} /> {guide.settingsUrl}
        </button>
      )}
      {guide.tip && <p>{guide.tip}</p>}
    </div>
  )
}
