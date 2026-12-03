/**
 * Cat-themed vector glyphs, authored in the same 100×100 box centred on
 * (50, 50) that `motifs.ts` uses — so they drop straight into the backdrop
 * scatter, buttons and illustrations without any coordinate juggling.
 */

/**
 * Cat paw print — the plain, universally-legible version.
 *
 * An earlier draft scalloped the pad's base into three lobes for anatomical
 * accuracy. At the sizes this actually renders (12px section headers, 13px pin
 * badges) the lobe junctions read as stray points rather than as detail, so the
 * pad is now a single smooth arc and the beans are plain circles.
 */
export const pawPath = [
  // four round toe beans — outer pair low and splayed, inner pair high and close
  'M11,38 a9,9 0 1,0 18,0 a9,9 0 1,0 -18,0',
  'M30,24 a9,9 0 1,0 18,0 a9,9 0 1,0 -18,0',
  'M52,24 a9,9 0 1,0 18,0 a9,9 0 1,0 -18,0',
  'M71,38 a9,9 0 1,0 18,0 a9,9 0 1,0 -18,0',
  // metacarpal pad: broad shoulders narrowing upward, smooth rounded base
  'M50 48 C65 48 78 57 79 68 C80 79 71 86 50 86 C29 86 20 79 21 68 C22 57 35 48 50 48 Z',
].join(' ');

/** Soft yarn ball with a trailing curl — reads clearly at wallpaper scale. */
export const yarnBallPath =
  'M50 18 C71 18 86 33 86 50 C86 67 71 82 50 82 C29 82 14 67 14 50 C14 33 29 18 50 18 Z ' +
  'M70 74 C80 80 90 86 86 96 C78 92 72 84 70 74 Z';

/** Almond cat eye — used sparingly on the noir motif set. */
export const catEyePath =
  'M18 50 C32 32 52 32 70 50 C52 68 32 68 18 50 Z ' +
  'M40 50 a6,7.5 0 1,0 12,0 a6,7.5 0 1,0 -12,0';

/**
 * Cat face for the FAB — rounder cheeks and wider-set ears than the wallpaper
 * silhouette, with eyes and a nose punched out so it reads as a *face* at 30px
 * rather than as a dark blob.
 *
 * Authored as one continuous outline whose ears do **not** overlap the head, so
 * `fillRule="evenodd"` turns only the eye/nose subpaths into holes. Render it
 * with that fill rule or the features will disappear.
 */
/**
 * Cat head shared by every face style — a wide, round skull with chunky rounded
 * ears growing out of it as one unbroken outline. The ears must not overlap the
 * skull, so that `fillRule="evenodd"` can punch out features without the ear
 * junctions becoming holes too.
 */
export const catHeadPath =
  'M23 40 C20 28 21 16 24 12 C26 9 30 11 34 15 L44 25 C48 24 52 24 56 25 ' +
  'L66 15 C70 11 74 9 76 12 C79 16 80 28 77 40 C84 47 88 54 88 62 ' +
  'C88 79 71 90 50 90 C29 90 12 79 12 62 C12 54 16 47 23 40 Z';

/** Eyes and nose as holes — pair with `catHeadPath` under `evenodd`. */
export const catFaceHolesPath = [
  'M30 58 a7,7 0 1,0 14,0 a7,7 0 1,0 -14,0',
  'M56 58 a7,7 0 1,0 14,0 a7,7 0 1,0 -14,0',
  'M46 70 L54 70 L50 76 Z',
].join(' ');

/** Solid eye dots for the outlined face, which has no fill to punch through. */
export const catEyeDotsPath = [
  'M33 58 a5,5 0 1,0 10,0 a5,5 0 1,0 -10,0',
  'M57 58 a5,5 0 1,0 10,0 a5,5 0 1,0 -10,0',
].join(' ');

/** Contented closed eyes. Stroked, so they survive small sizes. */
export const catClosedEyesPath = 'M30 62 C33 54 41 54 44 62 M56 62 C59 54 67 54 70 62';

/** Short nose tick for the outlined face. */
export const catNoseTickPath = 'M50 68 L50 72';

/**
 * Whiskers. Stroked, and drawn from *inside* the head outward so they read as
 * emerging from the cheeks — only the part beyond the silhouette is visible.
 */
export const catWhiskersPath = [
  'M30 64 L3 59',
  'M30 72 L3 76',
  'M70 64 L97 59',
  'M70 72 L97 76',
].join(' ');

/** Cat head silhouette with two pointed ears. */
export const catFacePath =
  'M24 38 L20 10 L44 24 C48 23 52 23 56 24 L80 10 L76 38 C82 46 84 56 82 64 ' +
  'C78 80 66 88 50 88 C34 88 22 80 18 64 C16 56 18 46 24 38 Z';

/*
 * Pinned-card ear paths now live in `catStyles.ts`, one pair per ear style, each
 * in its own 40×40 box. They used to share a single 100×40 viewBox stretched
 * across the whole card, but the default `preserveAspectRatio` scales to fit the
 * *height* and centres the result — which parked both ears in the middle of the
 * card instead of on its corners.
 */
