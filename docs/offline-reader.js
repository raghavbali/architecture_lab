/* Included in the downloaded document, never loaded as an external asset there. */
const screenStyle = `
@media screen{
  :root{
    --paper:#fff;--ink:#172e2b;--link:#075e50;--line:#bbc9c5;
    --muted:#4b6560;--accent:#679087;--surface:#f3f6f5;--focus:#075e50;
    background:var(--paper);color-scheme:light;scroll-padding-top:var(--toolbar-height,8rem);
  }
  :root[data-theme=dark]{
    --paper:#000;--ink:#e5e5e5;--link:#a6c8ff;--line:#555;
    --muted:#b3b3b3;--accent:#777;--surface:#121212;--focus:#a6c8ff;
    color-scheme:dark;
  }
  @media(prefers-color-scheme:dark){
    :root[data-theme=auto]{
      --paper:#000;--ink:#e5e5e5;--link:#a6c8ff;--line:#555;
      --muted:#b3b3b3;--accent:#777;--surface:#121212;--focus:#a6c8ff;
      color-scheme:dark;
    }
  }
  :root[data-text=large]{font-size:112.5%}
  :root[data-text=larger]{font-size:125%}
  *{box-sizing:border-box}
  body{margin:0;background:var(--paper);color:var(--ink)}
  .offline-tools{
    position:sticky;top:0;z-index:1;
    display:flex;flex-wrap:wrap;gap:.45rem;align-items:center;
    padding:.75rem max(1rem,env(safe-area-inset-left));background:var(--surface);
    border-bottom:1px solid var(--line);font: .85rem/1.3 system-ui,sans-serif;
  }
  .offline-tools button{
    font:inherit;background:var(--paper);color:var(--ink);border:1px solid var(--line);
    border-radius:.4rem;padding:.45rem .7rem;min-height:44px;cursor:pointer;
  }
  .offline-tools button[hidden]{display:none}
  .offline-tools button:focus-visible,.reader a:focus-visible{
    outline:2px solid var(--focus);outline-offset:3px;
  }
  .reader{color:var(--ink);background:var(--paper);padding:clamp(.85rem,3vw,1.5rem)}
  .reader a{color:var(--link)}
  .reader small,.reader aside{color:var(--muted)}
  .reader article{border-color:var(--accent)}
  .reader td,.reader th{border-color:var(--line)}
  .reader th{background:var(--surface)}
  .reader table{table-layout:fixed}
  .reader pre{white-space:pre-wrap;overflow-wrap:anywhere}
  :root[data-layout=reading] .reader{max-width:65ch;font:1.125rem/1.75 Georgia,serif}
  :root[data-layout=reading] .reader p{margin:.65em 0 1.1em}
  :root[data-layout=reading] .reader h2{font-size:1.6em}
  :root[data-toc=closed] .reader .pack-contents{display:none}
  .reader [id]{scroll-margin-top:.5rem}
}
@media print{
  .offline-tools{display:none!important}
  html,body{background:white;color:#171717;color-scheme:light}
}
`;

function controls() {
  const root = document.documentElement;
  const theme = document.getElementById('offline-theme');
  const layout = document.getElementById('offline-layout');
  const text = document.getElementById('offline-text');
  const toc = document.getElementById('offline-toc');
  const toolbar = toc.parentElement;
  const adjustScroll = () => root.style.setProperty('--toolbar-height', toolbar.offsetHeight+'px');
  if (typeof ResizeObserver === 'function') new ResizeObserver(adjustScroll).observe(toolbar);
  adjustScroll();
  function cycle(button,key,options,prefix) {
    const update = () => {
      button.textContent = prefix + ': ' + options.find(([value]) => value === root.dataset[key])[1];
    };
    button.addEventListener('click', () => {
      const current = options.findIndex(([value]) => value === root.dataset[key]);
      root.dataset[key] = options[(current+1)%options.length][0];
      update();
    });
    update();
  }
  cycle(theme,'theme',[['auto','Auto'],['light','Light'],['dark','Dark']],'Theme');
  cycle(layout,'layout',[['standard','Standard'],['reading','Reading']],'Layout');
  cycle(text,'text',[['normal','Normal'],['large','Large'],['larger','Larger']],'Text');
  const contents = document.querySelector('.pack-contents');
  if (contents) {
    contents.id = 'offline-contents';
    const setContents = open => {
      root.dataset.toc = open ? 'open' : 'closed';
      toc.textContent = open ? 'Hide contents' : 'Show contents';
      toc.setAttribute('aria-expanded',String(open));
    };
    toc.hidden = false;
    toc.setAttribute('aria-controls',contents.id);
    setContents(true);
    toc.addEventListener('click',()=>setContents(root.dataset.toc==='closed'));
    document.querySelectorAll('a[href="#contents"]').forEach(link =>
      link.addEventListener('click',()=>setContents(true)));
  }
}

export function offlineDocument(pack,readerStyle) {
  return `<!doctype html>
<html lang="en" data-theme="auto" data-layout="standard" data-text="normal" data-toc="open">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Architecture Lab study pack</title><style>${readerStyle}${screenStyle}</style></head>
<body><nav class="offline-tools" aria-label="Reading preferences">
<button type="button" id="offline-theme">Theme: Auto</button>
<button type="button" id="offline-layout">Layout: Standard</button>
<button type="button" id="offline-text">Text: Normal</button>
<button type="button" id="offline-toc" hidden>Hide contents</button>
</nav>${pack.outerHTML}<script>(${controls.toString()})();</script></body></html>`;
}
