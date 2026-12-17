import lessons from './catalog.js';
import {edges,tracks} from './graph.js';

export const readerStyle = `
.reader{max-width:76ch;margin:auto;padding:1.2rem;color:#172e2b;background:white;font:1rem/1.55 system-ui,sans-serif;overflow-wrap:anywhere}
.reader h1,.reader h2,.reader h3,.reader h4,.reader h5{font-family:Georgia,serif;line-height:1.18;margin:1.3em 0 .45em}
.reader h1{font-size:2.2em}.reader h2{font-size:1.85em}.reader h3{font-size:1.45em}.reader h4{font-size:1.18em}
.reader p{margin:.5em 0 1em}.reader a{color:#075e50;text-decoration:underline}
.reader article{border-top:2px solid #679087;margin-top:2rem}.reader li{margin:.3em 0}
.reader dd{margin:0 0 .5em 1em}.reader dt{font-weight:bold}.reader label{display:block}
.reader table{width:100%;border-collapse:collapse;font-size:.94em}.reader td,.reader th{text-align:left;vertical-align:top;padding:.45em;border-bottom:1px solid #bbc9c5}
.reader tr{break-inside:avoid}.reader thead{display:table-header-group}
@media print{
  @page{
    size:A4; margin:15mm 12mm 14mm;
    @top-left{content:"ARCHITECTURE LAB  /  STUDY PACK";font: bold 8pt Arial,sans-serif;color:#444}
    @top-right{content:counter(page);font:9pt Arial,sans-serif;color:#444}
  }
  body{margin:0}
  .reader{
    max-width:none;padding:0;color:#171717;background:white;color-scheme:light;
    font:10pt/1.22 Georgia,"Liberation Serif",serif;letter-spacing:normal;
  }
  .reader .pack-contents,.reader .pack-chapters{columns:2;column-gap:7mm}
  .reader .pack-chapters table{column-span:all}
  .reader h1,.reader h2,.reader h3,.reader h4,.reader h5{
    margin:7pt 0 3pt;line-height:1.12;letter-spacing:normal;text-wrap:wrap;
    break-after:avoid;
  }
  .reader h1{font-size:18pt;margin-top:0}
  /* The interactive site's #contents rail uses the same anchor ID. */
  .reader>h1#contents{font-size:18pt;line-height:1.12;max-width:none;
    margin:0 0 6pt;padding:0;border:0;position:static;overflow:visible}
  .reader small:has(+h4){display:block;break-after:avoid}
  .reader h2{font-size:15pt}
  .reader h3{font-size:12pt}
  .reader h4,.reader h5{font-size:11pt}
  .reader article{break-before:auto;border:0;margin:0}
  .reader article>h2{border-top:1pt solid #555;padding-top:5pt;margin-top:9pt}
  .reader p,.reader ul,.reader ol,.reader dl{margin:3pt 0 4pt}
  .reader ul,.reader ol{padding-left:14pt}
  .reader li,.reader dd{margin:0 0 2pt}
  .reader dd{margin-left:10pt}
  .reader p,.reader li{orphans:2;widows:2}
  .reader dt{break-after:avoid}
  .reader a{color:#222}
  .reader small,.reader aside{color:#444}
  .reader article>a{font-size:9pt;font-style:italic}
  .reader article>a:first-of-type{display:block;break-after:avoid}
  .reader table{font-size:9pt;table-layout:fixed;margin:3pt 0 5pt}
  .reader td,.reader th{padding:2pt;border-color:#aaa;overflow-wrap:anywhere}
  .reader pre{white-space:pre-wrap;overflow-wrap:anywhere}
}
`;

function el(tag,content) {
  const node = document.createElement(tag);
  if(content) node.append(content);
  return node;
}
function link(text,href) {
  const a = el('a',text);
  a.setAttribute('href',href);
  return a;
}
function list(values) {
  const ul = el('ul');
  for(const value of values) ul.append(el('li',value));
  return ul;
}

