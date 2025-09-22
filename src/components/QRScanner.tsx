'use client'

import { useEffect, useRef, useState } from 'react'
import { Html5QrcodeScanner, Html5QrcodeScannerConfig } from 'html5-qrcode'

interface QRScannerProps {
  onScanSuccess: (decodedText: string) => void
  onScanError?: (error: string) => void
  isActive: boolean
}

export default function QRScanner({ onScanSuccess, onScanError, isActive }: QRScannerProps) {
  const scannerRef = useRef<Html5QrcodeScanner | null>(null)
  const elementRef = useRef<HTMLDivElement>(null)
  const [isScanning, setIsScanning] = useState(false)

  useEffect(() => {
    if (isActive && !isScanning && elementRef.current) {
      startScanner()
    } else if (!isActive && isScanning) {
      stopScanner()
    }

    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(console.error)
      }
    }
  }, [isActive])

  const startScanner = async () => {
    if (!elementRef.current || isScanning) return

    try {
      const config: Html5QrcodeScannerConfig = {
        fps: 10,
        qrbox: { width: 250, height: 250 },
        aspectRatio: 1,
        showTorchButtonIfSupported: true,
        showZoomSliderIfSupported: true,
        defaultZoomValueIfSupported: 1,
        supportedScanTypes: [Html5QrcodeScannerConfig.SCAN_TYPE_QR_CODE]
      }

      scannerRef.current = new Html5QrcodeScanner('qr-scanner', config, false)
      
      scannerRef.current.render(
        (decodedText) => {
          console.log('QR Code escaneado:', decodedText)
          onScanSuccess(decodedText)
        },
        (error) => {
          // Ignorar erros de scanner contínuo
          if (!error.includes('NotFoundException')) {
            console.error('Erro no scanner:', error)
            onScanError?.(error)
          }
        }
      )

      setIsScanning(true)
    } catch (error) {
      console.error('Erro ao iniciar scanner:', error)
      onScanError?.('Erro ao iniciar câmera. Verifique as permissões.')
    }
  }

  const stopScanner = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.clear()
        scannerRef.current = null
        setIsScanning(false)
      } catch (error) {
        console.error('Erro ao parar scanner:', error)
      }
    }
  }

  return (
    <div className="w-full">
      <div 
        id="qr-scanner" 
        ref={elementRef}
        className="scanner-overlay"
        style={{ 
          display: isActive ? 'block' : 'none',
          width: '100%',
          height: '300px'
        }}
      />
      
      {/* Overlay com cantos do scanner */}
      {isActive && (
        <div className="absolute inset-0 pointer-events-none">
          <div className="scanner-corner top-left"></div>
          <div className="scanner-corner top-right"></div>
          <div className="scanner-corner bottom-left"></div>
          <div className="scanner-corner bottom-right"></div>
        </div>
      )}
      
      {!isActive && (
        <div className="scanner-overlay flex items-center justify-center bg-gray-100">
          <div className="text-center text-gray-500">
            <div className="w-16 h-16 mx-auto mb-4 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center">
              📷
            </div>
            <p>Scanner desativado</p>
          </div>
        </div>
      )}
    </div>
  )
}
