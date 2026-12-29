/** Shows a film over the game: a skip button that never hides, and one clock,
 * which is the sound's own. Phones only allow sound that a tap has unlocked:
 * a caller that was itself tapped passes `ctx`, made in that tap, and the film
 * starts by itself. Without one that runs, a button asks for the tap. A film in
 * the middle of the game borrows the game's own context (`lent`) and leaves it open. */
import {Film} from './film.js'
import {studio} from './films/score.js'
const CSS=`.cinema{position:fixed;inset:0;z-index:60;background:#000;color:#ead9b5;font-family:Cinzel,LonggeSerif,"Songti SC",serif;touch-action:none;user-select:none;-webkit-user-select:none}
.cinema .film-layer{position:absolute;inset:0}
.cinema button{position:absolute;width:auto;border:1px solid #8d7145;background:#0b0d12b0;color:#ead9b5;font:600 15px Cinzel,LonggeSerif,"Songti SC",serif;letter-spacing:.2em;border-radius:3px;min-height:44px;padding:0 20px 0 24px}
.cinema .skip{right:max(18px,env(safe-area-inset-right));top:max(12px,env(safe-area-inset-top));opacity:.6;transition:opacity .5s}
.cinema.awake .skip{opacity:1}
.cinema .begin{left:50%;top:50%;transform:translate(-50%,-50%);font-size:20px;min-height:58px;padding:0 34px 0 40px}
.cinema p{position:absolute;left:0;right:0;top:calc(50% + 48px);text-align:center;margin:0;color:#a8977a;font-size:14px;letter-spacing:.12em}`
export async function screen(reel,{sound=true,ctx=null,auto=false,lent=null}={}){
 const box=document.createElement('section'),style=document.createElement('style');box.className='cinema awake';box.setAttribute('aria-label','过场动画 '+reel.title);style.textContent=CSS
 const make=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;box.appendChild(e);return e}
 box.appendChild(style);document.body.appendChild(box)
 let film,raf=0,over=false,done,desk=null
 const ended=new Promise(r=>done=r)
 const hush=e=>e.stopPropagation()
 const finish=how=>{
  if(over)return;over=true;cancelAnimationFrame(raf);film?.close();desk?.disconnect();if(!lent)ctx?.close().catch(()=>{})
  removeEventListener('resize',fit);removeEventListener('keydown',keys,true);document.removeEventListener('visibilitychange',rest);box.remove();done(how)
 }
 const fit=()=>film?.resize(innerWidth,innerHeight,devicePixelRatio||1)
 const keys=e=>{e.stopPropagation();if(e.key==='Escape')finish('skipped')}
 const rest=()=>{if(ctx)document.hidden?ctx.suspend():ctx.resume()}
 for(const n of ['pointerdown','pointerup','pointermove','touchstart','touchmove','touchend','click','wheel'])box.addEventListener(n,hush)
 addEventListener('resize',fit);addEventListener('keydown',keys,true);document.addEventListener('visibilitychange',rest)
 const skip=make('button','skip','跳过');skip.onclick=()=>finish('skipped')
 const note=make('p','','正在载入')
 try{
  film=new Film(box,reel,innerWidth,innerHeight,devicePixelRatio||1);box.append(skip,note)
  await film.load(k=>note.textContent='正在载入 '+Math.round(k*100)+'%')
 }catch(e){console.warn('film',e);finish('failed');return ended}
 if(over)return ended
 note.textContent=(reel.part||'序章')+' · '+reel.title+(sound?'':'（音乐与音效已关闭）')
 const start=async()=>{
  note.textContent='';let base=0
  try{
   ctx||=new AudioContext();await ctx.resume()
   if(sound){
    const get=key=>key?fetch(globalThis.CHIME_FILES?.['audio:'+key]||'public/audio/'+key+'.mp3').then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).catch(()=>null):null
    const [music,scene]=await Promise.all([get(reel.music),get(film.clips.size?reel.scene:'')])
    if(over)return
    base=ctx.currentTime+.15;desk=ctx.createGain();desk.connect(ctx.destination);reel.score(studio(ctx,desk),base,{music,scene})
   }else base=ctx.currentTime
  }catch{ctx=null}
  if(over)return
  note.remove();let mine=0,last=performance.now(),slow=0,sharp=devicePixelRatio||1,quiet=0
  box.addEventListener('pointerdown',()=>{box.classList.add('awake');quiet=0})
  const loop=now=>{
   const dt=Math.min(.1,(now-last)/1000);last=now;mine+=dt;quiet+=dt
   if(quiet>2.5)box.classList.remove('awake')
   // A phone that cannot keep up gets a softer picture, never a slower story.
   slow=dt>.045?slow+dt:Math.max(0,slow-dt*.5)
   if(slow>.7&&sharp>.6){sharp=Math.max(.6,Math.min(sharp,1.6)*.7);slow=0;film.resize(innerWidth,innerHeight,sharp)}
   const t=ctx?Math.max(0,ctx.currentTime-base):mine
   if(t>=reel.length)return finish('seen')
   try{film.draw(t)}catch(e){console.error('film',e);return finish('failed')}
   raf=requestAnimationFrame(loop)
  }
  raf=requestAnimationFrame(loop)
 }
 if(auto&&(!sound||ctx?.state==='running'))start()
 else{const begin=make('button','begin','播放');begin.onclick=()=>{begin.remove();start()}}
 return ended
}