// Render into a detached tree so collecting every trace never changes a live lesson.
function expandTrace(root) {
  const board = root.querySelector('.board');
  if(!board) return;
  const variants = [...root.querySelectorAll('.models button,.switch button,.paths button,.routes button')];
  const traces = document.createDocumentFragment();
  function capture() {
    for(const node of board.querySelectorAll('.network button')) {
      if(variants.includes(node)) continue;
      node.click();
      const note = board.querySelector('.note').cloneNode(true);
      note.querySelectorAll('button').forEach(button=>button.remove());
      traces.append(note);
    }
  }
  if(variants.length) {
    for(const variant of variants) {
      variant.click();
      traces.append(el('h3',variant.textContent));
      capture();
    }
    variants[0].click();
  } else capture();
  root.querySelectorAll('.models,.switch,.paths,.routes').forEach(group=>group.remove());
  board.replaceWith(traces);
}

// Learn renderers end with a verbal recall exercise. Keep the adjacent
// teaching notes and expandable references when exporting without recall.
function removeRecallExercises(root) {
  for(const heading of root.querySelectorAll('h2')) {
    if(heading.textContent === '5. Explain the serving trade-off') {
      // The first paragraph teaches the trade-off; only the second is a drill.
      heading.nextElementSibling?.nextElementSibling?.remove();
    } else if(['Explain it to a colleague','5. Explain the decision'].includes(heading.textContent)) {
      while(heading.nextElementSibling?.matches('p')) heading.nextElementSibling.remove();
      heading.remove();
    }
  }
}

function stageContent(stage,sections) {
  const root = el('div');
  stage.render(root);
  if(!sections.has('recall')) removeRecallExercises(root);
  if(stage.id==='learn') expandTrace(root);
  for(const details of root.querySelectorAll('details')) {
    const summary = details.querySelector('summary');
    summary.replaceWith(el('h2',summary.textContent));
    details.replaceWith(...details.childNodes);
  }
  for(const heading of root.querySelectorAll('h2,h3')) heading.replaceWith(el('h4',heading.textContent));
  root.querySelectorAll('button,input,[aria-hidden=true]').forEach(node=>node.remove());
  for(const node of root.querySelectorAll('[id],[class],[style]')) {
    for(const key of ['id','class','style']) node.removeAttribute(key);
  }
  return root;
}

function practice(recall,sections,intro) {
  const root = el('div');
  if(sections.has('recall')) root.append(el('p',intro),el('p',recall.prompt));
  if(sections.has('followups')) root.append(el('h4','Interview follow-ups'),list(recall.followups));
  if(sections.has('checks')) root.append(el('h4','Self-check'),list(recall.checks.map(check=>check.label)));
  if(sections.has('aiPrompt')) root.append(el('h4','AI interviewer prompt'),el('p',recall.aiPrompt));
  return root;
}

// Keep the full graph, including cross-track edges, in a partial study pack.
function graphOverview(included) {
  const section = el('section');
  section.append(el('h2','Knowledge graph'),el('p','Each row explains one connection. Linked topics have a chapter in this pack.'));
  const titles = new Map(lessons.map(lesson=>[lesson.id,lesson.title]));
  function topic(id) {
    return included.has(id)?link(titles.get(id),'#topic-'+id):titles.get(id);
  }
  for(const [name,topics] of Object.entries(tracks)) {
    const ids = new Set(topics.map(([id])=>id));
    const table = el('table');
    const head = el('thead');
    const labels = el('tr');
    for(const text of ['Topic','Connected topic','Relationship']) labels.append(el('th',text));
    head.append(labels);
    const body = el('tbody');
    for(const [a,b,why] of edges.filter(([a])=>ids.has(a))) {
      const row = el('tr');
      row.append(el('td',topic(a)),el('td',topic(b)),el('td',why));
      body.append(row);
    }
    table.append(head,body);
    section.append(el('h3',name),table);
  }
  return section;
}

