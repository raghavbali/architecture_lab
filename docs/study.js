import lessons from './catalog.js';
import {tracks} from './graph.js';
import {makePack, markdown, readerStyle} from './study-pack.js';

const $ = selector => document.querySelector(selector);
const style = document.createElement('style');
style.textContent = readerStyle;
document.head.append(style);
const byId = new Map(lessons.map(lesson => [lesson.id,lesson]));
for (const [track,topics] of Object.entries(tracks)) {
  const group = document.createElement('fieldset');
  const legend = document.createElement('legend');
  legend.textContent = track;
  group.append(legend);
  for (const [id] of topics) {
    const label = document.createElement('label');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.value = id;
    box.checked = true;
    label.append(box, byId.get(id).title);
    group.append(label);
  }
  $('#topics').append(group);
}
const boxes = [...document.querySelectorAll('#topics input')];
function selection() {
  return boxes.filter(box=>box.checked).map(box=>byId.get(box.value));
}
function refresh() {
  const count = selection().length;
  $('#count').textContent = count+' of '+boxes.length+' topics selected';
  for (const button of $('#exports').children) button.disabled = !count;
}
for (const [selector,checked] of [['#all',true],['#none',false]]) {
  $(selector).onclick = () => { boxes.forEach(box=>box.checked=checked); refresh(); };
}
$('#topics').onchange = refresh;
refresh();

function download(content,extension,type) {
  const url = URL.createObjectURL(new Blob([content],{type}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'architecture-lab.'+extension;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
}
$('#offline').onclick = () => {
  const pack = makePack(selection());
  download('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Architecture Lab study pack</title><style>'+readerStyle+'</style>'+pack.outerHTML+'</html>','html','text/html');
};
$('#markdown').onclick = () => download(markdown(makePack(selection())),'md','text/markdown');
function preparePrint() {
  $('#print-pack').replaceChildren(makePack(selection()));
}
window.addEventListener('beforeprint',preparePrint);
$('#print').onclick = () => { preparePrint(); window.print(); };
