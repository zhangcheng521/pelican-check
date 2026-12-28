'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const bench = require('../src/bench.js');
const { make, bundle, split, example, grade } = bench;
const seeds = [1,2,3,99,123,2026,999999, ...Array.from({length:45}, (_,i) => (i+1)*13207)];
const nums = s => (s.match(/-?\d+/g) || []).map(Number);
const full = make(123);

test('Node 和独立浏览器环境使用同一版本与种子', () => {
  const win = {};
  runInNewContext(readFileSync(require.resolve('../src/bench.js'), 'utf8'), win);
  assert.equal(bench.version, '1.0.0');
  assert.equal(win.PelicanBench.version, bench.version);
  assert.equal(JSON.stringify(win.PelicanBench.make(123)), JSON.stringify(full));
  assert.deepEqual(make('123'), full);
  assert.equal(full.length, 12);
  assert.deepEqual(full.map(t => t.dim), ['逻辑推理','指令遵循','数理空间','代码推演','信息提取','物理直觉'].flatMap(x => [x,x]));
  assert.ok(full.every((t,i) => t.id === 'Q'+String(i+1).padStart(2,'0') && t.title && t.prompt && t.explain));
  assert.ok(full.every((t,i) => t.prompt !== make(456)[i].prompt));
  for (const s of [-1, 0, 1.5, 1000000, NaN, null, undefined, '1x', false]) {
    assert.throws(() => make(s), RangeError);
  }
  const copy = full.map(t => ({...t, answer:'privateKey', explain:'privateSolution'}));
  assert.doesNotMatch(bundle(copy), /privateKey|privateSolution/);
  assert.match(bundle(copy), /不要使用工具/);
});

test('示范答案逐题可评分，缺失和垃圾输入不得分', () => {
  for (const seed of seeds) {
    const tasks = make(seed);
    const { answers, warnings } = split(example(tasks), tasks);
    assert.deepEqual(warnings, []);
    assert.deepEqual(Object.keys(answers), tasks.map(t => t.id));
    for (const t of tasks) {
      assert.equal(answers[t.id], t.answer);
      assert.equal(grade(t, answers[t.id]).ok, true, seed + ' ' + t.id);
      for (const bad of [undefined, '', NaN, t.answer + ' 来自测试', '<img onerror=1>']) {
        assert.equal(grade(t, bad).ok, false, seed + ' ' + t.id);
      }
    }
  }
});

test('不同编号、表格、代码块和冲突', () => {
  const raw = [
    '```text','**Q01:** `FAEDBC`','- Q2：BA','(3) a3/c1/f0/e9','| Q04 | {"ids":[1,2,3],"sum":6} |',
    '5. -3,4,N','6）88','Q07 -8,10,11','1. Q8: 12,B,D,A','【Q９】 20,80',
    '第10题：15,L83,N72','Q11 - 1234','[Q12]: 2,3,-6,7','```'
  ].join('\r\n');
  const first = split(raw,full);
  assert.deepEqual(first.warnings,[]);
  assert.deepEqual(Object.values(first.answers), ['FAEDBC','BA','a3/c1/f0/e9','{"ids":[1,2,3],"sum":6}',
    '-3,4,N','88','-8,10,11','12,B,D,A','20,80','15,L83,N72','1234','2,3,-6,7']);
  const conflict = split('Q1: ABCDEF\nQ01: DCBAFE\nQ13: 2\n解释文字',full);
  assert.deepEqual(conflict.answers, { Q01:'ABCDEF' });
  for (const part of ['重复','Q13','未识别','缺少']) assert.ok(conflict.warnings.join('').includes(part));
});

