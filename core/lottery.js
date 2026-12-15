/**
 * 抽签核心算法（零依赖，纯函数）
 *
 * 这个文件是整个项目里唯一值得被复用的部分：
 * 预算三道闸门里的两道、以及“抽一次”和“同价位重抽”都在这儿。
 * 网页版、小程序版、以后的服务端都能直接用。
 *
 * 数据形状：item = { id, name, price, ... }，只要求 price 是数字。
 */

/** 把池子按价格升序分成三档，给 5 / 3 / 2 的权重 */
export function weightsOf(items) {
  const n = items.length;
  const w = new Array(n).fill(3);
  if (n === 0) return w;
  if (n <= 2) return w.map(() => 1); // 太少的池子不玩概率

  const order = items.map((_, i) => i).sort((a, b) => items[a].price - items[b].price);
  const lowEnd = Math.ceil(n / 3);
  const midEnd = Math.ceil((n * 2) / 3);
  order.forEach((idx, rank) => {
    w[idx] = rank < lowEnd ? 5 : rank < midEnd ? 3 : 2;
  });
  return w;
}

/** 最坏情况：抽到池子里最贵的那一样要花多少 */
export function worstCase(items) {
  if (!items.length) return 0;
  return Math.max(...items.map((it) => it.price));
}

/** 期望成本：权重加权平均，代表“平均每次送礼要花多少” */
export function expectedCost(items) {
  if (!items.length) return 0;
  const w = weightsOf(items);
  const total = w.reduce((a, b) => a + b, 0);
  const sum = items.reduce((acc, it, i) => acc + it.price * w[i], 0);
  return Math.round(sum / total);
}

/**
 * 预算体检。三道闸门里的前两道都在这里判。
 * - 超出预算上限 → 直接不让生成
 * - 期望成本超过预算的 maxRatio（默认 70%）→ 提示但不拦，用户可以自己承担
 */
export function checkPool(items, budget, { maxRatio = 0.7 } = {}) {
  const worst = worstCase(items);
  const avg = expectedCost(items);
  const limit = Math.round(budget * maxRatio);
  const reasons = [];

  if (!items.length) reasons.push('池子是空的');
  if (worst > budget) reasons.push(`最坏情况 ¥${worst} 超过预算 ¥${budget}`);
  if (avg > limit) reasons.push(`平均成本 ¥${avg} 超过预算七成（¥${limit}）`);

  return {
    ok: items.length > 0 && worst <= budget,
    healthy: avg <= limit,
    worst,
    avg,
    limit,
    budget,
    reasons
  };
}

/** 按权重抽一次，返回下标 */
export function pick(items, rand = Math.random) {
  if (!items.length) return -1;
  const w = weightsOf(items);
  const total = w.reduce((a, b) => a + b, 0);
  let r = rand() * total;
  for (let i = 0; i < items.length; i += 1) {
    r -= w[i];
    if (r <= 0) return i;
  }
  return items.length - 1;
}

/** 重抽：只在同一权重档里换一个，避免落差过大 */
export function redraw(items, currentIndex, rand = Math.random) {
  const w = weightsOf(items);
  const band = w[currentIndex];
  const candidates = items
    .map((it, i) => ({ it, i }))
    .filter((o) => w[o.i] === band && o.i !== currentIndex);
  if (!candidates.length) return -1;
  return candidates[Math.floor(rand() * candidates.length)].i;
}
