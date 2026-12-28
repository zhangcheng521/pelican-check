'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const interview = require('../src/interview.js');
const { prompt, criteria, reference } = interview;
const lines = prompt.split('\n访谈逐字稿\n')[1].split('\n');

test('虚构长访谈、核对点与参考答案相互独立', () => {
  assert.equal(interview, globalThis.PelicanInterview);
  assert.match(prompt, /完全虚构/);
  assert.ok(lines.join('').length > 9500 && lines.join('').length < 11500);
  assert.equal(criteria.length, 5);
  assert.equal(reference.split('\n').length, 5);
  assert.ok(reference.length < 400);
  for (const item of criteria) {
    assert.ok(item.length <= 42);
    assert.ok(!prompt.includes(item));
  }
  assert.ok(!prompt.includes('13/52'));
});

test('每条发言都有连续的行号，所有引用都可定位', () => {
  assert.equal(lines.length, 121);
  lines.forEach((line, i) => {
    const match = line.match(/^\[(\d{3})\] (\S+?)｜(.+)$/);
    assert.ok(match);
    assert.equal(Number(match[1]), i + 1);
  });
  for (const text of [...criteria, ...reference.split('\n')]) {
    const refs = Array.from(text.matchAll(/\[(\d{3})(?:–(\d{3}))?\]/g));
    assert.ok(refs.length >= 1);
    for (const [, start, end = start] of refs) {
      assert.ok(+start > 0 && +end <= lines.length && +start <= +end);
    }
  }
});

test('关键更正、跨段证据及试点分母与参考结论一致', () => {
  const at = n => lines[n - 1];
  assert.match(at(6), /三十七.*十七.*十二.*八/);
  assert.match(at(60), /四个号.*三十三/);
  assert.match(at(62), /扣掉这三单.*两单/);
  assert.match(at(63), /二十八/);
  assert.match(at(37), /十五点四十/);
  assert.match(at(41), /十六点十六/);
  assert.match(at(42), /十六点十九/);
  assert.match(at(43), /十六点四十七.*十二号九点/);
  assert.match(at(45), /六点五十.*签到.*七点二十六出站/);
  assert.match(at(47), /原封那一包/);
  assert.match(at(79), /没批写回.*脱敏/);
  assert.match(at(92), /十七点整也算/);
  assert.match(at(98), /六十二条.*五十二个工单/);
  assert.match(at(100), /十三.*五十二/);
  assert.match(at(103), /九单/);
  assert.match(at(104), /四个号.*两单/);
  assert.match(at(112), /班长.*复核/);
  assert.match(at(115), /两周.*百分之十也算过线/);
  assert.match(at(118), /无法评估/);
  const [, failed, total, percent] = reference.match(/(\d+)\/(\d+)=(\d+)%/);
  assert.equal(Number(failed) / Number(total) * 100, Number(percent));
});
