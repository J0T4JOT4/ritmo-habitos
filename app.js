(() => {
  const KEY = 'ritmo.v1';
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
  const shiftDate = (date, amount) => { const d = new Date(`${date}T12:00:00`); d.setDate(d.getDate()+amount); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
  const dateObj = date => new Date(`${date}T12:00:00`);
  const readableDate = (date, options={weekday:'long',day:'numeric',month:'long'}) => new Intl.DateTimeFormat('es-ES',options).format(dateObj(date));
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `h${Date.now()}${Math.random().toString(16).slice(2)}`);
  const load = () => { try { const d=JSON.parse(localStorage.getItem(KEY)); return d && Array.isArray(d.habits) ? d : {habits:[],theme:'light'}; } catch { return {habits:[],theme:'light'}; } };
  let state = load(), range = 7, selectedEmoji = '✳', toastTimer;
  const save = () => localStorage.setItem(KEY, JSON.stringify(state));
  const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const has = (h,d) => !!h.entries?.[d];
  const due = (h,d) => { const day=dateObj(d).getDay(); return h.frequency==='weekdays' ? day>0&&day<6 : h.frequency==='weekly' ? true : true; };
  const isCompleted = (h,d) => { const entry=h.entries?.[d]; return typeof entry==='number' ? entry>0 : !!entry; };
  function habitStreak(h){ let count=0,d=today(); if(!isCompleted(h,d)){ do{d=shiftDate(d,-1)}while(!due(h,d)); } while(isCompleted(h,d) && count<3650){ count++; do{d=shiftDate(d,-1)}while(!due(h,d)); } return count; }
  function globalStreak(){ let count=0,d=today(); const dayDone=x=>state.habits.some(h=>isCompleted(h,x)); if(!dayDone(d))d=shiftDate(d,-1); while(dayDone(d)&&count<3650){count++;d=shiftDate(d,-1)}return count; }
  function bestStreak(){ let best=0; for(const h of state.habits){let run=0;for(let i=0;i<3650;i++){const d=shiftDate(today(),-i);if(isCompleted(h,d))run++;else run=0;best=Math.max(best,run)}}return best; }
  function renderToday(){
    $('#today-date').textContent=readableDate(today()).toLocaleUpperCase('es-ES');
    const list=$('#habit-list'); list.innerHTML='';
    const doneToday=state.habits.filter(h=>isCompleted(h,today())).length;
    $('#nav-count').textContent=String(state.habits.length?`${doneToday}/${state.habits.length}`:'0');
    $('#habit-count-label').textContent=state.habits.length?`· ${doneToday} de ${state.habits.length} completados`:'';
    $('#empty-state').classList.toggle('show',state.habits.length===0);
    $('#hero-title').innerHTML=state.habits.length?`Tu progreso,<br>a tu propio ritmo.`:`Cada pequeño gesto<br>cuenta.`;
    $('#hero-copy').textContent=state.habits.length?(doneToday===state.habits.length?'¡Todo lo de hoy, hecho! Celebra ese espacio que te diste.':`Llevas ${doneToday} de ${state.habits.length} hábitos de hoy. Sin prisa.`):'Empieza con algo sencillo. Lo importante es que sea tuyo.';
    $('#quick-add').textContent=state.habits.length?'＋ Añadir otro hábito':'Crear mi primer hábito';
    $('#hero-caption').textContent=state.habits.length?`${doneToday} DE ${state.habits.length} PASOS DE HOY`:'TU PROGRESO SE QUEDA CONTIGO';
    for(const h of state.habits){const done=isCompleted(h,today());const row=document.createElement('article');row.className='habit-row';row.innerHTML=`<div class="habit-icon">${esc(h.emoji||'✳')}</div><div class="habit-info"><div class="habit-name">${esc(h.name)}</div><div class="habit-meta">${h.frequency==='weekdays'?'Entre semana':h.frequency==='weekly'?'Objetivo: 3 veces por semana':'Cada día'} · ${done?'Hecho por hoy':'Un paso pequeño también cuenta'}</div></div><span class="habit-streak">✦ ${habitStreak(h)} días</span><button class="check-button ${done?'done':''}" data-toggle="${h.id}" aria-label="${done?'Desmarcar':'Marcar'} ${esc(h.name)}">${done?'✓':'○'}</button><div class="habit-menu"><button class="dots-button" data-menu="${h.id}" aria-label="Opciones">···</button></div>`;list.appendChild(row)}
    save();
  }
  function renderInsights(){
    const n=range, dates=Array.from({length:n},(_,i)=>shiftDate(today(),-(n-1-i)));
    let expected=0,completed=0;for(const d of dates)for(const h of state.habits){const wd=dateObj(d).getDay();if(h.frequency==='weekdays'&&(wd===0||wd===6))continue;expected++;if(isCompleted(h,d))completed++}
    const rate=expected?Math.round(completed/expected*100):0;
    $('#stat-consistency').innerHTML=expected?`${rate}<small>%</small>`:'—<small>%</small>';
    $('#stat-consistency-note').textContent=expected?`${completed} de ${expected} oportunidades completadas en ${n} días.`:'Completa tu primer hábito para ver el progreso.';
    const values=dates.map(d=>state.habits.reduce((a,h)=>a+(isCompleted(h,d)?1:0),0));
    $('#mini-bars').innerHTML=values.slice(-7).map(v=>`<span style="height:${Math.max(3,Math.min(100,(v/Math.max(1,state.habits.length))*100))}%"></span>`).join('');
    $('#stat-streak').innerHTML=`${globalStreak()}<small> días</small>`;$('#streak-best').textContent=`Mejor racha: ${bestStreak()} días`;
    $('#stat-completed').innerHTML=`${completed}<small> / ${expected}</small>`;$('#stat-completed-note').textContent=expected?`${n} días · en todos tus hábitos`: 'Tus registros se acumulan con cada check-in.';$('#completion-fill').style.width=`${rate}%`;
    const start=shiftDate(today(),-83);$('#heatmap-period').textContent='ÚLTIMAS 12 SEMANAS';const heat=$('#heatmap');heat.innerHTML='';
    for(let i=0;i<84;i++){const d=shiftDate(start,i);const total=state.habits.filter(h=>isCompleted(h,d)).length;const cell=document.createElement('span');cell.className=`heat-cell level-${total?Math.min(4,Math.ceil(total/Math.max(1,state.habits.length)*4)):0}`;cell.title=`${readableDate(d)} · ${total} hábitos`;heat.appendChild(cell)}
    const chart=$('#weekly-chart');const days=Array.from({length:7},(_,i)=>shiftDate(today(),i-6));const vals=days.map(d=>state.habits.reduce((s,h)=>s+(isCompleted(h,d)?1:0),0));const W=700,H=154,pad=12,max=Math.max(1,...vals),pts=vals.map((v,i)=>[pad+i*(W-2*pad)/6,H-22-(v/max)*(H-48)]);const poly=pts.map(p=>p.join(',')).join(' ');const area=`${pad},${H-22} ${poly} ${W-pad},${H-22}`;
    const grid=[0,1,2].map(i=>{let y=23+i*48;return `<line x1="${pad}" y1="${y}" x2="${W-pad}" y2="${y}" stroke="#dfe1ed" stroke-dasharray="3 5"/>`}).join('');
    const dots=pts.map((p,i)=>`<circle cx="${p[0]}" cy="${p[1]}" r="4.5" fill="#8578de" stroke="white" stroke-width="2"><title>${vals[i]} completados</title></circle>`).join('');
    chart.innerHTML=`<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Hábitos completados en los últimos siete días">${grid}<polygon points="${area}" fill="#8578de" opacity=".11"/><polyline points="${poly}" fill="none" stroke="#8578de" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${dots}</svg><div class="chart-labels">${days.map(d=>`<span>${new Intl.DateTimeFormat('es-ES',{weekday:'short'}).format(dateObj(d)).replace('.','')} ${dateObj(d).getDate()}</span>`).join('')}</div>`;
    $('#insight-message').textContent=state.habits.length?(rate>=70?'Tu constancia ya está creando algo real. Sigue cuidando el ritmo que te funciona.':rate>0?'Cada vez que vuelves, haces más fuerte el hábito. Lo demás puede esperar.':'Hoy también es un buen día para empezar de nuevo.'):'No necesitas una racha perfecta para construir algo que dure.';
  }
  function render(){renderToday();renderInsights();document.body.classList.toggle('dark',state.theme==='dark');$('#theme-toggle').textContent=state.theme==='dark'?'☾':'☼';}
  function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2400)}
  function showView(name){$$('.view').forEach(x=>x.classList.toggle('active',x.id===`${name}-view`));$$('[data-view]').forEach(x=>x.classList.toggle('active',x.dataset.view===name));window.scrollTo({top:0,behavior:'smooth'});if(name==='insights')renderInsights()}
  function openHabit(h){$('#habit-form').reset();$('#habit-id').value=h?.id||'';$('#habit-name').value=h?.name||'';$('#habit-frequency').value=h?.frequency||'daily';selectedEmoji=h?.emoji||'✳';$('#dialog-title').textContent=h?'Editar hábito':'¿Qué quieres cultivar?';$$('.emoji-choice').forEach(b=>b.classList.toggle('selected',b.textContent===selectedEmoji));$('#habit-dialog').showModal();setTimeout(()=>$('#habit-name').focus(),50)}
  function download(name,content,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
  function exportJSON(){download(`ritmo-copia-${today()}.json`,JSON.stringify({app:'ritmo',version:1,exportedAt:new Date().toISOString(),habits:state.habits},null,2),'application/json');toast('Copia de seguridad descargada')}
  function csvCell(s){return `"${String(s).replaceAll('"','""')}"`}
  function exportCSV(){const rows=[['fecha','habito','frecuencia','completado']];for(const h of state.habits)for(const [d,v] of Object.entries(h.entries||{}))rows.push([d,h.name,h.frequency,v?'sí':'no']);download(`ritmo-registros-${today()}.csv`,'\ufeff'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n'),'text/csv;charset=utf-8');toast('Estadísticas CSV descargadas')}
  document.addEventListener('click',e=>{
    const view=e.target.closest('[data-view]');if(view)showView(view.dataset.view);
    if(e.target.closest('#add-habit,#quick-add,#empty-add,#mobile-add'))openHabit();
    const toggle=e.target.closest('[data-toggle]');if(toggle){const h=state.habits.find(x=>x.id===toggle.dataset.toggle);h.entries||={};if(isCompleted(h,today()))delete h.entries[today()];else h.entries[today()]=true;save();render();toast(isCompleted(h,today())?'Un pequeño paso que cuenta ✨':'Registro actualizado')}
    const menu=e.target.closest('[data-menu]');if(menu){const id=menu.dataset.menu;const old=menu.parentElement.querySelector('.habit-menu-pop');if(old){old.remove();return}const pop=document.createElement('div');pop.className='habit-menu-pop';pop.innerHTML=`<button data-edit="${id}">Editar</button><button data-delete="${id}">Eliminar</button>`;menu.parentElement.appendChild(pop)}else if(!e.target.closest('.habit-menu-pop'))$$('.habit-menu-pop').forEach(x=>x.remove());
    const edit=e.target.closest('[data-edit]');if(edit){const h=state.habits.find(x=>x.id===edit.dataset.edit);$$('.habit-menu-pop').forEach(x=>x.remove());openHabit(h)}
    const del=e.target.closest('[data-delete]');if(del){const h=state.habits.find(x=>x.id===del.dataset.delete);if(h&&confirm(`¿Eliminar “${h.name}” y todo su historial?`)){state.habits=state.habits.filter(x=>x.id!==h.id);save();render();toast('Hábito eliminado')}}
    const suggest=e.target.closest('[data-suggest]');if(suggest){openHabit();$('#habit-name').value=suggest.dataset.suggest;}
    const r=e.target.closest('[data-range]');if(r){range=Number(r.dataset.range);$$('[data-range]').forEach(x=>x.classList.toggle('selected',x===r));renderInsights()}
  });
  $('#emoji-picker').addEventListener('click',e=>{const b=e.target.closest('.emoji-choice');if(!b)return;selectedEmoji=b.textContent;$$('.emoji-choice').forEach(x=>x.classList.toggle('selected',x===b))});
  $('#habit-form').addEventListener('submit',e=>{e.preventDefault();const name=$('#habit-name').value.trim();if(!name)return;const id=$('#habit-id').value;const existing=state.habits.find(h=>h.id===id);if(existing)Object.assign(existing,{name,emoji:selectedEmoji,frequency:$('#habit-frequency').value});else state.habits.push({id:uid(),name,emoji:selectedEmoji,frequency:$('#habit-frequency').value,createdAt:today(),entries:{}});save();render();$('#habit-dialog').close();toast(existing?'Hábito actualizado':'Hábito añadido. Tú marcas el ritmo.')});
  $('#settings-open').addEventListener('click',()=>$('#settings-dialog').showModal());$('#view-insights').addEventListener('click',()=>showView('insights'));$('#theme-toggle').addEventListener('click',()=>{state.theme=state.theme==='dark'?'light':'dark';save();render()});
  $('#export-json').addEventListener('click',exportJSON);$('#export-csv').addEventListener('click',exportCSV);
  $('#import-file').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;try{const raw=JSON.parse(await file.text());if(!Array.isArray(raw.habits)||!raw.habits.every(h=>typeof h.name==='string'&&h.entries&&typeof h.entries==='object'))throw Error('Formato no válido');if(!confirm(`La copia contiene ${raw.habits.length} hábitos. ¿Reemplazar los datos actuales?`))return;state.habits=raw.habits.map(h=>({...h,id:h.id||uid()}));save();render();$('#settings-dialog').close();toast('Copia restaurada')}catch{toast('No se pudo leer esa copia de Ritmo')}finally{e.target.value=''}});
  const connection=()=>{$('#connection-label').textContent=navigator.onLine?'Solo en este dispositivo':'Sin conexión · tus datos están aquí'};window.addEventListener('online',connection);window.addEventListener('offline',connection);
  let installPrompt;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('#install-app').classList.remove('hidden')});$('#install-app').addEventListener('click',async()=>{if(!installPrompt)return;installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;$('#install-app').classList.add('hidden')});
  if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
  connection();render();
})();

