import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  FrontmatterError,
  LIMITS,
  findReferences,
  findSkillDirs,
  parseSkillFile,
  validateSkill,
} from '../scripts/validate-skill.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const validator = path.join(repoRoot, 'scripts', 'validate-skill.mjs');

const VALID_FRONTMATTER = [
  '---',
  'name: demo-skill',
  'description: Turns invoices into ledger entries. Use when the user uploads an invoice.',
  '---',
  '',
].join('\n');

let sandbox;
let counter = 0;

before(() => {
  sandbox = mkdtempSync(path.join(os.tmpdir(), 'vitrina-validate-'));
});

after(() => {
  rmSync(sandbox, { recursive: true, force: true });
});

/** Writes a skill folder named `name` with the given files and returns its path. */
function makeSkill(files, name = 'demo-skill') {
  const dir = path.join(sandbox, String(++counter), name);
  for (const [relative, content] of Object.entries(files)) {
    const file = path.join(dir, relative);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, content);
  }
  mkdirSync(dir, { recursive: true });
  return dir;
}

const skillWithBody = (body, extra = {}) => makeSkill({ 'SKILL.md': VALID_FRONTMATTER + body, ...extra });
const frontmatter = (...fields) => ['---', ...fields, '---', '', '# Body', ''].join('\n');
const parse = (...fields) => parseSkillFile(frontmatter(...fields)).data;

describe('parseSkillFile', () => {
  it('reads plain, quoted and commented values', () => {
    const data = parse(
      'name: demo',
      'description: "Says \\"hi\\" twice" # trailing comment',
      "license: 'it''s MIT'",
      '# a comment line',
      'compatibility: Node 18+ # comment',
    );
    assert.deepEqual(data, {
      name: 'demo',
      description: 'Says "hi" twice',
      license: "it's MIT",
      compatibility: 'Node 18+',
    });
  });

  it('reads folded and literal block scalars with chomping', () => {
    const data = parse(
      'folded: >',
      '  first line',
      '  same paragraph',
      '',
      '  second paragraph',
      'literal: |-',
      '  keep',
      '  lines',
    );
    assert.equal(data.folded, 'first line same paragraph\nsecond paragraph\n');
    assert.equal(data.literal, 'keep\nlines');
  });

  it('joins a plain value continued on indented lines', () => {
    const data = parse('description: Reads the project', '  and renders previews.');
    assert.equal(data.description, 'Reads the project and renders previews.');
  });

  it('reads one level of nested mapping', () => {
    const data = parse('metadata:', '  author: someone', '  version: "1.0"');
    assert.deepEqual(data.metadata, { author: 'someone', version: '1.0' });
  });

  it('accepts CRLF line endings and a byte order mark', () => {
    const { data, body } = parseSkillFile('﻿---\r\nname: demo\r\n---\r\n# Title\r\n');
    assert.equal(data.name, 'demo');
    assert.equal(body, '# Title\n');
  });

  const rejects = {
    'a file without frontmatter': '# Title\n',
    'an unclosed frontmatter': '---\nname: demo\n',
    'a plain value with ": "': frontmatter('description: Note: this breaks YAML'),
    'a value starting with "@"': frontmatter('description: @theme tokens'),
    'a flow collection': frontmatter('metadata: {a: b}'),
    'an unclosed quote': frontmatter('description: "never closed'),
    'a duplicated key': frontmatter('name: a', 'name: b'),
    'two levels of nesting': frontmatter('metadata:', '  a:', '    b: c'),
    'a list': frontmatter('- name'),
    'tab indentation': frontmatter('metadata:', '\tauthor: x'),
  };
  for (const [label, text] of Object.entries(rejects)) {
    it(`rejects ${label}`, () => {
      assert.throws(() => parseSkillFile(text), FrontmatterError);
    });
  }

  it('reports the file line of the problem', () => {
    assert.throws(() => parseSkillFile(frontmatter('name: demo', 'description: Note: x')), /line 3:/);
  });
});

describe('findReferences', () => {
  const targets = (markdown) => findReferences(markdown).map((ref) => `${ref.kind}:${ref.target}`);

  it('finds links, images and reference definitions', () => {
    const markdown = [
      'Read [the type rules](reference/type.md#scale) first.',
      '![preview](assets/preview%20one.png "title")',
      '[def]: <reference/color.md>',
    ].join('\n');
    assert.deepEqual(targets(markdown), [
      'link:reference/type.md',
      'link:assets/preview one.png',
      'link:reference/color.md',
    ]);
  });

  it('finds bundled paths inside inline code and fenced blocks', () => {
    const markdown = [
      'Run `node scripts/serve.mjs --port 4321`.',
      '```bash',
      'node ./scripts/contrast.mjs .vitrina/runs/001-explore',
      '```',
    ].join('\n');
    assert.deepEqual(targets(markdown), ['code:scripts/serve.mjs', 'code:scripts/contrast.mjs']);
  });

  it('skips URLs, anchors, project paths, placeholders and links inside code', () => {
    const markdown = [
      '[site](https://example.com) [mail](mailto:a@b.c) [top](#commands)',
      'Write `.vitrina/brief.json` and `src/app.tsx`.',
      'Load `reference/directions/<id>.md` or `reference/*.md`.',
      'Literal `[x](notes/missing.md)` is not a link.',
    ].join('\n');
    assert.deepEqual(targets(markdown), []);
  });

  it('reports line numbers', () => {
    const [ref] = findReferences('intro\n\nSee [x](reference/x.md).');
    assert.equal(ref.line, 3);
  });
});

