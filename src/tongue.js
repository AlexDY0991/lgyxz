/** 中文 / English. The game is written in Chinese; whoever asks for English gets
 * src/lang/english.js, which swaps the words where they are drawn. Only this
 * small part travels with the first screen. It hangs on globalThis because the
 * pages that arrive later are bundles of their own. */
export const english=()=>!!globalThis.TONGUE
/** For words that are measured or taken apart before they are drawn. */
export const tr=s=>globalThis.TONGUE?globalThis.TONGUE.tr(String(s)):s
/** How many characters wide a label is, counted in Chinese ones. */
export const span=s=>globalThis.TONGUE?globalThis.TONGUE.span(String(s)):s.length
/** Where one word or one place has to differ between the two languages. */
export const either=(zh,en)=>globalThis.TONGUE?en:zh
/** What a player typed is never translated. */
export const own=s=>globalThis.TONGUE?'\u2060'+s:s
export async function speak(lang,Base){
 if(lang==='en'&&!english()){
  const {start}=await import('./lang/english.js');globalThis.TONGUE=start(Base)
 }else if(lang!=='en'&&english()){globalThis.TONGUE.stop();globalThis.TONGUE=null}
 document.documentElement.lang=english()?'en':'zh-CN'
}
/** A phone set to another language starts in English; whoever already plays
 * here in Chinese keeps Chinese until they choose. */
export const firstTongue=(saved,known)=>saved||(known||/^zh/i.test(navigator.language||'zh')?'zh':'en')
