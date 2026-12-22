/** Hit feedback: which blows count, how the phone buzzes, and that none of it
 * reaches other players' fights or the rules of the game. */
import {strict as assert} from 'node:assert'
import {weigh,HOLD,PUSH,Buzz,strained} from '../src/impact.js'
import {defaults} from '../src/saves.js'
import {Game} from '../src/game.js'
import {seedRng,step} from '../src/core.js'
import {geared} from './runs.mjs'

const hit=(o={})=>({type:'hit',who:9,source:1,...o})
assert.equal(weigh(hit(),1),1);assert.equal(weigh(hit({crit:true}),1),2);assert.equal(weigh(hit({heavy:true}),1),2)
assert.equal(weigh(hit({heavy:true,key:'H12R'}),1),3)
assert.equal(weigh({type:'death',source:1},1),4);assert.equal(weigh({type:'death',source:1,big:true},1),5)
for(const e of [hit({crit:true}),{type:'death',source:1},{type:'death'}])assert.equal(weigh(e,2),0,'a friend\'s blow leaves my screen alone')
assert.equal(weigh(hit(),null),0)
assert.ok(HOLD.every(s=>s<=.12),'a hold is never long enough to feel like lag');assert.ok(Math.max(...PUSH)<5)

// The phone: short beats, stronger ones cut in, and there is always a rest.
let now=0;const sent=[];Object.defineProperty(globalThis,'navigator',{value:{vibrate:b=>sent.push(b)},configurable:true})
const buzz=new Buzz(()=>now)
buzz.feel(hit(),1);assert.equal(sent.length,0,'plain hits stay silent')
buzz.feel(hit({crit:true}),1);assert.equal(sent.length,1)
buzz.feel(hit({crit:true}),1);assert.equal(sent.length,1,'no second beat on top of the first')
buzz.feel({type:'death',source:1},1);assert.equal(sent.length,2,'a kill cuts in')
now=20;buzz.feel(hit({crit:true}),1);assert.equal(sent.length,2)
now=2000;buzz.feel({type:'death',source:2},1);buzz.feel(hit({source:3,who:2,shake:2}),1);assert.equal(sent.length,2,'other fights do not buzz')
buzz.feel(hit({source:7,who:1,shake:.85}),1);assert.equal(sent.length,3,'a hard blow taken does')
let time=0,busy=0;for(now=5000;now<15000;now+=33){const n=sent.length;buzz.feel(hit({crit:true}),1);if(sent.length>n){busy+=[sent.at(-1)].flat().reduce((a,b)=>a+b,0);time++}}
assert.ok(busy<3000,'under a third of a long fight is spent buzzing: '+busy)
Object.defineProperty(globalThis,'navigator',{value:{},configurable:true});now=99999;assert.doesNotThrow(()=>buzz.feel(hit({crit:true}),1))
assert.equal(defaults().haptic,true)
assert.ok(strained(false,30)&&strained(true,45)&&!strained(true,55)&&!strained(false,45))

// The rules name the hero who landed the last blow, and which way it went.
const w=new Game({online:true,rng:seedRng(3)}),p=w.join(geared(12,20,2)),g=p.scene
g.mobs=[];const m=g.spawn('moss',step(p,1,20),'mob');m.hp=1
g.hit(p,m,1,null,'basic');const death=g.fxQueue.find(e=>e.type==='death')
assert.equal(death.source,p.id);assert.ok(Math.abs(death.a-1)<.05)
console.log('PASS hit weights, camera, vibration limits, kill credit')
