'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const B = require('../src/bench.js');
const R = require('../src/records.js');

const meta = { model:'本地模型', effort:'高', createdAt:'2026-05-02T12:30:00+08:00' };
const run = (overrides = {}) => ({
  ...meta, source:'manual', seed:42, version:B.version, answers:{ Q01:'ABCDEF' }, ...overrides
});
const full = (seed = 42) => Object.fromEntries(B.make(seed).map(t => [t.id,t.answer]));
const observation = { ...meta, kind:'pelican', marks:[1,0,1,0,1], note:'踏板有两帧悬空' };
const fingerprint = { ...meta, match:'候选 A', confidence:97.7 };
const empty = () => ({format:R.format, runs:[], observations:[], fingerprints:[]});
const data = (overrides = {}) => ({...empty(), ...overrides});

test('导入仅保留规定字段，统一时间，补齐缺答，忽略外部成绩', () => {
  assert.equal(R.format,'pelican-check/1');
  assert.deepEqual(R.normalize({format:R.format}), empty());
  const source = data({ runs:[run({ model:'  M  ', answers:{Q04:'  {}  '},
    score:999, total:12, token:'not-for-export', html:'<b>forged</b>' })] });
  const row = R.normalize(source).runs[0];
  assert.equal(row.createdAt, '2026-05-02T04:30:00.000Z');
  assert.equal(row.model, 'M');
  assert.equal(row.answers.Q04, '{}');
  assert.equal(row.answers.Q01, '');
  assert.equal(Object.keys(row.answers).length, 12);
  assert.equal(R.score(row).total,0);
  assert.equal(R.score(row).missing,11);
  assert.ok(!['score','total','token','html'].some(k=>k in row));
  assert.equal(source.runs[0].answers.Q04, '  {}  ');
  assert.equal(R.score(R.run(run({ answers:full(), total:0 }))).total, 12);
});

test('不合法的文件、记录或题号会被拒绝，禁止部分导入', () => {
  for (const malformed of [null,[],{},data({format:'pelican-check/0'}),data({runs:{}}),
    data({observations:'oops'}),data({fingerprints:[null]})]) {
    assert.throws(() => R.normalize(malformed));
  }
  const old = data({ runs:[run()] });
  const copy = JSON.stringify(old);
  const invalid = [
    {createdAt:'bad date'}, {createdAt:[2026]}, {createdAt:2026},
    {model:null}, {effort:'x'.repeat(161)}, {version:'0.0.1'},
    {source:'other'}, ...[0,-1,2.3,'42',1000000,NaN].map(seed=>({seed})),
    ...[null,[],{}, {Q01:' '},{Q01:1},{Q01:{}},{Q01:'<',Q13:'extra'},
      {Q03:'x'.repeat(4097)}, JSON.parse('{"__proto__":"x","Q01":"valid"}')].map(answers=>({answers}))
  ];
  for (const bad of invalid) {
    assert.throws(() => R.merge(old, data({runs:[run({source:'api'}),run(bad)]})));
    assert.equal(JSON.stringify(old), copy);
  }
  for (const seed of [1,999999]) {
    const row = R.run(run({source:'api', seed, answers:full(seed)}));
    assert.equal(R.score(row).total, 12);
  }
});

test('同卷逐题比较识别互相抵消的变化，标记模型、强度或渠道变化', () => {
  const base = R.run(run({ answers:{ ...full(), Q01:'?', Q02:'?' } }));
  const next = R.run(run({ answers:{ ...full(), Q02:'?', Q06:'' } }));
  const diff = R.compare(base, next);
  assert.equal(diff.before.total, 10);
  assert.equal(diff.after.total, 10);
  assert.equal(diff.delta, 0);
  assert.equal(diff.before.missing, 0);
  assert.equal(diff.after.missing, 1);
  assert.equal(diff.before.dims['逻辑推理'], 0);
  assert.equal(diff.after.dims['逻辑推理'], 1);
  assert.equal(diff.after.dims['数理空间'], 1);
  assert.deepEqual(diff.changes.map(c => [c.id,c.delta]), [['Q01',1],['Q06',-1]]);
  assert.equal(diff.settingsDiffer, false);
  for (const change of [{model:'另一模型'}, {effort:'低'}, {source:'api'}]) {
    const better = R.run(run({...change,answers:full()}));
    assert.equal(R.compare(base,better).settingsDiffer,true);
    assert.equal(R.compare(base,better).delta,2);
    assert.equal(R.compare(better,base).delta,-2);
  }
  assert.throws(() => R.compare(base,{...next,seed:43}));
  assert.throws(() => R.compare(base,{...next,version:'0.9.0'}));
  assert.throws(() => R.compare({...base,version:'0.9.0'},{...next,version:'0.9.0'}));
});

test('开放挑战和指纹为独立记录，按各自格式校验，不能冲抵客观题', () => {
  const all = R.normalize(data({
    runs:[run({answers:{Q01:'?'}})],
    observations:['pelican','hex','timer','interview'].map(kind => ({...observation,kind})),
    fingerprints:[0,97.7,100].map(confidence=>({...fingerprint,confidence}))
  }));
  assert.equal(all.observations.length, 4);
  assert.equal(all.fingerprints.length, 3);
  assert.equal(R.score(all.runs[0]).total,0);
  for (const marks of [[0,1], [0,0,0,0,0,0], [1,1,0,2,0], [true,1,1,0,0], '00011']) {
    assert.throws(() => R.observation({...observation,marks}));
  }
  assert.throws(() => R.observation({...observation,kind:'unknown'}));
  assert.throws(() => R.observation({...observation,note:'长'.repeat(401)}));
  for (const confidence of [-0.1,100.01,Infinity,NaN,'97.7',null]) {
    assert.throws(() => R.fingerprint({...fingerprint,confidence}));
  }
  assert.throws(() => R.fingerprint({...fingerprint,match:'  '}));
});

test('合并先规范化再去重，按时间倒序，同次重导具有幂等性', () => {
  const a = data({ runs:[run()], observations:[observation], fingerprints:[fingerprint] });
  const b = data({ runs:[run({createdAt:'2026-05-02T04:30:00Z', answers:{Q01:' ABCDEF '}}),
    run({createdAt:'2026-05-03T04:30:00Z'}), run({createdAt:'2026-05-01T05:00:00Z'})],
    observations:[observation], fingerprints:[fingerprint] });
  const merged = R.merge(a,b);
  assert.equal(merged.observations.length,1);
  assert.equal(merged.fingerprints.length,1);
  assert.deepEqual(merged.runs.map(r => r.createdAt.slice(0,10)), ['2026-05-03','2026-05-02','2026-05-01']);
  assert.deepEqual(R.merge(merged, b),merged);
  assert.deepEqual(R.merge(merged, JSON.parse(JSON.stringify(merged))),merged);
  assert.equal(a.runs.length,1);
});

test('三类记录各自限制为 500，超过限制不覆盖旧数据', () => {
  for (const [kind,row] of Object.entries({runs:run(),observations:observation,fingerprints:fingerprint})) {
    const rows = Array.from({length:500}, (_,i) => ({...row,model:'M'+i}));
    const old = data({[kind]:rows});
    assert.equal(R.merge(old,old)[kind].length,500);
    assert.throws(() => R.merge(old,data({[kind]:[row]})));
    assert.throws(() => R.normalize(data({[kind]:[...rows,row]})));
    assert.equal(old[kind].length,500);
  }
});
