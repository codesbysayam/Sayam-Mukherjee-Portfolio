import { useEffect, useRef, useState } from "react";
import { useInView } from "motion/react";
import { usePrefersReducedMotion } from "../../motion/tokens";

export interface FormatRollingValueOptions {
  decimals?: number;
  prefix?: string;
  suffix?: string;
  locale?: string;
  useGrouping?: boolean;
  formatter?: (value: number) => string;
}

export function formatRollingValue(
  rawValue: number,
  options: FormatRollingValueOptions = {}
): string {
  const {
    decimals = 0,
    prefix = "",
    suffix = "",
    locale,
    useGrouping = true,
    formatter,
  } = options;

  const safeValue = Number.isFinite(rawValue) ? rawValue : 0;
  const factor = Math.pow(10, Math.max(0, decimals));
  const rounded = Math.round(safeValue * factor) / factor;
  const normalized = Object.is(rounded, -0) ? 0 : rounded;

  if (formatter) {
    return `${prefix}${formatter(normalized)}${suffix}`;
  }

  const formattedNumber = new Intl.NumberFormat(locale, {
    minimumFractionDigits: Math.max(0, decimals),
    maximumFractionDigits: Math.max(0, decimals),
    useGrouping,
  }).format(normalized);

  return `${prefix}${formattedNumber}${suffix}`;
}

export interface RollingNumberProps extends FormatRollingValueOptions {
  value: number;
  durationMs?: number;
  delayMs?: number;
  immediate?: boolean;
  className?: string;
}

function easeOutCubic(progress: number): number {
  if (progress <= 0) return 0;
  if (progress >= 1) return 1;
  return 1 - Math.pow(1 - progress, 3);
}

function resolveAutoDuration(target: number, isUpdate: boolean): number {
  if (isUpdate) return 420;
  const magnitude = Math.abs(target);
  if (magnitude < 25) return 560;
  if (magnitude < 500) return 720;
  return 880;
}

export function RollingNumber({
  value,
  decimals = 0,
  durationMs,
  delayMs = 0,
  prefix = "",
  suffix = "",
  locale,
  useGrouping = true,
  immediate = false,
  formatter,
  className = "",
}: RollingNumberProps) {
  const safeTarget = Number.isFinite(value) ? value : 0;
  const reduced = usePrefersReducedMotion();
  const isServer = typeof window === "undefined";
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: "some" });

  const initialDisplay = isServer || reduced ? safeTarget : 0;
  const [displayValue, setDisplayValue] = useState<number>(initialDisplay);
  const currentValueRef = useRef<number>(initialDisplay);
  const hasStartedRef = useRef<boolean>(false);

  const shouldAnimate = !isServer && !reduced && (immediate || inView);

  useEffect(() => {
    if (reduced) {
      currentValueRef.current = safeTarget;
      hasStartedRef.current = true;
      setDisplayValue(safeTarget);
      return;
    }

    if (!shouldAnimate) {
      return;
    }

    const from = currentValueRef.current;
    const to = safeTarget;

    if (Math.abs(to - from) < 1e-6) {
      currentValueRef.current = to;
      hasStartedRef.current = true;
      setDisplayValue(to);
      return;
    }

    const isUpdate = hasStartedRef.current;
    const resolvedDuration = Math.max(
      120,
      durationMs ?? resolveAutoDuration(to, isUpdate)
    );
    const resolvedDelay = !isUpdate && delayMs > 0 ? delayMs : 0;
    const factor = Math.pow(10, Math.max(0, decimals));

    let rafId: number | null = null;
    let timeoutId: number | null = null;
    let cancelled = false;

    const startAnimation = () => {
      if (cancelled) return;
      hasStartedRef.current = true;
      const startTime = performance.now();

      const step = (now: number) => {
        if (cancelled) return;
        const elapsed = Math.max(0, now - startTime);
        const progress = Math.min(1, elapsed / resolvedDuration);
        const eased = easeOutCubic(progress);
        const raw = from + (to - from) * eased;
        const next =
          progress >= 1 ? to : Math.round(raw * factor) / factor;

        if (next !== currentValueRef.current) {
          currentValueRef.current = next;
          setDisplayValue(next);
        }

        if (progress < 1) {
          rafId = window.requestAnimationFrame(step);
        } else {
          currentValueRef.current = to;
          setDisplayValue(to);
        }
      };

      rafId = window.requestAnimationFrame(step);
    };

    if (resolvedDelay > 0) {
      timeoutId = window.setTimeout(startAnimation, resolvedDelay);
    } else {
      startAnimation();
    }

    return () => {
      cancelled = true;
      if (timeoutId !== null) window.clearTimeout(timeoutId);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [shouldAnimate, safeTarget, decimals, durationMs, delayMs, reduced]);

  const renderedValue = isServer || reduced ? safeTarget : displayValue;
  const formatted = formatRollingValue(renderedValue, {
    decimals,
    prefix,
    suffix,
    locale,
    useGrouping,
    formatter,
  });

  return (
    <span
      ref={ref}
      className={className ? `tabular-nums ${className}` : "tabular-nums"}
    >
      {formatted}
    </span>
  );
}

export default RollingNumber;
