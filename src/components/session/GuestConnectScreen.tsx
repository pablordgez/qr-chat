import React, { useState, useEffect, useRef } from 'react'
import { Loader2, AlertTriangle, RefreshCw, Smartphone, ArrowLeft } from 'lucide-react'
import { PeerService } from '../../services/peerService.ts'
import type { PeerErrorDetail } from '../../types/chat.ts'
import { useI18n } from '../../i18n/I18nContext.tsx'

interface GuestConnectScreenProps {
  targetPeerId: string
  onConnected: (service: PeerService) => void
  onStartFaceToFace: () => void
  onCancel: () => void
}

export const GuestConnectScreen: React.FC<GuestConnectScreenProps> = ({
  targetPeerId,
  onConnected,
  onStartFaceToFace,
  onCancel,
}) => {
  const { t } = useI18n()
  const [statusText, setStatusText] = useState<string>(t('connectingSecurely'))
  const [errorDetail, setErrorDetail] = useState<PeerErrorDetail | null>(null)
  const peerServiceRef = useRef<PeerService | null>(null)

  const startConnection = async () => {
    setErrorDetail(null)
    setStatusText(t('connectingWithHost'))

    if (peerServiceRef.current) {
      peerServiceRef.current.cleanup()
    }

    const service = new PeerService({
      onStatusChange: (status, error) => {
        if (status === 'connecting') {
          setStatusText(t('establishingChannel'))
        } else if (status === 'connected') {
          onConnected(service)
        } else if (status === 'error' && error) {
          setErrorDetail(error)
        }
      },
    })

    peerServiceRef.current = service

    try {
      await service.connectToHost(targetPeerId)
    } catch (err: any) {
      console.warn('Guest connection error:', err)
    }
  }

  useEffect(() => {
    startConnection()
    return () => {
      if (peerServiceRef.current && peerServiceRef.current.getStatus() !== 'connected') {
        peerServiceRef.current.cleanup()
      }
    }
  }, [targetPeerId])

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="bg-white dark:bg-black text-neutral-950 dark:text-neutral-50 border border-neutral-200 dark:border-neutral-800 rounded-3xl max-w-md w-full p-6 text-center space-y-6 shadow-xl">
        {!errorDetail ? (
          <>
            <div className="w-20 h-20 mx-auto rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center">
              <Loader2 className="w-10 h-10 text-neutral-900 dark:text-neutral-100 animate-spin" />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-xl font-bold">{t('joiningChat')}</h2>
              <p className="text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
                {statusText}
              </p>
            </div>

            <div className="p-3 bg-neutral-50 dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 text-xs text-neutral-500 dark:text-neutral-400">
              {t('anonymousP2PNotice')}
            </div>

            <button
              type="button"
              onClick={onCancel}
              className="text-xs text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white transition font-medium"
            >
              {t('cancelAndReturn')}
            </button>
          </>
        ) : (
          /* Error & Fallback screen */
          <>
            <div className="w-20 h-20 mx-auto rounded-3xl border border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/30 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <AlertTriangle className="w-10 h-10" />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-xl font-bold">{t('connectionFailedTitle')}</h2>
              <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                {errorDetail.message}
              </p>
            </div>

            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={startConnection}
                className="w-full py-3.5 px-4 border border-neutral-300 dark:border-neutral-700 bg-transparent hover:bg-neutral-100 dark:hover:bg-neutral-900 active:scale-[0.98] rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition"
              >
                <RefreshCw className="w-4 h-4" />
                {t('retryConnection')}
              </button>

              <button
                type="button"
                onClick={onStartFaceToFace}
                className="w-full py-3.5 px-4 bg-black text-white hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200 active:scale-[0.98] rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition"
              >
                <Smartphone className="w-5 h-5" />
                {t('usePassPhoneInstead')}
              </button>

              <button
                type="button"
                onClick={onCancel}
                className="w-full py-2 text-xs text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white font-medium flex items-center justify-center gap-1 transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {t('cancelAndReturn')}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
