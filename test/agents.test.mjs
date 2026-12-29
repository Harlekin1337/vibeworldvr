// The programs that may answer inside a room (agenten.mjs): are their rights as small as promised, and is their answer understood?
// Stand-ins take the place of the real programs. They speak the same format and write down how they were called.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { bis, pruefstand, schlaf } from '../werkzeug/pruefstand.mjs';
import { PROGRAMME, ausText, dateien, finde } from '../agenten.mjs';
import { FORM } from '../agent.mjs';
import { mitForm } from '../absicht.mjs';

const form = {
  type: 'object',
  additionalProperties: false,
  required: ['answer'],
  properties: { answer: { type: 'string' }, points: { type: 'array' } },
};
const tmp = fs.mkdtempSync(join(os.tmpdir(), 'agents-'));
after(() => fs.rmSync(tmp, { recursive: true, force: true }));
const falsch = (name, sagt, vorher = '') => {
  const f = join(tmp, `${name}.mjs`);
  fs.writeFileSync(
    f,
    `import fs from 'node:fs';
const ein = fs.readFileSync(0, 'utf8'), a = process.argv.slice(2);
fs.appendFileSync(${JSON.stringify(f + '.log')}, JSON.stringify({ a, ein, cwd: process.cwd(), pwd: process.env.PWD, opencode: process.env.OPENCODE_CONFIG_CONTENT, dicht: process.env.OPENCODE_DISABLE_PROJECT_CONFIG }) + '\\n');
${vorher}
const j = (...l) => l.forEach((x) => console.log(JSON.stringify(x)));
${sagt}`,
  );
  return f;
};
const antwort = JSON.stringify({
  answer: 'What matters to you about it?',
  points: [{ title: 'Gulf Stream', sentence: 'Carries 30 Sv (note.txt)', kind: 'idee', from: 'file', under: '' }],
});
const FALSCH = {
  codex: falsch(
    'codex',
    `j({ type: 'thread.started', thread_id: 't1' }, { type: 'item.completed', item: { type: 'agent_message', text: ${JSON.stringify(antwort)} } }, { type: 'turn.completed' });`,
  ),
  opencode: falsch(
    'opencode',
    `j({ type: 'text', sessionID: 's1', part: { messageID: 'm1', text: ${JSON.stringify('Here it is: ' + antwort)} } });`,
  ),
};
const rufe = (n) =>
  fs
    .readFileSync(FALSCH[n] + '.log', 'utf8')
    .trim()
    .split('\n')
    .map(JSON.parse);

