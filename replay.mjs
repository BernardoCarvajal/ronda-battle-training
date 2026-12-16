import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

// Supply the official simulator and rules separately. No requests or uploads.
const [engine, config] = process.argv.slice(2)
if (!engine || !config) throw Error('Usage: node replay.mjs arena-sim.mjs league-rules.json')
const {runMatch,makeHouseBot,verifyReplay,rulesHash} = await import(pathToFileURL(resolve(engine)))
const {rules} = JSON.parse(readFileSync(config))
assert.equal(rulesHash(rules),'9b40fd0b','Expected Armor s3.0.1')
const read = path => readFileSync(new URL(path,import.meta.url),'utf8')
const code = {v17:read('ronda.js'),v18:read('experiments/v18.js')}
for (const [file,prefix] of [['evaluation-v17.csv','house-hunter,2503231965,'],['evaluation-v18.csv','house-brawler,681784055,']]) {
  const rows=read(file).trim().split(/\r?\n/).filter(line=>line.includes(','+prefix) && !line.startsWith('panel,v15,'))
  assert.equal(rows.length,file.includes('v17')?1:2)
  for (const line of rows) {
    const [,version,rival,raw,,left,right] = line.split(',')
    const seed=Number(raw)
    for (const side of [0,1]) {
      const scope={}
      new Function('globalThis',code[version])(scope)
      const bot=scope.controller
      const errors=[]
      const player=Object.fromEntries(['draft','hello','tick'].map(k=>[k,(...args)=>{
        try {return bot[k](...args)} catch(e) {errors.push(e.message); throw e}
      }]))
      const other=makeHouseBot({style:rival.slice(6),seed})
      const game=runMatch(seed,side?other:player,side?player:other,{rules})
      assert.deepEqual(errors,[])
      assert(verifyReplay(game.replay,{rules}).ok)
      const winner=game.final.winner
      const result=winner===side?1:winner===1-side?-1:0
      assert.equal(result,Number([left,right][side]))
      console.log(version,rival,seed,'side',side,'verified',result)
    }
  }
}
