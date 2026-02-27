const transcriptEl = document.getElementById('transcript');
const suggestionsEl = document.getElementById('suggestions');
const statusEl = document.getElementById('status');
const toneEl = document.getElementById('toneSelect');

const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');
const clearBtn = document.getElementById('clearBtn');

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition;
let shouldAutoRestart = true;
let debounceTimer;

function generateSuggestions(text, tone) {
  const cleaned = text.trim();
  if (!cleaned) return ['Listening... ask a coding question and suggestions will appear here.'];

  const base = [
    'Good question — I would design this by starting from requirements, constraints, and scale assumptions.',
    'At a high level, I would split this into components and define clear interfaces before coding.',
    'Trade-off wise, I would optimize for maintainability first, then benchmark for bottlenecks.'
  ];

  if (/system design|architecture|scal(e|ing)|distributed/i.test(cleaned)) {
    return [
      'I would start with traffic estimates, data model, and APIs, then design for failure and observability.',
      'A clean approach is to separate stateless services from stateful storage and add caching for read-heavy paths.',
      'Main trade-offs are consistency vs availability and cost vs latency; choose based on product needs.'
    ];
  }

  if (/algorithm|time complexity|big\s*o|leetcode/i.test(cleaned)) {
    return [
      'Let me first restate the problem and constraints, then pick the simplest correct approach.',
      'I would compare brute force, optimized data-structure approach, and edge cases before coding.',
      'For complexity, I target linear or n log n if possible, and explain memory trade-offs clearly.'
    ];
  }

  if (tone === 'concise') {
    return base.map((s) => `${s.split(' ').slice(0, 12).join(' ')}.`);
  }

  if (tone === 'deep') {
    return base.map((s) => `${s} I can also discuss deployment, monitoring, and rollback strategy.`);
  }

  return base;
}

function renderSuggestions(suggestions) {
  suggestionsEl.innerHTML = '';
  suggestions.forEach((text) => {
    const wrapper = document.createElement('div');
    wrapper.className = 'reply';

    const p = document.createElement('div');
    p.textContent = text;

    const copyBtn = document.createElement('button');
    copyBtn.textContent = 'Copy reply';
    copyBtn.onclick = async () => {
      await navigator.clipboard.writeText(text);
      statusEl.textContent = 'Copied suggestion to clipboard';
    };

    wrapper.appendChild(p);
    wrapper.appendChild(copyBtn);
    suggestionsEl.appendChild(wrapper);
  });
}

function refreshSuggestions() {
  renderSuggestions(generateSuggestions(transcriptEl.value, toneEl.value));
}

function refreshSuggestionsDebounced() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(refreshSuggestions, 350);
}

function startListening() {
  if (!recognition) {
    statusEl.textContent = 'Speech API unavailable. Paste transcript manually.';
    return;
  }

  try {
    recognition.start();
    shouldAutoRestart = true;
  } catch (error) {
    statusEl.textContent = `Unable to start mic: ${error.message}`;
  }
}

function stopListening() {
  shouldAutoRestart = false;
  if (recognition) recognition.stop();
  statusEl.textContent = 'Stopped';
}

if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.lang = 'en-US';
  recognition.interimResults = true;
  recognition.continuous = true;

  recognition.onresult = (event) => {
    let allText = '';
    for (let i = 0; i < event.results.length; i += 1) {
      allText += `${event.results[i][0].transcript} `;
    }
    transcriptEl.value = allText.trim();
    statusEl.textContent = 'Listening and generating replies...';
    refreshSuggestionsDebounced();
  };

  recognition.onstart = () => {
    statusEl.textContent = 'Listening and generating replies...';
  };

  recognition.onend = () => {
    if (shouldAutoRestart) {
      setTimeout(() => {
        try {
          recognition.start();
        } catch {
          // no-op: avoids rapid repeated start errors
        }
      }, 250);
    }
  };

  recognition.onerror = (e) => {
    statusEl.textContent = `Speech recognition error: ${e.error}`;
  };
} else {
  statusEl.textContent = 'Speech recognition API not available. Paste transcript manually.';
}

startBtn.onclick = startListening;
stopBtn.onclick = stopListening;
clearBtn.onclick = () => {
  transcriptEl.value = '';
  refreshSuggestions();
  statusEl.textContent = 'Transcript cleared';
};
toneEl.onchange = refreshSuggestions;
transcriptEl.oninput = refreshSuggestionsDebounced;

refreshSuggestions();
setTimeout(startListening, 400);
