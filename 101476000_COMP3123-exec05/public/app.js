const state = {
  user: null,
  seed: null,
  progress: JSON.parse(localStorage.getItem('progress') || '{"listening":55,"reading":62,"writing":48,"speaking":50}'),
  notes: JSON.parse(localStorage.getItem('notes') || '[]'),
  bookmarks: JSON.parse(localStorage.getItem('bookmarks') || '[]'),
  history: JSON.parse(localStorage.getItem('history') || '[]')
};

const tabs = document.querySelectorAll('.tab');
document.querySelectorAll('[data-tab]').forEach((btn) => btn.addEventListener('click', () => showTab(btn.dataset.tab)));
document.getElementById('toggleTheme').addEventListener('click', () => document.body.classList.toggle('dark'));

function showTab(id){tabs.forEach(t=>t.classList.toggle('active', t.id===id));}
function save(){
  localStorage.setItem('progress', JSON.stringify(state.progress));
  localStorage.setItem('notes', JSON.stringify(state.notes));
  localStorage.setItem('bookmarks', JSON.stringify(state.bookmarks));
  localStorage.setItem('history', JSON.stringify(state.history));
}

async function bootstrap(){
  const r = await fetch('/api/content/bootstrap');
  state.seed = await r.json();
  renderAll();
}

function renderAll(){
  renderDashboard(); renderOnboarding(); renderListening(); renderReading(); renderWriting();
  renderSpeaking(); renderMock(); renderResources(); renderNotes(); renderProfile();
}

function renderDashboard(){
  const weak = Object.entries(state.progress).sort((a,b)=>a[1]-b[1])[0];
  document.getElementById('dashboard').innerHTML = `
    <h2>Dashboard principal</h2>
    <p>${state.seed.disclaimer}</p>
    <div>
      ${Object.entries(state.progress).map(([k,v])=>`<span class='metric'>${k}: ${v}%</span>`).join('')}
    </div>
    <h4>Recomendación adaptativa</h4>
    <p>Tu área más débil actual es <b>${weak[0]}</b>. Siguiente paso sugerido: sesión corta de 25 minutos con revisión de errores y 1 práctica cronometrada.</p>
    <h4>Actividad reciente</h4>
    <ul>${state.history.slice(-5).reverse().map(i=>`<li>${i}</li>`).join('') || '<li>Sin actividad aún.</li>'}</ul>
  `;
}

function renderOnboarding(){
  document.getElementById('onboarding').innerHTML = `
    <h2>Onboarding de estudio</h2>
    <ol>
      <li>Haz diagnóstico inicial por habilidad.</li>
      <li>Configura meta semanal (4 sesiones de 30 min).</li>
      <li>Sigue plan de 4 semanas con práctica + revisión.</li>
    </ol>
    <h4>Plan sugerido</h4>
    <ul>${state.seed.studyPlan.map(i=>`<li>${i}</li>`).join('')}</ul>
  `;
}

function renderListening(){
  document.getElementById('listening').innerHTML = `
    <h2>Listening</h2><p>Estrategias: ${state.seed.skills.listening.strategies.join(', ')}</p>
    <p>Errores comunes: ${state.seed.skills.listening.commonErrors.join(', ')}</p>
    <audio controls src='https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'></audio>
    <p>Pregunta rápida: ¿Cuál es la intención principal del hablante en el minuto 0:20?</p>
    <button class='btn' id='listeningDone'>Marcar práctica completada</button>
  `;
  document.getElementById('listeningDone').onclick = () => complete('Listening practice completada', 'listening', 4);
}

function renderReading(){
  document.getElementById('reading').innerHTML = `
    <h2>Reading</h2>
    <p>Guías: Skimming, Scanning, inferencia y vocabulario en contexto.</p>
    <article class='card'><h4>Texto original de práctica</h4><p>A growing number of neighborhoods are redesigning public spaces so students can study outdoors safely. Local councils report higher attendance in evening classes and stronger social cohesion when libraries coordinate with volunteer mentors.</p></article>
    <label>¿Qué evidencia respalda la idea principal?</label>
    <select id='readingAnswer'><option>El clima mejoró</option><option>Mayor asistencia y cohesión social</option><option>Menos tráfico</option></select>
    <button class='btn' id='readingCheck'>Revisar respuesta</button>
    <p id='readingResult'></p>
  `;
  document.getElementById('readingCheck').onclick = () => {
    const ok = document.getElementById('readingAnswer').selectedIndex === 1;
    document.getElementById('readingResult').textContent = ok ? 'Correcto: identificaste evidencia explícita.' : 'Revisa: busca datos medibles que sostengan la afirmación.';
    if (ok) complete('Reading drill correcto', 'reading', 5);
  };
}

