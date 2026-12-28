#!/usr/bin/env node
'use strict';

// 可选的命令行入口。只有显式执行 run 才会发送网络请求。
const fs = require('node:fs');
const { parseArgs } = require('node:util');
const bench = require('./src/bench.js');
const records = require('./src/records.js');

const help = `鹈鹕评测 Pelican Check  ·  Node.js 20+

  node cli.cjs prompt [--seed 42] [--out prompt.txt]
  node cli.cjs grade --input reply.txt [--model 名称] [--effort 高] [--out result.json]
  node cli.cjs run --url 完整接口地址 --model 模型ID [--repeat 3] [--out result.json]

所有命令均接受 --seed 1..999999，默认 42。生成题目和评分必须使用相同的种子。
grade 支持 --input - 从标准输入读取。--out 不覆盖已有文件。
run 逐轮调用 Chat Completions，每轮发一份完整试卷，可能产生费用。
仅从 PELICAN_API_KEY 读取密钥。本机回环接口可以不提供密钥，--no-key 强制不发送。
--effort 仅记录设置，不改变请求参数。详细说明见 CLI.md。`;

const MAX_BYTES = 1024 * 1024;
const flags = {
  prompt: ['seed', 'out'],
  grade: ['seed', 'out', 'input', 'model', 'effort'],
  run: ['seed', 'out', 'url', 'model', 'effort', 'repeat', 'no-key']
};

function positive(raw, max, name) {
  if (!/^\d+$/.test(raw) || Number(raw) < 1 || Number(raw) > max) {
    throw Error(`--${name} 应为 1 到 ${max} 的整数。`);
  }
  return Number(raw);
}

function options(command, args) {
  if (!Object.hasOwn(flags, command)) throw Error('请指定 prompt、grade 或 run。');
  const schema = Object.fromEntries(flags[command].map(name =>
    [name, { type: name === 'no-key' ? 'boolean' : 'string' }]));
  let values;
  try {
    values = parseArgs({ args, options: schema, strict: true }).values;
  } catch {
    // 不回显命令行，避免意外打印用户误传的密钥。
    throw Error('命令行参数无效。请用 --help 查看用法，不要把 API 密钥写进命令行。');
  }
  for (const [name, value] of Object.entries(values)) {
    if (typeof value === 'string' && !value.trim()) throw Error(`--${name} 不能为空。`);
  }
  if (command === 'grade' && !values.input) throw Error('请指定 --input 答卷文件。');
  if (command === 'run' && (!values.model || !values.url)) throw Error('run 需要 --url 和 --model。');
  if (values.model?.trim().length > 160 || values.effort?.trim().length > 160) {
    throw Error('模型名称和推理强度标签各限 160 个字符。');
  }
  return {
    ...values, model: values.model?.trim() || '手动测试', effort: values.effort?.trim() || '未指定',
    seed: positive(values.seed ?? '42', 999999, 'seed'),
    repeat: positive(values.repeat ?? '1', 10, 'repeat')
  };
}

function readReply(file) {
  let bytes;
  try {
    if (file !== '-' && fs.statSync(file).size > MAX_BYTES) throw Error();
    bytes = fs.readFileSync(file === '-' ? 0 : file);
  } catch {
    throw Error('无法读取答卷。请确认文件存在、可读且不超过 1 MiB。');
  }
  if (bytes.length > MAX_BYTES) throw Error('答卷不能超过 1 MiB。');
  // 兼容 Windows PowerShell 5.1 通过重定向写出的 UTF-16LE 文件。
  const encoding = bytes[0] === 255 && bytes[1] === 254 ? 'utf16le' : 'utf8';
  return bytes.toString(encoding).replace(/^\uFEFF/, '');
}

function endpoint(raw, key) {
  let url;
  try { url = new URL(raw); } catch { throw Error('接口地址格式错误。'); }
  if (!/^https?:\/\//i.test(raw) || url.username || url.password || /[?#\\\s]/.test(raw)) {
    throw Error('请提供不含凭据、查询参数或片段的完整 HTTP(S) 接口地址。');
  }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (!local && url.protocol !== 'https:') throw Error('非本机回环接口必须使用 HTTPS。');
  if (!local && !key) throw Error('远程接口需要设置 PELICAN_API_KEY。');
  return url;
}

