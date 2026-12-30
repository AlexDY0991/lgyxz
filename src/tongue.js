/** 中文 / English. The game is written in Chinese; whoever asks for English gets
 * src/lang/english.js, which swaps the words where they are drawn. Only this
 * small part travels with the first screen. It hangs on globalThis because the
 * pages that arrive later are bundles of their own. */
export const english=()=>!!globalThis.TONGUE
// English voices wait for the producer's ear: ?voice plays them.
export const dubbed=()=>english()&&/[?&]voice\b/.test(globalThis.location?.search||'')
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
 * here in Chinese keeps Chinese until they choose. A phone on Chinese time
 * starts in Chinese whatever its language: the iPhone app may report English. */
const near=()=>/^Asia\/(Shanghai|Urumqi|Hong_Kong|Macau|Taipei)|^PRC/.test(Intl.DateTimeFormat().resolvedOptions().timeZone)
export const firstTongue=(saved,known,home=near())=>saved||(known||home||/^zh/i.test(navigator.language||'zh')?'zh':'en')
