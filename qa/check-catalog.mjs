import {launch} from './browser.mjs'
import {strict as assert} from 'node:assert'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const url=process.argv[2]||pathToFileURL(resolve('审查入口.html')).href
const browser=await launch()
try{
 const tab=await browser.newPage({viewport:{width:1530,height:976}})
 const problems=[]
 tab.on('pageerror',e=>problems.push(e.message));tab.on('console',m=>{if(m.type()==='error')problems.push(m.text().slice(0,80))})
 await tab.goto(url)
 const cap=async id=>{await tab.waitForTimeout(370);await tab.screenshot({path:'qa/cap-'+id+'.jpg',quality:92})}
 await cap('audit')
 await tab.getByText('阅读战斗源码',{exact:true}).click()
 await tab.locator('input[type=search]').fill('H01Q')
 await cap('audit-code')
 assert.ok(await tab.locator('mark').count()>0)
 await tab.getByText('英雄与技能',{exact:true}).click()
 await tab.getByText('卓行',{exact:true}).click()
 await cap('audit-hero')
 await tab.getByText('地图',{exact:true}).click()
 await tab.getByText('日蚀长廊',{exact:true}).click()
 await tab.getByText('装备与经济',{exact:true}).click()
 await cap('audit-gear')
 await tab.getByText('美术',{exact:true}).click()
 await tab.getByText('图标与材质',{exact:true}).click()
 await tab.locator('.frame').first().click();await tab.locator('dialog img').waitFor()
 await tab.keyboard.press('Escape')
 await tab.getByText('验收',{exact:true}).click()
 await cap('audit-check')
 console.log('Index files',await tab.locator('details').count())
 await tab.setViewportSize({width:393,height:852})
 for(let s of ['总览','源码','英雄与技能','地图','装备与经济','美术','验收']){
  await tab.getByText(s,{exact:true}).first().click();await tab.waitForTimeout(168)
  assert.ok(await tab.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow '+s)
 }
 assert.deepEqual(problems,[])
 console.log('PASS')
}finally{await browser.close()}
