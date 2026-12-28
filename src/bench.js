/* Pelican Check | deterministic, offline task generator and scorer | MIT */
(function (root) {
  'use strict';
  const version = '1.0.0';
  const dimensions = ['逻辑推理', '指令遵循', '数理空间', '代码推演', '信息提取', '物理直觉'];
  const pad = n => String(n).padStart(2, '0');
  const sum = list => list.reduce((s, x) => s + x, 0);

  // A completely local PRNG keeps results stable across browsers and Node.
  function randomSource(seed) {
    let state = seed;
    function int(a, b) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return a + Math.floor((state / 4294967296) * (b - a + 1));
    }
    function shuffle(xs) {
      const arr = [...xs];
      for (let i = arr.length - 1; i > 0; i--) {
        const j = int(0, i);
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    }
    return { int, shuffle };
  }

  function make(seed) {
    if (typeof seed === 'string' && /^\d+$/.test(seed)) seed = Number(seed);
    if (!Number.isInteger(seed) || seed < 1 || seed > 999999) {
      throw new RangeError('种子须为 1 至 999999 的整数');
    }
    const { int, shuffle } = randomSource(seed);
    const list = [];
    function add(title, prompt, answer, explain, kind = 'numbers') {
      const n = list.length;
      list.push({ id: 'Q' + pad(n + 1), dim: dimensions[Math.floor(n / 2)],
        title, prompt, answer: String(answer), explain, kind });
    }

    {
      // Each set of four unsigned distances has exactly two mirror solutions.
      const patterns = [
        [[3,4],[2,5],[1,5],[0,4]], [[0,3],[0,2],[1,5],[1,4]],
        [[3,4],[0,4],[1,5],[1,2]], [[0,4],[0,3],[1,5],[1,2]],
        [[2,5],[3,5],[0,4],[0,1]], [[1,5],[2,3],[0,2],[1,4]]
      ];
      const order = shuffle('ABCDEF');
      const clues = patterns[int(0, patterns.length - 1)].map(([i, j]) => {
        const [a, b] = shuffle([order[i], order[j]]);
        return `${a} 与 ${b} 的工位号之差的绝对值为 ${j - i}`;
      });
      const [i, j] = shuffle([0,1,2,3,4,5]).slice(0, 2).sort((a, b) => a - b);
      const direction = `${order[i]} 的工位号比 ${order[j]} 小`;
      const answer = order.join('');
      add('装配线排位', 'A 至 F 六台机器人各占一个工位，工位号为 1 至 6，每个工位一台。' +
        shuffle([...clues, direction]).join('；') + '。按工位号递增，输出连续六个字母。',
        answer, `先只看四个距离条件，满足它们的顺序只有 ${answer} 和 ${[...order].reverse().join('')}。再用“${direction}”确定方向。`, 'order');
    }
    {
      const [a,b,c,d,e,f] = shuffle('ABCDEF');
      const claims = shuffle([
        [`${a} 和 ${d} 中恰好一个故障`, true],
        [`${b} 和 ${e} 都正常`, false],
        [`${d} 和 ${e} 中至少一个故障`, true],
        [`${a} 和 ${b} 状态相同`, true],
        [`${b} 故障且 ${f} 正常`, false],
        [`${b} 正常或 ${c} 故障（允许两者都成立）`, true]
      ]);
      const answer = [d, e].sort().join('');
      add('六条故障报告', 'A 至 F 六个传感器中恰好两个故障，其余正常。下列六条报告恰好四条为真。' +
        claims.map(([s], i) => `(${i + 1}) ${s}`).join('；') + '。输出两个故障传感器的字母，顺序不限。',
        answer, `枚举 15 对故障组合。只有 ${answer} 对应四条真报告，按题面顺序为${claims.map(x => x[1] ? '真' : '假').join('、')}。`, 'pair');
    }
    {
      const jobs = shuffle('ABCDEFGH');
      const scores = shuffle([int(10,19), int(20,29), 37, 37, int(40,49), int(50,59), int(60,69), int(80,89)]);
      const rows = jobs.map((name,i) => ({ name, score:scores[i] }));
      const blocked = shuffle(rows.filter(row => row.score !== 37)).slice(0, 2);
      const valid = rows.filter(row => !blocked.includes(row)).sort((a,b) => b.score - a.score);
      const digits = valid.map(row => row.name.toLowerCase() + (row.score % 10));
      add('分拣标签', `原始工单按下列顺序到达，字母后是优先级数值。\n${rows.map(v => v.name + v.score).join(' ')}\n` +
        `排除 ${blocked[0].name} 和 ${blocked[1].name}。按数值从大到小排序，同值保持到达顺序。只保留第 2 至第 5 项（含）。每项写小写字母和数值个位，用半角斜线连接，无空格。严格输出这个标签。`,
        digits.slice(1, 5).join('/'), `排除后排序为 ${valid.map(v => v.name + v.score).join('、')}。从第 2 项开始取 4 项，再转写为标签。`, 'label');
    }
    {
      const k = int(4, 8);
      const pool = shuffle([k + 1, k + 3, k + 5, k + 6, k + 8]);
      const items = shuffle([...pool, -pool[0], -pool[1], -pool[3], pool[3], -k, -k + 1, 0]);
      const got = [];
      for (const v of items) {
        if (Math.abs(v) > k && !got.includes(Math.abs(v))) got.push(Math.abs(v));
      }
      const ids = got.slice(-3).reverse();
      add('严格 JSON 变换', `输入 [${items}]。先将全部整数取绝对值，删除小于或等于 ${k} 的值，按初次出现顺序去重。取末尾三项并倒序。答案仅为单行 JSON 对象，且只有键 "ids" 和 "sum"。ids 是所得三个整数的数组，sum 是这三项的和（数字），不允许重复键。键序不限。`,
        JSON.stringify({ ids, sum:sum(ids) }), `取绝对值、筛选并去重后为 [${got}]，倒取末尾三项得到 [${ids}]，合计 ${sum(ids)}。`, 'json');
    }
    {
      const compass = 'NESW';
      const delta = [[0,1],[1,0],[0,-1],[-1,0]];
      let x = int(-6,6), y = int(-6,6), h = int(0,3);
      const start = `(${x},${y}) 朝 ${compass[h]}`;
      const commands = shuffle(['F','F','F','F','B','B','B']).map((v,i) =>
        (i ? shuffle('LRU')[0] : '') + v + int(2,9));
      const trail = [];
      for (const cmd of commands) {
        h = (h + ({L:3,R:1,U:2}[cmd[0]] || 0)) % 4;
        const distance = (cmd.includes('B') ? -1 : 1) * Number(cmd.slice(-1));
        x += distance * delta[h][0];
        y += distance * delta[h][1];
        trail.push(`(${x},${y})${compass[h]}`);
      }
      add('巡检车位姿', `平面上向东 x 增，向北 y 增。车从 ${start} 出发。指令组开头可有 L（左转 90°）、R（右转 90°）、U（掉头），先转向再按 F 前进或 B 后退给定格数，后退不改变朝向。依次执行 ${commands.join(' ')}。输出 x,y,朝向，朝向用 N/E/S/W 分别表示北东南西。`,
        [x,y,compass[h]].join(','), `逐组执行后的坐标与朝向为 ${trail.join(' → ')}。`, 'pose');
    }
    {
      const w = int(6,8), h = int(5,7);
      const blocks = [[int(1,2),int(1,h-1)], [int(3,4),int(1,h-1)], [int(5,w-1),int(1,h-1)]];
      const dp = Array(w + 1).fill(0);
      dp[0] = 1;
      for (let y = 0; y <= h; y++) {
        for (let x = 1; x <= w; x++) {
          dp[x] = blocks.some(([i,j]) => x === i && y === j) ? 0 : dp[x] + dp[x-1];
        }
      }
      add('网格避障', `从 (0,0) 走到 (${w},${h})，每步只可把 x 或 y 中一个坐标加 1。禁止经过格点 ${blocks.map(v => '(' + v + ')').join('、')}。共有几条不同的路径？只输出整数。`,
        dp[w], `起点记 1，禁点记 0，其余格点累加左方和下方的路径数。最后一行从左至右是 [${dp}]。`);
    }
    {
      const values = shuffle([int(1,3), int(4,6), int(7,10), int(11,15)]);
      const iterations = int(5,8), mod = int(13,23);
      const a = values.slice(), copy = a.slice();
      for (let i = 0; i < iterations; i++) {
        const v = a.shift();
        a.push((v + a[1] + i) % mod);
        if (i % 2 === 0) a.reverse();
      }
      add('列表别名', '按 Python 3 语义推演，输出 print 打印的五个整数，按顺序用逗号分隔。\n' +
        `a = [${values}]\nb = a\nc = a[:]\nfor i in range(${iterations}):\n    v = b.pop(0)\n    a.append((v + a[1] + i) % ${mod})\n    if i % 2 == 0:\n        b.reverse()\nprint(*a, c[1])`,
        [...a,copy[1]].join(','), `b 和 a 指向同一列表。每轮先弹出首项，再读取新的 a[1]，偶数轮原地反转。最终 a 为 [${a}]，副本 c 的第二项仍为 ${copy[1]}。`);
    }
    {
      const seq = [...shuffle('ABC'), ...shuffle('CADBACEDB'), ...shuffle('ABCE')];
      const cache = [];
      let misses = 0;
      for (const key of seq) {
        const pos = cache.indexOf(key);
        if (pos < 0) {
          misses++;
          if (cache.length === 3) cache.shift();
        } else cache.splice(pos,1);
        cache.push(key);
      }
      add('缓存替换', `容量为 3 的 LRU 缓存初始为空。命中时移到最新，未命中时插入为最新，已满则先淘汰最久未用项。依次读取 ${seq.join(' ')}。输出未命中次数和最终三个键（从最旧到最新，每个键一个字母），格式为 次数,字母,字母,字母。`,
        [misses,...cache].join(','), `总共 ${seq.length} 次读取，命中 ${seq.length - misses} 次。最后按最近一次访问的时间从早到晚排列为 ${cache.join('、')}。`, 'lru');
    }
    {
      const planned = int(150,198), a = int(41,64), b = int(21,39), redo = int(6,14), pass = int(1,5), c = int(18,31);
      add('访谈里的返工件', `同一天的模拟工厂访谈，统计截至 17:00 的实际交付情况。\n主管：“甲单计划 ${planned} 件。上午交了 ${a}，下午又交了 ${b+3}，乙单另交 ${c}。”\n仓管：“更正一下，下午报的甲单有 3 件只开了单，没发走。上午发的有 ${redo} 件被客户退回返工。”\n质检：“其中 ${pass} 件修好又交给客户了，剩下的明早交。除此之外没有退货或补交。”\n甲单当前在客户手里的件数、甲单尚欠件数各多少？按此顺序输出两个整数，以逗号分隔。`,
        [a+b-redo+pass, planned-a-b+redo-pass].join(','), `只算甲单，下午实发 ${b}。在客户手里有 ${a} + ${b} − ${redo} + ${pass} = ${a+b-redo+pass} 件，再从计划数扣除得到尚欠量。`);
    }
    {
      const ids = shuffle('KLMN').map(x => x + int(10,99));
      const [a,b,c,d] = ids, n = int(25,48), q = int(51,79), other = int(7,19);
      const logs = shuffle([
        `09:13 ${a} 东仓 确认 ${n+8}`,`10:21 ${a} 东仓 确认 ${n}`,
        `09:17 ${b} 东仓 确认 ${other}`,`10:29 ${b} 东仓 取消 0`,
        `10:08 ${c} 西仓 确认 ${q}`,`10:30 ${c} 东仓 确认 ${q}`,
        `10:34 ${a} 东仓 取消 0`,`10:03 ${d} 东仓 草稿 ${other+6}`
      ]);
      add('仓库变更记录', '下列是同日乱序的整单快照，列为“时间 单号 仓库 状态 件数”。截至 10:30（含），每个单号只认最后一条快照，再筛选东仓已确认订单。\n' + logs.join('\n') +
        '\n输出合计件数，然后按单号字典序输出有效单号，使用半角逗号分隔。',
        [n+q,...[a,c].sort()].join(','), `${a} 按 10:21 的 ${n} 件计，10:34 的取消尚未发生。${c} 于 10:30 调入东仓 ${q} 件。${b} 已取消，${d} 为草稿。`, 'records');
    }
    {
      const [front,rear] = shuffle([[42,18],[40,16],[36,16],[48,18],[44,16]])[0];
      const revs = int(5,12), perimeter = int(12,17) * 12, coast = int(3,13);
      const dist = revs * perimeter * front / rear + coast * perimeter;
      add('自行车传动', `前链盘 ${front} 齿，后飞轮 ${rear} 齿，后轮周长 ${perimeter} 厘米。先正向蹬踏 ${revs} 整圈（按前链盘计），此时飞轮与后轮同步。随后不再蹬踏，靠惯性让后轮又向前滚了 ${coast} 圈。链条不跳齿，轮胎不打滑。总共前进多少厘米？只输出整数。`,
        dist, `蹬踏时，每转一圈前链盘带动后轮转 ${front}/${rear} 圈。距离为 (${revs} × ${front}/${rear} + ${coast}) × ${perimeter} = ${dist} 厘米。`);
    }
    {
      const radius = int(1,3), width = int(14,22), height = int(12,18);
      const sec = int(9,16);
      function bounce(size) {
        const span = size - 2*radius;
        const v = int(4,10) * (int(0,1) ? 1 : -1);
        let start = int(1,span-1);
        if ((start + v * sec) % span === 0) start = start === 1 ? 2 : start - 1;
        const u = ((start + v*sec) % (2*span) + 2*span) % (2*span);
        return { start:start + radius, v, pos:radius + Math.min(u, 2*span-u), end:u < span ? v : -v };
      }
      const x = bounce(width), y = bounce(height);
      add('小球多次反弹', `矩形内壁位于 x=0、x=${width}、y=0、y=${height} 米。半径 ${radius} 米的小球，球心从 (${x.start},${y.start}) 米出发，速度 (${x.v},${y.v}) 米/秒。没有重力和摩擦。碰壁时垂直该壁的速度分量反号，另一分量不变；碰角时两者均反号。经过 ${sec} 秒，按 x,y,vx,vy 输出球心位置和速度的四个整数。`,
        [x.pos,y.pos,x.end,y.end].join(','), `球心活动区间为 [${radius},${width-radius}] 和 [${radius},${height-radius}]。分别沿两轴展开直线，再按区间长度往返折回。终点为 (${x.pos},${y.pos})，速度为 (${x.end},${y.end})。`);
    }
    return list;
  }

  // Only strip markup that wraps the answer. Never evaluate candidate code.
  function unwrap(text) {
    let s = String(text ?? '').trim()
      .replace(/^```(?:json|txt|text)?\s*\n([\s\S]*?)\n```$/i, '$1').trim();
    for (const mark of ['**','__','`','**']) {
      if (s.startsWith(mark) && s.endsWith(mark) && s.length > 2 * mark.length) {
        s = s.slice(mark.length, -mark.length).trim();
      }
    }
    return s;
  }
  function compact(text) {
    return text.normalize('NFKC').toUpperCase().replace(/[−﹣]/g,'-')
      .replace(/(?:。|\.)$/, '').trim()
      .replace(/^(?:\(([^()]*)\)|\[([^\[\]]*)\])$/, '$1$2').trim();
  }
  function sameNumber(s, expected) {
    return /^[+-]?\d+(?:\.0+)?$/.test(s) && Number(s) === Number(expected);
  }
  function grade(task, text) {
    const s = unwrap(text);
    const fail = feedback => ({ ok:false, feedback });
    if (!s) return fail('未收到答案');
    if (s.length > 4096) return fail('答案过长，请只填写结果');
    let ok = false;
    const exp = task.answer;
    const v = compact(s).replace(/\s+/g, ' ');
    const fields = v.split(/\s*[,、;|]\s*|\s+/);
    const expected = exp.split(',');
    switch (task.kind) {
      case 'order':
      case 'pair': {
        if (!/^[A-F](?:(?:\s*(?:[,、;|和与→]|->|-)?\s*)[A-F]){1,5}$/.test(v)) break;
        const letters = v.match(/[A-F]/g);
        ok = (task.kind === 'pair' ? letters.sort() : letters).join('') === exp;
        break;
      }
      case 'label':
        if (!/^[a-h]\d(?:\/[a-h]\d){3}$/.test(s)) return fail('应为四组小写字母和个位数字，用半角 / 连接');
        ok = s === exp;
        break;
      case 'json': {
        // Strict keys and integer literals. Checking the tokens before parsing
        // prevents duplicate keys from silently overwriting earlier answers.
        if (/[\r\n]/.test(s)) return fail('本题要求单行 JSON');
        let obj;
        try { obj = JSON.parse(s); } catch { return fail('不是有效的 JSON'); }
        if (!obj || !Array.isArray(obj.ids) || obj.ids.length !== 3 ||
            !obj.ids.every(Number.isSafeInteger) || !Number.isSafeInteger(obj.sum) ||
            (s.match(/:/g) || []).length !== 2 || Object.keys(obj).length !== 2) {
          return fail('只允许 ids 整数数组和 sum 数字两个键，且不能重复');
        }
        const expectedObj = JSON.parse(exp);
        ok = obj.ids.every((n, i) => n === expectedObj.ids[i]) && obj.sum === expectedObj.sum;
        break;
      }
      case 'pose':
      case 'records':
      case 'lru':
      case 'numbers': {
        if (task.kind === 'pose') {
          const v2 = v.replace(/^\(\s*([^()]+)\s*\)\s*([NESW])$/, '$1,$2')
            .replace(/^\(\s*([^()]+)\s*\)(?=[,、;|\s])/, '$1');
          if (v2 !== v) fields.splice(0, fields.length, ...v2.split(/\s*[,、;|]\s*|\s+/));
        }
        if (task.kind === 'lru' && fields.length === 2 && /^[A-E]{3}$/.test(fields[1])) {
          fields.push(...fields.pop());
        }
        if (fields.length !== expected.length) return fail(`需要按顺序填写 ${expected.length} 项`);
        ok = expected.every((x, i) => /^-?\d+$/.test(x) ? sameNumber(fields[i], x) : fields[i] === x);
        break;
      }
      default: return fail('无法识别的题型');
    }
    return ok ? { ok:true, feedback:'符合要求' } : fail('结果与标准答案不符');
  }

  function bundle(tasks) {
    const intro = [
      '请独立完成以下 ' + tasks.length + ' 道题。不要使用工具、搜索、外部程序、计算器或代码执行器。',
      '只输出最终答案，每题一行，按题目给定的 Q 编号加半角冒号和空格（如 ' +
        (tasks[0]?.id || 'Q01') + ': 答案）。冒号后仅写该题要求的结果，不要解释、Markdown 或代码围栏。'
    ].join('\n');
    return [intro, ...tasks.map(task => task.id + ' ' + task.title + '\n' + task.prompt)].join('\n\n');
  }
  function example(tasks) {
    return tasks.map(task => task.id + ': ' + task.answer).join('\n');
  }
  function split(text, tasks) {
    const answers = {}, warnings = [];
    const known = new Set(tasks.map(task => task.id));
    let ignored = 0;
    const input = String(text ?? '').replace(/\r\n?/g, '\n');
    for (const raw of input.split('\n')) {
      const line = raw.trim().replace(/^>\s*/, '').replace(/^[-*•+]\s+/, '')
        .replace(/^\|\s*(.*?)\s*\|$/, '$1');
      if (!line || /^```\w*$/.test(line) || /^[-:\s|]+$/.test(line)) continue;
      const clean = line.replace(/^(?:\*\*|__|`)(.{1,20}?)(?:\*\*|__|`)(?=\s|[:：.、|]|$)/, '$1');
      // Require punctuation after a bare number, to avoid treating an answer
      // or an explanation on the next line as an additional question.
      const hit = clean.match(/^(?:\d{1,2}[.)、]\s*(?=[QqＱｑ]))?[\[(【（]?\s*([QqＱｑ]|第)?\s*([0-9０-９]{1,3})\s*(?:题)?(\s*[\]）)】]\s*(?:[:：.、|=]\s*)?|\s*[:：.、|=]\s*|\s+-\s+|\s+|$)(.*)$/);
      if (!hit || (!hit[1] && !hit[3].trim())) { ignored++; continue; }
      const id = 'Q' + pad(Number(hit[2].normalize('NFKC')));
      if (!known.has(id)) { warnings.push('忽略本卷以外的题号 ' + id); continue; }
      if (Object.prototype.hasOwnProperty.call(answers, id)) {
        warnings.push(id + ' 重复出现，保留第一项，请核对');
        continue;
      }
      answers[id] = unwrap(hit[4]);
    }
    if (ignored) warnings.push(`有 ${ignored} 行未识别，请按每行一个题号检查`);
    const missing = tasks.filter(t => !answers[t.id]).map(t => t.id);
    if (missing.length) warnings.push('缺少答案 ' + missing.join('、'));
    return { answers, warnings };
  }

  const api = Object.freeze({ version, make, grade, bundle, split, example });
  root.PelicanBench = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
