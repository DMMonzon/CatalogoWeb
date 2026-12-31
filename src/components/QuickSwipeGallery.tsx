import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { VisualPreset } from '../types';
import { ProductVisual } from './ProductVisual';

interface QuickSwipeGalleryProps {
  imageUrl?: string;
  images?: string[];
  visualPreset?: VisualPreset;
  alt: string;
  brandColor: string;
  className?: string;
  muted?: boolean;
  showDesktopArrows?: boolean;
}

/**
 * Horizontal snap-scroll multi-image gallery for editorial product cards and detail sheets.
 * Supports touch finger swipe without accidentally triggering parent card navigation,
 * plus subtle prev/next arrows on pointer devices and translucent bottom dots.
 */
export function QuickSwipeGallery({
  imageUrl,
  images,
  visualPreset,
  alt,
  brandColor,
  className = '',
  muted = false,
  showDesktopArrows = true,
}: QuickSwipeGalleryProps) {
  const slides = useMemo(() => {
    const raw = [
      ...(images ?? []),
      ...(imageUrl ? [imageUrl] : []),
    ].filter((u) => Boolean(u && u.trim().length > 0));
    return Array.from(new Set(raw));
  }, [imageUrl, images]);

  const scrollerRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const draggedRecentlyRef = useRef(false);

  useEffect(() => {
    setActiveIndex(0);
    if (scrollerRef.current) {
      scrollerRef.current.scrollLeft = 0;
    }
  }, [slides.length, imageUrl]);

  if (slides.length <= 1) {
    return (
      <ProductVisual
        imageUrl={slides[0]}
        visualPreset={visualPreset}
        alt={alt}
        brandColor={brandColor}
        muted={muted}
        className={className}
      />
    );
  }

  const handleScroll = () => {
    const el = scrollerRef.current;
    if (!el || el.clientWidth === 0) return;
    const nextIdx = Math.round(el.scrollLeft / el.clientWidth);
    if (nextIdx !== activeIndex) {
      setActiveIndex(Math.max(0, Math.min(slides.length - 1, nextIdx)));
    }
  };

  const scrollToIndex = (index: number) => {
    const el = scrollerRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(slides.length - 1, index));
    el.scrollTo({
      left: clamped * el.clientWidth,
      behavior: 'smooth',
    });
    setActiveIndex(clamped);
  };

  return (
    <div
      className={`relative group/swipe overflow-hidden select-none ${className}`}
      onPointerDown={(e) => {
        pointerStartRef.current = { x: e.clientX, y: e.clientY };
        draggedRecentlyRef.current = false;
      }}
      onPointerMove={(e) => {
        if (!pointerStartRef.current) return;
        const dx = Math.abs(e.clientX - pointerStartRef.current.x);
        if (dx > 8) {
          draggedRecentlyRef.current = true;
        }
      }}
      onClick={(e) => {
        if (draggedRecentlyRef.current) {
          e.stopPropagation();
          e.preventDefault();
          draggedRecentlyRef.current = false;
        }
      }}
    >
      <div
        ref={scrollerRef}
        onScroll={handleScroll}
        className="w-full h-full flex overflow-x-auto snap-x-mandatory no-scrollbar"
      >
        {slides.map((src, idx) => (
          <div key={`${src}-${idx}`} className="w-full h-full shrink-0 snap-start-always">
            <ProductVisual
              imageUrl={src}
              visualPreset={visualPreset}
              alt={`${alt} — vista ${idx + 1}`}
              brandColor={brandColor}
              muted={muted}
              className="w-full h-full"
            />
          </div>
        ))}
      </div>

      {/* Subtle desktop/tap prev-next controls */}
      {showDesktopArrows && (
        <>
          {activeIndex > 0 && (
            <button
              type="button"
              aria-label="Foto anterior"
              onClick={(e) => {
                e.stopPropagation();
                scrollToIndex(activeIndex - 1);
              }}
              className="hidden sm:flex opacity-0 group-hover/swipe:opacity-100 transition-opacity absolute left-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/45 text-white items-center justify-center backdrop-blur-xs hover:bg-black/65 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
          {activeIndex < slides.length - 1 && (
            <button
              type="button"
              aria-label="Siguiente foto"
              onClick={(e) => {
                e.stopPropagation();
                scrollToIndex(activeIndex + 1);
              }}
              className="hidden sm:flex opacity-0 group-hover/swipe:opacity-100 transition-opacity absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/45 text-white items-center justify-center backdrop-blur-xs hover:bg-black/65 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </>
      )}

      {/* High-contrast pagination dots */}
      <div
        className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1 px-2 py-1 rounded-full bg-black/35 backdrop-blur-xs"
        onClick={(e) => e.stopPropagation()}
      >
        {slides.map((_, idx) => {
          const isActive = idx === activeIndex;
          return (
            <button
              key={idx}
              type="button"
              aria-label={`Ver imagen ${idx + 1}`}
              onClick={(e) => {
                e.stopPropagation();
                scrollToIndex(idx);
              }}
              className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                isActive ? 'w-3.5 bg-white' : 'w-1.5 bg-white/55 hover:bg-white/80'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}
