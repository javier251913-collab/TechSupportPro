/* ===== TechSupport Pro – app.js ===== */

// ─── Google Sheets Integration ──────────────────────────────────────────────
// Pega aquí la URL que obtienes al publicar Code.gs como Aplicación Web:
const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzY7hm7_0dNRKPIfKm3dYAfRbolug1TNCtR8v5zh5ZSX5wZd2CZB9vnW7oqsPIi4FEO/exechttps://script.google.com/macros/s/AKfycbzY7hm7_0dNRKPIfKm3dYAfRbolug1TNCtR8v5zh5ZSX5wZd2CZB9vnW7oqsPIi4FEO/exec';

async function saveTurnToSheet(turn, nota) {
  if (!GOOGLE_SCRIPT_URL || GOOGLE_SCRIPT_URL.startsWith('PEGA')) return; // no configurado aún
  try {
    await fetch(GOOGLE_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' }, // Apps Script requiere text/plain para CORS
      body: JSON.stringify({
        turno: turn.id,
        nombre: turn.name,
        telefono: turn.phone || '',
        servicio: SERVICE_LABELS[turn.service] || turn.service,
        descripcion: nota || '',
      }),
    });
  } catch (err) {
    console.warn('No se pudo guardar en Google Sheets:', err);
  }
}

// ─── Navbar scroll effect ───────────────────────────────────────────────────
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 60);
});

// ─── Hamburger menu ─────────────────────────────────────────────────────────
const hamburger = document.getElementById('hamburger');
hamburger.addEventListener('click', () => {
  const links = document.querySelector('.nav-links');
  links.style.display = links.style.display === 'flex' ? 'none' : 'flex';
  links.style.flexDirection = 'column';
  links.style.position = 'absolute';
  links.style.top = '60px';
  links.style.right = '24px';
  links.style.background = '#151e30';
  links.style.border = '1px solid rgba(99,179,237,0.12)';
  links.style.borderRadius = '12px';
  links.style.padding = '12px';
  links.style.gap = '4px';
  links.style.zIndex = '1000';
});

// ─── Toast helper ────────────────────────────────────────────────────────────
function showToast(msg, type = 'default') {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = `toast ${type} show`;
  setTimeout(() => { toast.className = 'toast'; }, 3500);
}

// ─── Turn / Queue System ─────────────────────────────────────────────────────

const SERVICE_LABELS = {
  reparacion: '🔧 Reparación de Equipo',
  remoto: '🌐 Soporte Remoto',
  virus: '🔒 Limpieza de Virus',
  red: '📡 Configuración de Red',
  otro: '📌 Otro',
};

const WAIT_MINS_PER = 12; // estimated minutes per turn

let queue = [];           // array of { id, name, phone, service, time }
let currentTurn = null;   // currently being served
let turnCounter = 0;
let letterSuffix = 'A';

function generateTurnId() {
  turnCounter++;
  if (turnCounter > 99) { turnCounter = 1; letterSuffix = nextLetter(letterSuffix); }
  return `${letterSuffix}-${String(turnCounter).padStart(2, '0')}`;
}

function nextLetter(l) {
  return l === 'Z' ? 'A' : String.fromCharCode(l.charCodeAt(0) + 1);
}

function renderQueue() {
  const list = document.getElementById('queue-list');
  const countEl = document.getElementById('queue-count');
  countEl.textContent = `${queue.length} turno${queue.length !== 1 ? 's' : ''}`;

  if (queue.length === 0) {
    list.innerHTML = `
      <div class="empty-queue">
        <span>🟢</span>
        <p>No hay turnos en cola.<br/>¡Serás el primero!</p>
      </div>`;
    return;
  }

  list.innerHTML = queue.map((t, i) => `
    <div class="queue-item">
      <div>
        <span class="qi-num">${t.id}</span>
        <span class="qi-info">
          <span class="qi-name">${escapeHTML(t.name)}</span>
          <span class="qi-service">${SERVICE_LABELS[t.service] || t.service}</span>
        </span>
      </div>
      <span class="qi-pos">Pos. ${i + 1}</span>
    </div>`).join('');
}

function renderCurrentTurn() {
  const numEl = document.getElementById('current-turn-display');
  const svcEl = document.getElementById('current-service-display');
  if (currentTurn) {
    numEl.textContent = currentTurn.id;
    svcEl.textContent = `${SERVICE_LABELS[currentTurn.service] || currentTurn.service} · ${currentTurn.name}`;
  } else {
    numEl.textContent = '—';
    svcEl.textContent = 'En espera de primer turno';
  }
}

