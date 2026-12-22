import type { ReactNode, CSSProperties } from "react";
import { motion } from "motion/react";
import {
  MOTION_DISTANCE,
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_VIEWPORT,
  usePrefersReducedMotion,
} from "./tokens";

interface EntranceMotionProps {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  delay?: number;
  y?: number;
  x?: number;
  scale?: number;
  immediate?: boolean;
}

export function EntranceMotion({
  children,
  className = "",
  style,
  delay = 0,
  y = MOTION_DISTANCE.md,
  x = 0,
  scale = 1,
  immediate = false,
}: EntranceMotionProps) {
  const reduced = usePrefersReducedMotion();
  if (reduced) {
    return (
      <div className={className} style={style}>
        {children}
      </div>
    );
  }

  const target = { opacity: 1, x: 0, y: 0, scale: 1 };
  const initial = { opacity: 0, x, y, scale };

  return (
    <motion.div
      initial={initial}
      animate={immediate ? target : undefined}
      whileInView={immediate ? undefined : target}
      viewport={immediate ? undefined : MOTION_VIEWPORT}
      transition={{
        duration: MOTION_DURATION.reveal,
        delay,
        ease: MOTION_EASE.out,
      }}
      className={className}
      style={style}
    >
      {children}
    </motion.div>
  );
}

interface AmbientMotionProps {
  children: ReactNode;
  className?: string;
  driftY?: number;
  duration?: number;
}

export function AmbientMotion({
  children,
  className = "",
  driftY = 6,
  duration = 5,
}: AmbientMotionProps) {
  const reduced = usePrefersReducedMotion();
  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      animate={{ y: [-driftY, driftY, -driftY] }}
      transition={{
        duration,
        repeat: Infinity,
        ease: "easeInOut",
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface InteractiveMotionProps {
  children: ReactNode;
  className?: string;
  liftY?: number;
  hoverScale?: number;
  tapScale?: number;
}

export function InteractiveMotion({
  children,
  className = "",
  liftY = -3,
  hoverScale = 1.015,
  tapScale = 0.98,
}: InteractiveMotionProps) {
  const reduced = usePrefersReducedMotion();
  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      whileHover={{ y: liftY, scale: hoverScale }}
      whileTap={{ scale: tapScale }}
      transition={{ duration: MOTION_DURATION.ui, ease: MOTION_EASE.out }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface StaggerMotionGridProps {
  children: ReactNode;
  className?: string;
  stagger?: number;
  delayChildren?: number;
  immediate?: boolean;
}

export function StaggerMotionGrid({
  children,
  className = "",
  stagger = 0.06,
  delayChildren = 0.04,
  immediate = false,
}: StaggerMotionGridProps) {
  const reduced = usePrefersReducedMotion();
  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial="hidden"
      animate={immediate ? "visible" : undefined}
      whileInView={immediate ? undefined : "visible"}
      viewport={immediate ? undefined : MOTION_VIEWPORT}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: stagger,
            delayChildren,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface StaggerMotionTileProps {
  children: ReactNode;
  className?: string;
  y?: number;
}

export function StaggerMotionTile({
  children,
  className = "",
  y = MOTION_DISTANCE.sm,
}: StaggerMotionTileProps) {
  const reduced = usePrefersReducedMotion();
  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y },
        visible: {
          opacity: 1,
          y: 0,
          transition: {
            duration: MOTION_DURATION.medium,
            ease: MOTION_EASE.out,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
