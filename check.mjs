import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

function results(version, count) {
  const rows = readFileSync(new URL(`./evaluation-v${version}.csv`, import.meta.url), 'utf8').trim().split(/\r?\n/).slice(1)
  const keys = new Set()
  assert.equal(rows.length, count)
  return rows.map(line => {
    const [stage,bot,opponent,seed,terrain,l,r,s] = line.split(',')
    const key = [stage,bot,opponent,seed].join('/')
    assert(!keys.has(key), key)
    keys.add(key)
    assert([l,r].every(x => ['-1','0','1'].includes(x)), key)
    assert.equal(Math.sign(+l + +r), +s, key)
    return {stage,bot,opponent,seed,terrain,l:+l,r:+r,s:+s}
  })
}
const earlier = results(17,1200)
const final = results(18,600)
for (const [rows,opponent,expected] of [[earlier,'v9',[81,36,183]],[earlier,'v15',[21,12,267]],[earlier,'v16',[18,12,270]],[final,'v17',[23,12,265]]]) {
  const pairs = rows.filter(x=>x.stage==='duel' && x.opponent===opponent)
  const record = [1,-1,0].map(n=>pairs.filter(x=>x.s===n).length)
  assert.deepEqual(record,expected)
  console.log(pairs[0].bot,'vs',opponent,'series W/L/D',record)
}
const test = final.filter(x=>x.stage==='duel')
assert.deepEqual([2,-2,0].map(n=>test.filter(x=>x.l+x.r===n).length),[23,12,265])
assert.equal(test.filter(x=>x.l*x.r===-1).length,238)
const games = new Map()
for (const x of final.filter(x=>x.stage==='panel')) {
  for (const side of ['l','r']) {
    const key = [x.opponent,x.seed,side].join('/')
    if (!games.has(key)) games.set(key,{})
    games.get(key)[x.bot]=x[side]
  }
}
assert.equal(games.size,300)
const counts = {both:0,only17:0,only18:0,neither:0}
const lost = {}
for (const [key,{v17,v18}] of games) {
  assert([1,-1].includes(v17) && [1,-1].includes(v18))
  counts[v17===1 ? (v18===1?'both':'only17') : (v18===1?'only18':'neither')]++
  if (v17>v18) {
    const opponent = key.split('/')[0]
    lost[opponent]=(lost[opponent]??0)+1
    if (process.argv.includes('--list')) console.log(key)
  }
}
assert.deepEqual(counts,{both:255,only17:17,only18:0,neither:28})
assert.deepEqual(lost,{'house-brawler':6,controller:5,'house-hunter':4,'house-holder':2})
console.log('Matched control games',counts)
