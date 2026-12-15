'use client';

import React, { useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader, IScannerControls } from '@zxing/browser';
import { DecodeHintType, BarcodeFormat } from '@zxing/library';
import { X, Loader2, ScanBarcode, AlertCircle } from 'lucide-react';
import { errorName } from '@/lib/errors';

interface FocusConstraint extends MediaTrackConstraintSet {
  focusMode?: string;
}
interface FocusCapabilities extends MediaTrackCapabilities {
  focusMode?: string[];
}

interface BarcodeScannerProps {
  isOpen: boolean;
  onClose: () => void;
  onDetected: (isbn: string) => void;
}

// Book barcodes are EAN-13 starting 978/979 (Bookland). We also allow
// UPC-A as a fallback for some older US printings.
const BOOK_FORMATS = [BarcodeFormat.EAN_13, BarcodeFormat.UPC_A];

function looksLikeIsbn(code: string): boolean {
  const digits = code.replace(/[^0-9]/g, '');
  if (digits.length === 13) return digits.startsWith('978') || digits.startsWith('979');
  if (digits.length === 12) return true; // UPC-A fallback
  return false;
}

function ScannerSession({ onClose, onDetected }: BarcodeScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const handledRef = useRef(false); // guards against double-fire
  const onDetectedRef = useRef(onDetected);
  useEffect(() => {
    onDetectedRef.current = onDetected;
  }, [onDetected]);
  const [status, setStatus] = useState<'starting' | 'scanning' | 'error'>('starting');
  const [errorMsg, setErrorMsg] = useState('');

  // Always stop the camera. iOS keeps the stream (and the little green
  // light) on unless every track is explicitly stopped.
  const stopCamera = () => {
    try {
      controlsRef.current?.stop();
    } catch {
      /* noop */
    }
    controlsRef.current = null;
    const stream = videoRef.current?.srcObject as MediaStream | null;
    stream?.getTracks().forEach(t => t.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
  };

  useEffect(() => {
    handledRef.current = false;

    const hints = new Map();
    hints.set(DecodeHintType.POSSIBLE_FORMATS, BOOK_FORMATS);
    // TRY_HARDER spends more CPU per frame but is far more reliable on the
    // dense, often slightly blurry barcodes printed on book covers.
    hints.set(DecodeHintType.TRY_HARDER, true);
    const reader = new BrowserMultiFormatReader(hints);

    let cancelled = false;

    (async () => {
      try {
        const controls = await reader.decodeFromConstraints(
          {
            // A book's EAN-13 bars are thin and close together. The browser's
            // default stream is often only 640x480 and fixed-focus, which can't
            // resolve them — so ask for a high-res, continuously-focused feed.
            video: {
              facingMode: 'environment', // prefer the back camera
              width: { ideal: 1920 },
              height: { ideal: 1080 },
              // Non-standard but honored on many Android devices; ignored elsewhere.
              advanced: [{ focusMode: 'continuous' } as FocusConstraint],
            },
          },
          videoRef.current!,
          (result) => {
            if (handledRef.current || !result) return;
            const text = result.getText();
            if (!looksLikeIsbn(text)) return; // ignore non-book barcodes
            handledRef.current = true;
            const digits = text.replace(/[^0-9]/g, '');
            stopCamera();
            onDetectedRef.current(digits);
          }
        );
        if (cancelled) {
          controls.stop();
          return;
        }
        controlsRef.current = controls;

        // Best-effort: explicitly request continuous autofocus on the live
        // track for devices that expose it (mostly Android Chrome).
        try {
          const track = (videoRef.current?.srcObject as MediaStream | null)
            ?.getVideoTracks?.()[0];
          const caps = track?.getCapabilities?.() as FocusCapabilities | undefined;
          if (track && caps?.focusMode?.includes?.('continuous')) {
            await track.applyConstraints({
              advanced: [{ focusMode: 'continuous' } as FocusConstraint],
            });
          }
        } catch {
          /* focus tuning is best-effort */
        }

        setStatus('scanning');
      } catch (err: unknown) {
        console.error('Scanner error:', err);
        const name = errorName(err);
        if (name === 'NotAllowedError') {
          setErrorMsg('Camera permission was denied. Enable it in your browser settings and try again.');
        } else if (name === 'NotFoundError') {
          setErrorMsg('No camera was found on this device.');
        } else if (location.protocol !== 'https:' && location.hostname !== 'localhost') {
          setErrorMsg('The camera only works over HTTPS. Open the deployed (https) site rather than a local IP.');
        } else {
          setErrorMsg('Could not start the camera. Please try again.');
        }
        setStatus('error');
      }
    })();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, []);

  // Session stays mounted only while the sheet is open.

  const handleClose = () => {
    stopCamera();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[120] bg-black flex flex-col">
      {/* Top bar */}
      <div className="flex items-center justify-between px-6 py-5 text-on-solid">
        <div className="flex items-center gap-2 font-bold">
          <ScanBarcode size={20} />
          <span>Scan a book</span>
        </div>
        <button
          onClick={handleClose}
          className="p-2 bg-surface/10 rounded-full hover:bg-on-solid/15 active:scale-90 transition"
          aria-label="Close scanner"
        >
          <X size={20} />
        </button>
      </div>

      {/* Camera */}
      <div className="relative flex-1 overflow-hidden">
        <video
          ref={videoRef}
          className="absolute inset-0 w-full h-full object-cover"
          muted
          playsInline
        />

        {/* Aiming frame */}
        {status === 'scanning' && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-[78%] max-w-sm aspect-[3/2] rounded-3xl border-2 border-surface/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]" />
          </div>
        )}

        {status === 'starting' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-on-solid gap-3">
            <Loader2 className="animate-spin" size={28} />
            <p className="text-sm font-medium text-on-solid/80">Starting camera…</p>
          </div>
        )}

        {status === 'error' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-8 gap-4">
            <div className="w-14 h-14 bg-surface/10 rounded-full flex items-center justify-center text-star">
              <AlertCircle size={28} />
            </div>
            <p className="text-on-solid/90 text-sm font-medium leading-relaxed max-w-xs">{errorMsg}</p>
            <button
              onClick={handleClose}
              className="mt-2 px-6 py-3 bg-surface text-ink font-bold rounded-2xl active:scale-95 transition"
            >
              Close
            </button>
          </div>
        )}
      </div>

      {/* Hint */}
      {status === 'scanning' && (
        <div className="px-6 py-6 text-center">
          <p className="text-on-solid/70 text-sm font-medium">
            Point at the barcode on the back of the book.
          </p>
        </div>
      )}
    </div>
  );
}

export default function BarcodeScanner(props: BarcodeScannerProps) {
  if (!props.isOpen) return null;
  return <ScannerSession {...props} />;
}
