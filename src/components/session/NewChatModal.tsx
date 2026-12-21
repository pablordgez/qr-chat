import React, { useState, useEffect, useRef } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import {
  X,
  Share2,
  Copy,
  Check,
  Smartphone,
  RefreshCw,
  AlertTriangle,
  Loader2,
} from 'lucide-react'
import { PeerService } from '../../services/peerService.ts'
import type { PeerErrorDetail } from '../../types/chat.ts'
import { useI18n } from '../../i18n/I18nContext.tsx'
import { copyToClipboard } from '../../utils/clipboard.ts'

interface NewChatModalProps {
  onClose: () => void
  onPeerConnected: (service: PeerService, isHost: boolean) => void
  onStartFaceToFace: () => void
}

export const NewChatModal: React.FC<NewChatModalProps> = ({
  onClose,
  onPeerConnected,
  onStartFaceToFace,
}) => {
  const { t } = useI18n()
  const [peerId, setPeerId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [errorDetail, setErrorDetail] = useState<PeerErrorDetail | null>(null)
  const [copied, setCopied] = useState<boolean>(false)
  const peerServiceRef = useRef<PeerService | null>(null)

  const initHostConnection = async () => {
    setIsLoading(true)
    setErrorDetail(null)

    if (peerServiceRef.current) {
      peerServiceRef.current.cleanup()
    }

    const service = new PeerService({
      onStatusChange: (status, error) => {
        if (status === 'error' && error) {
          setErrorDetail(error)
          setIsLoading(false)
        } else if (status === 'connected') {
          onPeerConnected(service, true)
        }
      },
    })

    peerServiceRef.current = service

    try {
      const id = await service.initHost()
      setPeerId(id)
      setIsLoading(false)
    } catch (err: any) {
      console.warn('Host init failed:', err)
      setIsLoading(false)
    }
  }

  useEffect(() => {
    initHostConnection()
    return () => {
      if (peerServiceRef.current && peerServiceRef.current.getStatus() !== 'connected') {
        peerServiceRef.current.cleanup()
      }
    }
  }, [])

  const getJoinUrl = () => {
    if (!peerId || typeof window === 'undefined') return ''
    const origin = window.location.origin
    const pathname = window.location.pathname
    return `${origin}${pathname}#join=${peerId}`
  }

  const handleCopyLink = async () => {
    const url = getJoinUrl()
    if (!url) return
    const success = await copyToClipboard(url)
    if (success) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleShare = async () => {
    const url = getJoinUrl()
    if (!url) return
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'QR Chat',
          text: t('newChatModalSub'),
          url,
        })
      } catch {
        // Cancelled
      }
    } else {
      handleCopyLink()
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-chat-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/85 backdrop-blur-sm animate-in fade-in"
    >
      <div className="bg-white dark:bg-black text-neutral-950 dark:text-neutral-50 border border-neutral-200 dark:border-neutral-800 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 dark:border-neutral-800">
          <div>
            <h2 id="new-chat-title" className="text-lg font-bold">
              {t('newChatModalTitle')}
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {t('newChatModalSub')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-900 transition"
            aria-label={t('close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* PRIMARY OPTION: QR CODE */}
          <div className="flex flex-col items-center text-center space-y-4">
            {isLoading ? (
              <div className="w-64 h-64 rounded-2xl border border-neutral-200 dark:border-neutral-800 flex flex-col items-center justify-center gap-3 bg-neutral-50 dark:bg-neutral-950">
                <Loader2 className="w-10 h-10 text-neutral-900 dark:text-neutral-100 animate-spin" />
                <p className="text-sm font-semibold">{t('generatingQR')}</p>
                <p className="text-xs text-neutral-500">{t('connectingPeerCloud')}</p>
              </div>
            ) : errorDetail ? (
              /* Connectivity error state */
              <div className="w-full border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 rounded-2xl p-5 text-left space-y-4 animate-in fade-in">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-400 rounded-xl mt-0.5">
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-semibold text-red-900 dark:text-red-200 text-base">
                      {t('connectionProblem')}
                    </h3>
                    <p className="text-xs text-red-700 dark:text-red-300 leading-relaxed">
                      {errorDetail.message}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    onClick={initHostConnection}
                    className="w-full py-3 px-4 border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-900 dark:text-neutral-100 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition active:scale-[0.98]"
                  >
                    <RefreshCw className="w-4 h-4" />
                    {t('retryP2P')}
                  </button>

                  <button
                    type="button"
                    onClick={onStartFaceToFace}
                    className="w-full py-3.5 px-4 bg-black text-white hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition active:scale-[0.98]"
                  >
                    <Smartphone className="w-5 h-5" />
                    {t('usePassPhoneInstead')}
                  </button>
                </div>
              </div>
            ) : (
              /* QR Code Card Display */
              <>
                <div className="p-4 bg-white rounded-2xl border-2 border-neutral-900 dark:border-white flex items-center justify-center shadow-md">
                  <QRCodeSVG
                    value={getJoinUrl()}
                    size={220}
                    level="H"
                    fgColor="#000000"
                    bgColor="#ffffff"
                    includeMargin={false}
                    aria-label={t('newChatModalTitle')}
                  />
                </div>

                {/* Status indicator */}
                <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900 text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  {t('waitingForScan')}
                </div>

                <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-xs leading-relaxed">
                  {t('qrInstructions')}
                </p>

                <p className="text-[11px] text-neutral-400 dark:text-neutral-500 max-w-xs leading-relaxed">
                  {t('anonymousP2PNotice')}
                </p>

                {/* Quick actions: Copy link & Share */}
                <div className="flex items-center gap-2 w-full pt-1">
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="flex-1 py-2.5 px-3 rounded-xl border border-neutral-300 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-700 bg-transparent text-xs font-semibold flex items-center justify-center gap-1.5 transition active:scale-95"
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-500" />
                        <span className="text-emerald-500">{t('linkCopied')}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 text-neutral-500" />
                        <span>{t('copyLink')}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleShare}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-black text-white hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition active:scale-95 shadow-sm"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>{t('shareLink')}</span>
                  </button>
                </div>
              </>
            )}
          </div>

          {/* CLEARLY SECONDARY OPTION: PASARSE EL MÓVIL */}
          <div className="pt-2 border-t border-neutral-200 dark:border-neutral-800">
            <div className="text-center mb-3">
              <span className="text-[11px] font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">
                {t('altOption')}
              </span>
            </div>

            <button
              type="button"
              onClick={onStartFaceToFace}
              className="w-full text-left p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 transition group flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900 group-hover:scale-105 transition">
                  <Smartphone className="w-5 h-5 text-neutral-600 dark:text-neutral-300" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
                    {t('passPhoneTitle')}
                  </h4>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    {t('passPhoneSub')}
                  </p>
                </div>
              </div>
              <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100 group-hover:translate-x-0.5 transition">
                {t('openAction')}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
