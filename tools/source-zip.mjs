/** Deterministic, UTF-8 ZIP for the project's small source files (ZIP32).
 * No filesystem traversal. Archive contents must match the public index.
 */
import {deflateRawSync,inflateRawSync,crc32} from 'node:zlib'
import {strict as assert} from 'node:assert'
import {digest} from './revision.mjs'
const word=n=>{const b=Buffer.alloc(2);b.writeUInt16LE(n);return b}
const long=n=>{const b=Buffer.alloc(4);b.writeUInt32LE(n>>>0);return b}
export function sourceZip(files){
 const blocks=[],directory=[]
 let offset=0
 for(const file of files){
  const name=Buffer.from(file.name),raw=Buffer.from(file.src),deflated=deflateRawSync(raw,{level:9})
  const spec=Buffer.concat([word(20),word(0x800),word(8),word(0),word(33),
   long(crc32(raw)),long(deflated.length),long(raw.length),word(name.length),word(0)])
  const entry=Buffer.concat([long(0x04034b50),spec,name,deflated])
  const perm=file.name.endsWith('.command')?0o100755:0o100644
  blocks.push(entry)
  directory.push(Buffer.concat([long(0x02014b50),word(0x0314),spec,word(0),word(0),word(0),long(perm<<16),long(offset),name]))
  offset+=entry.length
 }
 const central=Buffer.concat(directory)
 const end=Buffer.concat([long(0x06054b50),long(0),word(files.length),word(files.length),long(central.length),long(offset),word(0)])
 return Buffer.concat([...blocks,central,end])
}
export function verifyZip(bytes,files){
 const end=bytes.length-22
 assert.equal(bytes.readUInt32LE(end),0x06054b50)
 assert.equal(bytes.readUInt16LE(end+10),files.length)
 let at=bytes.readUInt32LE(end+16)
 for(const file of files){
  assert.equal(bytes.readUInt32LE(at),0x02014b50)
  assert.equal(bytes.readUInt16LE(at+8),0x800)
  const size=bytes.readUInt32LE(at+20),n=bytes.readUInt16LE(at+28),local=bytes.readUInt32LE(at+42)
  assert.equal(bytes.toString('utf8',at+46,at+46+n),file.name)
  assert.equal(bytes.toString('utf8',local+30,local+30+n),file.name)
  const raw=inflateRawSync(bytes.subarray(local+30+n,local+30+n+size))
  assert.equal(digest(raw),file.sha,file.name)
  assert.equal(crc32(raw),bytes.readUInt32LE(at+16))
  at+=46+n
 }
 assert.equal(at,end)
}
