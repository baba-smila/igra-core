/**
 * Linearly interpolates between two numbers, optionally applying an easing function.
 *
 *  Available Easing Functions:
 *
 * - **linear**: Linear interpolation, no easing.
 * - **easeIn**: Accelerates from zero velocity.
 * - **easeOut**: Decelerates to zero velocity.
 * - **easeInOut**: Accelerates and decelerates smoothly.
 * - **cubicIn**: Cubic acceleration from zero velocity.
 * - **cubicOut**: Cubic deceleration to zero velocity.
 * - **cubicInOut**: Cubic acceleration and deceleration.
 * - **quartIn**: Quartic acceleration from zero velocity.
 * - **quartOut**: Quartic deceleration to zero velocity.
 * - **quartInOut**: Quartic acceleration and deceleration.
 * - **quintIn**: Quintic acceleration from zero velocity.
 * - **quintOut**: Quintic deceleration to zero velocity.
 * - **quintInOut**: Quintic acceleration and deceleration.
 * - **sineIn**: Sinusoidal acceleration from zero velocity.
 * - **sineOut**: Sinusoidal deceleration to zero velocity.
 * - **sineInOut**: Sinusoidal acceleration and deceleration.
 * - **expoIn**: Exponential acceleration from zero velocity.
 * - **expoOut**: Exponential deceleration to zero velocity.
 * - **expoInOut**: Exponential acceleration and deceleration.
 * - **circIn**: Circular acceleration from zero velocity.
 * - **circOut**: Circular deceleration to zero velocity.
 * - **circInOut**: Circular acceleration and deceleration.
 * - **backIn**: Backward overshoot acceleration.
 * - **backOut**: Backward overshoot deceleration.
 * - **backInOut**: Backward overshoot acceleration and deceleration.
 * - **elasticIn**: Elastic acceleration with overshoot.
 * - **elasticOut**: Elastic deceleration with overshoot.
 * - **elasticInOut**: Elastic acceleration and deceleration with overshoot.
 * - **bounceIn**: Bounce effect accelerating in.
 * - **bounceOut**: Bounce effect decelerating out.
 * - **bounceInOut**: Bounce effect accelerating and decelerating.
 *
 * @param from - The starting value of the interpolation.
 * @param to - The ending value of the interpolation.
 * @param progress - The interpolation percent in each step, between 0 and 100.
 * @param easing - An optional easing function name to modify the interpolation curve.
 * @returns The interpolated value between `start` and `end`.
 */
export function lerp(
  from: number,
  to: number,
  progress: number,
  easing?: LerpEasing,
): number {
  if (easing && lerpEasings[easing]) progress = lerpEasings[easing](progress);

  return from + (to - from) * progress;
}

export function lerpMem(
  from: number, to: number,
  easing?: LerpEasing,
) {
  let current = 0;
  return (progress: number) => {
    current = lerp(from, to, progress, easing);
    return current;
  };
}

// export function stableLerp(from: number, to: number, easing?: LerpEasing) {
//   let current = from;
//   return {
//     step: (time: number) => (current = lerp(from, to, time, easing)),
//     current: () => current,
//     reset: () => (current = from),
//     set: (value: number) => (current = value),
//   };
// }

// export function timedLerp(from:number,to:number, duration:number, easing?: LerpEasing) {
//   let startTime = 0;
//   let current = from;

//   return {
//     step: (time: number) => {
//       if (startTime === 0) startTime = time;
//       const progress = (time - startTime) / duration;
//       current = lerp(from, to, progress, easing);
//       return current;
//     },
//     current: () => current,
//     reset: () => (current = from),
//     set: (value: number) => (current = value),
//   };
// }

/**
 * A collection of easing functions for interpolation (lerp).
 * These functions are commonly used in animations to create smooth transitions.
 * Each easing function takes a single parameter `t` (a number between 0 and 1)
 * and returns a transformed value based on the easing formula.
 */
