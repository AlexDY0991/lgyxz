/** Rules of levels that are not open yet: runs the calling test once more on a
 * copy of the game whose LEVEL_CAP is raised. Import and call it first:
 *   import {lift} from './lift.mjs';lift(import.meta.url,40) */
import {spawnSync} from 'node:child_process'
import {cpSync,mkdtempSync,readFileSync,rmSync,symlinkSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {basename,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {LEVEL_CAP} from '../src/core.js'

export function lift(url,cap){
 if(LEVEL_CAP>=cap)return
 const root=fileURLToPath(new URL('..',import.meta.url)),dir=mkdtempSync(join(tmpdir(),'lift-'))
 let status=1
 try{
  for(const d of ['src','qa'])cpSync(join(root,d),join(dir,d),{recursive:true})
  cpSync(join(root,'package.json'),join(dir,'package.json'));symlinkSync(join(root,'node_modules'),join(dir,'node_modules'))
  const core=join(dir,'src/core.js');writeFileSync(core,readFileSync(core,'utf8').replace(/LEVEL_CAP=\d+/,'LEVEL_CAP='+cap))
  status=spawnSync(process.execPath,[join(dir,'qa',basename(fileURLToPath(url))),...process.argv.slice(2)],{stdio:'inherit'}).status??1
 }finally{rmSync(dir,{recursive:true,force:true})}
 process.exit(status)
}
