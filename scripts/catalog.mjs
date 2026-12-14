import {readdir,readFile,writeFile,access} from 'node:fs/promises';
import assert from 'node:assert/strict';
const docs = new URL('../docs/',import.meta.url);
const ids = (await readdir(new URL('lessons/',docs),{withFileTypes:true}))
  .filter(d=>d.isDirectory()).map(d=>d.name).sort();
assert(ids.length);
const slug = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const present = v => assert(typeof v==='string' && v.trim().length);
for(const id of ids) {
  assert(slug.test(id),id);
  const dir = new URL('lessons/'+id+'/',docs);
  await access(new URL('style.css',dir));
  const {default:lesson} = await import(new URL('index.js',dir));
  assert.equal(lesson.id,id);
  present(lesson.title);
  assert.equal(new URL(lesson.source).protocol,'https:');
  assert.deepEqual(lesson.stages.map(s=>s.id),['learn','play','practice']);
  for(const s of lesson.stages) {
    [s.title,s.label,s.intro].forEach(present);
    if(s.id!=='practice') assert.equal(typeof s.render,'function');
  }
  const {checks,prompt,aiPrompt,followups} = lesson.recall;
  assert(checks.length && followups.length);
  assert.equal(new Set(checks.map(c=>c.key)).size,checks.length);
  checks.forEach(c=>{assert(slug.test(c.key));present(c.label)});
  [prompt,aiPrompt,...followups].forEach(present);
}
async function generate(file,body) {
  const url = new URL(file,docs);
  if(process.argv.includes('--check')) assert.equal(await readFile(url,'utf8'),body,'Run node scripts/catalog.mjs');
  else await writeFile(url,body);
}
await generate('catalog.js',ids.map((id,i)=>`import l${i} from './lessons/${id}/index.js';\n`).join('')+
  'export default ['+ids.map((_,i)=>'l'+i).join(', ')+'];\n');
await generate('catalog.css',ids.map(id=>`@import './lessons/${id}/style.css';\n`).join(''));
