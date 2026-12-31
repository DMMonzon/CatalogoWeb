import { useEffect, useRef, useState } from 'react';
import { formatARS } from '../utils/format';

interface AnimatedPriceProps {
  value: number;
  className?: string;
  durationMs?: number;
  prefix?: string;
}

/**
 * Smooth odometer-like numeric interpolation for ARS prices using requestAnimationFrame.
 * Preserves tabular-nums alignment and respects prefers-reduced-motion.
 */
export function AnimatedPrice({
  value,
  className = '',
  durationMs = 240,
  prefix = '',
}: AnimatedPriceProps) {
  const [displayValue, setDisplayValue] = useState<number>(value);
  const previousRef = useRef<number>(value);

  useEffect(() => {
    const startVal = previousRef.current;
    const targetVal = value;

    if (startVal === targetVal) {
      setDisplayValue(targetVal);
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || durationMs <= 0) {
      previousRef.current = targetVal;
      setDisplayValue(targetVal);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // Cubic ease-out for crisp odometer settle
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(startVal + (targetVal - startVal) * eased);
      setDisplayValue(current);

      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        previousRef.current = targetVal;
        setDisplayValue(targetVal);
      }
    };

    rafId = window.requestAnimationFrame(step);

    return () => {
      window.cancelAnimationFrame(rafId);
      previousRef.current = targetVal;
    };
  }, [value, durationMs]);

  return (
    <span className={`tabular-nums ${className}`}>
      {prefix}
      {formatARS(displayValue)}
    </span>
  );
}