function escapeHTML(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Submit turn form
document.getElementById('turn-form').addEventListener('submit', (e) => {
  e.preventDefault();

  const name = document.getElementById('client-name').value.trim();
  const phone = document.getElementById('client-phone').value.trim();
  const service = document.getElementById('service-type').value;

  if (!name || !service) {
    showToast('⚠️ Por favor completa los campos requeridos.', 'error');
    return;
  }

  const nota = document.getElementById('client-note').value.trim();
  const id = generateTurnId();
  const time = new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
  const turn = { id, name, phone, service, time };
  queue.push(turn);

  // If no current turn, serve immediately
  if (!currentTurn) {
    currentTurn = queue.shift();
    renderCurrentTurn();
  }

  renderQueue();

  // Populate ticket
  const isCurrent = currentTurn === turn;
  const waitMins = isCurrent ? 0 : (queue.indexOf(turn) + 1) * WAIT_MINS_PER;

  document.getElementById('ticket-number').textContent = id;
  document.getElementById('td-name').textContent = name;
  document.getElementById('td-service').textContent = SERVICE_LABELS[service] || service;
  document.getElementById('td-wait').textContent = isCurrent ? '¡Pasa ahora! 🎉' : `~${waitMins} min`;
  document.getElementById('td-time').textContent = time;

  // Show ticket, hide form
  document.getElementById('turn-form-card').style.display = 'none';
  document.getElementById('ticket-card').style.display = 'block';

  showToast(`✅ Turno ${id} asignado. ¡Bienvenid@!`, 'success');

  // ── Guardar en Google Sheets ─────────────────────────────────────────────
  saveTurnToSheet(turn, nota);

  e.target.reset();
});

// New turn button
document.getElementById('btn-new-turn').addEventListener('click', () => {
  document.getElementById('ticket-card').style.display = 'none';
  document.getElementById('turn-form-card').style.display = 'block';
});

// Next turn (admin)
document.getElementById('btn-next-turn').addEventListener('click', () => {
  if (queue.length === 0) {
    currentTurn = null;
    renderCurrentTurn();
    showToast('ℹ️ No hay más turnos en cola.', 'default');
  } else {
    currentTurn = queue.shift();
    renderCurrentTurn();
    renderQueue();
    showToast(`🔔 Llamando turno ${currentTurn.id} — ${currentTurn.name}`, 'success');
  }
});

// Reset (admin)
document.getElementById('btn-reset').addEventListener('click', () => {
  if (!confirm('¿Seguro que quieres reiniciar el sistema de turnos?')) return;
  queue = [];
  currentTurn = null;
  turnCounter = 0;
  letterSuffix = 'A';
  renderCurrentTurn();
  renderQueue();
  // Show form if ticket visible
  document.getElementById('ticket-card').style.display = 'none';
  document.getElementById('turn-form-card').style.display = 'block';
  showToast('🔄 Sistema de turnos reiniciado.', 'default');
});

// ─── Tab Switching System ────────────────────────────────────────────────────
const TABS = ['inicio', 'herramientas', 'ubicacion', 'turnos'];

function switchTab(tabId) {
  TABS.forEach(t => {
    document.getElementById('tab-' + t).classList.remove('active-tab');
  });
  const target = document.getElementById('tab-' + tabId);
  if (target) target.classList.add('active-tab');

  document.querySelectorAll('.nav-tab').forEach(link => {
    link.classList.toggle('active', link.dataset.tab === tabId);
  });

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Wire all .nav-tab elements (delegated)
document.addEventListener('click', (e) => {
  const el = e.target.closest('.nav-tab');
  if (!el) return;
  e.preventDefault();
  switchTab(el.dataset.tab);
});

// "Sacar Turno" button in navbar
document.getElementById('btn-nav-turno').addEventListener('click', (e) => {
  e.preventDefault();
  switchTab('turnos');
});


// ─── Intersection observer for fade-in cards ────────────────────────────────
const observerOptions = { threshold: 0.1, rootMargin: '0px 0px -40px 0px' };
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.style.opacity = '1';
      entry.target.style.transform = 'translateY(0)';
      observer.unobserve(entry.target);
    }
  });
}, observerOptions);

document.querySelectorAll('.service-card, .tool-card, .info-card').forEach(card => {
  card.style.opacity = '0';
  card.style.transform = 'translateY(30px)';
  card.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
  observer.observe(card);
});

// ─── Initial render ─────────────────────────────────────────────────────────
renderQueue();
renderCurrentTurn();

console.log('%c TechSupport Pro 🔧', 'color:#3b82f6;font-size:18px;font-weight:bold;');
console.log('%c Sistema de turnos listo.', 'color:#06b6d4;font-size:13px;');
