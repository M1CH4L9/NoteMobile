import { Easing, type WithSpringConfig, type WithTimingConfig } from 'react-native-reanimated';

/**
 * Shared motion vocabulary. Every animation in the app pulls its timing from
 * here so nothing drifts into one-off magic numbers.
 */
export const duration = {
  instant: 120,
  fast: 180,
  base: 240,
  slow: 340,
} as const;

/** Standard ease for anything that enters and settles. */
export const timing = {
  in: { duration: duration.fast, easing: Easing.out(Easing.quad) },
  out: { duration: duration.instant, easing: Easing.in(Easing.quad) },
  base: { duration: duration.base, easing: Easing.bezier(0.22, 1, 0.36, 1) },
} satisfies Record<string, WithTimingConfig>;

export const spring = {
  /** Soft settle — sheets, panels, layout shifts. */
  gentle: { damping: 20, stiffness: 180, mass: 1 },
  /** Quick and tight — press feedback, toggles. */
  snappy: { damping: 22, stiffness: 320, mass: 0.8 },
  /** A little overshoot — checkmarks, badges, celebratory bits. */
  bouncy: { damping: 13, stiffness: 260, mass: 0.9 },
} satisfies Record<string, WithSpringConfig>;

/** Stagger delay for list entrance, capped so long lists never feel slow. */
export function staggerDelay(index: number, step = 34, max = 260) {
  return Math.min(index * step, max);
}
