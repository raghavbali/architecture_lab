export function practice(root, lesson, checks = {}, save = () => {}) {
  const data = lesson.recall;
  if (!data) return;
  const section = document.createElement('section');
  section.className = 'practice';
  const el = (tag, text, cls) => { const node = document.createElement(tag); if (text) node.textContent = text; if (cls) node.className = cls; return node; };
  section.append(el('p', 'VERBAL RECALL', 'practice__eyebrow'), el('h2', 'Talk it through'), el('p', data.prompt));
  const timer = el('div', '', 'practice__timer');
  const display = el('strong', '05:00');
  const start = el('button', 'Start timer');
  const reset = el('button', 'Reset');
  timer.append(display, start, reset); section.append(timer);
  let remaining = 300, interval = null, deadline = 0;
  const render = () => { const n = Math.max(0, Math.ceil(remaining)); display.textContent = `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`; };
  const stop = () => { if (interval) clearInterval(interval); interval = null; start.textContent = 'Start timer'; };
  start.addEventListener('click', () => { if (interval) { remaining = Math.max(0, (deadline - Date.now()) / 1000); stop(); render(); return; } if (remaining <= 0) remaining = 300; deadline = Date.now() + remaining * 1000; start.textContent = 'Pause'; interval = setInterval(() => { if (!section.isConnected) { stop(); return; } remaining = Math.max(0, (deadline - Date.now()) / 1000); render(); if (!remaining) stop(); }, 250); });
  reset.addEventListener('click', () => { stop(); remaining = 300; render(); });
  const link = el('a', 'Open a whiteboard ↗'); link.href = 'https://www.tldraw.com/'; link.target = '_blank'; link.rel = 'noopener noreferrer'; section.append(link);
  const follow = el('details'); follow.append(el('summary', 'Reveal interviewer follow-ups')); const list = el('ol'); (data.followups || []).forEach(q => list.append(el('li', q))); follow.append(list); section.append(follow);
  const rubric = el('details'); rubric.append(el('summary', 'Reveal self-check rubric')); (data.checks || []).forEach(item => { const label = el('label', '', 'practice__check'); const input = document.createElement('input'); input.type = 'checkbox'; input.checked = !!checks[item.key]; input.addEventListener('change', () => { checks[item.key] = input.checked; save(checks); }); label.append(input, document.createTextNode(item.label)); rubric.append(label); }); section.append(rubric);
  const copy = el('button', 'Copy AI interviewer prompt'); const status = el('span', '', 'practice__status'); status.setAttribute("role", "status"); const fallback = el('details'); fallback.append(el('summary', 'Copy prompt manually')); const text = el('textarea'); text.value = data.aiPrompt || ''; text.readOnly = true; text.setAttribute('aria-label', 'AI interviewer prompt'); fallback.append(text); copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(text.value); status.textContent = 'Copied.'; } catch { status.textContent = 'Select and copy the prompt below.'; fallback.open = true; text.focus(); text.select(); } }); section.append(copy, status, fallback); root.append(section);
}