async function callModel(url, model, prompt, key) {
  const headers = { 'Content-Type': 'application/json' };
  if (key) headers.Authorization = 'Bearer ' + key;
  let response;
  try {
    response = await fetch(url, {
      method: 'POST', headers, redirect: 'error', signal: AbortSignal.timeout(180000),
      body: JSON.stringify({ model, messages: [{ role: 'user', content: prompt }], stream: false })
    });
  } catch {
    throw Error('请求未完成。请检查网络、超时或重定向。不会自动重试。');
  }
  if (!response.ok) {
    await response.body?.cancel().catch(() => {});
    throw Error(`接口返回 HTTP ${response.status}。请检查模型名、权限和可用额度。`);
  }
  let answer;
  try {
    const chunks = [];
    let size = 0;
    for await (const part of response.body) {
      size += part.length;
      if (size > MAX_BYTES) throw Error();
      chunks.push(part);
    }
    answer = JSON.parse(Buffer.concat(chunks).toString('utf8')).choices[0].message.content;
    if (typeof answer !== 'string' || !answer.trim()) throw Error();
  } catch {
    throw Error('无法解析回复。需要 1 MiB 以内、含 choices[0].message.content 文本的非流式 JSON。');
  }
  if (key && answer.includes(key)) throw Error('接口回显了密钥，已丢弃本轮回复。');
  return answer;
}

function evaluate(tasks, text, config, source) {
  const { model, seed, effort } = config;
  const { answers, warnings } = bench.split(text, tasks);
  for (const warning of warnings) console.error('提醒 · ' + warning);
  // 与网页共用校验和评分逻辑，避免两种入口出现分歧。
  const run = records.run({ version: bench.version, seed, model, effort, source,
    createdAt: new Date().toISOString(), answers });
  const { items, total: correct } = records.score(run);
  for (const { task, ok, feedback } of items) {
    // 控制字符仅在终端展示时移除，保留可复评分的原始答题内容。
    const detail = [ok ? '✓' : '×', task.id, task.dim, task.title, feedback].join('  ');
    console.log(detail.replace(/[\x00-\x1F\x7F-\x9F]/g, ' '));
  }
  console.log(`答对 ${correct}/${tasks.length} 题。`);
  return { run, correct };
}

// 请求之前独占创建，避免已有结果被覆盖，也避免把请求额度花在无法保存的文件上。
function output(file) {
  if (!file) return;
  try {
    return fs.openSync(file, 'wx', 0o600);
  } catch (error) {
    throw Error(error.code === 'EEXIST' ? '输出文件已存在，请另选文件名。' : '无法创建输出文件，请检查目录和权限。');
  }
}

async function main([command, ...args]) {
  if (!command || command === 'help' || command === '--help' || args.includes('--help')) {
    console.log(help);
    return;
  }
  const config = options(command, args);
  const key = command === 'run' && !config['no-key'] ? (process.env.PELICAN_API_KEY || '').trim() : '';
  const url = command === 'run' ? endpoint(config.url, key) : undefined;
  const reply = command === 'grade' ? readReply(config.input) : undefined;
  const tasks = bench.make(config.seed);
  const prompt = bench.bundle(tasks);
  const fd = output(config.out);
  const runs = [];
  const scores = [];
  let payload = '';
  try {
    if (command === 'prompt') {
      if (fd === undefined) console.log(prompt);
      else payload = prompt + '\n';
      return;
    }
    console.log(`Pelican Check ${bench.version}  ·  种子 ${config.seed}  ·  共 ${config.repeat} 轮`);
    for (let i = 0; i < config.repeat; i++) {
      console.log(`\n第 ${i + 1} 轮`);
      const text = url ? await callModel(url, config.model, prompt, key) : reply;
      const { run, correct } = evaluate(tasks, text, config, url ? 'api' : 'manual');
      runs.push(run);
      scores.push(correct);
    }
    if (scores.length > 1) {
      const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
      console.log(`\n平均答对 ${mean.toFixed(2)}/${tasks.length} 题，最少 ${Math.min(...scores)}，最多 ${Math.max(...scores)}。`);
    }
  } finally {
    if (fd !== undefined) {
      if (runs.length) payload = JSON.stringify({ format: records.format, runs }, null, 2) + '\n';
      try {
        if (payload) {
          fs.writeFileSync(fd, payload, 'utf8');
          if (runs.length < config.repeat && runs.length > 0) console.error(`已保存完成的 ${runs.length} 轮。`);
        }
      } finally {
        const owned = !payload && fs.fstatSync(fd, { bigint: true });
        fs.closeSync(fd);
        if (owned) {
          // 只清理本次创建、且仍为空的占位文件。
          const current = fs.lstatSync(config.out, { bigint: true, throwIfNoEntry: false });
          if (current && current.ino === owned.ino && current.dev === owned.dev && current.size === 0n) {
            fs.unlinkSync(config.out);
          }
        }
      }
    }
  }
}

main(process.argv.slice(2)).catch(error => {
  console.error('错误 · ' + error.message);
  process.exitCode = 1;
});
