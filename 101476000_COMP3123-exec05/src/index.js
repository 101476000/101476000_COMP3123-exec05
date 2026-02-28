const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 8081;
const PUBLIC_DIR = path.resolve(__dirname, '../public');
const DATA_DIR = path.resolve(__dirname, '../data');

app.use(express.json({ limit: '5mb' }));
app.use(express.static(PUBLIC_DIR));

function readJson(file) {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf-8'));
}

function safeScore(text, keywordSets) {
  const lower = (text || '').toLowerCase();
  if (!lower.trim()) return 0;
  let hits = 0;
  keywordSets.forEach((set) => {
    if (set.some((word) => lower.includes(word))) hits += 1;
  });
  return Math.round((hits / keywordSets.length) * 9);
}

async function openAIJson(prompt, schemaHint) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;

  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
      input: [
        { role: 'system', content: 'You are an educational CELPIP coach. Give pedagogical, non-official, actionable feedback in strict JSON.' },
        { role: 'user', content: `${prompt}\n\nReturn ONLY JSON with this shape: ${schemaHint}` },
      ],
      temperature: 0.3,
      max_output_tokens: 800,
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI API error ${response.status}`);
  }

  const data = await response.json();
  const text = data.output_text || data.output?.[0]?.content?.[0]?.text || '';
  return JSON.parse(text);
}

app.get('/', (_req, res) => res.sendFile(path.join(PUBLIC_DIR, 'index.html')));
app.get('/app', (_req, res) => res.sendFile(path.join(PUBLIC_DIR, 'app.html')));

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ ok: false, message: 'Email y contraseña son requeridos.' });
  }
  return res.json({
    ok: true,
    user: {
      id: 'user_demo_1',
      email,
      name: 'Demo Student',
      plan: 'free',
      disclaimer: 'Las calificaciones son orientativas, no equivalen al score oficial CELPIP.',
    },
  });
});

app.get('/api/content/bootstrap', (_req, res) => {
  res.json(readJson('seed-content.json'));
});

app.post('/api/ai/writing-feedback', async (req, res, next) => {
  try {
    const { prompt, response } = req.body || {};
    if (!response) return res.status(400).json({ ok: false, message: 'Writing response is required.' });

    const schema = '{"taskCompletion": {"score":0-9,"comment":""},"organization":{"score":0-9,"comment":""},"coherence":{"score":0-9,"comment":""},"grammar":{"score":0-9,"comment":""},"vocabulary":{"score":0-9,"comment":""},"tone":{"score":0-9,"comment":""},"clarity":{"score":0-9,"comment":""},"strengths":[""],"weaknesses":[""],"nextSteps":[""]}';

    const ai = await openAIJson(`CELPIP Writing prompt: ${prompt || 'N/A'}\nStudent response: ${response}`, schema).catch(() => null);
    if (ai) return res.json({ ok: true, source: 'openai', feedback: ai, advisory: 'Feedback orientativo, no oficial.' });

    const feedback = {
      taskCompletion: { score: safeScore(response, [['address'], ['reason'], ['example'], ['request']]), comment: 'Evalúa si respondiste cada parte de la tarea.' },
      organization: { score: safeScore(response, [['first'], ['second'], ['finally'], ['in conclusion']]), comment: 'Usa introducción, desarrollo y cierre claros.' },
      coherence: { score: safeScore(response, [['however'], ['therefore'], ['because'], ['although']]), comment: 'Conecta ideas con transiciones lógicas.' },
      grammar: { score: 6, comment: 'Revisa tiempos verbales y concordancia en oraciones largas.' },
      vocabulary: { score: safeScore(response, [['opportunity'], ['challenge'], ['improve'], ['essential']]), comment: 'Varía vocabulario académico y preciso.' },
      tone: { score: safeScore(response, [['dear'], ['sincerely'], ['regards'], ['thank you']]), comment: 'Ajusta registro formal según la consigna.' },
      clarity: { score: 6, comment: 'Prioriza frases más cortas y directas cuando desarrollas ideas complejas.' },
      strengths: ['Buen intento de estructura general.', 'Se observa intención comunicativa clara.'],
      weaknesses: ['Faltan conectores avanzados en varios párrafos.', 'Algunas ideas necesitan mayor desarrollo con ejemplos concretos.'],
      nextSteps: ['Practica una plantilla de 4 párrafos.', 'Reserva 3 minutos para revisión final de gramática.', 'Añade un ejemplo específico por argumento.'],
    };

    return res.json({ ok: true, source: 'heuristic', feedback, advisory: 'Feedback orientativo, no oficial.' });
  } catch (error) {
    next(error);
  }
});

app.post('/api/ai/speaking-feedback', async (req, res, next) => {
  try {
    const { prompt, transcript } = req.body || {};
    if (!transcript) return res.status(400).json({ ok: false, message: 'Transcript is required.' });

    const schema = '{"fluency":{"score":0-9,"comment":""},"organization":{"score":0-9,"comment":""},"vocabulary":{"score":0-9,"comment":""},"clarity":{"score":0-9,"comment":""},"pronunciation":{"score":0-9,"comment":""},"ideaDevelopment":{"score":0-9,"comment":""},"strengths":[""],"nextSteps":[""]}';

    const ai = await openAIJson(`CELPIP Speaking prompt: ${prompt || 'N/A'}\nTranscript: ${transcript}`, schema).catch(() => null);
    if (ai) return res.json({ ok: true, source: 'openai', feedback: ai, advisory: 'Feedback orientativo, no oficial.' });

    const feedback = {
      fluency: { score: 6, comment: 'Mantienes ritmo aceptable; reduce pausas largas con conectores preparados.' },
      organization: { score: safeScore(transcript, [['first'], ['then'], ['finally'], ['overall']]), comment: 'Usa un esquema simple: idea principal + ejemplo + cierre.' },
      vocabulary: { score: safeScore(transcript, [['benefit'], ['significant'], ['efficient'], ['community']]), comment: 'Introduce vocabulario temático y evita repeticiones.' },
      clarity: { score: 6, comment: 'Tu mensaje se entiende; acorta frases para mayor precisión.' },
      pronunciation: { score: 6, comment: 'Inteligibilidad funcional; practica stress y linking en frases frecuentes.' },
      ideaDevelopment: { score: safeScore(transcript, [['for example'], ['because'], ['in my experience'], ['as a result']]), comment: 'Sustenta cada punto con un ejemplo breve.' },
      strengths: ['Buena intención argumentativa.', 'Mantienes foco en la consigna principal.'],
      nextSteps: ['Entrena respuestas de 45-60 segundos con plantilla.', 'Graba 3 intentos por prompt y compara claridad.', 'Practica chunking y entonación con lectura en voz alta.'],
    };

    return res.json({ ok: true, source: 'heuristic', feedback, advisory: 'Feedback orientativo, no oficial.' });
  } catch (error) {
    next(error);
  }
});

app.get('/api/data-model', (_req, res) => {
  res.json(readJson('data-model.json'));
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ ok: false, message: 'Internal server error', detail: err.message });
});

app.listen(PORT, () => {
  console.log(`CELPIP Prep Platform running on http://127.0.0.1:${PORT}`);
});
