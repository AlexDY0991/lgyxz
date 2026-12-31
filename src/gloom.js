/** Client: the light of a cave, or of the long night, on this frame. The
 * lantern goes with the hero (z.lantern: how bright, where the painting has its
 * own light); lit lamps, crystals and fires keep their own. */
export function gloom(f,z,now=0){
 if(!z?.dark)return
 f.tone=z.dark
 const [x,y]=[f.me.x,f.me.y],flick=1+.025*Math.sin(now*9)+.02*Math.sin(now*14.7),list=[[x,y-6,96*flick,z.lantern??.6,[1,.74,.45]]]
 for(const b of f.points||[])if(b.lit&&b.id.startsWith?.('lamp'))list.push([b.x,b.y-8,205*flick,.85,[1,.72,.38]])
 for(const q of z.fire||[])list.push(q)
 for(const [a,b,r,k] of z.gems||[])list.push([a,b,r,k,[.62,.38,1]])
 f.lights=list
}
