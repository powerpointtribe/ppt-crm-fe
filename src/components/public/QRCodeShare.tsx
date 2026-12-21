import { QRCodeSVG } from 'qrcode.react'
import { Copy, Check, Share2, Download } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/utils/cn'

interface QRCodeShareProps {
  url: string
  title?: string
  size?: number
  showUrl?: boolean
  className?: string
}

export default function QRCodeShare({
  url,
  title = 'Scan to Register',
  size = 150,
  showUrl = true,
  className,
}: QRCodeShareProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
    }
  }

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: title,
          url: url,
        })
      } catch (error) {
        // User cancelled or error occurred
      }
    } else {
      handleCopy()
    }
  }

  const handleDownloadQR = () => {
    const canvas = document.createElement('canvas')
    const svg = document.querySelector('.qr-code-svg')
    if (!svg) return

    const svgData = new XMLSerializer().serializeToString(svg)
    const img = new Image()
    img.onload = () => {
      canvas.width = size
      canvas.height = size
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.fillStyle = 'white'
        ctx.fillRect(0, 0, size, size)
        ctx.drawImage(img, 0, 0)
        const pngUrl = canvas.toDataURL('image/png')
        const link = document.createElement('a')
        link.download = 'registration-qr-code.png'
        link.href = pngUrl
        link.click()
      }
    }
    img.src = 'data:image/svg+xml;base64,' + btoa(svgData)
  }

  return (
    <div className={cn('bg-mist/60 rounded-xl p-4 text-center', className)}>
      <p className="text-sm font-medium text-ink/70 mb-3">{title}</p>

      {/* QR Code */}
      <div className="inline-block p-3 bg-white rounded-xl shadow-sm">
        <QRCodeSVG
          value={url}
          size={size}
          level="M"
          includeMargin={false}
          className="qr-code-svg"
        />
      </div>

      {/* URL Display */}
      {showUrl && (
        <div className="mt-3">
          <p className="text-xs text-ink/50 break-all mb-2">{url}</p>

          {/* Action Buttons */}
          <div className="flex justify-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors',
                copied
                  ? 'bg-primary-50 text-primary-600'
                  : 'bg-white text-ink/70 hover:bg-mist border border-mist'
              )}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Link
                </>
              )}
            </button>

            {typeof navigator.share === 'function' && (
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-white text-ink/70 hover:bg-mist border border-mist transition-colors"
              >
                <Share2 className="h-3.5 w-3.5" />
                Share
              </button>
            )}

            <button
              type="button"
              onClick={handleDownloadQR}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-white text-ink/70 hover:bg-mist border border-mist transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              Save QR
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
