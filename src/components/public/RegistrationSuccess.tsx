import { QRCodeSVG } from 'qrcode.react'
import { CheckCircle, Calendar, Copy, Check, Download } from 'lucide-react'
import { useState } from 'react'
import { SuccessMessage } from '@/types/registration-form'
import { cn } from '@/utils/cn'

interface RegistrationSuccessProps {
  firstName: string
  lastName: string
  checkInCode: string
  status: string
  eventTitle: string
  eventDate: string
  successConfig?: SuccessMessage
}

export default function RegistrationSuccess({
  firstName,
  lastName,
  checkInCode,
  status,
  eventTitle,
  eventDate,
  successConfig,
}: RegistrationSuccessProps) {
  const [copiedCode, setCopiedCode] = useState(false)

  const title = successConfig?.title || 'Registration Successful!'
  const message = successConfig?.message || `Thank you for registering, ${firstName}!`
  const showQR = successConfig?.showCheckInQR !== false

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(checkInCode)
      setCopiedCode(true)
      setTimeout(() => setCopiedCode(false), 2000)
    } catch (error) {
    }
  }

  const handleDownloadQR = () => {
    const canvas = document.createElement('canvas')
    const svg = document.querySelector('.checkin-qr-svg')
    if (!svg) return

    const svgData = new XMLSerializer().serializeToString(svg)
    const img = new Image()
    img.onload = () => {
      canvas.width = 200
      canvas.height = 200
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.fillStyle = 'white'
        ctx.fillRect(0, 0, 200, 200)
        ctx.drawImage(img, 0, 0, 200, 200)
        const pngUrl = canvas.toDataURL('image/png')
        const link = document.createElement('a')
        link.download = `checkin-${checkInCode}.png`
        link.href = pngUrl
        link.click()
      }
    }
    img.src = 'data:image/svg+xml;base64,' + btoa(svgData)
  }

  const getStatusMessage = () => {
    switch (status) {
      case 'waitlisted':
        return {
          color: 'text-sun',
          bg: 'bg-sun/10',
          message: "You've been added to the waitlist. We'll notify you if a spot becomes available.",
        }
      case 'pending':
        return {
          color: 'text-primary-500',
          bg: 'bg-primary-50',
          message: "Your registration is pending approval. You'll be notified once it's confirmed.",
        }
      case 'confirmed':
        return {
          color: 'text-primary-600',
          bg: 'bg-primary-50',
          message: "Your registration is confirmed! We look forward to seeing you.",
        }
      default:
        return {
          color: 'text-ink/60',
          bg: 'bg-mist/60',
          message: `Status: ${status}`,
        }
    }
  }

  const statusInfo = getStatusMessage()

  return (
    <div className="max-w-lg mx-auto">
      <div className="bg-white rounded-2xl shadow-sm border border-mist overflow-hidden">
        {/* Success Header */}
        <div className="bg-primary-500 p-8 text-center">
          <img src="/brand/logo-white.svg" alt="Church Logo" className="h-7 mx-auto mb-4" />
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-white/20 mb-4">
            <CheckCircle className="h-12 w-12 text-white" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">{title}</h2>
          <p className="text-white/90">{message}</p>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Event Info */}
          <div className="flex items-center gap-3 p-4 bg-mist/60 rounded-xl">
            <Calendar className="h-5 w-5 text-primary-400" />
            <div>
              <p className="font-medium text-ink">{eventTitle}</p>
              <p className="text-sm text-ink/50">{eventDate}</p>
            </div>
          </div>

          {/* Check-in Code */}
          <div className="text-center">
            <p className="text-sm text-ink/50 mb-2">Your Check-in Code</p>
            <div className="inline-flex items-center gap-2 bg-mist/60 rounded-xl px-4 py-3">
              <span className="text-2xl font-mono font-bold text-primary-600 tracking-wider">
                {checkInCode}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className={cn(
                  'p-1.5 rounded-lg transition-colors',
                  copiedCode
                    ? 'bg-primary-50 text-primary-500'
                    : 'hover:bg-mist text-ink/40'
                )}
              >
                {copiedCode ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>
            </div>
            <p className="text-xs text-ink/40 mt-2">
              Save this code. You'll need it to check in at the event.
            </p>
          </div>

          {/* QR Code for Check-in */}
          {showQR && (
            <div className="text-center">
              <p className="text-sm text-ink/50 mb-3">Or scan this QR code at check-in</p>
              <div className="inline-block p-4 bg-white rounded-xl border border-mist shadow-sm">
                <QRCodeSVG
                  value={checkInCode}
                  size={150}
                  level="M"
                  className="checkin-qr-svg"
                />
              </div>
              <button
                type="button"
                onClick={handleDownloadQR}
                className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-mist/60 text-ink/70 hover:bg-mist transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                Save QR Code
              </button>
            </div>
          )}

          {/* Status Message */}
          <div className={cn('p-4 rounded-xl', statusInfo.bg)}>
            <p className={cn('text-sm text-center', statusInfo.color)}>
              {statusInfo.message}
            </p>
          </div>

          {/* Registrant Info */}
          <div className="text-center text-sm text-ink/50 pt-4 border-t border-mist">
            <p>
              Registered as: <span className="font-medium text-ink/70">{firstName} {lastName}</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