test('Claude Code gets three tools that only read', () => {
  const a = PROGRAMME.claude.befehl({ form, regeln: 'x' });
  assert.equal(a[a.indexOf('--tools') + 1], 'Read,Grep,Glob');
  assert.equal(a[a.indexOf('--permission-mode') + 1], 'dontAsk');
  assert.ok(a.includes('--restricted') && a.includes('--strict-mcp-config'));
});
test('Codex gets no tools for files or commands and may not write', () => {
  for (const resume of [null, 't1']) {
    const a = PROGRAMME.codex.befehl({ schema: 'f.json', regeln: 'x', resume });
    assert.equal(a[a.indexOf('--sandbox') + 1], 'read-only');
    for (const f of ['shell_tool', 'unified_exec', 'view_image', 'apps', 'plugins', 'hooks'])
      assert.equal(a[a.indexOf(f) - 1], '--disable', f);
    assert.equal(a[a.indexOf('--web-search') + 1], 'disabled');
    assert.ok(a.includes('--ignore-user-config') && !a.some((x) => /dangerous|full-access|workspace-write/.test(x)));
  }
});
test('OpenCode gets no tools and ignores settings that lie in the room', () => {
  const env = PROGRAMME.opencode.env({ regeln: 'x', form }),
    c = JSON.parse(env.OPENCODE_CONFIG_CONTENT);
  assert.deepEqual(c.agent['vibeworld-room'].permission, { '*': 'deny' });
  assert.equal(c.share, 'disabled');
  assert.equal(env.OPENCODE_DISABLE_PROJECT_CONFIG, '1');
  assert.ok(!PROGRAMME.opencode.befehl({ cwd: '.' }).includes('--auto'));
});
test('the text of the files travels along, later only what is new', () => {
  const d = fs.mkdtempSync(join(tmp, 'files-'));
  fs.writeFileSync(join(d, 'note.txt'), '30 Sv');
  fs.writeFileSync(join(d, 'paper.pdf'), '%PDF');
  fs.writeFileSync(join(d, 'long.csv'), 'x'.repeat(500000));
  const a = dateien(d);
  assert.match(a.text, /File note\.txt:\n<<<\n30 Sv\n>>>/);
  assert.match(a.text, /File paper\.pdf: you cannot read/);
  assert.ok(a.text.length < 200000);
  assert.deepEqual(dateien(d, Date.now() + 60000), { text: '', bilder: [] });
});
test('an answer is understood with and without the form', () => {
  assert.equal(ausText('```json\n{"answer":"yes","points":[]}\n```').answer, 'yes');
  assert.deepEqual(ausText('Just a sentence.'), { answer: 'Just a sentence.', points: [] });
  assert.deepEqual(ausText('{"answer":"a","style":[{"rule":"darker"}]}').style, [{ rule: 'darker' }]);
  // proof and search words arrive also from a program that cannot be given a form
  const a = ausText('{"answer":"a","evidence":[{"file":"x.md","page":1,"quote":"y"}],"search":"sleep"}');
  assert.deepEqual([a.evidence.length, a.search], [1, 'sleep']);
  assert.equal(ausText('{"answer":'), null);
  assert.equal(ausText(''), null);
});
test('the form of an answer is one that Codex accepts, and what it leaves empty is left out', async () => {
  let form;
  const d = fs.mkdtempSync(join(tmp, 'form-')),
    sagt = {
      answer: 'Faster.',
      points: [],
      search: null,
      game: { set: { speed: 20, turn: null }, blocks: null, answers: [{ place: 'goal', text: '60 birds' }] },
    };
  const run = async (a) => {
    form = JSON.parse(fs.readFileSync(a[a.indexOf('--output-schema') + 1], 'utf8'));
    return {
      code: 0,
      klage: '',
      aus: JSON.stringify({ type: 'item.completed', item: { type: 'agent_message', text: JSON.stringify(sagt) } }),
    };
  };
  const a = await PROGRAMME.codex.ask(run, { cwd: d, text: 'x', form: FORM, regeln: 'x' });
  assert.deepEqual(a.game, { set: { speed: 20 }, answers: [{ place: 'goal', text: '60 birds' }] });
  assert.ok(!('search' in a));
  // every object is closed and names all of its fields as required
  const sieh = (f, wo) => {
    if (f.properties) {
      assert.equal(f.additionalProperties, false, wo);
      assert.deepEqual(f.required, Object.keys(f.properties), wo);
      for (const [k, v] of Object.entries(f.properties)) sieh(v, `${wo}.${k}`);
    } else assert.ok(![f.type].flat().includes('object'), `${wo}: an object without a list of its fields`);
    if (f.items) sieh(f.items, wo + '[]');
  };
  sieh(form, 'form');
  assert.deepEqual(form.properties.search.type, ['string', 'null']);
});
test('the second reading before a decision reaches the room through Codex and OpenCode too', async () => {
  const d = fs.mkdtempSync(join(tmp, 'intent-')),
    intent = { reading: 'A place to stand in', other: 'A model of it on a table', minutesLost: 8, act: 'ask' },
    text = JSON.stringify({ intent, answer: 'Do you want to stand in it, or see a model?', points: [] }),
    form = mitForm(FORM, true);
  let codex;
  const c = await PROGRAMME.codex.ask(
    async (a) => {
      codex = JSON.parse(fs.readFileSync(a[a.indexOf('--output-schema') + 1], 'utf8'));
      return { code: 0, klage: '', aus: JSON.stringify({ type: 'item.completed', item: { type: 'agent_message', text } }) };
    },
    { cwd: d, text: 'x', form, regeln: 'x' },
  );
  assert.deepEqual(c.intent, intent);
  const i = codex.properties.intent;
  assert.equal(i.additionalProperties, false);
  assert.deepEqual(i.required, Object.keys(i.properties));
  const o = await PROGRAMME.opencode.ask(
    async () => ({ code: 0, klage: '', aus: JSON.stringify({ type: 'text', sessionID: 's', part: { messageID: 'm', text } }) }),
    { cwd: d, text: 'x', form, regeln: 'x' },
  );
  assert.deepEqual(o.intent, intent);
});
test('the real program behind the .cmd of npm is found', () => {
  const d = fs.mkdtempSync(join(tmp, 'npm-'));
  fs.mkdirSync(join(d, 'node_modules/x'), { recursive: true });
  fs.writeFileSync(join(d, 'node_modules/x/codex.js'), '');
  fs.writeFileSync(join(d, 'codex.cmd'), '@ECHO off\r\n"%_prog%"  "%dp0%\\node_modules\\x\\codex.js" %*\r\n');
  assert.match(finde('codex', join(d, 'codex.cmd')).vor[0], /codex\.js$/);
  assert.equal(finde('codex', null, { PATH: join(d, 'nothing') }, false), null);
});

