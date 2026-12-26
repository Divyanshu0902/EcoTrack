import { useEffect, useRef, useState } from 'react';
import { Camera, Upload, XCircle } from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';

/**
 * Extracts a raw tracking token from either a full `/track#<token>` URL
 * or a plain token string.
 *
 * @param {string} decodedText
 * @returns {string}
 */
function extractTrackingToken(decodedText) {
  const trimmed = String(decodedText || '').trim();
  const hashIdx = trimmed.indexOf('#');
  if (hashIdx !== -1 && hashIdx < trimmed.length - 1) {
    return trimmed.slice(hashIdx + 1).trim();
  }
  return trimmed;
}

/**
 * QR scanner supporting image upload AND live webcam scanning, with proper
 * stream cleanup on stop/unmount and separate DOM targets for file vs camera.
 */
export function QrScanner({ onTokenDetected }) {
  const [cameraActive, setCameraActive] = useState(false);
  const [scanError, setScanError] = useState('');
  const cameraRef = useRef(null);
  const fileInputRef = useRef(null);

  async function stopCamera() {
    const instance = cameraRef.current;
    cameraRef.current = null;
    if (!instance) return;
    try {
      if (instance.isScanning) {
        await instance.stop();
      }
      await instance.clear();
    } catch {
      // Ignore cleanup errors if stream already closed.
    }
  }

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  async function handleStartCamera() {
    setScanError('');
    setCameraActive(true);

    // Wait one animation frame so #qr-camera-reader is mounted in DOM.
    requestAnimationFrame(async () => {
      try {
        const scanner = new Html5Qrcode('qr-camera-reader');
        cameraRef.current = scanner;
        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          async (decodedText) => {
            const token = extractTrackingToken(decodedText);
            await stopCamera();
            setCameraActive(false);
            onTokenDetected(token);
          },
          () => {
            // Per-frame decode misses are normal; ignore quietly.
          }
        );
      } catch (err) {
        await stopCamera();
        setCameraActive(false);
        setScanError(
          err?.message?.includes('Permission') || err?.name === 'NotAllowedError'
            ? 'Camera permission was denied. You can upload a QR image or paste your tracking link instead.'
            : 'Camera could not be started on this device. Try uploading the QR image or pasting your tracking token.'
        );
      }
    });
  }

  async function handleStopCamera() {
    await stopCamera();
    setCameraActive(false);
  }

  async function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setScanError('');

    if (cameraActive) {
      await handleStopCamera();
    }

    try {
      const fileScanner = new Html5Qrcode('qr-file-reader');
      const decodedText = await fileScanner.scanFile(file, false);
      await fileScanner.clear();
      onTokenDetected(extractTrackingToken(decodedText));
    } catch {
      setScanError(
        'Could not detect a valid QR code in that image. Try a sharper image or paste the tracking link directly.'
      );
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  return (
    <div className="space-y-3">
      {/* Dedicated invisible container for file-based QR decoding */}
      <div id="qr-file-reader" className="hidden" aria-hidden="true" />

      <div className="grid grid-cols-2 gap-4">
        <label className="group flex aspect-square cursor-pointer flex-col items-center justify-center border border-[#242424] bg-[#0D0D0D] p-5 text-center transition-colors hover:border-[#D4FF00]">
          <div className="flex h-20 w-20 items-center justify-center rounded-full border border-[#1F1F1F] bg-[#080808] transition-colors group-hover:border-[#D4FF00]/50">
            <Upload
              className="h-10 w-10 text-[#B5B5AE] transition-colors group-hover:text-[#D4FF00]"
              strokeWidth={1.25}
              aria-hidden="true"
            />
          </div>
          <span className="mt-4 block font-mono text-xs font-semibold tracking-wider text-[#F5F5EB] uppercase group-hover:text-[#D4FF00]">
            Upload QR Image
          </span>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={handleFileChange}
          />
        </label>

        {!cameraActive ? (
          <button
            type="button"
            onClick={handleStartCamera}
            className="group flex aspect-square flex-col items-center justify-center border border-[#242424] bg-[#0D0D0D] p-5 text-center transition-colors hover:border-[#D4FF00]"
          >
            <div className="flex h-20 w-20 items-center justify-center rounded-full border border-[#1F1F1F] bg-[#080808] transition-colors group-hover:border-[#D4FF00]/50">
              <Camera
                className="h-10 w-10 text-[#B5B5AE] transition-colors group-hover:text-[#D4FF00]"
                strokeWidth={1.25}
                aria-hidden="true"
              />
            </div>
            <span className="mt-4 block font-mono text-xs font-semibold tracking-wider text-[#F5F5EB] uppercase group-hover:text-[#D4FF00]">
              Scan with Camera
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleStopCamera}
            className="flex aspect-square flex-col items-center justify-center border border-rose-500/70 bg-[#141414] p-5 text-center transition-colors hover:bg-rose-950/30"
          >
            <div className="flex h-20 w-20 items-center justify-center rounded-full border border-rose-500/40 bg-[#080808]">
              <XCircle className="h-10 w-10 text-rose-400" strokeWidth={1.25} aria-hidden="true" />
            </div>
            <span className="mt-4 block font-mono text-xs font-semibold tracking-wider text-rose-400 uppercase">
              Stop Camera
            </span>
          </button>
        )}
      </div>

      {scanError && (
        <div
          role="alert"
          className="border border-rose-500/60 bg-[#1A1A1A] px-3 py-2 font-mono text-xs text-rose-300"
        >
          {scanError}
        </div>
      )}

      {cameraActive && (
        <div className="overflow-hidden border border-[#D4FF00]/60 bg-[#080808] p-2">
          <div id="qr-camera-reader" className="mx-auto max-w-xs" />
        </div>
      )}
    </div>
  );
}