test('容忍等价数字、括号与分隔符，严格检查题面要求', () => {
  const yes = (id, value) => assert.ok(grade(full[id-1],value).ok, id+' '+value);
  const no = (id, value) => assert.ok(!grade(full[id-1],value).ok, id+' '+value);
  yes(1, [...full[0].answer].join(' → '));
  yes(2, [...full[1].answer].reverse().join('、').toLowerCase());
  no(3, full[2].answer.toUpperCase());
  const {ids,sum} = JSON.parse(full[3].answer);
  yes(4, JSON.stringify({sum,ids}));
  for (const obj of [{ids,sum:String(sum)},{ids,sum,extra:1},{ids:ids.map(String),sum}]) no(4, JSON.stringify(obj));
  no(4, '{"sum":0,'+full[3].answer.slice(1));
  yes(5, '('+full[4].answer.slice(0,-2)+') '+full[4].answer.slice(-1));
  yes(6, '+'+full[5].answer+'.0');
  no(6, full[5].answer+'.1');
  yes(8, full[7].answer.replace(/,([A-E]),([A-E]),([A-E])$/, ' $1$2$3'));
  yes(9, full[8].answer.replace(',', '， '));
  no(10, full[9].answer.split(',').reverse().join(','));
  no(11, full[10].answer+'e0');
  no(12, full[11].answer.replace(/(-?\d+)$/, '0'));
});

// The checks below solve the statements from the displayed text, without
// consulting the generator's random sequence, intermediate values or grading.
function permutations(s) {
  if (!s) return [''];
  return [...s].flatMap(ch => permutations(s.replace(ch,'')).map(p => ch+p));
}
const orders = permutations('ABCDEF');
const pairs = [...new Set(orders.map(s => [...s.slice(0,2)].sort().join('')))];
test('Q01–Q02 每个样卷都恰有一个解', () => {
  for (const seed of seeds) {
    const [rank, faults] = make(seed);
    const clues = [...rank.prompt.matchAll(/([A-F]) 与 ([A-F]) 的工位号之差的绝对值为 (\d)/g)];
    const [,a,b] = rank.prompt.match(/([A-F]) 的工位号比 ([A-F]) 小/);
    assert.equal(clues.length, 4);
    const found = orders.filter(s => s.indexOf(a) < s.indexOf(b) && clues.every(([,x,y,n]) =>
      Math.abs(s.indexOf(x)-s.indexOf(y)) === Number(n)));
    assert.deepEqual(found, [rank.answer], String(seed));
    const claims = faults.prompt.split(/\(\d\) /).slice(1);
    assert.equal(claims.length, 6);
    const possible = pairs.filter(pair => claims.filter(claim => {
      const [x,y] = claim.match(/[A-F]/g).map(ch => pair.includes(ch));
      if (claim.includes('都正常')) return !x && !y;
      if (claim.includes('恰好一个')) return x !== y;
      if (claim.includes('状态相同')) return x === y;
      if (claim.includes('故障且')) return x && !y;
      if (claim.includes('正常或')) return !x || y;
      if (claim.includes('至少一个')) return x || y;
      assert.fail(claim);
    }).length === 4);
    assert.deepEqual(possible, [faults.answer], String(seed));
  }
});