const lerpEasings: Record<string, LerpEasingFunction> = {
  /** Linear interpolation, no easing. */
  linear: (t: number) => t,

  /** Accelerates from zero velocity. */
  easeIn: (t: number) => t * t,

  /** Decelerates to zero velocity. */
  easeOut: (t: number) => t * (2 - t),

  /** Accelerates and decelerates smoothly. */
  easeInOut: (t: number) => {
    if (t < 0.5) return 2 * t * t;
    return -1 + (4 * t - 2) * t;
  },

  /** Cubic acceleration from zero velocity. */
  cubicIn: (t: number) => t * t * t,

  /** Cubic deceleration to zero velocity. */
  cubicOut: (t: number) => --t * t * t + 1,

  /** Cubic acceleration and deceleration. */
  cubicInOut: (t: number) => {
    if (t < 0.5) return 4 * t * t * t;
    return (t - 1) * (2 * t - 2) * (2 * t - 2) + 1;
  },

  /** Quartic acceleration from zero velocity. */
  quartIn: (t: number) => t * t * t * t,

  /** Quartic deceleration to zero velocity. */
  quartOut: (t: number) => 1 - --t * t * t * t,

  /** Quartic acceleration and deceleration. */
  quartInOut: (t: number) => {
    if (t < 0.5) return 8 * t * t * t * t;
    return 1 - 8 * --t * t * t * t;
  },

  /** Quintic acceleration from zero velocity. */
  quintIn: (t: number) => t * t * t * t * t,

  /** Quintic deceleration to zero velocity. */
  quintOut: (t: number) => 1 + --t * t * t * t * t,

  /** Quintic acceleration and deceleration. */
  quintInOut: (t: number) => {
    if (t < 0.5) return 16 * t * t * t * t * t;
    return 1 + 16 * --t * t * t * t * t;
  },

  /** Sinusoidal acceleration from zero velocity. */
  sineIn: (t: number) => 1 - Math.cos((t * Math.PI) / 2),

  /** Sinusoidal deceleration to zero velocity. */
  sineOut: (t: number) => Math.sin((t * Math.PI) / 2),

  /** Sinusoidal acceleration and deceleration. */
  sineInOut: (t: number) => -(Math.cos(Math.PI * t) - 1) / 2,

  /** Exponential acceleration from zero velocity. */
  expoIn: (t: number) => (t === 0 ? 0 : Math.pow(2, 10 * t - 10)),

  /** Exponential deceleration to zero velocity. */
  expoOut: (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),

  /** Exponential acceleration and deceleration. */
  expoInOut: (t: number) => {
    if (t === 0 || t === 1) return t;
    if (t < 0.5) return 0.5 * Math.pow(2, 20 * t - 10);
    return 1 - 0.5 * Math.pow(2, -20 * t + 10);
  },

  /** Circular acceleration from zero velocity. */
  circIn: (t: number) => 1 - Math.sqrt(1 - t * t),

  /** Circular deceleration to zero velocity. */
  circOut: (t: number) => Math.sqrt(1 - --t * t),

  /** Circular acceleration and deceleration. */
  circInOut: (t: number) => {
    if (t < 0.5) return (1 - Math.sqrt(1 - 4 * t * t)) / 2;
    return (Math.sqrt(1 - --t * t) + 1) / 2;
  },

  /** Backward overshoot acceleration. */
  backIn: (t: number) => t * t * t - t * Math.sin(t * Math.PI),

  /** Backward overshoot deceleration. */
  backOut: (t: number) => 1 + --t * t * t - t * Math.sin(t * Math.PI),

  /** Backward overshoot acceleration and deceleration. */
  backInOut: (t: number) => {
    if (t < 0.5) return 4 * t * t * t - 4 * t * Math.sin(t * Math.PI);
    return 1 + 4 * --t * t * t - 4 * t * Math.sin(t * Math.PI);
  },

  /** Elastic acceleration with overshoot. */
  elasticIn: (t: number) => {
    const s = 1.70158;
    return t * t * ((s + 1) * t - s);
  },

  /** Elastic deceleration with overshoot. */
  elasticOut: (t: number) => {
    const s = 1.70158;
    return --t * t * ((s + 1) * t + s) + 1;
  },

  /** Elastic acceleration and deceleration with overshoot. */
  elasticInOut: (t: number) => {
    const s = 1.70158;
    if (t < 0.5) return 0.5 * t * t * ((s + 1) * t - s);
    return 0.5 * --t * t * ((s + 1) * t + s) + 1;
  },

  /** Bounce effect accelerating in. */
  bounceIn: (t: number) => 1 - lerpEasings.bounceOut(1 - t),

  /** Bounce effect decelerating out. */
  bounceOut: (t: number) => {
    if (t < 1 / 2.75) return 7.5625 * t * t;
    if (t < 2 / 2.75) return 7.5625 * (t -= 1.5 / 2.75) * t + 0.75;
    if (t < 2.5 / 2.75) return 7.5625 * (t -= 2.25 / 2.75) * t + 0.9375;
    return 7.5625 * (t -= 2.625 / 2.75) * t + 0.984375;
  },

  /** Bounce effect accelerating and decelerating. */
  bounceInOut: (t: number) => {
    if (t < 0.5) return lerpEasings.bounceIn(t * 2) * 0.5;
    return lerpEasings.bounceOut(t * 2 - 1) * 0.5 + 0.5;
  },
};

/**
 * A collection of easing functions for interpolation (lerp).
 * These functions are commonly used in animations to create smooth transitions.
 * Each easing function takes a single parameter `t` (a number between 0 and 1)
 * and returns a transformed value based on the easing formula.
 */
export type LerpEasing = keyof typeof lerpEasings;
export type LerpEasingFunction = (t: number) => number;
/**
 * A collection of easing functions for interpolation (lerp).
 * These functions are commonly used in animations to create smooth transitions.
 * Each easing function takes a single parameter `t` (a number between 0 and 1)
 * and returns a transformed value based on the easing formula.
 */
export const LerpEasing = Object.keys(lerpEasings) as LerpEasing[];

export type LerpOptions = {
  enable?: boolean;
  time?: number;
  easing?: LerpEasing;
};
