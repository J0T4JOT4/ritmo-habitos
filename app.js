(() => {
  const KEY = 'vitmo.v1';
  const OLD_KEY = 'ritmo.v1';
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const today = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const shiftDate = (date, amount) => {
    const d = new Date(`${date}T12:00:00`);
    d.setDate(d.getDate() + amount);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const dateObj = date => new Date(`${date}T12:00:00`);
  const weekStart = date => shiftDate(date, -((dateObj(date).getDay() + 6) % 7));
  const readableDate = (date, options = { weekday: 'long', day: 'numeric', month: 'long' }) => new Intl.DateTimeFormat('es-ES', options).format(dateObj(date));
  const uid = () => crypto.randomUUID ? crypto.randomUUID() : `h${Date.now()}${Math.random().toString(16).slice(2)}`;
  const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function migrateHabit(h) {
    const legacy = h.frequency === 'weekdays' ? { frequency: 'custom', days: [1, 2, 3, 4, 5] }
      : h.frequency === 'weekly' ? { frequency: 'weekly', weeklyTarget: 3 } : {};
    const migrated = { ...h, ...legacy, id: h.id || uid(), emoji: h.emoji || '✳', entries: h.entries || {} };
    if (!['daily', 'custom', 'weekly'].includes(migrated.frequency)) migrated.frequency = 'daily';
    migrated.days = [...new Set((migrated.days || (migrated.frequency === 'custom' ? [1, 2, 3, 4, 5] : [])).map(Number).filter(n => n >= 0 && n <= 6))];
    migrated.weeklyTarget = Math.max(1, Math.min(7, Number(migrated.weeklyTarget) || 3));
    return migrated;
  }
  function load() {
    try {
      const raw = localStorage.getItem(KEY) || localStorage.getItem(OLD_KEY);
      const data = raw ? JSON.parse(raw) : {};
      return { habits: Array.isArray(data.habits) ? data.habits.map(migrateHabit) : [], theme: data.theme === 'dark' ? 'dark' : 'light' };
    } catch { return { habits: [], theme: 'light' }; }
  }

  let state = load(), range = 7, selectedEmoji = '✳', selectedDays = [1, 2, 3, 4, 5], viewDate = today(), statsHabitId = 'all', toastTimer;
  const save = () => localStorage.setItem(KEY, JSON.stringify(state));
  const isCompleted = (habit, date) => !!habit.entries?.[date];
  const isDue = (habit, date) => habit.frequency !== 'custom' || (habit.days || []).includes(dateObj(date).getDay());
  const habitEntriesInWeek = (habit, start) => Array.from({ length: 7 }, (_, i) => shiftDate(start, i)).filter(d => isCompleted(habit, d)).length;
  const weekGoalMet = (habit, start) => habitEntriesInWeek(habit, start) >= (habit.weeklyTarget || 3);
  const frequencyLabel = habit => habit.frequency === 'weekly' ? `${habit.weeklyTarget} ${habit.weeklyTarget === 1 ? 'vez' : 'veces'} por semana` : habit.frequency === 'custom' ? (habit.days.length ? [1, 2, 3, 4, 5, 6, 0].filter(d => habit.days.includes(d)).map(d => ['D', 'L', 'M', 'X', 'J', 'V', 'S'][d]).join(' · ') : 'Elige días') : 'Cada día';
  const nextDayLabel = habit => {
    for (let offset = 1; offset <= 7; offset++) { const date = shiftDate(today(), offset); if (isDue(habit, date)) return readableDate(date, { weekday: 'long' }); }
    return 'más adelante';
  };

  function habitStreak(habit) {
    let count = 0;
    if (habit.frequency === 'weekly') {
      let start = weekStart(today());
      if (!weekGoalMet(habit, start)) start = shiftDate(start, -7);
      while (weekGoalMet(habit, start) && count < 520) { count++; start = shiftDate(start, -7); }
      return count;
    }
    let date = today();
    if (!isCompleted(habit, date)) { do { date = shiftDate(date, -1); } while (!isDue(habit, date)); }
    while (isCompleted(habit, date) && count < 3650) { count++; do { date = shiftDate(date, -1); } while (!isDue(habit, date)); }
    return count;
  }
  function globalStreak(habits = state.habits) {
    let count = 0, date = today();
    const anyDone = d => habits.some(h => isCompleted(h, d));
    if (!anyDone(date)) date = shiftDate(date, -1);
    while (anyDone(date) && count < 3650) { count++; date = shiftDate(date, -1); }
    return count;
  }
  function bestStreak(habits = state.habits) {
    const best = habits.reduce((result, h) => habitStreak(h) > result.count ? { count: habitStreak(h), weekly: h.frequency === 'weekly' } : result, { count: 0, weekly: false });
    return `${best.count} ${best.weekly ? 'semanas' : 'días'}`;
  }

  function renderToday() {
    const isToday = viewDate === today();
    $('#date-label').textContent = isToday ? 'HOY · ' + readableDate(viewDate).toLocaleUpperCase('es-ES') : readableDate(viewDate).toLocaleUpperCase('es-ES');
    $('#date-picker').value = viewDate; $('#date-picker').max = today();
    $('#next-day').disabled = viewDate >= today(); $('#go-today').classList.toggle('hidden', isToday);
    const list = $('#habit-list'); list.innerHTML = '';
    const scheduled = state.habits.filter(h => (!h.createdAt || h.createdAt <= viewDate) && isDue(h, viewDate));
    const doneCount = scheduled.filter(h => isCompleted(h, viewDate)).length;
    const percentage = scheduled.length ? Math.round(doneCount / scheduled.length * 100) : 0;
    $('#nav-count').textContent = scheduled.length ? `${doneCount}/${scheduled.length}` : '0';
    $('#habit-count-label').textContent = scheduled.length ? `· ${doneCount} de ${scheduled.length} hechos` : '';
    $('#day-progress-count').textContent = `${doneCount} de ${scheduled.length}`;
    $('#day-progress-fill').style.width = `${percentage}%`; $('#day-progress-percent').textContent = `${percentage}%`;
    $('#empty-state').classList.toggle('show', state.habits.length === 0);
    $('#day-off-state').hidden = state.habits.length === 0 || scheduled.length !== 0;
    $('#hero-title').innerHTML = state.habits.length ? `Tu progreso,<br>a tu propio ritmo.` : `Cada pequeño gesto<br>cuenta.`;
    const dayName = isToday ? 'hoy' : readableDate(viewDate, { weekday: 'long' });
    $('#hero-copy').textContent = state.habits.length ? (scheduled.length && doneCount === scheduled.length ? `¡Todo lo de ${dayName}, hecho! Celebra ese espacio que te diste.` : scheduled.length ? `Llevas ${doneCount} de ${scheduled.length} hábitos para ${dayName}. Sin prisa.` : `No hay hábitos programados para ${dayName}.`) : 'Empieza con algo sencillo. Lo importante es que sea tuyo.';
    $('#quick-add').textContent = state.habits.length ? '＋ Añadir otro hábito' : 'Crear mi primer hábito';
    $('#hero-caption').textContent = scheduled.length ? `${doneCount} DE ${scheduled.length} PASOS DEL DÍA` : 'TU PROGRESO SE QUEDA CONTIGO';

    for (const h of scheduled) {
      const done = isCompleted(h, viewDate), weekCount = habitEntriesInWeek(h, weekStart(viewDate));
      const detail = h.frequency === 'weekly' ? `${Math.min(weekCount, h.weeklyTarget)} de ${h.weeklyTarget} esta semana` : frequencyLabel(h);
      const status = done ? 'Hecho este día' : 'Un paso pequeño también cuenta';
      const locked = viewDate === today() && h.frequency === 'weekly' && weekCount >= h.weeklyTarget && !done;
      const row = document.createElement('article'); row.className = 'habit-row';
      row.innerHTML = `<div class="habit-icon">${escapeHtml(h.emoji)}</div><div class="habit-info"><div class="habit-name">${escapeHtml(h.name)}</div><div class="habit-meta">${escapeHtml(detail)} · ${status}</div></div><span class="habit-streak">✦ ${habitStreak(h)} ${h.frequency === 'weekly' ? 'sem.' : 'días'}</span><button class="check-button ${done ? 'done' : ''}" data-toggle="${escapeHtml(h.id)}" aria-label="${done ? 'Desmarcar' : 'Marcar'} ${escapeHtml(h.name)}" ${locked ? 'disabled' : ''}>${done || locked ? '✓' : '○'}</button><div class="habit-menu"><button class="dots-button" data-menu="${escapeHtml(h.id)}" aria-label="Opciones">···</button></div>`;
      list.appendChild(row);
    }
    save();
  }

  function renderInsights() {
    const n = range, dates = Array.from({ length: n }, (_, i) => shiftDate(today(), -(n - 1 - i)));
    const filter = $('#stats-habit-filter');
    const options = ['<option value="all">Todos los hábitos</option>', ...state.habits.map(h => `<option value="${escapeHtml(h.id)}">${escapeHtml(h.emoji)} ${escapeHtml(h.name)}</option>`)];
    if (!state.habits.some(h => h.id === statsHabitId)) statsHabitId = 'all';
    filter.innerHTML = options.join(''); filter.value = statsHabitId;
    const statsHabits = statsHabitId === 'all' ? state.habits : state.habits.filter(h => h.id === statsHabitId);
    let expected = 0, completed = 0;
    for (const h of statsHabits) {
      const activeDates = dates.filter(d => !h.createdAt || h.createdAt <= d);
      if (!activeDates.length) continue;
      if (h.frequency === 'weekly') {
        const weeks = [...new Set(activeDates.map(weekStart))];
        for (const start of weeks) {
          const daysInRange = activeDates.filter(d => weekStart(d) === start);
          const quota = h.weeklyTarget * daysInRange.length / 7;
          expected += quota;
          completed += Math.min(quota, daysInRange.filter(d => isCompleted(h, d)).length);
        }
      } else for (const d of activeDates) if (isDue(h, d)) { expected++; if (isCompleted(h, d)) completed++; }
    }
    const rate = expected ? Math.round(completed / expected * 100) : 0;
    $('#stat-consistency').innerHTML = expected ? `${rate}<small>%</small>` : '—<small>%</small>';
    $('#stat-consistency-note').textContent = expected ? `${completed} de ${expected} oportunidades en ${n} días.` : 'Completa tu primer hábito para ver el progreso.';
    const values = dates.map(d => statsHabits.reduce((a, h) => a + (isCompleted(h, d) ? 1 : 0), 0));
    $('#mini-bars').innerHTML = values.slice(-7).map(v => `<span style="height:${Math.max(3, Math.min(100, (v / Math.max(1, statsHabits.length)) * 100))}%"></span>`).join('');
    $('#stat-streak').innerHTML = `${globalStreak(statsHabits)}<small> días</small>`; $('#streak-best').textContent = `Mejor racha: ${bestStreak(statsHabits)}`;
    $('#stat-completed').innerHTML = `${completed}<small> / ${expected}</small>`; $('#stat-completed-note').textContent = expected ? `${n} días · en todos tus hábitos` : 'Tus registros se acumulan con cada check-in.'; $('#completion-fill').style.width = `${rate}%`;

    const start = shiftDate(today(), -83), heat = $('#heatmap'); heat.innerHTML = '';
    for (let i = 0; i < 84; i++) { const d = shiftDate(start, i), total = statsHabits.filter(h => isCompleted(h, d)).length, cell = document.createElement('button'); cell.type = 'button'; cell.className = `heat-cell level-${total ? Math.min(4, Math.ceil(total / Math.max(1, statsHabits.length) * 4)) : 0}`; cell.dataset.openDate = d; cell.title = `Abrir ${readableDate(d)} · ${total} hábitos`; cell.setAttribute('aria-label', cell.title); heat.appendChild(cell); }
    const chart = $('#weekly-chart'), days = Array.from({ length: 7 }, (_, i) => shiftDate(today(), i - 6));
    const vals = days.map(d => statsHabits.reduce((s, h) => s + (isCompleted(h, d) ? 1 : 0), 0));
    const W = 700, H = 154, pad = 12, max = Math.max(1, ...vals), pts = vals.map((v, i) => [pad + i * (W - 2 * pad) / 6, H - 22 - (v / max) * (H - 48)]);
    const poly = pts.map(p => p.join(',')).join(' '), area = `${pad},${H - 22} ${poly} ${W - pad},${H - 22}`;
    const grid = [0, 1, 2].map(i => `<line x1="${pad}" y1="${23 + i * 48}" x2="${W - pad}" y2="${23 + i * 48}" stroke="var(--chart-grid)" stroke-dasharray="3 5"/>`).join('');
    const dots = pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="5" fill="var(--accent)" stroke="var(--chart-dot-stroke)" stroke-width="2" tabindex="0" role="button" data-open-date="${days[i]}" aria-label="Abrir ${readableDate(days[i])}, ${vals[i]} hábitos completados"><title>${readableDate(days[i])}: ${vals[i]} completados · toca para abrir</title></circle>`).join('');
    chart.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Hábitos completados en los últimos siete días">${grid}<polygon points="${area}" fill="var(--accent)" opacity=".12"/><polyline points="${poly}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${dots}</svg><div class="chart-labels">${days.map(d => `<span>${new Intl.DateTimeFormat('es-ES', { weekday: 'short' }).format(dateObj(d)).replace('.', '')} ${dateObj(d).getDate()}</span>`).join('')}</div>`;
    $('#insight-message').textContent = statsHabits.length ? (rate >= 70 ? 'Tu constancia ya está creando algo real. Sigue cuidando el ritmo que te funciona.' : rate > 0 ? 'Cada vez que vuelves, haces más fuerte el hábito. Lo demás puede esperar.' : 'Hoy también es un buen día para empezar de nuevo.') : 'No necesitas una racha perfecta para construir algo que dure.';
  }

  function render() { renderToday(); renderInsights(); document.body.classList.toggle('dark', state.theme === 'dark'); $('#theme-toggle').textContent = state.theme === 'dark' ? '☾' : '☼'; $('#theme-toggle').setAttribute('aria-label', state.theme === 'dark' ? 'Cambiar al tema claro' : 'Cambiar al tema oscuro'); document.querySelector('meta[name="theme-color"]').content = state.theme === 'dark' ? '#171c32' : '#f2f5ff'; }
  function toast(message) { const el = $('#toast'); el.textContent = message; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2400); }
  function showView(name) { $$('.view').forEach(x => x.classList.toggle('active', x.id === `${name}-view`)); $$('[data-view]').forEach(x => x.classList.toggle('active', x.dataset.view === name)); window.scrollTo({ top: 0, behavior: 'smooth' }); if (name === 'insights') renderInsights(); else renderToday(); }
  function syncScheduleFields() { const f = $('#habit-frequency').value; $('#weekdays-wrap').hidden = f !== 'custom'; $('#weekly-target-wrap').hidden = f !== 'weekly'; }
  function openHabit(h) {
    $('#habit-form').reset(); $('#habit-id').value = h?.id || ''; $('#habit-name').value = h?.name || ''; $('#habit-frequency').value = h?.frequency === 'weekdays' ? 'custom' : h?.frequency || 'daily';
    $('#weekly-target').value = h?.weeklyTarget || 3; selectedEmoji = h?.emoji || '✳'; selectedDays = [...(h?.days || (h?.frequency === 'weekdays' ? [1, 2, 3, 4, 5] : [1, 2, 3, 4, 5]))];
    $('#custom-emoji').value = '';
    const presetEmoji = $$('.emoji-choice').some(b => b.textContent === selectedEmoji);
    $$('.emoji-choice').forEach(b => b.classList.toggle('selected', b.textContent === selectedEmoji));
    $('#custom-emoji').value = presetEmoji ? '' : selectedEmoji;
    $$('.day-choice').forEach(b => { b.classList.toggle('selected', selectedDays.includes(Number(b.dataset.day))); b.setAttribute('aria-pressed', String(selectedDays.includes(Number(b.dataset.day)))); });
    $('#dialog-title').textContent = h ? 'Ajusta tu hábito' : '¿Qué quieres cultivar?'; syncScheduleFields(); $('#habit-dialog').showModal(); setTimeout(() => $('#habit-name').focus(), 50);
  }
  function download(name, content, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([content], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
  function exportJSON() { download(`vitmo-copia-${today()}.json`, JSON.stringify({ app: 'vitmo', version: 2, exportedAt: new Date().toISOString(), habits: state.habits }, null, 2), 'application/json'); toast('Copia de seguridad descargada'); }
  const csvCell = s => `"${String(s).replaceAll('"', '""')}"`;
  function exportCSV() { const rows = [['fecha', 'habito', 'frecuencia', 'completado']]; for (const h of state.habits) for (const [d, v] of Object.entries(h.entries || {})) rows.push([d, h.name, frequencyLabel(h), v ? 'sí' : 'no']); download(`vitmo-registros-${today()}.csv`, '\ufeff' + rows.map(r => r.map(csvCell).join(',')).join('\r\n'), 'text/csv;charset=utf-8'); toast('Estadísticas CSV descargadas'); }

  document.addEventListener('click', e => {
    const dateJump = e.target.closest('[data-open-date]');
    if (dateJump) { viewDate = dateJump.dataset.openDate; renderToday(); showView('today'); return; }
    const view = e.target.closest('[data-view]'); if (view) showView(view.dataset.view);
    if (e.target.closest('#add-habit,#quick-add,#empty-add,#mobile-add')) openHabit();
    const toggle = e.target.closest('[data-toggle]');
    if (toggle) { const h = state.habits.find(x => x.id === toggle.dataset.toggle); h.entries ||= {}; if (isCompleted(h, viewDate)) delete h.entries[viewDate]; else h.entries[viewDate] = true; save(); render(); toast(isCompleted(h, viewDate) ? 'Un pequeño paso que cuenta ✨' : 'Registro actualizado'); }
    const menu = e.target.closest('[data-menu]');
    if (menu) { const old = menu.parentElement.querySelector('.habit-menu-pop'); if (old) { old.remove(); return; } const pop = document.createElement('div'); pop.className = 'habit-menu-pop'; pop.innerHTML = `<button data-edit="${escapeHtml(menu.dataset.menu)}">Editar</button><button data-delete="${escapeHtml(menu.dataset.menu)}">Eliminar</button>`; menu.parentElement.appendChild(pop); }
    else if (!e.target.closest('.habit-menu-pop')) $$('.habit-menu-pop').forEach(x => x.remove());
    const edit = e.target.closest('[data-edit]'); if (edit) { const h = state.habits.find(x => x.id === edit.dataset.edit); $$('.habit-menu-pop').forEach(x => x.remove()); openHabit(h); }
    const del = e.target.closest('[data-delete]'); if (del) { const h = state.habits.find(x => x.id === del.dataset.delete); if (h && confirm(`¿Eliminar “${h.name}” y todo su historial?`)) { state.habits = state.habits.filter(x => x.id !== h.id); save(); render(); toast('Hábito eliminado'); } }
    const suggest = e.target.closest('[data-suggest]'); if (suggest) { openHabit(); $('#habit-name').value = suggest.dataset.suggest; }
    const r = e.target.closest('[data-range]'); if (r) { range = Number(r.dataset.range); $$('[data-range]').forEach(x => x.classList.toggle('selected', x === r)); renderInsights(); }
    const emoji = e.target.closest('.emoji-choice'); if (emoji) { selectedEmoji = emoji.textContent; $('#custom-emoji').value = ''; $$('.emoji-choice').forEach(x => x.classList.toggle('selected', x === emoji)); }
    const day = e.target.closest('.day-choice'); if (day) { const d = Number(day.dataset.day); selectedDays = selectedDays.includes(d) ? selectedDays.filter(x => x !== d) : [...selectedDays, d]; day.classList.toggle('selected', selectedDays.includes(d)); day.setAttribute('aria-pressed', String(selectedDays.includes(d))); }
  });
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('circle[data-open-date]')) { e.preventDefault(); viewDate = e.target.closest('[data-open-date]').dataset.openDate; renderToday(); showView('today'); } });
  $('#previous-day').addEventListener('click', () => { viewDate = shiftDate(viewDate, -1); renderToday(); });
  $('#next-day').addEventListener('click', () => { if (viewDate < today()) { viewDate = shiftDate(viewDate, 1); renderToday(); } });
  $('#go-today').addEventListener('click', () => { viewDate = today(); renderToday(); });
  $('#date-label').addEventListener('click', () => { const picker = $('#date-picker'); if (picker.showPicker) picker.showPicker(); else picker.click(); });
  $('#date-picker').addEventListener('change', e => { if (e.target.value && e.target.value <= today()) { viewDate = e.target.value; renderToday(); } });
  $('#stats-habit-filter').addEventListener('change', e => { statsHabitId = e.target.value; renderInsights(); });
  $('#custom-emoji').addEventListener('input', e => { const text = e.target.value.trim(); const value = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)[Symbol.iterator]().next().value?.segment : [...text][0]; if (value) { selectedEmoji = value; $$('.emoji-choice').forEach(x => x.classList.remove('selected')); } });
  $('#habit-frequency').addEventListener('change', syncScheduleFields);
  $('#habit-form').addEventListener('submit', e => {
    e.preventDefault(); const name = $('#habit-name').value.trim(); if (!name) return;
    const frequency = $('#habit-frequency').value; if (frequency === 'custom' && selectedDays.length === 0) { toast('Elige al menos un día'); return; }
    const id = $('#habit-id').value, existing = state.habits.find(h => h.id === id);
    const data = { name, emoji: selectedEmoji || '✳', frequency, days: frequency === 'custom' ? [...selectedDays].sort((a, b) => a - b) : [], weeklyTarget: Math.max(1, Math.min(7, Number($('#weekly-target').value) || 1)) };
    if (existing) Object.assign(existing, data); else state.habits.push({ id: uid(), ...data, createdAt: today(), entries: {} });
    save(); render(); $('#habit-dialog').close(); toast(existing ? 'Hábito actualizado' : 'Hábito añadido. Tú marcas el ritmo.');
  });
  $('#settings-open').addEventListener('click', () => $('#settings-dialog').showModal()); $('#view-insights').addEventListener('click', () => showView('insights'));
  $('#theme-toggle').addEventListener('click', () => { state.theme = state.theme === 'dark' ? 'light' : 'dark'; save(); render(); });
  $('#export-json').addEventListener('click', exportJSON); $('#export-csv').addEventListener('click', exportCSV);
  $('#import-file').addEventListener('change', async e => {
    const file = e.target.files[0]; if (!file) return;
    try { const raw = JSON.parse(await file.text()); if (!Array.isArray(raw.habits) || !raw.habits.every(h => typeof h.name === 'string' && h.entries && typeof h.entries === 'object')) throw Error('Formato no válido');
      if (!confirm(`La copia contiene ${raw.habits.length} hábitos. ¿Reemplazar los datos actuales?`)) return;
      state.habits = raw.habits.map(migrateHabit); save(); render(); $('#settings-dialog').close(); toast('Copia restaurada');
    } catch { toast('No se pudo leer esa copia de Vitmo'); } finally { e.target.value = ''; }
  });
  const connection = () => { $('#connection-label').textContent = navigator.onLine ? 'Solo en este dispositivo' : 'Sin conexión · tus datos están aquí'; };
  window.addEventListener('online', connection); window.addEventListener('offline', connection);
  let installPrompt;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; $('#install-app').classList.remove('hidden'); });
  $('#install-app').addEventListener('click', async () => { if (!installPrompt) return; installPrompt.prompt(); await installPrompt.userChoice; installPrompt = null; $('#install-app').classList.add('hidden'); });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('./sw.js').catch(() => {});
  connection(); render();
})();