test('Q03–Q06 按分组、集合、方向向量和全路径枚举复核', () => {
  for (const seed of seeds) {
    const [tag,obj,pose,grid] = make(seed).slice(2,6);
    const jobs = tag.prompt.split('\n')[1].split(' ');
    const blocked = tag.prompt.match(/排除 (.) 和 (.)/).slice(1);
    const sorted = [];
    for (let n=99;n>=10;n--) {
      for (const job of jobs) if (job.slice(1) === String(n) && !blocked.includes(job[0])) {
        sorted.push(job[0].toLowerCase() + job[2]);
      }
    }
    assert.equal(tag.answer, sorted.slice(1,-1).join('/'));
    const arr = JSON.parse(obj.prompt.match(/\[[^\]]+\]/)[0]);
    const cutoff = Number(obj.prompt.match(/等于 (\d+)/)[1]);
    const valid = [...new Set(arr.map(Math.abs).filter(x => x > cutoff))].reverse().slice(0,3);
    assert.deepEqual(JSON.parse(obj.answer), {ids:valid,sum:valid[0]+valid[1]+valid[2]});
    let [,x,y,head] = pose.prompt.match(/从 \((-?\d+),(-?\d+)\) 朝 (.)/);
    x = Number(x); y = Number(y);
    let [dx,dy] = {N:[0,1],E:[1,0],S:[0,-1],W:[-1,0]}[head];
    for (const [,turn,motion,n] of pose.prompt.matchAll(/([LRU]?)([FB])(\d)/g)) {
      if (turn === 'L') [dx,dy]=[-dy,dx];
      if (turn === 'R') [dx,dy]=[dy,-dx];
      if (turn === 'U') [dx,dy]=[-dx,-dy];
      x += dx*n*(motion === 'F'?1:-1);
      y += dy*n*(motion === 'F'?1:-1);
    }
    assert.equal(pose.answer, [x,y,dx?(dx>0?'E':'W'):(dy>0?'N':'S')].join(','));
    const [,end,...obstacles] = grid.prompt.match(/\(\d+,\d+\)/g).map(nums);
    function routes(x,y) {
      if (x<0 || y<0 || obstacles.some(([a,b]) => x===a && y===b)) return 0;
      if (x === 0 && y === 0) return 1;
      return routes(x-1,y) + routes(x,y-1);
    }
    assert.equal(Number(grid.answer), routes(...end));
  }
});

test('Q07–Q10 从题面重做程序推演及变更单结算', () => {
  for (const seed of seeds) {
    const [alias,cache,shipment,orders] = make(seed).slice(6,10);
    const original = JSON.parse(alias.prompt.match(/\[[\d,]+\]/)[0]);
    const n = +alias.prompt.match(/range\((\d+)\)/)[1], m = +alias.prompt.match(/% (\d+)/)[1];
    let a = original;
    for (let i=0;i<n;i++) {
      const [x,y,z,b] = a;
      const v = (x+z+i)%m;
      a = i%2 ? [y,z,b,v] : [v,b,z,y];
    }
    assert.equal(alias.answer,[...a,original[1]].join(','));
    const keys = cache.prompt.match(/依次读取 ([A-E ]+)/)[1].split(' ');
    const recent = i => [...new Set(keys.slice(0,i).reverse())].slice(0,3);
    const miss = keys.filter((key,i) => !recent(i).includes(key)).length;
    assert.equal(cache.answer,[miss,...recent(keys.length).reverse()].join(','));
    const [plan,am,pm,,delta,ret,resend] = nums(shipment.prompt.split('\n').slice(1).join(''));
    const owed = plan - am - pm + delta + ret - resend;
    assert.equal(shipment.answer, [plan-owed,owed].join(','));
    const records = {};
    for (const line of orders.prompt.split('\n').slice(1,-1).sort()) {
      const [time,key,region,status,count] = line.split(' ');
      if (time <= '10:30') records[key] = region==='东仓' && status==='确认' ? +count : 0;
    }
    const active = Object.keys(records).filter(key => records[key]).sort();
    assert.equal(orders.answer, [Object.values(records).reduce((x,y)=>x+y,0),...active].join(','));
  }
});

test('Q11–Q12 传动比交叉乘验算，球心每次移动一米再反向', () => {
  for (const seed of seeds) {
    const [bike,ball] = make(seed).slice(10);
    const [front,back,len,rev,coast] = nums(bike.prompt);
    assert.match(bike.answer,/^\d+$/);
    assert.equal((Number(bike.answer) - len*coast)*back, rev*len*front);
    const [,w,,h,r,x,y,vx,vy,time] = nums(ball.prompt);
    function step(size,pos,v) {
      for (let i=0;i<time*Math.abs(v);i++) {
        pos += Math.sign(v);
        if (pos === r || pos === size-r) v = -v;
      }
      assert.ok(pos > r && pos < size-r);
      return [pos,v];
    }
    const [a,b] = step(w,x,vx), [d,e] = step(h,y,vy);
    assert.equal(ball.answer, [a,d,b,e].join(','));
  }
});