test('what he says while the AI still looks at a file is answered next', { timeout: 60000 }, async () => {
  const ok = JSON.stringify({ answer: 'What matters to you about it?', points: [] }),
    datei = falsch(
      'slow',
      `j({ type: 'item.completed', item: { type: 'agent_message', text: ${JSON.stringify(ok)} } }, { type: 'turn.completed' });`,
      `if (/30 Sv/.test(ein) && !/SECRETWORD/.test(ein)) await new Promise((r) => setTimeout(r, 2500));`,
    ),
    da = (wort) => fs.existsSync(datei + '.log') && fs.readFileSync(datei + '.log', 'utf8').includes(wort),
    raum = await pruefstand(),
    env = { ...process.env, CODEX_BIN: datei };
  let agent;
  try {
    const lauf = (...a) => new Promise((r) => spawn(process.execPath, a, { cwd: raum.ordner, env, stdio: 'ignore' }).on('close', r));
    fs.writeFileSync(join(raum.ordner, 'agent.json'), JSON.stringify({ program: 'codex' }));
    fs.writeFileSync(join(raum.ordner, 'note.txt'), 'The stream carries 30 Sv.');
    await lauf('raeume.mjs', 'neu', 'Sea', '--worum', 'Understand the Gulf Stream', '--in', 'speech,text', '--out', 'map');
    await lauf('raeume.mjs', 'gib', 'sea', 'note.txt');
    const sende = (x) =>
      raum.frag('/raeume', { method: 'POST', headers: { origin: `http://localhost:${raum.port}` }, body: JSON.stringify(x) });
    await sende({ do: 'enter', room: 'sea' });
    agent = spawn(process.execPath, ['agent.mjs'], { cwd: raum.ordner, env, stdio: 'ignore' });
    assert.ok(await bis(() => da('30 Sv'), 20), 'the file did not arrive');
    assert.equal((await sende({ do: 'ask', room: 'sea', text: 'I want to understand SECRETWORD' })).status, 200);
    assert.ok(await bis(() => da('SECRETWORD'), 20), 'the sentence was lost');
  } finally {
    if (agent && agent.exitCode === null) await new Promise((r) => (agent.once('exit', r), agent.kill()));
    await raum.zu();
  }
});

for (const programm of ['codex', 'opencode'])
  test(`a sentence in the room is answered through ${programm}`, { timeout: 60000 }, async () => {
    const raum = await pruefstand(),
      env = { ...process.env, [programm.toUpperCase() + '_BIN']: FALSCH[programm] };
    let agent,
      aus = '';
    try {
      const lauf = (...a) => new Promise((r) => spawn(process.execPath, a, { cwd: raum.ordner, env, stdio: 'ignore' }).on('close', r));
      fs.writeFileSync(join(raum.ordner, 'agent.json'), JSON.stringify({ program: programm }));
      fs.writeFileSync(join(raum.ordner, 'note.txt'), 'The stream carries 30 Sv.');
      await lauf('raeume.mjs', 'neu', 'Sea', '--worum', 'Understand the Gulf Stream', '--in', 'speech,text', '--out', 'map');
      await lauf('raeume.mjs', 'gib', 'sea', 'note.txt');
      const sende = (x) =>
        raum.frag('/raeume', { method: 'POST', headers: { origin: `http://localhost:${raum.port}` }, body: JSON.stringify(x) });
      assert.equal((await sende({ do: 'enter', room: 'sea' })).status, 200);
      agent = spawn(process.execPath, ['agent.mjs'], { cwd: raum.ordner, env });
      for (const s of [agent.stdout, agent.stderr]) s.on('data', (x) => (aus += x));
      await schlaf(1500);
      assert.equal((await sende({ do: 'ask', room: 'sea', text: 'I want to understand SECRETWORD' })).status, 200);
      const g = join(raum.ordner, 'raeume/sea/gespraech.jsonl');
      assert.ok(await bis(() => fs.existsSync(g) && /What matters to you/.test(fs.readFileSync(g, 'utf8')), 30), aus);
      assert.ok(
        await bis(() => /Gulf Stream.*30 Sv/.test(fs.readFileSync(join(raum.ordner, 'konzept/sea.jsonl'), 'utf8')), 10),
        'no point in the map',
      );
      const r = rufe(programm);
      assert.ok(
        r.some((x) => /The stream carries 30 Sv/.test(x.ein)),
        'the file did not travel along',
      );
      assert.ok(await bis(() => rufe(programm).some((x) => /SECRETWORD/.test(x.ein)), 20), 'the sentence did not arrive');
      // the question whether the program is signed in carries nothing of the room; everything else runs in the folder of the room
      const nurAnmeldung = (x) => x.a.slice(-2).join(' ') === PROGRAMME[programm].da.join(' ');
      for (const x of rufe(programm).filter(nurAnmeldung)) assert.equal(x.ein, '');
      assert.ok(rufe(programm).some((x) => !nurAnmeldung(x)));
      for (const x of rufe(programm).filter((x) => !nurAnmeldung(x))) {
        assert.match(x.cwd.replaceAll('\\', '/'), /raeume\/sea\/ein$/);
        assert.match(x.pwd.replaceAll('\\', '/'), /raeume\/sea\/ein$/);
        assert.doesNotMatch(JSON.stringify(x.a), /SECRETWORD|30 Sv/, 'what was said must not stand in the command line');
      }
      assert.doesNotMatch(fs.readFileSync(join(raum.ordner, 'agent.log'), 'utf8'), /SECRETWORD/);
    } finally {
      if (agent && agent.exitCode === null) await new Promise((r) => (agent.once('exit', r), agent.kill()));
      await raum.zu();
    }
  });
