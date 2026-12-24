/** 野外 PK: the switch that opens it to everybody, and its numbers. The rules
 * themselves are in feud.js. */
export const PK_OPEN=false
/** From this level on, for both sides; and nobody this many levels below you. */
export const PK_LV=20,PK_GAP=10
/** Seconds: orange after a first blow, red per kill (counted in the wild),
 * the most red one can gather, and how long the fallen may take revenge. */
export const ORANGE=30,RED=900,RED_MAX=5400,REVENGE=300
/** Red time that passes in one second: out in the wild, and anywhere else. */
export const FADE={wild:1,safe:.25}
/** Seconds after the last blow before one may leave the map or switch off;
 * nobody can strike a hero who has just arrived or got up; no second loss of
 * gear within `spare` of the last one; loot belongs to the winner for `keep`,
 * then to anybody, and goes back to its owner after `back`. */
export const BUSY=10,CALM=15,SPARE=600,KEEP=30,BACK=120
/** What falls: chance per backpack piece (and how many tries), per worn piece
 * and of a pinch of material. The first row for an innocent, then for red. */
export const LOSS=[{bag:.3,tries:1,worn:.05,stuff:.3},{bag:.5,tries:3,worn:.25,stuff:.6}]
