/**
 * Every number that shapes how the grains move lives here, so the feel can be tuned in one place.
 * Units: form space is about -1..1 across the artwork; time is in seconds.
 */
export const MOTION = {
  /** How long each form rests before the next one gathers. */
  holdSeconds: 12,
  /** The first form gets a little longer, since the visitor has just arrived. */
  firstHoldSeconds: 14,
  /** Loosen, brief cloud and settle, end to end. */
  morphSeconds: 4.9,
  /** Point in the morph where grains are handed their new homes (the end of the loosening). */
  switchAt: 1.0,
  /** After the switch: how the gather is staggered through the new form, and how long each grain takes to take hold. */
  gatherSpread: 1.45,
  gatherRamp: 1.0,

  /** Pull toward home and the damping against it (close to critical, so grains settle without wobble). */
  spring: 30,
  damping: 6.8,
  /** Beyond this distance the pull stops growing, so far grains glide home at an even pace. */
  springReach: 0.15,
  /** A resting grain pushed further than this from home is reeled in harder. */
  leash: 0.13,

  /** Share of grains drifting away from the form at any moment while it rests. */
  driftShare: 0.06,
  driftSeconds: [3, 6.5] as [number, number],
  /** How quickly a grain lets go of home, and how quickly it takes hold again (per second). */
  releaseRate: 1.6,
  recallRate: 1.1,
  /** Drag that ties a free grain to the water's current. */
  flowDrag: 1.6,
  /** Strength of the eddies laid over each form's current. */
  eddy: 0.06,

  /** Between forms: a gentle swirl around the composition centre, and the radius that keeps the cloud compact. */
  vortex: 0.5,
  cloudRadius: 0.6,
  confine: 2.4,

  pointer: {
    /** Radius of influence in form units; each grain jitters it so the edge stays fuzzy. */
    radius: 0.17,
    /** Push away from the pointer, scaled by how fast it moves. */
    push: 1.7,
    /** How much grains are carried along with the pointer's motion. */
    drag: 1.5,
    /** Sideways scatter, random in sign per grain, so the spray is soft rather than a clean hole. */
    swirl: 2.0,
    /** Lift toward the viewer, which reads as spray in depth. */
    lift: 1.0,
    /** A pointer that rests still parts the grains only a little. */
    hover: 0.05,
    /** How far a disturbed grain loosens its hold on home (0..1). */
    loosen: 0.35,
    /** Pointer speed (units per second) that counts as a full stir. */
    fullSpeed: 2.4,
  },

  /** Grains per CSS pixel of canvas area, and the bounds on the total. */
  density: 0.13,
  minGrains: 9000,
  maxGrains: 72000,
  /** Grain size in CSS pixels at the reference canvas size. Finer grains need the higher density above to keep the forms full. */
  grainPx: 1.45,
  /** Width of the soft fade at every edge of the artwork, in CSS pixels. */
  edgeFadePx: 90,

  /** Quality governor: frames slower than this (and not a throttled 30 fps) shed grains, then fall back to 2D. */
  slowFrameMs: 27,
};
