'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { execFile } = require('node:child_process');
const bench = require('../src/bench.js');
const records = require('../src/records.js');

const cli = path.resolve(__dirname, '..', 'cli.cjs');
const tasks = bench.make(42);
const sample = bench.example(tasks);
const key = 'example-only-local-pelican-12345';

function fixture(t) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'pelican-cli-'));
  t.after(() => {
    for (const name of fs.readdirSync(cwd)) fs.unlinkSync(path.join(cwd, name));
    fs.rmdirSync(cwd);
  });
  const file = name => path.join(cwd, name);
  const run = (args, token = '') => new Promise(resolve => {
    const env = { ...process.env, PELICAN_API_KEY: token, NODE_USE_ENV_PROXY: '0' };
    execFile(process.execPath, [cli, ...args], { cwd, env, windowsHide: true, timeout: 15000 },
      (error, stdout, stderr) => resolve({ code: error ? error.code : 0, stdout, stderr }));
  });
  return { run, file, read: name => JSON.parse(fs.readFileSync(file(name), 'utf8')) };
}

async function mock(t, respond) {
  const calls = [];
  const server = http.createServer(async (req, res) => {
    let text = '';
    for await (const chunk of req) text += chunk;
    calls.push({ method: req.method, url: req.url, auth: req.headers.authorization,
      body: text && JSON.parse(text) });
    const result = respond(calls.length);
    res.writeHead(result.status ?? 200, result.headers);
    res.end(result.raw ?? JSON.stringify({ choices: [{ message: { content: result.answer } }] }));
  });
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const url = 'http://127.0.0.1:' + server.address().port + '/v1/chat/completions';
  const args = ['run', '--url', url, '--model', 'local/demo', '--out', 'score.json'];
  return { calls, args };
}

test('prompt 和 grade 生成同一试卷，正确答卷导出后可复评', async t => {
  const { file, run, read } = fixture(t);
  const prompt = await run(['prompt', '--seed', '42']);
  assert.equal(prompt.code, 0, prompt.stderr);
  assert.equal(prompt.stdout.trim(), bench.bundle(tasks).trim());
  fs.writeFileSync(file('答卷.txt'), '\uFEFF' + sample, 'utf16le');
  const result = await run(['grade', '--input', '答卷.txt', '--out', 'score.json',
    '--model', 'test', '--effort', '高']);
  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stdout, /12\/12/);
  const { format, runs } = read('score.json');
  assert.equal(format, 'pelican-check/1');
  assert.equal(runs.length, 1);
  const item = runs[0];
  assert.deepEqual(item, { version: bench.version, model: 'test', seed: 42, effort: '高',
    source: 'manual', answers: bench.split(sample, tasks).answers,
    createdAt: new Date(item.createdAt).toISOString() });
  for (const q of tasks) assert.ok(bench.grade(q, item.answers[q.id]).ok);
});

test('部分答卷保留空字符串并给出警告', async t => {
  const { file, run, read } = fixture(t);
  fs.writeFileSync(file('partial.txt'), 'Q01: ' + tasks[0].answer, 'utf8');
  const result = await run(['grade', '--input', 'partial.txt', '--out', 'partial.json']);
  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stderr, /Q02/);
  assert.match(result.stdout, /答对 1\/12/);
  const { answers } = read('partial.json').runs[0];
  assert.equal(Object.keys(answers).length, 12);
  assert.equal(answers.Q02, '');
});

test('校验种子、次数、凭据来源和地址，不发出远程请求', async t => {
  const { run } = fixture(t);
  for (const [args, message] of [
    [['prompt', '--seed', '0'], /--seed/],
    [['prompt', '--seed', '1000000'], /--seed/],
    [['run'], /--url/],
    [['run', '--url', 'http://127.0.0.1', '--model', 'demo', '--repeat', '11'], /--repeat/],
    [['run', '--url', 'http://example.invalid/api', '--model', 'demo'], /HTTPS/],
    [['run', '--url', 'https://example.invalid/api', '--model', 'demo'], /PELICAN_API_KEY/],
    [['run', '--url', 'https://example.invalid/api?key=' + key, '--model', 'demo'], /查询参数/],
    [['run', '--api-key', key], /参数无效/]
  ]) {
    const result = await run(args);
    assert.equal(result.code, 1);
    assert.match(result.stderr, message);
    assert.ok(!(result.stderr + result.stdout).includes(key));
  }
});

test('run 单轮单请求，复测题目不变，不保存密钥或地址，已有文件绝不覆盖', async t => {
  const { args, calls } = await mock(t, () => ({ answer: sample }));
  const { run, read } = fixture(t);
  const result = await run([...args, '--repeat', '2'], key);
  assert.equal(result.code, 0, result.stderr);
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[0], calls[1]);
  assert.equal(calls[0].auth, 'Bearer ' + key);
  assert.equal(calls[0].method, 'POST');
  assert.equal(calls[0].url, '/v1/chat/completions');
  assert.deepEqual(calls[0].body, { model: 'local/demo', stream: false,
    messages: [{ role: 'user', content: bench.bundle(tasks) }] });
  const data = read('score.json');
  assert.equal(data.runs.length, 2);
  assert.equal(data.runs[0].source, 'api');
  assert.deepEqual(records.normalize(data).runs, data.runs);
  assert.equal(records.score(data.runs[0]).total, 12);
  assert.ok(!(JSON.stringify(data) + result.stdout + result.stderr).includes(key));
  assert.ok(!JSON.stringify(data).includes('127.0.0.1'));
  const again = await run(args, key);
  assert.equal(again.code, 1);
  assert.match(again.stderr, /已存在/);
  assert.equal(calls.length, 2);
  assert.deepEqual(read('score.json'), data);
});

test('本机无需密钥，后续请求失败只保留成功的轮次，不打印错误正文', async t => {
  const { run, read } = fixture(t);
  const { args, calls } = await mock(t, i => i === 1 ? { answer: sample } : { status: 429, raw: key });
  const result = await run([...args, '--repeat', '3']);
  assert.equal(result.code, 1);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].auth, undefined);
  assert.match(result.stderr, /429/);
  assert.ok(!result.stderr.includes(key));
  assert.equal(read('score.json').runs.length, 1);
});

test('拒绝重定向，不自动重试；no-key 可禁用本机鉴权', async t => {
  const { run, file } = fixture(t);
  const { args, calls } = await mock(t, () => ({ status: 307, headers: { Location: '/other' } }));
  const result = await run([...args, '--no-key'], key);
  assert.equal(result.code, 1);
  assert.match(result.stderr, /重定向/);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].auth, undefined);
  assert.equal(fs.existsSync(file('score.json')), false);
});

test('丢弃意外回显密钥的模型回复', async t => {
  const { run, file } = fixture(t);
  const { args } = await mock(t, () => ({ answer: 'Q01: ' + key }));
  const result = await run(args, key);
  assert.equal(result.code, 1);
  assert.ok(!(result.stderr + result.stdout).includes(key));
  assert.equal(fs.existsSync(file('score.json')), false);
});

test('无有效题号时拒绝写入不可导入的空报告', async t => {
  const { run, file } = fixture(t);
  fs.writeFileSync(file('unknown.txt'), '无法作答。');
  const result = await run(['grade', '--input', 'unknown.txt', '--out', 'score.json']);
  assert.equal(result.code, 1);
  assert.equal(fs.existsSync(file('score.json')), false);
});
