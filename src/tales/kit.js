/** Small things several chapters use. */
export const DRAKE=1,ACE=3,LARK=7,WINTER=8,DAWN=9,MELODY=10,CAMELLIA=11,BLAZE=12,LUNA=13
export const LAMPS=[[352,398],[372,430],[474,432],[378,462],[492,456],[398,484],[508,478],[420,508],[530,504],[446,534],[556,532],[470,560]]
export const NIGHT=[.47,.55,.86]
/** 云冠港 with its twelve street lamps, the first `lit` of them burning. */
export function port(e,at,lit,tone=NIGHT){
 e.stage(8,at)
 for(const [x,y] of LAMPS)e.lamp(x,y)
 for(const b of e.lamps.slice(0,lit))b.lit=true
 e.tone(...tone,true)
}
/** The hero of this story that is not the player, for a part somebody has to play. */
export const other=(e,...list)=>list.find(h=>h!==e.hero)
/** Foes one after another; list: [kind,x,y,more]. */
export function* wave(e,list,at={x:0,y:0}){
 for(const [k,x,y,more] of list)e.foe(k,at.x+x,at.y+y,{hits:3.6,...more})
 yield ()=>e.clear()
}
/** Walks until the place is reached; `way` also tells the test hand where to go. */
export function reach(e,x,y,r=46){e.way={x,y};return ()=>{if(!e.near(x,y,r))return false;e.way=null;return true}}
/** 咚，咚咚: how a father answers a small bell. */
export function* knock(e,at,r=60){
 e.toll(at,2,r);yield .62
 e.toll(at,3,r*.6);yield .24
 e.toll(at,3,r*.6)
}

/** 贺一鸣 has no painted body yet: he walks through a story as a painted figure. */
export const stand=(e,h,at,more)=>h===ACE?e.cast(ACE,at,more):e.friend(h,at,more?.follow?'follow':'')
export function walk(e,q,path,speed=70){
 if(q.kind==='extra')return e.go(q,path,speed)
 const [x,y]=path.at(-1);Object.assign(q,{act:'hold',post:{x,y}})
}
export const moveTo=(q,x,y)=>{Object.assign(q,{x,y});q.path=[];if(q.post)q.post={x,y}}
