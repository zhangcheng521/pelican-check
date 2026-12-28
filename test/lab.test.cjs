'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { config, start, step, mount } = require('../src/lab.js');
const { dt, gravity, omega, drag, radius, ball, restitution } = config;
const apothem = radius * Math.cos(Math.PI / 6);
const limit = apothem - ball;
const damping = Math.exp(-drag * dt);
const near = (a, b, eps = 1e-7) => assert.ok(Math.abs(a - b) <= eps, a + ' != ' + b);

function assertInside(s) {
  // Independent check using edge cross products, including the disk radius.
  let a = s.angle, x = radius * Math.cos(a), y = radius * Math.sin(a);
  for (let i = 0; i < 6; i++) {
    a += Math.PI / 3;
    const x2 = radius * Math.cos(a), y2 = radius * Math.sin(a);
    const inner = ((x2 - x) * (s.y - y) - (y2 - y) * (s.x - x)) / radius;
    assert.ok(inner >= ball - 1e-7, '球面穿过第 ' + i + ' 条边');
    x = x2;
    y = y2;
  }
}

test('参考动画可在浏览器和 Node 中复用相同接口，重置不共享状态', () => {
  assert.equal(globalThis.PelicanLab.mount, mount);
  const first = start(), initial = start();
  assert.equal(step(first), null);
  assert.equal(first.vy, initial.vy * damping + gravity * dt);
  assert.ok(first.vx < initial.vx);
  near(first.x, initial.x + first.vx * dt);
  near(first.angle, initial.angle + omega * dt);
  assert.deepEqual(start(), initial);
});

test('右侧旋转壁在上半部向右退、下半部向左迎，反弹满足相对法向恢复系数', () => {
  // Pick initial angles so that the wall is vertical at the collision.
  for (const y of [-88, 0, 88]) {
    const s = { ...start(), angle: -Math.PI / 6 - omega * dt, x: limit - 2, y, vx: 680, vy: 10 };
    assertInside(s);
    const incoming = s.vx * damping;
    const hit = step(s);
    assert.equal(hit.side, 0);
    near(hit.x, apothem);
    near(s.x, limit);
    const wallSpeed = -omega * hit.y;
    near(hit.speed, incoming - wallSpeed);
    near(s.vx - wallSpeed, -restitution * (incoming - wallSpeed));
    assertInside(s);
  }
});

test('修正重叠时不会给正在脱离边壁的球额外冲量', () => {
  const s = { ...start(), angle: -Math.PI / 6 - omega * dt, x: limit + 1, y: 0, vx: -95 };
  assert.equal(step(s), null);
  near(s.vx, -95 * damping);
  near(s.x, limit);
  assertInside(s);
});

test('撞角与多次碰撞后仍在六条内边界内，不会静止或溢出', () => {
  const corner = { ...start(), x: 280, y: 0, angle: -omega * dt, vx: 1200, vy: 0 };
  assertInside(corner);
  assert.ok(step(corner));
  assertInside(corner);
  const s = start();
  let impacts = 0;
  for (let i = 0; i < 180 / dt; i++) {
    const hit = step(s);
    if (hit && hit.speed > 100 && i >= 120 / dt) impacts++;
    assertInside(s);
    assert.ok(Number.isFinite(s.spin) && Number.isFinite(s.turn));
    assert.ok(Math.hypot(s.vx, s.vy) < 3000);
  }
  assert.ok(impacts > 20);
});
