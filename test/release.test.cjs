'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const B = require('../src/bench.js')
const R = require('../src/records.js')
const read = file => fs.readFileSync(path.join(__dirname,'..',file),'utf8').replace(/\r\n/g,'\n')

test('README 模拟答卷与网页和 CLI 共用的评分器一致',()=>{
  const tasks = B.make(42)
  const {answers,warnings} = B.split(read('examples/sample-42.txt'),tasks)
  assert.deepEqual(warnings,[])
  const sample = R.run({source:'manual',model:'示例模型',effort:'演示',version:B.version,seed:42,createdAt:'2026-01-01T00:00:00Z',answers})
  const result = R.score(sample)
  assert.equal(result.total,9)
  assert.equal(result.missing,0)
  assert.deepEqual(result.items.filter(x=>!x.ok).map(x=>x.task.id),['Q02','Q07','Q12'])
})
test('发布页包含许可、动画和本地代码，无外部依赖',()=>{
  const html = read('index.html')
  assert.ok(html.includes(read('LICENSE').trim()))
  assert.ok(html.includes(read('assets/pelican.svg')))
  assert.ok(html.includes(read('src/style.css')))
  for (const file of ['app','bench','records','interview','lab','challenges','poster']) {
    assert.ok(html.includes(read('src/'+file+'.js')),file)
  }
  assert.ok(html.includes("connect-src 'none'"))
  assert.doesNotMatch(html,/<(?:script|img|link)\b[^>]*(?:src|href)\s*=\s*["']https?:/i)
  assert.doesNotMatch(html,/@VERSION@|<!-- (LICENSE|PELICAN) -->|\/\* (STYLE|APP) \*\//)
})
