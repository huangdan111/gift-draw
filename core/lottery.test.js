import test from 'node:test';
import assert from 'node:assert/strict';
import { weightsOf, worstCase, expectedCost, checkPool, pick, redraw } from './lottery.js';

const pool = [
  { name: '奶茶券', price: 60 },
  { name: '香薰', price: 150 },
  { name: '蓝牙耳机', price: 280 }
];

test('分层权重是 5 / 3 / 2', () => {
  assert.deepEqual(weightsOf(pool), [5, 3, 2]);
});

test('最坏情况取最贵那项', () => {
  assert.equal(worstCase(pool), 280);
});

test('期望成本 = 加权平均', () => {
  // (60*5 + 150*3 + 280*2) / 10 = 131
  assert.equal(expectedCost(pool), 131);
});

test('健康池子能生成', () => {
  const r = checkPool(pool, 300);
  assert.equal(r.ok, true);
  assert.equal(r.healthy, true);
  assert.equal(r.limit, 210);
});

test('全是高价项时被红线拦住', () => {
  const expensive = [
    { name: 'A', price: 280 },
    { name: 'B', price: 290 },
    { name: 'C', price: 300 }
  ];
  const r = checkPool(expensive, 300);
  assert.equal(r.healthy, false);
  // 均价 287，远高于 70% 红线（210）
  assert.equal(r.avg, 287);
});

test('超出预算直接不让生成', () => {
  const r = checkPool([{ price: 500 }], 300);
  assert.equal(r.ok, false);
  assert.match(r.reasons.join(), /超过预算/);
});

test('抽签结果落在池子范围内', () => {
  for (let i = 0; i < 200; i += 1) {
    const idx = pick(pool);
    assert.ok(idx >= 0 && idx < pool.length);
  }
});

test('权重决定频率：便宜的多、贵的少', () => {
  let count = [0, 0, 0];
  for (let i = 0; i < 6000; i += 1) count[pick(pool)] += 1;
  assert.ok(count[0] > count[1] && count[1] > count[2], `实际分布 ${count}`);
});

test('重抽只换同价位档', () => {
  const six = [60, 80, 150, 180, 280, 300].map((price) => ({ price }));
  const w = weightsOf(six); // [5,5,3,3,2,2]
  const next = redraw(six, 0);
  assert.equal(w[next], w[0]);
  // 单项独占一档时没有同档可换
  assert.equal(redraw(pool, 2), -1);
});
