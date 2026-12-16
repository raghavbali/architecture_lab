import { graph } from './graph.js';
import lessons from './catalog.js';
import { practice } from './practice.js';

const $ = s => document.querySelector(s);
const key = 'architecture-lab:v1';
function warn() {
  $('aside').hidden = true;
  $('#storage').textContent = 'Local storage unavailable. Progress may only last for this visit.';
}
let saved = {};
try {
  const data = JSON.parse(localStorage.getItem(key));
  if (data && typeof data === 'object' && !Array.isArray(data)) saved = data;
} catch { warn(); }
function persist() {
  try { localStorage.setItem(key, JSON.stringify(saved)); } catch { warn(); }
}
for (const lesson of lessons) $('#library').add(new Option(lesson.title,lesson.id));
$('#library').onchange = e => location.hash = e.target.value;
// Keep section jumps local so the lesson hash and interactive state stay intact.
const contents = $('#contents');
const wide = matchMedia('(min-width: 1080px)');
wide.addEventListener('change', () => { contents.open = wide.matches; });
function outline() {
  const headings = [...document.querySelectorAll('.walkthrough > h2')];
  contents.hidden = !headings.length;
  contents.open = wide.matches;
  const buttons = headings.map(heading => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = heading.textContent;
    heading.tabIndex = -1;
    button.onclick = () => {
      if (!wide.matches) contents.open = false;
      heading.focus({preventScroll:true});
      heading.scrollIntoView();
    };
    return button;
  });
  contents.querySelector('div').replaceChildren(...buttons);
}
function render() {
  const [id,step] = (location.hash.slice(1) || saved.last || '').toString().split('/');
  const lesson = lessons.find(l=>l.id===id) || lessons.find(l=>l.id==='dcn-v2') || lessons[0];
  const exploring = id==='graph';
  document.body.classList.toggle('exploring',exploring);
  $('.track').hidden = $('.lesson-actions').hidden = exploring;
  $('#library').hidden = exploring;
  const previous = lessons.find(l=>l.id===saved.last) || lesson;
  $('#explore').href = exploring ? '#'+previous.id : '#graph';
  $('#explore').textContent = exploring ? '← Back to lessons' : 'Knowledge graph';
  if(exploring) {
    document.title = 'Knowledge graph | Architecture Lab';
    graph($('main'),lessons,saved,previous.id);
    $('main').focus({preventScroll:true});
    window.scrollTo(0,0);
    return;
  }
  const {stages} = lesson;
  const name = 'lesson:'+lesson.id;
  const record = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const state = saved[name] = record(saved[name]);
  state.done = record(state.done);
  state.checks = record(state.checks);
  const stage = stages.find(s=>s.id===(step||state.last)) || stages[0];
  const i = stages.indexOf(stage);
  const href = s => '#'+lesson.id+'/'+s.id;
  $('#library').value = lesson.id;
  saved.last = lesson.id;
  state.last = stage.id;
  persist();
  const refresh = () => {
    $('nav').replaceChildren(...stages.map((s,j)=>{
      const link = document.createElement('a');
      link.href = href(s);
      link.textContent = (state.done[s.id]?'✓ ':('0'+(j+1)+' '))+s.label;
      if(s===stage) link.setAttribute('aria-current','step');
      return link;
    }));
    $('#progress').textContent = stages.filter(s=>state.done[s.id]).length+' of '+stages.length+' complete';
  };
  refresh();
  document.title = lesson.title+' · '+stage.label+' | Architecture Lab';
  $('main').innerHTML = '<div class="meta"><span></span><a target="_blank" rel="noopener">Read paper ↗</a></div><h1></h1><p class="intro"></p><div id="panel"></div>';
  $('.meta span').textContent = lesson.title+'   /   '+stage.label;
  $('.meta a').href = lesson.source;
  $('h1').textContent = stage.title;
  $('.intro').textContent = stage.intro;
  if(stage.id==='practice') practice($('#panel'),lesson,state.checks,persist);
  else stage.render($('#panel'));
  outline();
  $('#done').checked = !!state.done[stage.id];
  $('#done').onchange = e => { state.done[stage.id]=e.target.checked; persist(); refresh(); };
  const next = stages[(i+1)%stages.length];
  $('#next').href = href(next);
  $('#next').textContent = i===stages.length-1 ? 'Review lesson ↺' : next.label+' →';
  $('main').focus({preventScroll:true});
  window.scrollTo(0,0);
}
window.addEventListener('hashchange',render);
render();