function timer(seconds, targetId){
  const target = document.getElementById(targetId); let t = seconds;
  const id = setInterval(()=>{ target.textContent = `⏱ ${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}`; t--; if(t<0) clearInterval(id);},1000);
}

function renderWriting(){
  const prompt = state.seed.skills.writing.prompts[0];
  document.getElementById('writing').innerHTML = `
    <h2>Writing (prioritario)</h2>
    <p class='warning'>Feedback orientativo y pedagógico, no calificación oficial CELPIP.</p>
    <p><b>Prompt:</b> ${prompt}</p>
    <p id='writingTimer'>⏱ 27:00</p>
    <button class='btn secondary' id='startWritingTimer'>Iniciar temporizador</button>
    <textarea id='writingText' rows='10' placeholder='Escribe tu respuesta...'></textarea>
    <p>Palabras: <span id='wordCount'>0</span></p>
    <ul><li>Checklist: propósito claro</li><li>2-3 razones con ejemplo</li><li>tono apropiado</li><li>cierre accionable</li></ul>
    <button class='btn' id='writingSubmit'>Obtener feedback</button>
    <pre id='writingFeedback'></pre>
  `;
  const text = document.getElementById('writingText');
  text.oninput = () => document.getElementById('wordCount').textContent = text.value.trim() ? text.value.trim().split(/\s+/).length : 0;
  document.getElementById('startWritingTimer').onclick = () => timer(27*60,'writingTimer');
  document.getElementById('writingSubmit').onclick = async () => {
    const response = text.value;
    const r = await fetch('/api/ai/writing-feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt,response})});
    const data = await r.json();
    document.getElementById('writingFeedback').textContent = JSON.stringify(data.feedback, null, 2);
    complete('Writing submission enviada', 'writing', 7);
  };
}

function renderSpeaking(){
  const prompt = state.seed.skills.speaking.prompts[0];
  document.getElementById('speaking').innerHTML = `
    <h2>Speaking (prioritario)</h2>
    <p class='warning'>Feedback orientativo y pedagógico, no calificación oficial CELPIP.</p>
    <p><b>Prompt:</b> ${prompt}</p>
    <p id='prepTimer'>Prep: 0:30</p>
    <button class='btn secondary' id='startPrep'>Iniciar preparación</button>
    <p id='speakTimer'>Respuesta: 1:00</p>
    <button class='btn secondary' id='startSpeakTimer'>Iniciar respuesta</button>
    <div><button class='btn' id='recStart'>Grabar</button> <button class='btn secondary' id='recStop'>Detener</button></div>
    <audio id='playback' controls></audio>
    <textarea id='transcript' rows='4' placeholder='Pega o corrige aquí la transcripción para feedback.'></textarea>
    <button class='btn' id='speakSubmit'>Analizar speaking</button>
    <pre id='speakFeedback'></pre>
  `;
  document.getElementById('startPrep').onclick = () => timer(30,'prepTimer');
  document.getElementById('startSpeakTimer').onclick = () => timer(60,'speakTimer');

  let recorder, chunks = [];
  document.getElementById('recStart').onclick = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({audio:true});
    recorder = new MediaRecorder(stream);
    recorder.ondataavailable = (e)=>chunks.push(e.data);
    recorder.onstop = ()=>{
      const blob = new Blob(chunks, { type: 'audio/webm' });
      document.getElementById('playback').src = URL.createObjectURL(blob);
      chunks = [];
    };
    recorder.start();
  };
  document.getElementById('recStop').onclick = () => recorder && recorder.stop();

  document.getElementById('speakSubmit').onclick = async () => {
    const transcript = document.getElementById('transcript').value;
    const r = await fetch('/api/ai/speaking-feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt,transcript})});
    const data = await r.json();
    document.getElementById('speakFeedback').textContent = JSON.stringify(data.feedback, null, 2);
    complete('Speaking attempt analizado', 'speaking', 7);
  };
}

function renderMock(){
  document.getElementById('mock').innerHTML = `
    <h2>Simulacro completo</h2>
    <p>Incluye mini bloques de Listening, Reading, Writing y Speaking con tiempo total de 75 minutos.</p>
    <button class='btn' id='startMock'>Iniciar mock</button>
    <p id='mockTimer'>⏱ 75:00</p>
    <button class='btn secondary' id='finishMock'>Finalizar y generar resumen</button>
    <pre id='mockSummary'></pre>
  `;
  document.getElementById('startMock').onclick = ()=>timer(75*60,'mockTimer');
  document.getElementById('finishMock').onclick = ()=>{
    const summary = {
      result: 'Simulacro completado',
      strengths: ['Comprensión lectora estable', 'Mejor control de tiempo en writing'],
      weakAreas: ['Speaking: desarrollo de ejemplos', 'Listening: detalles numéricos'],
      nextSteps: ['2 sesiones speaking con plantillas', '1 práctica listening enfocada en cifras']
    };
    document.getElementById('mockSummary').textContent = JSON.stringify(summary, null, 2);
    complete('Mock test finalizado', 'listening', 2); complete('Mock test finalizado', 'reading', 2); complete('Mock test finalizado', 'writing', 2); complete('Mock test finalizado', 'speaking', 2);
  };
}

function renderResources(){
  document.getElementById('resources').innerHTML = `
    <h2>Recursos y guías</h2>
    <ul>${state.seed.resources.map((r)=>`<li>${r.title} (${r.type}) <button data-bm='${r.title}'>Bookmark</button></li>`).join('')}</ul>
  `;
  document.querySelectorAll('[data-bm]').forEach((b)=>b.onclick=()=>{ state.bookmarks.push(b.dataset.bm); save(); renderNotes(); });
}

function renderNotes(){
  document.getElementById('notes').innerHTML = `
    <h2>Notas y Bookmarks</h2>
    <textarea id='noteInput' rows='4' placeholder='Escribe una nota de estudio...'></textarea>
    <button class='btn' id='saveNote'>Guardar nota</button>
    <h4>Notas</h4><ul>${state.notes.map(n=>`<li>${n}</li>`).join('') || '<li>Sin notas.</li>'}</ul>
    <h4>Bookmarks</h4><ul>${state.bookmarks.map(n=>`<li>${n}</li>`).join('') || '<li>Sin bookmarks.</li>'}</ul>
  `;
  document.getElementById('saveNote').onclick = ()=>{ const v=document.getElementById('noteInput').value; if(v){state.notes.push(v); save(); renderNotes();}};
}

function renderProfile(){
  const streak = Math.max(1, Math.min(14, state.history.length));
  document.getElementById('profile').innerHTML = `
    <h2>Perfil y configuración</h2>
    <p>Plan: ${state.user?.plan || 'free'} | Racha: ${streak} días</p>
    <p>Meta semanal: 4 sesiones / 180 minutos.</p>
    <p>Badges: ${streak >= 5 ? 'Consistency Starter 🏅' : 'Ready to start 🚀'}</p>
    <p>Preparado para escalamiento a planes premium, límites IA y panel admin.</p>
  `;
}

function complete(label, skill, gain){
  state.history.push(`${new Date().toLocaleString()}: ${label}`);
  state.progress[skill] = Math.min(100, state.progress[skill] + gain);
  save();
  renderDashboard();
}

document.getElementById('loginForm').addEventListener('submit', async (e)=>{
  e.preventDefault();
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  const r = await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password})});
  const data = await r.json();
  if(data.ok){
    state.user = data.user;
    document.getElementById('loginPanel').innerHTML = `<p>Sesión iniciada como <b>${data.user.email}</b>.</p><p>${data.user.disclaimer}</p>`;
    renderProfile();
  }
});

bootstrap();
