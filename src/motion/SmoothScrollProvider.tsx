import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import Lenis, { type ScrollToOptions } from "lenis";
import { ensureGsapRegistered, gsap, ScrollTrigger } from "./gsapRegistry";
import { usePrefersReducedMotion } from "./tokens";

const SmoothScrollContext = createContext<Lenis | null>(null);

let activeLenisInstance: Lenis | null = null;
let scrollLockCount = 0;

/**
 * Reference-counted pause/resume helpers used by modal/drawer scroll locks
 * so overlapping overlays never unlock prematurely or leave Lenis running
 * behind a locked body.
 */
export function acquireLenisPause(): void {
  scrollLockCount += 1;
  if (scrollLockCount === 1 && activeLenisInstance) {
    activeLenisInstance.stop();
  }
}

export function releaseLenisPause(): void {
  scrollLockCount = Math.max(0, scrollLockCount - 1);
  if (scrollLockCount === 0 && activeLenisInstance) {
    activeLenisInstance.start();
    activeLenisInstance.resize();
  }
}

export function getActiveLenis(): Lenis | null {
  return activeLenisInstance;
}

export function scrollWindowToTop(
  lenis: Lenis | null,
  prefersReducedMotion: boolean,
  immediate = false
): void {
  if (typeof window === "undefined") return;
  const shouldJump = prefersReducedMotion || immediate;

  if (lenis && !prefersReducedMotion) {
    lenis.scrollTo(0, { immediate: shouldJump, force: true });
    return;
  }

  window.scrollTo({
    top: 0,
    behavior: "auto",
  });
}

export function scrollWindowToElement(
  lenis: Lenis | null,
  target: HTMLElement | string,
  prefersReducedMotion: boolean,
  options?: { offset?: number; immediate?: boolean }
): void {
  if (typeof window === "undefined") return;
  const offset = options?.offset ?? -96;
  const shouldJump = prefersReducedMotion || Boolean(options?.immediate);

  if (lenis && !prefersReducedMotion) {
    const scrollOptions: ScrollToOptions = {
      offset,
      immediate: shouldJump,
    };
    lenis.scrollTo(target, scrollOptions);
    return;
  }

  const el =
    typeof target === "string"
      ? document.getElementById(target.replace(/^#/, "")) ||
        (document.querySelector(target) as HTMLElement | null)
      : target;

  if (el) {
    el.scrollIntoView({
      behavior: "auto",
      block: "start",
    });
  }
}

export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [lenis, setLenis] = useState<Lenis | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || prefersReducedMotion) {
      activeLenisInstance = null;
      setLenis(null);
      return;
    }

    ensureGsapRegistered();

    const instance = new Lenis({
      lerp: 0.16,
      smoothWheel: true,
      syncTouch: false,
      wheelMultiplier: 1.08,
      touchMultiplier: 1,
      anchors: {
        offset: -96,
      },
      autoRaf: false,
      stopInertiaOnNavigate: true,
    });

    activeLenisInstance = instance;
    if (scrollLockCount > 0) {
      instance.stop();
    }

    const handleScroll = () => {
      ScrollTrigger.update();
    };

    const handleGsapTick = (time: number) => {
      instance.raf(time * 1000);
    };

    instance.on("scroll", handleScroll);

    gsap.ticker.add(handleGsapTick);

    // Disable excessive GSAP ticker lag smoothing
    // so Lenis and ScrollTrigger remain synchronized.
    gsap.ticker.lagSmoothing(0);

    setLenis(instance);

    return () => {
      instance.off("scroll", handleScroll);
      gsap.ticker.remove(handleGsapTick);
      gsap.ticker.lagSmoothing(500, 33);
      instance.destroy();
      if (activeLenisInstance === instance) {
        activeLenisInstance = null;
      }
      setLenis(null);
    };
  }, [prefersReducedMotion]);

  return (
    <SmoothScrollContext.Provider value={lenis}>
      {children}
    </SmoothScrollContext.Provider>
  );
}

export function useSmoothScroll(): Lenis | null {
  return useContext(SmoothScrollContext);
}
