import {glyphs} from './brush-glyphs.js'
export const brush='Cinzel,BellBrush,LonggeSerif,"Songti SC",serif'
export const reading='LonggeStory,LonggeSerif,Georgia,"Songti SC",serif'
export const labelFace='LonggeStory,LonggeSerif,"Songti SC","SimSun","PingFang SC",serif'
// Dynamic headings can contain story text outside the brush subset.
export const titleFace=text=>[...String(text)].every(c=>!/[一-鿿]/.test(c)||glyphs.test(c))?brush:labelFace
