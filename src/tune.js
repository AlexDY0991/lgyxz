/** Difficulty knobs. Health: dungeon trash and bosses, solo and raid. Raids
 * count at least raidMin heroes, so two players face a four-player raid.
 * Damage: how hard foes hit in each kind of place. Level gap: per level a
 * foe is above you, your hits lose gapOut (down to gapFloor) and its hits
 * gain gapIn. */
export const TUNE={soloTrash:1.9,soloBoss:2.4,raidTrash:2.4,raidBoss:5,raidMin:4,perHero:.6,hitField:1.1,fieldHp:1.25,hitSolo:1.5,hitRaid:1.35,waves:true,waveDelay:5,gapOut:.08,gapFloor:.4,gapIn:.09}
