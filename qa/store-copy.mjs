/** The App Store words fit Apple's limits, say no price where none may stand,
 * and are written in both languages. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
const l=JSON.parse(fs.readFileSync('ios/store/listing.json','utf8')),long=(s,n,what)=>{const c=[...s].length;assert(c<=n,what+' '+c+' > '+n);return what+' '+c+'/'+n}
const said=[]
for(const k of ['en','zh']){
 for(const f of ['name','subtitle','promo','description'])said.push(long(l[k][f],l.limits[f],k+' '+f))
 const bytes=Buffer.byteLength(l[k].keywords);assert(bytes<=l.limits.keywords,k+' keywords '+bytes);said.push(k+' keywords '+bytes+' bytes')
 assert(!/,\s|\s,/.test(l[k].keywords),'no spaces around commas');const words=l[k].keywords.split(',');assert.equal(new Set(words).size,words.length)
 for(const f of ['name','subtitle','promo','keywords'])assert(!/[$¥]|\bfree\b|免费|\d+\.\d\d/i.test(l[k][f]),'no price in '+k+' '+f)
 for(const need of ['stdeula',l.urls[k==='en'?'privacyEn':'privacyZh']])assert(l[k].description.includes(need))
 long(l.pass[k].name,l.pass.limits.name,'pass name');long(l.pass[k].text,l.pass.limits.text,'pass text')
}
assert(!/[一-鿿]/.test(JSON.stringify(l.en)+l.review+l.pass.review),'English stays English')
assert(Buffer.byteLength(l.review)<=4000);said.push('review '+Buffer.byteLength(l.review)+'/4000')
console.log('PASS store words: '+said.join(', '))
