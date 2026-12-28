/* Pelican Check | A local, fixed-size PNG. Never rasterize the app or model output. */
;(function (root) {
  'use strict';
  const ink = '#143837', green = '#087e70', muted = '#526f69';
  const font = 'Arial, "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif';
  const pad = n => String(n).padStart(2, '0');
  const dims = ['逻辑推理', '指令遵循', '数理空间', '代码推演', '信息提取', '物理直觉'];

  // Only the two user-visible labels are free text. Keep both on a single line.
  function label(value) {
    return String(value || '未记录')
      .replace(/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g, ' ')
      .replace(/\S+@\S+\.\S+|https?:\/\/\S+|\bsk-[\w-]{10,}|\b1[3-9]\d{9}\b/gi, '已隐藏')
      .replace(/\s+/g, ' ').trim() || '未记录';
  }

  function mascot(ctx) {
    // The cyclist's helmet, orange throat pouch and scarf are drawn directly in canvas.
    ctx.save();
    ctx.translate(632, 231);
    ctx.lineWidth = 6;
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.strokeStyle = ink;
    const draw = (d, fill, stroke = ink) => {
      const path = new Path2D(d);
      if (fill) { ctx.fillStyle = fill; ctx.fill(path); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(path); }
    };
    const disc = (x, y, r, color) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    };
    disc(245, 68, 58, '#ffcf6c');
    draw('M-16 195Q30 199 41 163Q27 168 10 159Q38 148 44 121Q29 126 10 121L48 68Q137 -2 179 96L171 158Q125 183 125 235L145 355H-50Z', '#fffced');
    draw('M90 153Q105 176 161 160Q119 185 122 232L61 207Q78 199 90 153', '#bfe2dc', null);
    draw('M30 90Q43 94 40 113Q60 119 99 110Q111 146 138 173L150 162Q120 122 118 94Z', '#215162');
    draw('M25 99C14 7 125 -20 166 32Q179 45 186 74Q122 71 88 102Q49 114 25 99Z', '#16b7a2');
    draw('M107 15Q156 15 182 70L159 70Q152 35 107 15Z', '#fff5cc', null);
    draw('M40 66Q44 43 66 33', null, '#a7efce');
    draw('M67 59L84 74M87 44L103 58', null);
    draw('M24 90Q50 102 90 93Q123 64 172 68Q194 68 209 77Q200 84 174 82Q128 76 95 105Q56 118 22 104Z', '#225565');
    disc(96, 98, 17, ink);
    disc(96, 98, 11, '#34c8ae');
    disc(96, 98, 5, '#ffcf6c');
    disc(147, 113, 13, ink);
    disc(151, 109, 4, 'white');
    draw('M134 92Q145 86 154 91', null);
    draw('M125 138L122 144M135 138L132 144', null, '#ffa283');
    draw('M163 128Q165 231 253 191L330 157Q291 134 163 128Z', '#ff8746');
    draw('M164 127Q179 88 327 145Q347 151 335 163L323 156Q207 151 164 127Z', '#ffbf3b');
    draw('M191 117Q209 114 246 124M185 153Q193 178 220 179', null, '#ffe48b');
    draw('M-12 171Q36 184 71 200Q111 214 130 206L139 241Q109 264 18 228L-41 208L-24 193Z', '#fc5844');
    draw('M24 168Q47 171 54 192Q60 226 31 238Q1 237 -1 199Q-2 179 24 168Z', '#fb6949');
    draw('M70 215Q96 225 118 220M12 192Q16 183 22 183', null, '#ffb17c');
    ctx.restore();
  }

  function draw(run, score, version, isDemo) {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw Error('浏览器无法绘制分享图');
    const box = (x, y, width, height, radius, fill) => {
      ctx.beginPath();
      ctx.roundRect(x, y, width, height, radius);
      ctx.fillStyle = fill;
      ctx.fill();
    };
    const text = (value, x, y, size, color, weight = 400, align = 'left', max = 1000) => {
      ctx.textAlign = align;
      ctx.font = weight + ' ' + size + 'px ' + font;
      ctx.fillStyle = color;
      let s = String(value);
      if (ctx.measureText(s).width > max) {
        const chars = Array.from(s);
        do { chars.pop(); s = chars.join('') + '…'; }
        while (chars.length && ctx.measureText(s).width > max);
      }
      ctx.fillText(s, x, y);
      return ctx.measureText(s).width;
    };

    ctx.fillStyle = '#f5f8f6';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    box(72, 58, 66, 66, 20, green);
    ctx.strokeStyle = '#ffffff';
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.lineWidth = 8;
    ctx.stroke(new Path2D('M89 91L101 103L122 79'));
    text('鹈鹕评测', 160, 108, 46, ink, 700);
    text('Pelican Check', 370, 106, 32, green, 700);
    if (isDemo) {
      box(810, 54, 198, 72, 36, '#ffcb70');
      text('示例数据', 909, 101, 33, ink, 700, 'center');
    }

    ctx.save();
    box(72, 170, 936, 404, 38, green);
    ctx.clip();
    ctx.fillStyle = '#0d8c7b';
    ctx.beginPath();
    ctx.arc(842, 408, 270, 0, Math.PI * 2);
    ctx.fill();
    mascot(ctx);
    ctx.fillStyle = '#12a38e';
    ctx.fill(new Path2D('M537 590Q627 460 778 519T1035 499V600Z'));
    ctx.fillStyle = '#45c7ac';
    ctx.fill(new Path2D('M650 588Q766 512 861 540T1035 520V600Z'));
    text(label(run.model), 119, 252, 43, '#ffffff', 700, 'left', 490);
    text('推理强度  ' + label(run.effort), 121, 304, 28, '#c5f4e8', 400, 'left', 471);
    const width = text(score.total, 111, 478, 170, '#ffffff', 700);
    text('/ 12', 131 + width, 470, 76, '#a3e6d6', 500);
    const blank = score.missing ? '   ·   缺答 ' + score.missing + ' 题' : '';
    text('客观题答对数' + blank, 121, 528, 29, '#e3fcf4', 500);
    ctx.restore();

    text('分项答对数', 74, 661, 37, ink, 700);
    text('试卷 #' + run.seed, 1004, 659, 31, muted, 500, 'right');
    dims.forEach((dim, index) => {
      const baseline = 738 + index * 75;
      const n = score.dims[dim];
      text(dim, 75, baseline, 34, ink, 500);
      for (let j = 0; j < 2; j++) {
        box(296 + j * 270, baseline - 23, 256, 23, 10, j < n ? green : '#dce8e4');
      }
      text(n + ' / 2', 1004, baseline, 34, n === 2 ? green : ink, 700, 'right');
    });
    box(72, 1163, 936, 2, 1, '#d5e4df');
    const d = new Date(run.createdAt);
    const date = [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-');
    const time = pad(d.getHours()) + ':' + pad(d.getMinutes());
    text(date + '  ' + time, 75, 1225, 29, muted);
    text(isDemo ? '示例答卷' : run.source === 'api' ? 'API 作答' : '手动录入', 542, 1225, 29, muted, 500, 'center');
    text('题库 v' + version, 1004, 1225, 29, muted, 400, 'right', 270);
    text('单份试卷的成绩不代表 IQ，也不能判断账号状态。', 75, 1290, 28, muted);
    return canvas;
  }

  async function download(run, score, version, isDemo = false) {
    const canvas = draw(run, score, version, isDemo);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw Error('生成分享图失败');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const seed = Number.isInteger(run.seed) ? run.seed : 0;
    a.download = 'pelican-check-' + (isDemo ? 'demo-' : '') + seed + '-' + Date.now() + '.png';
    document.body.appendChild(a);
    try { a.click(); }
    finally {
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    }
  }

  root.PelicanPoster = Object.freeze({ download });
})(globalThis);