export function makePack(selected,sections = new Set(['graph','learn'])) {
  const pack = el('main');
  pack.className = 'reader';
  const byId = new Map(selected.map(lesson=>[lesson.id,lesson]));
  const contents = el('h1','Architecture Lab study pack');
  contents.id = 'contents';
  pack.append(contents);
  const hasPractice = ['recall','followups','checks','aiPrompt'].some(key=>sections.has(key));
  if(!sections.has('learn') && !hasPractice) {
    if(sections.has('graph')) pack.append(graphOverview(new Map()));
    return pack;
  }
  const toc = el('div');
  toc.className = 'pack-contents';
  for(const [name,topics] of Object.entries(tracks)) {
    const included = topics.filter(([id])=>byId.has(id));
    if(included.length) toc.append(el('h2',name),list(included.map(([id])=>link(byId.get(id).title,'#topic-'+id))));
  }
  pack.append(toc);
  if(sections.has('graph')) pack.append(graphOverview(byId));
  const chapters = el('div');
  chapters.className = 'pack-chapters';
  for(const lesson of selected) {
    const article = el('article');
    const heading = el('h2',lesson.title);
    heading.id = 'topic-'+lesson.id;
    article.append(heading,link('Read the paper',lesson.source));
    for(const stage of lesson.stages) {
      const included = stage.id==='practice'?hasPractice:stage.id==='learn' && sections.has('learn');
      if(!included) continue;
      const title = el('h3',stage.label+' · '+stage.title);
      title.id = heading.id+'-'+stage.id;
      article.append(title);
      if(stage.id==='learn') article.append(el('p',stage.intro));
      const content = stage.id==='practice'?practice(lesson.recall,sections,stage.intro):stageContent(stage,sections);
      for(const a of content.querySelectorAll('a[href^="#"]')) {
        const route = a.getAttribute('href');
        const [id,step] = route.slice(1).split('/');
        const localStage = step==='learn' && sections.has('learn') || step==='practice' && hasPractice;
        a.href = byId.has(id) && (!step || localStage)?'#topic-'+id+(step?'-'+step:''):new URL('./'+route,location.href).href;
      }
      article.append(content);
    }
    article.append(link('Back to contents','#contents'));
    chapters.append(article);
  }
  pack.append(chapters);
  return pack;
}

export function markdown(pack) {
  function write(node) {
    if(node.nodeType===Node.TEXT_NODE) return node.textContent.replace(/\s+/g,' ').replace(/([\\*`_\[\]<>])/g,'\\$1');
    const tag = node.localName;
    const body = [...node.childNodes].map(write).join('');
    if(/^h[1-6]$/.test(tag)) {
      const anchor = node.id?'<a id="'+node.id+'"></a>\n\n':'';
      return '\n\n'+anchor+'#'.repeat(Number(tag[1]))+' '+body.trim()+'\n\n';
    }
    if(tag==='a') return '['+body.trim()+'](<'+node.getAttribute('href')+'>)';
    if(tag==='b'||tag==='strong') return '**'+body.trim()+'**';
    if(tag==='em'||tag==='i') return body.trim()?'*'+body.trim()+'*':'';
    if(tag==='br') return '  \n';
    if(tag==='table') {
      const lines = [...node.rows].map(row=>'| '+[...row.cells].map(cell=>
        write(cell).trim().replaceAll('|','\\|')).join(' | ')+' |');
      lines.splice(1,0,'| --- | --- | --- |');
      return '\n\n'+lines.join('\n')+'\n\n';
    }
    if(tag==='ol'||tag==='ul') return '\n\n'+[...node.children].map((li,i)=>
      (tag==='ol'?(i+1)+'. ':'- ')+write(li).trim()).join('\n')+'\n\n';
    if(tag==='dt') return '\n\n**'+body.trim()+'** ';
    if(tag==='dd') return ' — '+body.trim()+'\n\n';
    if(['p','div','label','section','article','small'].includes(tag)) return '\n\n'+body.trim()+'\n\n';
    return body;
  }
  return write(pack).replace(/\n[ \t]+\n/g,'\n\n').replace(/\n{3,}/g,'\n\n').trim()+'\n';
}