describe('validateSkill', () => {
  it('accepts a valid skill with nested references', () => {
    const dir = skillWithBody('See [type](reference/type.md) and run `node scripts/check.mjs`.\n', {
      'reference/type.md': 'Pairs with [color](color.md).\n',
      'reference/color.md': '# Color\n',
      'scripts/check.mjs': '',
    });
    assert.deepEqual(validateSkill(dir), { errors: [], warnings: [] });
  });

  it('fails when SKILL.md is missing', () => {
    const dir = makeSkill({ 'README.md': '' });
    assert.deepEqual(validateSkill(dir).errors, ['SKILL.md not found']);
  });

  const nameCases = {
    'an uppercase name': 'Demo-Skill',
    'a leading hyphen': '-demo',
    'consecutive hyphens': 'demo--skill',
    'a name longer than the limit': 'a'.repeat(LIMITS.name + 1),
  };
  for (const [label, name] of Object.entries(nameCases)) {
    it(`rejects ${label}`, () => {
      const dir = makeSkill({ 'SKILL.md': frontmatter(`name: ${name}`, 'description: Does a thing.') }, name.replace(/^-/, 'x'));
      assert.ok(validateSkill(dir).errors.some((e) => e.includes('"name"')));
    });
  }

  it('requires the name to match the folder', () => {
    const dir = makeSkill({ 'SKILL.md': frontmatter('name: other', 'description: Does a thing.') });
    assert.match(validateSkill(dir).errors.join('\n'), /must match the folder name "demo-skill"/);
  });

  it('requires a description within the limit', () => {
    const missing = makeSkill({ 'SKILL.md': frontmatter('name: demo-skill') });
    assert.match(validateSkill(missing).errors.join('\n'), /"description" is required/);

    const long = makeSkill({ 'SKILL.md': frontmatter('name: demo-skill', `description: ${'a'.repeat(LIMITS.description + 1)}`) });
    assert.match(validateSkill(long).errors.join('\n'), /the limit is 1024/);
  });

  it('checks optional fields', () => {
    const dir = makeSkill({
      'SKILL.md': frontmatter(
        'name: demo-skill',
        'description: Does a thing.',
        `compatibility: ${'x'.repeat(LIMITS.compatibility + 1)}`,
        'metadata:',
        '  nested:',
      ),
    });
    const { errors } = validateSkill(dir);
    assert.ok(errors.some((e) => e.includes('"compatibility"')));
    assert.ok(errors.some((e) => e.includes('"metadata.nested"')));
  });

  it('warns about fields outside the spec', () => {
    const dir = makeSkill({ 'SKILL.md': frontmatter('name: demo-skill', 'description: Does a thing.', 'color: blue') });
    const { errors, warnings } = validateSkill(dir);
    assert.deepEqual(errors, []);
    assert.match(warnings.join('\n'), /"color" is not part of the Agent Skills spec/);
  });

  it('reports frontmatter syntax errors instead of throwing', () => {
    const dir = makeSkill({ 'SKILL.md': frontmatter('name: demo-skill', 'description: Note: breaks') });
    assert.match(validateSkill(dir).errors[0], /^SKILL\.md frontmatter: line 3:/);
  });

  it('reports broken links and code paths with file and line', () => {
    const dir = skillWithBody('[gone](reference/gone.md)\n\nRun `node scripts/gone.mjs`.\n');
    // Line numbers count from the top of the file, frontmatter included.
    assert.deepEqual(validateSkill(dir).errors, [
      'SKILL.md:5: "reference/gone.md" does not exist',
      'SKILL.md:7: "scripts/gone.mjs" does not exist',
    ]);
  });

  it('follows references into nested markdown files', () => {
    const dir = skillWithBody('[type](reference/type.md)\n', {
      'reference/type.md': '# Type\n\n[scale](scale.md)\n',
    });
    assert.deepEqual(validateSkill(dir).errors, ['reference/type.md:3: "scale.md" does not exist']);
  });

  it('rejects paths that leave the skill folder', () => {
    const dir = skillWithBody('[license](../LICENSE)\n');
    writeFileSync(path.join(dir, '..', 'LICENSE'), 'MIT');
    assert.match(validateSkill(dir).errors.join('\n'), /points outside the skill folder/);
  });

  it('rejects references whose letter case differs from the file', () => {
    const dir = skillWithBody('[type](reference/Type.md)\n', { 'reference/type.md': '# Type\n' });
    const { errors } = validateSkill(dir);
    // Case-sensitive systems report a missing file; others report the case mismatch.
    assert.equal(errors.length, 1);
    assert.match(errors[0], /reference\/Type\.md" (does not exist|exists with different letter case)/);
  });

  it('warns when the body is too long', () => {
    const dir = skillWithBody('line\n'.repeat(LIMITS.bodyLines + 1));
    assert.match(validateSkill(dir).warnings.join('\n'), /keep it under 500/);
  });
});

describe('repository', () => {
  it('finds the vitrina skill', () => {
    const dirs = findSkillDirs(repoRoot).map((dir) => path.basename(dir));
    assert.ok(dirs.includes('vitrina'));
  });

  it('ships skills that pass validation', () => {
    for (const dir of findSkillDirs(repoRoot)) {
      assert.deepEqual(validateSkill(dir).errors, [], `${path.basename(dir)} has errors`);
    }
  });
});

describe('command line', () => {
  const run = (...args) => spawnSync(process.execPath, [validator, ...args], { encoding: 'utf8', cwd: repoRoot });

  it('exits 0 for the repository skills', () => {
    const result = run();
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.match(result.stdout, /^ok {3}skills\/vitrina$/m);
  });

  it('exits 1 and prints errors for a broken skill', () => {
    const dir = skillWithBody('[gone](reference/gone.md)\n');
    const result = run(dir);
    assert.equal(result.status, 1);
    assert.match(result.stdout, /^FAIL /m);
    assert.match(result.stdout, /error: SKILL\.md:5: "reference\/gone\.md" does not exist/);
  });
});
