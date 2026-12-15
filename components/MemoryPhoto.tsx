'use client';

import React, { useEffect, useState } from 'react';
import CoverImage from '@/components/CoverImage';
import {
  MEMORY_REFRESH_MS,
  demoSignedMemoryUrl,
  directImageSrc,
  memoryObjectPath,
} from '@/lib/memoryPhoto';
import { signMemoryObject } from '@/lib/signMemoryPhoto';

interface MemoryPhotoProps {
  stored: string;
  alt: string;
  className?: string;
}

function useSignedMemoryUrl(path: string | null): string | null {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    if (!path) return;
    let cancelled = false;
    let timer = 0;

    const load = () => {
      void signMemoryObject(path).then((url) => {
        if (cancelled) return;
        setSrc(url);
        // Refresh before the ten-minute signature expires.
        timer = window.setTimeout(load, MEMORY_REFRESH_MS);
      });
    };

    load();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [path]);

  return path ? src : null;
}

export default function MemoryPhoto({ stored, alt, className }: MemoryPhotoProps) {
  const path = memoryObjectPath(stored);
  const demoSrc = path ? demoSignedMemoryUrl(path) : null;
  const direct = directImageSrc(stored);
  const signed = useSignedMemoryUrl(path && !demoSrc ? path : null);
  const src = demoSrc || direct || signed;

  if (!src) {
    return <div className={`bg-sunken ${className ?? ''}`} role="img" aria-label={alt} />;
  }

  return <CoverImage src={src} alt={alt} className={className} />;
}
