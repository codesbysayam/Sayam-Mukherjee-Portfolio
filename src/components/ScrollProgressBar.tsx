import { useEffect, useRef } from "react";
import { useSmoothScroll } from "../motion/SmoothScrollProvider";

export default function ScrollProgressBar() {
  const barRef = useRef<HTMLDivElement>(null);
  const lenis = useSmoothScroll();

  useEffect(() => {
    const applyScale = (progress: number) => {
      if (!barRef.current) return;
      const clamped = Math.min(1, Math.max(0, progress));
      barRef.current.style.transform = `scaleX(${clamped})`;
    };

    if (lenis) {
      applyScale(lenis.progress || 0);
      const handleLenisScroll = ({ progress }: { progress: number }) => {
        applyScale(progress);
      };
      lenis.on("scroll", handleLenisScroll);
      return () => {
        lenis.off("scroll", handleLenisScroll);
      };
    }

    let rafId = 0;
    let cachedMaxScroll = Math.max(
      0,
      document.documentElement.scrollHeight - window.innerHeight
    );

    const measureMaxScroll = () => {
      cachedMaxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      applyScale(cachedMaxScroll > 0 ? window.scrollY / cachedMaxScroll : 0);
    };

    const handleScroll = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        applyScale(cachedMaxScroll > 0 ? window.scrollY / cachedMaxScroll : 0);
      });
    };

    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(measureMaxScroll)
        : null;
    ro?.observe(document.documentElement);

    measureMaxScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", measureMaxScroll, { passive: true });

    return () => {
      ro?.disconnect();
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", measureMaxScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [lenis]);

  return (
    <div
      ref={barRef}
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[2px] bg-[var(--accent)] z-[100] origin-left pointer-events-none"
      style={{ transform: "scaleX(0)" }}
    />
  );
}
