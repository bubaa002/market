"use client";
import Image, { type ImageProps } from "next/image";
import { useEffect, useRef, useState } from "react";

/** A shoe photo. If it can't load, shows a quiet placeholder instead of a broken picture. */
export default function Photo({ src, className = "", alt, ...rest }: ImageProps) {
  const [broken, setBroken] = useState<unknown>(null);
  const ref = useRef<HTMLImageElement>(null);
  // the image may have failed before React attached onError
  useEffect(() => { const i = ref.current; if (i?.complete && i.naturalWidth === 0) setBroken(src); }, [src]);
  if (broken === src) return <span role="img" aria-label={alt} className="absolute inset-0 grid place-items-center text-5xl opacity-25">👟</span>;
  return <Image {...rest} alt={alt} ref={ref} src={src} className={className} unoptimized={typeof src === "string" && src.startsWith("/local-photos")} onError={() => setBroken(src)} />;
}
