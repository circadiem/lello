import React from 'react';

interface CoverImageProps {
  src: string;
  alt: string;
  className?: string;
}

/**
 * Covers, avatars, and memory photos are local public files or URLs on hosts
 * we do not control (Google Books thumbnails, Supabase storage). next/image
 * would need a wildcard remotePatterns entry, which turns the optimizer into
 * an open proxy. The browser fetches these URLs directly instead.
 */
export default function CoverImage({ src, alt, className }: CoverImageProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- arbitrary cover hosts; see the file comment
    <img src={src} alt={alt} className={className} />
  );
}
