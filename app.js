/**
 * ==========================================================================
 *  SUMANPEK APP · Frontend  (v4.1.0 — Fase 4)
 *  © 2026 Anabel Martínez RRHH — Todos los derechos de creación reservados.
 *  Solución personalizada para Sumanpek, C.A.
 * ==========================================================================
 */
'use strict';

/* ======================= 1. CONFIGURACIÓN (EDITAR) ======================= */
const CONFIG = {
  // URL de la Aplicación web de Apps Script (termina en /exec)
  API_URL: 'https://script.google.com/macros/s/AKfycbwFH9lbNFbZ1c1sh5ZKhybVct3upDndjOZJLuIQmaMDSAk0MZuy1z58VVJJlTMnt7hD6A/exec',
  // ID de cliente OAuth de Google Cloud (termina en .apps.googleusercontent.com)
  GOOGLE_CLIENT_ID: '110601279842-om0i0kqev5ut2q8quu71v8j82cf1b3hs.apps.googleusercontent.com'
};

const VERSION = '4.4.1';
/** Fecha y hora en que se terminó de desarrollar esta versión (se muestra en el aviso de actualización). */
const VERSION_FECHA = '2026-12-15T14:44:00-04:00';
const APP_NOMBRE = 'Sumanpek App';
const APP_AUTOR = 'Anabel Martínez RRHH';
const APP_URL = 'https://sumanpek.github.io/';

/* ============================== 2. ESTADO ============================== */
const S = {
  solicitudes: [],
  accesos: [],
  audio: null,
  token: null,
  sesion: null,
  empleados: [],
  permisos: [],
  evaluaciones: [],
  periodos: {},       // caché de datos por filtro (dash, asis)
  charts: {},
  tablas: {},
  orden: {},
  seccion: 'dashboard',
  exp: null,          // expediente abierto
  expTab: 'datos',
  modalVolver: null,
  reloj: null,
  cargas: 0
};

// Interfaz: principal #C10866 · secundario #031263 · apoyo #EECF15 (botones, menús y textos; no se toca).
// Gráficos: paleta "Tintas de sublimación" — colores saturados inspirados en las tintas CMYK
// con que se sublima, más los tres colores de la marca. Mismo carácter fuerte que el logo.
const PALETA = {
  magenta: '#C10866', cian: '#00A0E3', amarillo: '#EECF15', azul: '#031263', naranja: '#F26B1D',
  turquesa: '#00A68C', purpura: '#6A1B9A', rey: '#2F6FDE', lima: '#7CB518', vino: '#8E1A5A',
  ambar: '#F5A800', rosa: '#FF4F9A', rojo: '#E4002B', grafito: '#3A3F58', cobre: '#A0522D', acero: '#7A8CA5'
};
const COLORES = {
  marca: '#C10866', navy: '#031263', oro: '#EECF15',
  aTiempo: PALETA.turquesa, tarde: PALETA.amarillo, ausente: PALETA.magenta, justificado: PALETA.acero,
  extra: PALETA.cian, retraso: PALETA.magenta,
  serie: [PALETA.magenta, PALETA.cian, PALETA.amarillo, PALETA.azul, PALETA.naranja, PALETA.turquesa, PALETA.purpura, PALETA.rey,
    PALETA.lima, PALETA.vino, PALETA.ambar, PALETA.rosa, PALETA.rojo, PALETA.grafito, PALETA.cobre, PALETA.acero]
};
const colorSerie = i => COLORES.serie[i % COLORES.serie.length];
const conAlfa = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };

const SECCIONES = [
  { id: 'dashboard', titulo: 'Dashboard', icono: 'layout-dashboard' },
  { id: 'empleados', titulo: 'Empleados', icono: 'users' },
  { id: 'asistencia', titulo: 'Asistencia', icono: 'clock' },
  { id: 'permisos', titulo: 'Permisos y vacaciones', icono: 'calendar-days' },
  { id: 'evaluaciones', titulo: 'Desempeño', icono: 'award' },
  { id: 'tareas', titulo: 'Tareas', icono: 'square-kanban' },
  { id: 'agenda', titulo: 'Agenda', icono: 'calendar-range' },
  { id: 'pedidos', titulo: 'Pedidos', icono: 'package' },
  { id: 'curriculums', titulo: 'Currículums', icono: 'file-user' },
  { id: 'constancias', titulo: 'Constancias', icono: 'file-badge' },
  { id: 'horas-extra', titulo: 'Horas extra', icono: 'timer' },
  { id: 'materiales', titulo: 'Material faltante', icono: 'wrench' },
  { id: 'clima', titulo: 'Clima laboral', icono: 'smile' },
  { id: 'indicadores', titulo: 'Indicadores históricos', icono: 'chart-line' },
  { id: 'registro', titulo: 'Registro de actividad', icono: 'scroll-text' },
  { id: 'ajustes', titulo: 'Ajustes', icono: 'settings' },
  { id: 'ayuda', titulo: 'Ayuda', icono: 'life-buoy' },
  { id: 'mi-marcaje', titulo: 'Mi marcaje', icono: 'fingerprint' }
];

const TIPOS_DOCUMENTO = ['Currículum', 'Cédula de identidad', 'RIF', 'Test psicotécnico', 'Contrato de trabajo',
  'Amonestación', 'Constancia de trabajo', 'Certificado médico / Reposo', 'Título o certificación',
  'Referencias', 'Evaluación firmada', 'Carta de renuncia / despido', 'Soporte de marcaje', 'Otro'];

const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const DIAS_SEMANA = ['', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados', 'domingos'];
const TIPO_OTRO = 'Otro (justifique)';
const OPC_SEXO = [{ v: 'F', t: 'Femenino' }, { v: 'M', t: 'Masculino' }];

/** Campo de cédula con selector V / E. Devuelve HTML; los valores llegan como TipoDocumento + Cedula (solo números). */
function campoCedulaHTML(valor = '', { requerido = true } = {}) {
  const txt = String(valor || '').toUpperCase();
  const tipo = /^\s*E/.test(txt) ? 'E' : 'V';
  const numero = txt.replace(/\D/g, '');
  return `<div><label class="etiqueta">Cédula ${requerido ? '*' : ''}</label>
    <div class="flex gap-2">
      <select name="TipoDocumento" class="campo !w-20 shrink-0" title="V = venezolano · E = extranjero">
        <option value="V" ${tipo === 'V' ? 'selected' : ''}>V-</option><option value="E" ${tipo === 'E' ? 'selected' : ''}>E-</option>
      </select>
      <input name="Cedula" class="campo min-w-0" inputmode="numeric" pattern="\\d{6,8}" minlength="6" maxlength="8" ${requerido ? 'required' : ''}
        value="${esc(numero)}" placeholder="12345678" title="Solo números, sin puntos (6 a 8 dígitos)" oninput="this.value=this.value.replace(/\\D/g,'')">
    </div></div>`;
}
const vacioOpc = t => ({ v: '', t });
const OPC = {
  sangre: [vacioOpc('—'), 'O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'No sabe'],
  civil: [vacioOpc('—'), 'Soltero(a)', 'Casado(a)', 'Unión estable de hecho', 'Divorciado(a)', 'Viudo(a)'],
  instruccion: [vacioOpc('—'), 'Primaria', 'Bachiller', 'Técnico medio', 'TSU', 'Universitario', 'Postgrado'],
  camisa: [vacioOpc('—'), 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL']
};

/** Criterios de desempeño (el servidor envía la lista oficial en la sesión; esta es la copia de respaldo). */
let CRITERIOS = [
  { k: 'Metas', t: 'Cumplimiento de metas', g: 'Resultados' },
  { k: 'Productividad', t: 'Productividad', g: 'Resultados' },
  { k: 'Calidad', t: 'Calidad del trabajo', g: 'Resultados' },
  { k: 'Puntualidad', t: 'Puntualidad y asistencia', g: 'Disciplina' },
  { k: 'Responsabilidad', t: 'Responsabilidad y compromiso', g: 'Disciplina' },
  { k: 'Normas', t: 'Normas y seguridad laboral', g: 'Disciplina' },
  { k: 'TrabajoEquipo', t: 'Trabajo en equipo', g: 'Relaciones' },
  { k: 'Comunicacion', t: 'Comunicación', g: 'Relaciones' },
  { k: 'AtencionCliente', t: 'Atención al cliente', g: 'Relaciones' },
  { k: 'Iniciativa', t: 'Iniciativa y proactividad', g: 'Actitud' },
  { k: 'Adaptabilidad', t: 'Aprendizaje y adaptación', g: 'Actitud' },
  { k: 'Orden', t: 'Orden y limpieza del área', g: 'Cuidado' },
  { k: 'CuidadoEquipos', t: 'Cuidado de equipos y materiales', g: 'Cuidado' }
];
const GRUPOS_EVAL = () => [...new Set(CRITERIOS.map(c => c.g))];
/** Promedio de un grupo de criterios en una evaluación (ignora los "No aplica"). */
const promGrupo = (v, g) => { const xs = CRITERIOS.filter(c => c.g === g && String(v[c.k] ?? '') !== '').map(c => num(v[c.k])); return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null; };
/** Elige la palabra según el sexo: gen('F', 'empleada', 'empleado'). */
const gen = (sexo, fem, masc) => sexo === 'F' ? fem : masc;

/* ============================ 3. UTILIDADES ============================ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => { const n = Number(String(v ?? '').replace(',', '.').trim()); return isFinite(n) ? n : 0; };
const pad = n => String(n).padStart(2, '0');
const fechaStr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hoyStr = () => fechaStr(new Date());
/** Lee la fecha y hora de Caracas, incluso desde un teléfono en otra zona horaria. */
function momentoCaracas() {
  const formato = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Caracas', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
  const servidor = new Date(S.sesion?.hoy + 'T' + S.sesion?.horaServidor + '-04:00').getTime();
  const ahora = Number.isFinite(servidor) && S.sesionT ? new Date(servidor + Math.max(0, Date.now() - S.sesionT)) : new Date();
  const p = Object.fromEntries(formato.formatToParts(ahora).map(x => [x.type, x.value]));
  return { fecha: p.year + '-' + p.month + '-' + p.day, minutos: Number(p.hour) * 60 + Number(p.minute), segundos: Number(p.second) };
}
const aFecha = s => new Date(String(s).slice(0, 10) + 'T12:00:00');
const sumarDias = (s, n) => { const d = aFecha(s); d.setDate(d.getDate() + n); return fechaStr(d); };
const diaSemana = s => { const d = aFecha(s).getDay(); return d === 0 ? 7 : d; };
const rangoFechas = (a, b) => { const out = []; let d = a, g = 0; while (d <= b && g++ < 800) { out.push(d); d = sumarDias(d, 1); } return out; };
const fmtFecha = s => s ? aFecha(s).toLocaleDateString('es-VE', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
const fmtFechaCorta = s => s ? aFecha(s).toLocaleDateString('es-VE', { weekday: 'short', day: '2-digit', month: 'short' }) : '—';
const fmtHora = s => s ? String(s).slice(0, 5) : '—';
/** Muestra la fecha junto a la hora cuando la salida pertenece al día siguiente. */
function fmtSalida(a) {
  return a?.Salida && a.FechaSalida && a.FechaSalida !== a.Fecha
    ? `${fmtHora(a.Salida)} · ${fmtFecha(a.FechaSalida)}` : fmtHora(a?.Salida);
}

const fmtMin = m => { m = Math.round(num(m)); if (!m) return '0 min'; const h = Math.floor(m / 60), r = m % 60; return h ? `${h} h ${pad(r)} min` : `${r} min`; };
const fmtHoras = m => (num(m) / 60).toLocaleString('es-VE', { maximumFractionDigits: 1 }) + ' h';
const fmtPct = v => (v === null || v === undefined || !isFinite(v)) ? '—' : Math.round(v) + '%';
const fmtNum = v => num(v).toLocaleString('es-VE', { maximumFractionDigits: 1 });
const fmtDinero = v => num(v).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ' + (S.sesion?.moneda || '');
const fmtTamano = b => { b = num(b); return b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; };
const minutos = h => { if (!h) return 0; const [a, b, c] = String(h).split(':').map(Number); return (a || 0) * 60 + (b || 0) + (c || 0) / 60; };
const nombreCompleto = e => e ? `${e.Nombres || ''} ${e.Apellidos || ''}`.trim() : '—';
const edad = (nac, ref = hoyStr()) => {
  if (!/^\d{4}-\d{2}-\d{2}/.test(String(nac || ''))) return null;
  let a = Number(ref.slice(0, 4)) - Number(nac.slice(0, 4));
  if (ref.slice(5, 10) < nac.slice(5, 10)) a--;
  return a;
};
/** Teléfono → "0412-1234567" ('' si vacío, null si inválido). Igual que en el servidor. */
function formatearTelefono(t) {
  let d = String(t || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.length === 12 && d.startsWith('58')) d = '0' + d.slice(2);
  else if (d.length === 13 && d.startsWith('580')) d = d.slice(2);
  else if (d.length === 10 && d[0] !== '0') d = '0' + d;
  return /^0\d{10}$/.test(d) ? d.slice(0, 4) + '-' + d.slice(4) : null;
}
const ATRIB_NOMBRE = `pattern="[\\p{L}][\\p{L}' \\-]*" title="Solo letras (sin números ni símbolos)"`;
const fotoValida = f => /^[A-Za-z0-9+/=]{100,}$/.test(String(f || ''));
/** Foto de perfil o, si no hay, las iniciales. */
function avatarHTML(foto, nombre, clases = 'h-9 w-9 text-xs') {
  return fotoValida(foto)
    ? `<img src="data:image/jpeg;base64,${foto}" alt="" class="${clases} rounded-full object-cover shrink-0">`
    : `<div class="${clases} rounded-full bg-marca-100 text-marca-800 flex items-center justify-center font-bold shrink-0">${esc(iniciales(nombre))}</div>`;
}
const iniciales = t => String(t || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0].toUpperCase()).join('') || '?';
const normalizar = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esMovil = () => window.matchMedia('(max-width: 1023px)').matches;
/** Cuántas veces cae un día de la semana (1=lun … 7=dom) en el mes de una fecha. */
const diasEnMes = (fecha, dia) => { const d = aFecha(fecha); const ult = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); let n = 0; for (let i = 1; i <= ult; i++) { const x = new Date(d.getFullYear(), d.getMonth(), i).getDay(); if ((x === 0 ? 7 : x) === dia) n++; } return n; };
const coincide = (e, q) => !q || normalizar([nombreCompleto(e), e.Cedula, e.Cargo, e.Email, e.ID, e.Departamento].join(' ')).includes(normalizar(q));
const empPorId = id => S.empleados.find(e => e.ID === id);
const esRRHH = () => S.sesion?.rol === 'RRHH';
const esGestion = () => ['RRHH', 'DIRECCION'].includes(S.sesion?.rol);
const ordenarNombre = (a, b) => nombreCompleto(a).localeCompare(nombreCompleto(b), 'es');
const iconos = () => { if (window.lucide) lucide.createIcons({ attrs: { 'stroke-width': 2 } }); };

function distanciaMetros(lat1, lng1, lat2, lng2) {
  const R = 6371000, rad = x => x * Math.PI / 180;
  const dLat = rad(lat2 - lat1), dLng = rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

function decodificarJWT(t) {
  try {
    const b = t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(b + '='.repeat((4 - b.length % 4) % 4)), c => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch (e) { return null; }
}
const tokenVigente = t => {
  if (String(t || '').startsWith('S1.')) {   // sesión propia de la app (30 días)
    try { const d = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); return Number(d.x) - Date.now() > 120000; } catch (e) { return false; }
  }
  const p = decodificarJWT(t); return !!(p && p.exp * 1000 - Date.now() > 120000);
};
/** La sesión se guarda en el teléfono (sobrevive a cerrar la app). Dura 30 días y se renueva sola con el uso. */
function guardarToken(t) {
  S.token = t;
  try { localStorage.setItem('aa_sesion', t); sessionStorage.removeItem('aa_token'); } catch (e) { /* modo privado */ }
}
function olvidarToken() {
  S.token = null;
  try { localStorage.removeItem('aa_sesion'); sessionStorage.removeItem('aa_token'); } catch (e) { /* nada */ }
}
function leerToken() {
  try { return localStorage.getItem('aa_sesion') || sessionStorage.getItem('aa_token'); } catch (e) { return null; }
}

/* ========================= 4. INTERFAZ BÁSICA ========================= */
/** Igual que en el servidor: "mikkel peña DE la rosa" → "Mikkel Peña de la Rosa". */
function capitalizarNombre(t) {
  const menores = ['de', 'del', 'la', 'las', 'los', 'y', 'e'];
  return String(t || '').replace(/\s+/g, ' ').trimStart().toLowerCase().split(' ').map((p, i) =>
    i > 0 && menores.includes(p) ? p : p.charAt(0).toUpperCase() + p.slice(1)).join(' ');
}
/** Cargos: "diseñador gráfico" → "Diseñador Gráfico", respetando siglas ("analista de RRHH", "P.O.P."). */
const SIGLAS_CARGO = ['RRHH', 'RR.HH.', 'TI', 'IT', 'CEO', 'POP', 'P.O.P.', 'CNC', 'UV', 'DTF', 'SST', 'QA', 'HR', 'CMYK', 'RIF', 'SENIAT', 'IVSS'];
function capitalizarCargo(t) {
  const texto = String(t || '').trim().replace(/\s+/g, ' ');
  if (!texto) return '';
  const todoMayus = texto === texto.toUpperCase();
  const menores = ['de', 'del', 'la', 'las', 'los', 'el', 'y', 'e', 'o', 'u', 'en', 'a', 'al', 'para', 'con', 'por'];
  return texto.split(' ').map((p, i) => {
    if (SIGLAS_CARGO.includes(p.toUpperCase())) return p.toUpperCase();
    if (/^([A-Za-zÁÉÍÓÚÑ]\.){2,}$/.test(p)) return p.toUpperCase();
    if (!todoMayus && /^[A-ZÁÉÍÓÚÑ]{2,5}$/.test(p)) return p;
    const m = p.toLowerCase();
    if (i > 0 && menores.includes(m)) return m;
    return m.replace(/[a-záéíóúñü]/, c => c.toUpperCase());
  }).join(' ');
}

function toast(msg, tipo = 'info', ms = 4500) {
  const estilos = {
    ok: ['bg-emerald-600', 'circle-check'], error: ['bg-rose-600', 'circle-x'],
    aviso: ['bg-amber-500', 'triangle-alert'], info: ['bg-slate-800', 'info']
  }[tipo] || ['bg-slate-800', 'info'];
  const el = document.createElement('div');
  el.className = `pointer-events-auto ${estilos[0]} text-white rounded-xl shadow-lg px-4 py-3 text-sm flex items-start gap-3 transition-all duration-300`;
  el.innerHTML = `<i data-lucide="${estilos[1]}" class="w-5 h-5 shrink-0 mt-0.5"></i><span class="flex-1">${esc(msg)}</span>`;
  $('#toasts').appendChild(el);
  iconos();
  setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateY(-6px)'; setTimeout(() => el.remove(), 300); }, ms);
}

function cargando(activo, texto = 'Cargando…') {
  S.cargas = Math.max(0, S.cargas + (activo ? 1 : -1));
  $('#cargando-texto').textContent = texto;
  $('#cargando').classList.toggle('hidden', S.cargas === 0);
}

function mostrarVista(id) {
  $$('.vista').forEach(v => v.classList.toggle('hidden', v.id !== id));
  window.scrollTo(0, 0);
}

function abrirModal({ titulo, cuerpo, pie = '', ancho = 'sm:max-w-2xl', volver = null }) {
  terminarCamaraDomingo();
  const caja = $('#modal-caja');
  caja.className = `bg-white w-full sm:rounded-2xl rounded-t-2xl shadow-2xl flex flex-col max-h-[94vh] ${ancho}`;
  $('#modal-titulo').textContent = titulo;
  $('#modal-cuerpo').innerHTML = cuerpo;
  $('#modal-pie').innerHTML = pie;
  $('#modal-pie').classList.toggle('hidden', !pie);
  $('#modal-cuerpo').scrollTop = 0;
  S.modalVolver = volver;
  $('#modal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  iconos();
}

function cerrarModal() {
  terminarCamaraDomingo();
  $('#modal').classList.add('hidden');
  document.body.style.overflow = '';
  S.modalVolver = null;
  S.exp = null;
  S.grupoAbierto = null;
}

function cancelarModal() {
  const volver = S.modalVolver;
  if (volver) { S.modalVolver = null; volver(); } else cerrarModal();
}

function dialogo({ titulo = 'Confirmar', mensaje = '', boton = 'Aceptar', cancelar = 'Cancelar', peligro = false, conTexto = false, placeholder = '', valor = '', linea = false, opcional = false } = {}) {
  return new Promise(resolve => {
    const capa = document.createElement('div');
    capa.className = 'confirmacion fixed inset-0 z-[95] flex items-center justify-center p-4 bg-slate-900/50';
    capa.innerHTML = `<div class="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
        <h4 class="font-bold text-lg mb-2">${esc(titulo)}</h4>
        <p class="text-sm text-slate-600 ${conTexto ? 'mb-3' : 'mb-6'}">${esc(mensaje)}</p>
        ${conTexto ? (linea ? `<input class="campo mb-5" maxlength="60" placeholder="${esc(placeholder)}" value="${esc(valor)}">` : `<textarea rows="3" class="campo mb-5" placeholder="${esc(placeholder)}">${esc(valor)}</textarea>`) : ''}
        <div class="flex justify-end gap-2">
          <button class="btn-sec" data-r="0">${esc(cancelar)}</button>
          <button class="${peligro ? 'btn-peligro' : 'btn-primario'}" data-r="1">${esc(boton)}</button>
        </div></div>`;
    capa.addEventListener('click', ev => {
      const b = ev.target.closest('[data-r]');
      if (!b) return;
      ev.stopPropagation();
      const campo = capa.querySelector('textarea, input');
      const texto = conTexto ? campo.value.trim() : '';
      if (b.dataset.r === '1' && conTexto && !texto && !opcional) { campo.focus(); return; }
      capa.remove();
      resolve(b.dataset.r === '1' ? (conTexto ? texto : true) : (conTexto ? null : false));
    });
    document.body.appendChild(capa);
    if (conTexto) setTimeout(() => { const c = capa.querySelector('textarea, input'); c.focus(); if (linea) c.select(); }, 50);
    if (conTexto && linea) capa.querySelector('input').addEventListener('keydown', ev => { if (ev.key === 'Enter') capa.querySelector('[data-r="1"]').click(); });
  });
}
const confirmar = (mensaje, { titulo = 'Confirmar', boton = 'Eliminar', peligro = true } = {}) => dialogo({ titulo, mensaje, boton, peligro });

function opciones(lista, seleccionado = '', vacio = null) {
  return (vacio !== null ? `<option value="">${esc(vacio)}</option>` : '') +
    lista.map(o => {
      const v = typeof o === 'object' ? o.v : o, t = typeof o === 'object' ? o.t : o;
      return `<option value="${esc(v)}" ${String(v) === String(seleccionado) ? 'selected' : ''}>${esc(t)}</option>`;
    }).join('');
}

function insigniaEstado(estado) {
  const c = {
    Activo: 'bg-emerald-100 text-emerald-700', Inactivo: 'bg-slate-200 text-slate-600', Reposo: 'bg-rose-100 text-rose-700',
    Permiso: 'bg-amber-100 text-amber-700', Vacaciones: 'bg-sky-100 text-sky-700',
    Aprobado: 'bg-emerald-100 text-emerald-700', Pendiente: 'bg-amber-100 text-amber-700', Rechazado: 'bg-rose-100 text-rose-700',
    Aprobada: 'bg-emerald-100 text-emerald-700', Rechazada: 'bg-rose-100 text-rose-700'
  }[estado] || 'bg-slate-100 text-slate-600';
  return `<span class="insignia ${c}">${esc(estado || '—')}</span>`;
}

function colorPuntaje(v) {
  if (v === null || v === undefined || !isFinite(v)) return 'text-slate-400';
  return v >= 85 ? 'text-emerald-600' : v >= 70 ? 'text-navy-600' : v >= 55 ? 'text-amber-600' : 'text-rose-600';
}

function datosFormulario(form) {
  const o = {};
  new FormData(form).forEach((v, k) => { o[k] = typeof v === 'string' ? v.trim() : v; });
  return o;
}

function descargarBlob(blob, nombre) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

/* ========================= 5. COMUNICACIÓN API ========================= */
function barra(delta) {
  S.barra = Math.max(0, (S.barra || 0) + delta);
  $('#barra').classList.toggle('hidden', !S.barra);
}

/** Acciones de solo lectura: se permiten aunque las versiones no coincidan. */
const LECTURAS = new Set(['sesion', 'pendientes', 'miHistorial', 'misSolicitudes', 'listarEmpleados', 'expediente', 'datosPeriodo',
  'descargarDocumento', 'descargarSoporte', 'estadoAcceso', 'misPermisos', 'ajustes',
  'planificacion', 'miAgenda', 'curriculums', 'descargarCurriculum', 'ayuda', 'descargarManual', 'auditoria', 'misNotificaciones', 'pushConfig',
  'alertasMaterial', 'misConsultasExtra', 'consultasExtra', 'pedidos', 'encuestas', 'resultadosEncuesta', 'misEncuestas', 'misConstancias', 'constancias', 'descargarConstancia', 'descargarCedulaCV',
  'reporteMaterial', 'encuestasClientes', 'calcularResponsabilidad', 'produccionMes', 'desempenoMes',
  'graficoEntradas', 'horasExtraPeriodo', 'descargarPruebaDomingo']);

async function api(action, payload = {}, { silencioso = false, texto = 'Cargando…' } = {}) {
  if (S.versionDesigual && !LECTURAS.has(action)) {
    throw new Error('Cambios en pausa: la página y el servidor tienen versiones distintas. Recarga la página en unos minutos.');
  }
  if (!silencioso) cargando(true, texto);
  try {
    let r;
    try {
      r = await fetch(CONFIG.API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action, token: S.token, payload }),
        redirect: 'follow'
      });
    } catch (e) {
      throw new Error('No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.');
    }
    if (!r.ok) throw new Error(`Error del servidor (${r.status}). Inténtalo de nuevo.`);
    let j;
    try { j = await r.json(); } catch (e) {
      throw new Error('Respuesta inválida del servidor. Verifica la URL de la API y que la implementación tenga acceso "Cualquier persona".');
    }
    if (!j.ok) {
      if (j.error === 'SESION_EXPIRADA') { reautenticar(); throw new Error('Tu sesión venció y no se guardó la operación. Inicia sesión e inténtalo de nuevo.'); }
      if (j.error === 'NO_REGISTRADO') {
        if (S.sesion) {
          cerrarSesion('Tu acceso fue desactivado. Contacta a Recursos Humanos.');
          throw new Error('Correo no registrado.');
        }
        const err = new Error('NO_REGISTRADO'); err.codigo = 'NO_REGISTRADO'; throw err;
      }
      throw new Error(j.error || 'Error desconocido.');
    }
    return j.data;
  } finally {
    if (!silencioso) cargando(false);
  }
}

/* ======================= 6. INICIO DE SESIÓN GOOGLE ======================= */
function configValida() {
  return /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/.test(CONFIG.API_URL) &&
    /\.apps\.googleusercontent\.com$/.test(CONFIG.GOOGLE_CLIENT_ID) && !CONFIG.GOOGLE_CLIENT_ID.startsWith('PEGA_AQUI');
}

let googleListo = false;
function iniciarGoogle(intentos = 0) {
  if (!window.google?.accounts?.id) {
    if (intentos > 100) { mensajeLogin('No se pudo cargar el inicio de sesión de Google. Revisa tu conexión y recarga la página.'); return; }
    return setTimeout(() => iniciarGoogle(intentos + 1), 150);
  }
  google.accounts.id.initialize({
    client_id: CONFIG.GOOGLE_CLIENT_ID,
    callback: r => alRecibirCredencial(r.credential),
    auto_select: true,
    cancel_on_tap_outside: false,
    itp_support: true,
    use_fedcm_for_prompt: true
  });
  google.accounts.id.renderButton($('#btn-google'), {
    theme: 'filled_blue', size: 'large', shape: 'pill', text: 'signin_with', locale: 'es', width: 280
  });
  googleListo = true;
  if (!$('#v-login').classList.contains('hidden')) google.accounts.id.prompt();
}

function mensajeLogin(msg) {
  const el = $('#login-msg');
  el.textContent = msg || '';
  el.classList.toggle('hidden', !msg);
}

function mostrarLogin(msg = '') {
  $('#login-google').classList.remove('hidden');
  $('#login-acceso').classList.add('hidden');
  $('#login-caja').classList.replace('max-w-md', 'max-w-sm');
  detenerReloj();
  mostrarVista('v-login');
  mensajeLogin(msg);
  if (googleListo && !msg) google.accounts.id.prompt();
}

async function alRecibirCredencial(token) {
  guardarToken(token);
  await cargarSesion();
}

/* ---------- Rutas: #/asistencia (marcaje) y #/gestion/<sección> ---------- */
function rutaHash() {
  const [a = '', b = ''] = location.hash.replace(/^#\/?/, '').split('/');
  return { a, b };
}
function fijarHash(h) { if (location.hash !== h) history.replaceState(null, '', h); }
function entrarSegunRuta() {
  const r = rutaHash();
  if (TABS_EMP.includes(r.a)) return mostrarMarcaje(r.a);
  if (!esGestion()) return mostrarMarcaje();
  if (r.a === 'gestion') { if (r.b) S.seccion = r.b; return mostrarAdmin(); }
  return esMovil() ? mostrarMarcaje() : mostrarAdmin();   // en el celular, directivos entran al marcaje
}

async function cargarSesion() {
  try {
    S.sesion = await api('sesion', {}, { texto: 'Iniciando sesión…' });
    S.sesionT = Date.now();
    if (S.sesion.tokenApp) guardarToken(S.sesion.tokenApp);
    if (verificarVersion()) return;
    entrarSegunRuta();
    prepararVentanasInicio();
    actualizarCampana(S.sesion.notifNoLeidas || 0);
    celebrarAlAbrir();
    sincronizarPush();
    if (esGestion() && !S.store) asegurarStore().catch(() => {});   // precarga del panel en segundo plano
  } catch (e) {
    if (e.codigo === 'NO_REGISTRADO') return mostrarAcceso();
    if (!S.token) return; // ya se mostró el mensaje en cerrarSesion
    olvidarToken();
    mostrarLogin(e.message);
  }
}

/* ---------- Versión: franja permanente + bloqueo de cambios ---------- */
const cmpVersion = (a, b) => {
  const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
  return 0;
};
function verificarVersion() {
  const sv = String(S.sesion?.version || '1.0.0');
  const mm = v => String(v).split('.').slice(0, 2).join('.');
  const franja = $('#franja-version');
  if (mm(sv) === mm(VERSION)) {
    S.versionDesigual = null;
    franja.classList.add('hidden');
    document.body.style.paddingTop = '';
    document.documentElement.style.setProperty('--franja', '0px');
    return false;
  }
  S.versionDesigual = { servidor: sv, pagina: VERSION };
  const paginaVieja = cmpVersion(VERSION, sv) < 0;
  // Si el servidor ya es más nuevo, la app se actualiza sola UNA vez (sin que nadie tenga que hacer nada).
  if (paginaVieja) {
    let intentado = true;
    try { intentado = sessionStorage.getItem('aa_auto_' + sv) === '1'; sessionStorage.setItem('aa_auto_' + sv, '1'); } catch (e) { /* nada */ }
    if (!intentado) { actualizarApp(`Actualizando la app a la versión ${sv}…`); return true; }
  }
  const detalle = esRRHH()
    ? (paginaVieja
      ? `La página está en la v${VERSION} y el servidor en la v${sv}. Sube los archivos nuevos de la página a GitHub y pulsa <b>Recargar</b> en un par de minutos.`
      : `El servidor está en la v${sv} y la página en la v${VERSION}. En Apps Script: <b>Implementar → Gestionar implementaciones → ✏️ → Nueva versión</b>, y luego pulsa <b>Recargar</b>.`)
    : 'El sistema se está actualizando. Intenta de nuevo en unos minutos.';
  franja.innerHTML = `<div class="max-w-6xl mx-auto px-4 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
    <i data-lucide="triangle-alert" class="w-5 h-5 shrink-0"></i>
    <p class="flex-1 min-w-[200px]"><b>Versiones distintas · cambios en pausa.</b> ${detalle}
      <span class="block text-xs opacity-80">Puedes consultar la información, pero marcar, guardar o aprobar está bloqueado hasta que ambas versiones coincidan.</span></p>
    <button data-acc="recargar" class="btn btn-sm bg-navy-900 text-white hover:bg-navy-950"><i data-lucide="refresh-cw" class="w-4 h-4"></i>Recargar</button></div>`;
  franja.classList.remove('hidden');
  iconos();
  requestAnimationFrame(() => {
    document.body.style.paddingTop = franja.offsetHeight + 'px';
    document.documentElement.style.setProperty('--franja', franja.offsetHeight + 'px');
  });
  return false;
}

/** Borra la copia guardada de la app, busca la versión nueva y recarga. */
async function actualizarApp(mensaje = 'Actualizando…') {
  cargando(true, mensaje);
  try { const regs = await navigator.serviceWorker?.getRegistrations?.(); await Promise.all((regs || []).map(r => r.update().catch(() => {}))); } catch (e) { /* nada */ }
  try { const ks = await caches.keys(); await Promise.all(ks.filter(k => (k.startsWith('asistencia-sumanpek') || k.startsWith('sumanpek-app'))).map(k => caches.delete(k))); } catch (e) { /* nada */ }
  location.reload();
}

/** Al volver a abrir la app (por ejemplo, desde la pantalla de inicio), refresca la sesión y la versión. */
async function alVolverALaApp() {
  if (document.visibilityState !== 'visible' || !S.sesion || !S.token) return;
  try { (await navigator.serviceWorker?.getRegistration?.())?.update(); } catch (e) { /* nada */ }
  if (Date.now() - (S.sesionT || 0) < 5 * 60000) return;
  if (!tokenVigente(S.token)) return reautenticar();
  try {
    const s = await api('sesion', {}, { silencioso: true });
    S.sesion = s; S.sesionT = Date.now();
    if (s.tokenApp) guardarToken(s.tokenApp);
    if (verificarVersion()) return;
    actualizarCampana(s.notifNoLeidas || 0);
    celebrarAlAbrir();
    if (!$('#v-marcaje').classList.contains('hidden')) mostrarMarcaje();
    else if (!$('#v-admin').classList.contains('hidden')) { S.pendientesT = Date.now(); aplicarPendientes(); invalidarCache(); refrescarFondo(); }
  } catch (e) { /* se reintenta la próxima vez */ }
}

/** El token de Google dura 1 hora: al volver después de eso, se renueva con el inicio automático. */
function reautenticar() {
  olvidarToken(); S.sesion = null; S.store = null; S.identidadBloquesEmp = null;
  cerrarModal();
  mostrarLogin('Tu sesión venció. Vuelve a iniciar sesión con Google.');
}

function cerrarSesion(msg = '') {
  clearInterval(S.pendTimer); S.pendTimer = null;
  S.token = null; S.sesion = null; S.store = null; S.versionDesigual = null;
  S.identidadBloquesEmp = null;
  $('#franja-version').classList.add('hidden'); document.body.style.paddingTop = '';
  document.documentElement.style.setProperty('--franja', '0px'); S.catalogoListo = false; S.empleados = []; S.permisos = []; S.evaluaciones = [];
  olvidarToken();
  if (window.google?.accounts?.id) google.accounts.id.disableAutoSelect();
  Object.values(S.charts).forEach(c => c.destroy()); S.charts = {};
  cerrarModal();
  document.body.classList.remove('rol-direccion', 'rol-rrhh');
  mostrarLogin(msg);
}

/* ---------- Solicitud de acceso (personas aún no registradas) ---------- */
async function mostrarAcceso() {
  let d;
  try { d = await api('estadoAcceso', {}, { texto: 'Verificando tu correo…' }); }
  catch (e) { return mostrarLogin(e.message); }
  if (d.registrado) return cargarSesion();
  mostrarVista('v-login');
  $('#login-google').classList.add('hidden');
  $('#login-caja').classList.replace('max-w-sm', 'max-w-md');
  const cont = $('#login-acceso');
  cont.classList.remove('hidden');
  const sol = d.solicitud;
  const otraCuenta = '<button data-acc="salir" class="btn-fantasma btn-sm w-full mt-2"><i data-lucide="log-out" class="w-4 h-4"></i>Usar otra cuenta de Google</button>';

  if (sol && sol.Estado === 'Pendiente') {
    cont.innerHTML = `<div class="text-center">
      <div class="mx-auto mb-3 h-14 w-14 rounded-full bg-oro-100 text-oro-700 flex items-center justify-center"><i data-lucide="hourglass" class="w-7 h-7"></i></div>
      <p class="font-bold text-navy-900 text-lg">Solicitud en revisión</p>
      <p class="text-sm text-slate-600 mt-1">Hola ${esc(sol.Nombres)}, Recursos Humanos está verificando tus datos. Cuando te aprueben podrás entrar con <b>${esc(d.email)}</b>.</p>
      <p class="text-xs text-slate-400 mt-2">Enviada el ${esc(String(sol.Creado).slice(0, 16))} · ${esc(sol.Departamento)}</p>
      <button data-acc="revisar-acceso" class="btn-primario w-full mt-5"><i data-lucide="refresh-cw" class="w-4 h-4"></i>Verificar de nuevo</button>${otraCuenta}</div>`;
    return iconos();
  }
  const deptos = opciones(d.departamentos, '', 'Selecciona tu departamento…');
  cont.innerHTML = `
    <p class="font-bold text-navy-900 text-lg text-center">Solicita tu acceso</p>
    <p class="text-sm text-slate-500 text-center mt-1 mb-4">Tu correo aún no está registrado. Completa tus datos y Recursos Humanos los verificará.</p>
    ${sol && sol.Estado === 'Rechazada' ? `<div class="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-3 py-2.5 text-sm text-rose-700"><b>Tu solicitud anterior fue rechazada.</b>${sol.ComentarioRevision ? '<br>Motivo: ' + esc(sol.ComentarioRevision) : ''}</div>` : ''}
    <form id="f-acceso" class="space-y-3">
      <div><label class="etiqueta">Correo (verificado por Google)</label><input class="campo bg-slate-50 text-slate-500" value="${esc(d.email)}" disabled></div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="etiqueta">Nombres *</label><input name="Nombres" class="campo" required maxlength="60" autocomplete="given-name" ${ATRIB_NOMBRE}></div>
        <div><label class="etiqueta">Apellidos *</label><input name="Apellidos" class="campo" required maxlength="60" autocomplete="family-name" ${ATRIB_NOMBRE}></div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        ${campoCedulaHTML('')}
        <div><label class="etiqueta">Fecha de nacimiento *</label><input name="FechaNacimiento" type="date" class="campo" required max="${hoyStr()}"></div>
      </div>
      <div><label class="etiqueta">Sexo *</label><select name="Sexo" class="campo" required>${opciones(OPC_SEXO, '', 'Selecciona…')}</select></div>
      <div><label class="etiqueta">Departamento *</label><select name="Departamento" class="campo" required>${deptos}</select></div>
      <div><label class="etiqueta">Teléfono (opcional)</label><input name="Telefono" type="tel" inputmode="tel" data-tel class="campo" maxlength="20" placeholder="0412-1234567" autocomplete="tel"></div>
      <button type="button" data-acc="enviar-acceso" class="btn-primario min-h-[44px] w-full !mt-5"><i data-lucide="send" class="w-4 h-4"></i>Enviar solicitud</button>
    </form>${otraCuenta}`;
  iconos();
}

async function enviarAcceso() {
  const form = $('#f-acceso');
  if (!form.reportValidity()) return;
  try {
    await api('solicitarAcceso', datosFormulario(form), { texto: 'Enviando solicitud…' });
    toast('¡Solicitud enviada! Recursos Humanos la revisará.', 'ok', 6000);
    mostrarAcceso();
  } catch (e) {
    if (e.codigo !== 'NO_REGISTRADO') toast(e.message, 'error', 7000);
  }
}

/* ======================= 7. MARCAJE DE ASISTENCIA ======================= */
function mostrarMarcaje(tab = S.tabEmp || 'asistencia') {
  const s = S.sesion;
  prepararBloquesEmp();
  S.tabEmp = TABS_EMP.includes(tab) ? tab : 'asistencia';
  fijarHash('#/' + S.tabEmp);
  $('#mc-nombre').textContent = s.nombre;
  $('#mc-cargo').textContent = [s.cargo, s.departamento].filter(Boolean).join(' · ') || s.email;
  pintarAvatarPropio();
  $('#mc-volver').classList.toggle('hidden', !esGestion());
  $('#mc-horario').textContent = s.miHorarioTexto ? `especial · ${s.miHorarioTexto}` : `${s.horario.entrada} – ${s.horario.salida} · sáb. hasta ${s.horario.salidaSabado}`;
  $('#mc-dias-max').textContent = s.diasMaxManual;
  $('#mc-solicitar').classList.toggle('hidden', !s.empleadoId);
  pintarEstadoMarcaje();
  pintarCumple();
  pintarEmpleadoMes();
  pintarDeptoMes();
  iniciarReloj();
  mostrarVista('v-marcaje');
  pintarAvisoNotificaciones();
  if (s.empleadoId) verificarUbicacion(true);
  cambiarTabEmp(S.tabEmp, { primera: true });
  iconos();
}

/* ---------- Cumpleaños: confeti + fanfarria ---------- */
function pintarAvatarPropio() {
  const s = S.sesion;
  if (!s) return;
  const html = fotoValida(s.fotoMini) ? `<img src="data:image/jpeg;base64,${s.fotoMini}" alt="" class="h-full w-full object-cover">` : esc(iniciales(s.nombre));
  ['#mc-avatar', '#ad-avatar'].forEach(id => { $(id).innerHTML = html; });
}

const cuando = d => d === 0 ? '¡Hoy!' : d === 1 ? 'Mañana' : `En ${d} días`;
/** "Ana", "Ana y Luis", "Ana, Luis y Rosa". */
const listaNombres = xs => xs.length <= 1 ? xs.join('') : xs.slice(0, -1).join(', ') + ' y ' + xs[xs.length - 1];
/** ¡Felicítala! / ¡Felicítalo! / ¡Felicítalas! / ¡Felicítalos! (si hay al menos un hombre en el grupo, va en masculino). */
function felicitalos(personas) {
  const todasMujeres = personas.length && personas.every(p => p.sexo === 'F');
  return '¡Felicítal' + (todasMujeres ? 'a' : 'o') + (personas.length > 1 ? 's' : '') + '!';
}

function pintarProximos() {
  const s = S.sesion;
  const lista = (s.proximosCumpleanos || []).filter(c => !(c.id === s.empleadoId && c.dias === 0));
  $('#mc-proximos').classList.toggle('hidden', !lista.length);
  $('#mc-proximos-lista').innerHTML = lista.map(c => `
    <div class="px-5 py-3 flex items-center gap-3">
      ${avatarHTML(c.foto, c.nombre, 'h-10 w-10 text-xs')}
      <div class="flex-1 min-w-0">
        <p class="text-sm font-semibold text-slate-800 truncate">${esc(c.nombre)}${c.id === s.empleadoId ? ' <span class="text-xs text-slate-400">(tú)</span>' : ''}</p>
        <p class="text-xs text-slate-500 truncate">${esc(c.departamento || '')} · cumple <b class="text-marca-700">${c.edad} años</b></p>
      </div>
      <div class="text-right shrink-0">
        <p class="text-xs font-bold ${c.dias === 0 ? 'text-marca-700' : 'text-navy-900'}">${cuando(c.dias)}</p>
        <p class="text-[11px] text-slate-400">${esc(aFecha(c.fecha).toLocaleDateString('es-VE', { day: 'numeric', month: 'short' }))}</p>
      </div>
    </div>`).join('');
}

function pintarCumple() {
  const s = S.sesion, el = $('#mc-cumple');
  const otros = (s.cumpleanerosHoy || []).filter(c => c.id !== s.empleadoId);
  pintarProximos();
  let html = '';
  if (s.cumpleanos) {
    html += `<div class="tarjeta p-5 text-center shadow-lg border-oro-300 bg-gradient-to-br from-oro-50 via-white to-marca-50">
      <p class="text-4xl mb-1">🎂</p>
      <p class="text-xl font-extrabold text-marca-700">¡Feliz cumpleaños, ${esc(String(s.nombre).split(' ')[0])}!</p>
      ${s.edadCumple ? `<p class="text-sm font-semibold text-navy-900 mt-1">Hoy cumples ${s.edadCumple} años 🎉</p>` : ''}
      <p class="text-sm text-slate-600 mt-1">Todo el equipo de Sumanpek te desea un día extraordinario.</p>
      <button id="btn-celebrar" data-acc="celebrar" class="btn btn-sm mt-3 bg-navy-900 text-white hover:bg-navy-950">🎉 ¡Celebrar!</button></div>`;
  }
  if (otros.length) {
    html += `<div class="tarjeta px-4 py-3 flex items-center gap-3 bg-oro-50 border-oro-200">
      <span class="text-2xl">🎈</span><p class="text-sm text-slate-700">Hoy ${otros.length === 1 ? 'cumple' : 'cumplen'} años: <b>${listaNombres(otros.map(o => `${esc(o.nombre)} (${o.edad})`))}</b>. ${felicitalos(otros)}</p></div>`;
  }
  el.innerHTML = html;
  el.className = html ? 'space-y-3' : 'hidden';
}

/**
 * v3.3: si hoy es tu cumpleaños, la celebración arranca sola cada vez que abres la app
 * (y también al volver a ella después de 15 minutos). El botón "¡Celebrar!" la repite cuando quieras.
 */
const DURACION_FIESTA = 17000;   // la canción dura ~15 s: el confeti dura 17 s por si el audio arranca con retraso
function celebrarAlAbrir() {
  const s = S.sesion;
  if (!s || !s.cumpleanos || S.cumpleCelebrado) return;
  S.cumpleCelebrado = true;
  setTimeout(() => {
    celebrar();
    if ($('#v-marcaje').classList.contains('hidden')) toast(`🎂 ¡Feliz cumpleaños, ${String(s.nombre).split(' ')[0]}! Todo el equipo de Sumanpek te desea un gran día.`, 'ok', 8000);
  }, 600);
}

/** Confeti + "Happy Birthday" (MP3, archivo original). */
function celebrar() {
  lanzarConfeti(DURACION_FIESTA);
  try {
    S.musica = S.musica || new Audio('cumpleanos.mp3');
    S.musica.pause(); S.musica.currentTime = 0; S.musica.volume = 0.9;
    S.musica.play().then(() => quitarAvisoSonido()).catch(err => {
      if (err && err.name === 'NotAllowedError') esperarToqueParaSonar();
      else fanfarria();   // si el archivo no carga, suena la fanfarria sintetizada
    });
  } catch (e) { fanfarria(); }
}

/**
 * Los navegadores no dejan sonar música hasta que la persona toca la pantalla.
 * La animación ya arrancó; al primer toque (en cualquier parte) suena la canción y el confeti vuelve a empezar, sincronizado.
 */
function esperarToqueParaSonar() {
  if (S.esperandoToque) return;
  S.esperandoToque = true;
  const pill = document.createElement('button');
  pill.id = 'aviso-sonido';
  pill.className = 'fixed bottom-5 z-[96] btn bg-marca-700 text-white shadow-2xl px-5 py-3 rounded-full animate-bounce';
  pill.style.cssText = 'left:0;right:0;margin:0 auto;width:max-content;max-width:calc(100% - 24px);white-space:nowrap';
  pill.innerHTML = '🔊 Toca para escuchar tu canción';
  document.body.appendChild(pill);
  const tipos = ['pointerdown', 'keydown', 'touchend'];
  const desbloquear = () => {
    tipos.forEach(t => document.removeEventListener(t, desbloquear, true));
    S.esperandoToque = false;
    quitarAvisoSonido();
    try {
      S.musica.currentTime = 0;
      S.musica.play().then(() => lanzarConfeti(DURACION_FIESTA)).catch(() => fanfarria());
    } catch (e) { fanfarria(); }
  };
  tipos.forEach(t => document.addEventListener(t, desbloquear, true));
}
function quitarAvisoSonido() { $('#aviso-sonido')?.remove(); }

/** Confeti que sigue cayendo durante "ms" milisegundos (las piezas que salen por abajo vuelven a caer desde arriba). */
function lanzarConfeti(ms = 4500) {
  const cv = $('#confeti'), ctx = cv.getContext('2d'), dpr = window.devicePixelRatio || 1;
  const W = cv.width = innerWidth * dpr, H = cv.height = innerHeight * dpr;
  const colores = [COLORES.marca, COLORES.navy, COLORES.oro, '#e66aa3', '#5468c4'];
  const nueva = (p, i, arriba) => Object.assign(p || {}, {
    x: Math.random() * W, y: arriba ? -20 * dpr - Math.random() * H * 0.3 : -Math.random() * H * 0.6, w: (6 + Math.random() * 7) * dpr, h: (9 + Math.random() * 9) * dpr,
    vx: (Math.random() - 0.5) * 3 * dpr, vy: (2 + Math.random() * 3) * dpr, r: Math.random() * 6.3, vr: (Math.random() - 0.5) * 0.3, c: colores[i % colores.length]
  });
  const ps = Array.from({ length: 170 }, (_, i) => nueva(null, i, false));
  const id = S.confetiId = (S.confetiId || 0) + 1;   // si se lanza otro, este se detiene
  const t0 = performance.now(), reciclarHasta = Math.max(0, ms - 3500);
  (function paso(t) {
    if (S.confetiId !== id) return;
    ctx.clearRect(0, 0, W, H);
    let vivas = 0;
    ps.forEach((p, i) => {
      p.x += p.vx; p.y += p.vy; p.vy = Math.min(p.vy + 0.04 * dpr, 7 * dpr); p.r += p.vr;
      if (p.y > H + 30 * dpr && t - t0 < reciclarHasta) nueva(p, i, true);
      if (p.y <= H + 30 * dpr) vivas++;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r))); ctx.restore();
    });
    if (t - t0 < ms && vivas) requestAnimationFrame(paso); else ctx.clearRect(0, 0, W, H);
  })(t0);
}

/** Fanfarria corta sintetizada con Web Audio (sin archivos de sonido). */
function fanfarria() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ac = S.audio || (S.audio = new AC());
    if (ac.state === 'suspended') ac.resume();
    const t0 = ac.currentTime + 0.05;
    const C5 = 523.25, E5 = 659.25, G5 = 783.99, C6 = 1046.5, D5 = 587.33;
    const notas = [[C5, 0, 0.13], [C5, 0.15, 0.13], [C5, 0.3, 0.13], [E5, 0.45, 0.35], [D5, 0.85, 0.13], [E5, 1.0, 0.13],
      [C5, 1.2, 1.1], [E5, 1.2, 1.1], [G5, 1.2, 1.1], [C6, 1.2, 1.1]];
    notas.forEach(([f, ini, dur]) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0 + ini);
      g.gain.linearRampToValueAtTime(0.16, t0 + ini + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + ini + dur);
      o.connect(g); g.connect(ac.destination);
      o.start(t0 + ini); o.stop(t0 + ini + dur + 0.05);
    });
  } catch (e) { /* sin audio */ }
}

/* ---------- Solicitudes de marcaje manual (empleado) ---------- */
async function comprimirImagen(file, max = 1600, calidad = 0.82) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const k = Math.min(1, max / Math.max(img.width, img.height));
    if (k === 1 && file.size < 1.5e6) return file;
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', calidad));
    return blob ? new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file;
  } catch (e) { return file; } finally { URL.revokeObjectURL(url); }
}

async function archivoParaEnviar(file) {
  if (!file) return null;
  const f = await comprimirImagen(file);
  const maxMB = num(S.sesion.tamanoMaxMB) || 10;
  if (f.size > maxMB * 1024 * 1024) throw new Error(`El archivo pesa ${fmtTamano(f.size)}. El máximo es ${maxMB} MB.`);
  return { nombre: f.name, mimeType: f.type || 'application/octet-stream', base64: await leerBase64(f) };
}

function camposMarcajeHTML({ conModo = true, min = '', max = hoyStr(), fecha = '', entrada = '', salida = '', justificativo = '', detalle = '', etiquetaDetalle = 'Detalle' } = {}) {
  const radio = (v, t, chk) => `<label class="cursor-pointer"><input type="radio" name="modo" value="${v}" class="peer sr-only" ${chk ? 'checked' : ''}>
    <span class="block text-center rounded-xl border border-slate-300 px-2 py-2.5 text-xs font-semibold text-slate-600 peer-checked:bg-navy-900 peer-checked:text-white peer-checked:border-navy-900">${t}</span></label>`;
  return `
    <div><label class="etiqueta">Fecha *</label><input name="fecha" type="date" class="campo" required ${min ? `min="${min}"` : ''} max="${esc(max)}" value="${esc(fecha)}">
      ${min ? `<p class="text-xs text-slate-400 mt-1">Puedes elegir desde el ${fmtFecha(min)} hasta hoy.</p>` : ''}</div>
    ${conModo ? `<div><label class="etiqueta">¿Qué necesitas registrar? *</label><div class="grid grid-cols-3 gap-2">
      ${radio('ambos', 'Entrada y salida', true)}${radio('entrada', 'Solo entrada', false)}${radio('salida', 'Solo salida', false)}</div></div>` : ''}
    <div class="grid grid-cols-2 gap-3">
      <div data-campo="entrada"><label class="etiqueta">Hora de entrada *</label><input name="entrada" type="time" class="campo" value="${esc(entrada)}"></div>
      <div data-campo="salida"><label class="etiqueta">Hora de salida${conModo ? ' *' : ''}</label><input name="salida" type="time" class="campo" value="${esc(salida)}"></div>
    </div>
    <div><label class="etiqueta">Justificativo *</label><select name="justificativo" class="campo" required>${opciones(S.sesion.justificativos, justificativo, 'Selecciona…')}</select></div>
    <div><label class="etiqueta">${esc(etiquetaDetalle)}</label><textarea name="detalle" rows="2" maxlength="500" class="campo" placeholder="Ej.: Estuve haciendo una instalación en el cliente desde las 8:00.">${esc(detalle)}</textarea></div>
    <div><label class="etiqueta">Soporte (opcional): foto o PDF</label>
      <input name="archivo" type="file" accept="image/*,application/pdf" class="campo file:mr-3 file:rounded-lg file:border-0 file:bg-marca-50 file:px-3 file:py-1 file:text-marca-700 file:font-semibold">
      <p class="text-xs text-slate-400 mt-1">Puedes tomar una foto con la cámara. Las fotos se reducen automáticamente.</p></div>`;
}

function formSolicitud() {
  const s = S.sesion, hoy = momentoCaracas().fecha, min = sumarDias(hoy, -s.diasMaxManual);
  abrirModal({
    titulo: 'Solicitar marcaje manual',
    cuerpo: `<form id="f-solicitud" class="space-y-4">${camposMarcajeHTML({ min, max: hoy, fecha: hoy })}
      <p class="text-xs text-slate-500 bg-slate-50 rounded-xl p-3">Tu solicitud quedará <b>pendiente</b> hasta que Recursos Humanos la apruebe. Solo se aceptan fechas y horas pasadas.</p></form>`,
    pie: `<button data-acc="cancelar-modal" class="btn-sec">Cancelar</button><button data-acc="enviar-solicitud" class="btn-primario min-h-[44px]"><i data-lucide="send" class="w-4 h-4"></i>Enviar solicitud</button>`
  });
  const form = $('#f-solicitud');
  const modo = () => {
    const m = form.querySelector('[name=modo]:checked').value;
    $('[data-campo=entrada]', form).classList.toggle('hidden', m === 'salida');
    $('[data-campo=salida]', form).classList.toggle('hidden', m === 'entrada');
    form.entrada.required = m !== 'salida';
    form.salida.required = m !== 'entrada';
  };
  $$('[name=modo]', form).forEach(r => r.addEventListener('change', modo));
  modo();
}

async function enviarSolicitud() {
  const form = $('#f-solicitud');
  if (!form.reportValidity()) return;
  const m = form.querySelector('[name=modo]:checked').value;
  const d = { fecha: form.fecha.value, justificativo: form.justificativo.value, detalle: form.detalle.value.trim(),
    entrada: m !== 'salida' ? form.entrada.value : '', salida: m !== 'entrada' ? form.salida.value : '' };
  const ahora = momentoCaracas();
  if (diaSemana(d.fecha) === 7) return toast('Los domingos se marcan con GPS y una foto en vivo.', 'aviso');
  if (d.fecha === ahora.fecha && [d.entrada, d.salida].some(h => h && minutos(h) > ahora.minutos)) return toast('Solo puedes registrar horas que ya pasaron.', 'aviso');
  if (d.entrada && d.salida && minutos(d.salida) <= minutos(d.entrada)) return toast('La salida debe ser posterior a la entrada.', 'aviso');
  try {
    cargando(true, 'Preparando soporte…');
    try { d.archivo = await archivoParaEnviar(form.archivo.files[0]); } finally { cargando(false); }
    await api('solicitarMarcaje', d, { texto: 'Enviando solicitud…' });
    toast('Solicitud enviada. RRHH la revisará pronto.', 'ok', 6000);
    cerrarModal();
    invalidarCache();
    if (esGestion()) S.sesion.solicitudesPendientes = (S.sesion.solicitudesPendientes || 0) + 1;
    cargarMisSolicitudes();
  } catch (e) { toast(e.message, 'error', 7000); }
}

async function cargarMisSolicitudes() {
  if (!S.sesion?.empleadoId) { $('#mc-solicitudes-tarjeta').classList.add('hidden'); return; }
  try {
    const l = await api('misSolicitudes', {}, { silencioso: true });
    $('#mc-solicitudes-tarjeta').classList.toggle('hidden', !l.length);
    $('#mc-solicitudes').innerHTML = l.map(x => `
      <div class="px-5 py-3">
        <div class="flex items-center justify-between gap-3">
          <div class="min-w-0">
            <p class="text-sm font-semibold cap1">${esc(fmtFechaCorta(x.Fecha))}</p>
            <p class="text-xs text-slate-500">${x.Entrada ? fmtHora(x.Entrada) : '—'} → ${x.Salida ? fmtHora(x.Salida) : '—'} · ${esc(x.Justificativo)}${x.TieneSoporte ? ' · 📎' : ''}</p>
          </div>
          ${insigniaEstado(x.Estado)}
        </div>
        ${x.ComentarioRevision ? `<p class="text-xs mt-1.5 rounded-lg px-2.5 py-1.5 ${x.Estado === 'Rechazada' ? 'bg-rose-50 text-rose-700' : 'bg-slate-50 text-slate-600'}">RRHH: ${esc(x.ComentarioRevision)}</p>` : ''}
      </div>`).join('');
  } catch (e) { /* silencioso */ }
}

function iniciarReloj() {
  detenerReloj();
  const formatoHora = new Intl.DateTimeFormat('es-VE', { timeZone: 'America/Caracas', hourCycle: 'h23',
    hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const formatoFecha = new Intl.DateTimeFormat('es-VE', { timeZone: 'America/Caracas', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const pinta = () => {
    const servidor = new Date(S.sesion?.hoy + 'T' + S.sesion?.horaServidor + '-04:00').getTime();
    const instante = Number.isFinite(servidor) && S.sesionT ? new Date(servidor + Math.max(0, Date.now() - S.sesionT)) : new Date();
    $('#mc-reloj').textContent = formatoHora.format(instante);
    $('#mc-fecha').textContent = formatoFecha.format(instante);
    refrescarMarcajeAlCambiarHora();
  };
  pinta();
  S.reloj = setInterval(pinta, 1000);
}
function detenerReloj() { if (S.reloj) clearInterval(S.reloj); S.reloj = null; }

/** Incluye las 05:00 exactas en la ventana de salida nocturna. */
function enVentanaSalida(ahora) {
  return ahora.minutos < 300 || (ahora.minutos === 300 && ahora.segundos === 0);
}

/** Actualiza las jornadas al cambiar de fecha o al vencer la ventana de salida. */
async function refrescarMarcajeAlCambiarHora() {
  const sesion = S.sesion, ahora = momentoCaracas();
  if (!sesion?.empleadoId || S.marcando || S.refrescandoMarcaje || Date.now() < (S.reintentarMarcajeEn || 0)) return;
  const fechaCambio = sesion.hoy !== ahora.fecha;
  const vencioSalida = sesion.salidaPendiente && !enVentanaSalida(ahora);
  if (!fechaCambio && !vencioSalida) return;
  S.refrescandoMarcaje = true;
  pintarEstadoMarcaje(true);
  try {
    const nueva = await api('sesion', {}, { silencioso: true });
    if (S.sesion !== sesion) return;
    S.sesion = nueva;
    S.sesionT = Date.now();
    if (nueva.tokenApp) guardarToken(nueva.tokenApp);
    if (fechaCambio) cargarHistorial();
  } catch (e) {
    S.reintentarMarcajeEn = Date.now() + 5000;
  } finally {
    S.refrescandoMarcaje = false;
    if ($('#mc-estado') && S.sesion) pintarEstadoMarcaje();
  }
}

/** Mantiene disponible el cierre nocturno mientras siga dentro de la ventana de Caracas. */
function salidaPendienteMarcaje(s, ahora) {
  const pendiente = s.salidaPendiente;
  return pendiente && !s.marcajeHoy?.Entrada && enVentanaSalida(ahora) &&
    pendiente.Fecha === sumarDias(ahora.fecha, -1) ? pendiente : null;
}

function pintarEstadoMarcaje(bloqueado = false) {
  const s = S.sesion, el = $('#mc-estado'), ahora = momentoCaracas();
  const r = s.marcajeHoy?.Fecha === ahora.fecha ? s.marcajeHoy : null;
  const pendiente = salidaPendienteMarcaje(s, ahora);
  const bE = $('#btn-entrada'), bS = $('#btn-salida');
  let html, clase, puedeE = false, puedeS = false;
  if (!s.empleadoId) {
    clase = 'bg-amber-50 text-amber-800 border border-amber-200';
    html = 'Tu correo no tiene expediente de empleado. Regístrate en "Empleados" con este mismo correo para poder marcar.';
  } else if (!r || !r.Entrada) {
    clase = 'bg-slate-50 text-slate-600 border border-slate-200';
    html = 'Aún no has registrado tu entrada de hoy.';
    puedeE = true;
    if (pendiente) {
      html += ` Puedes marcar la salida de la jornada del <b>${esc(fmtFecha(pendiente.Fecha))}</b> (entrada a las ${fmtHora(pendiente.Entrada)}).`;
      puedeS = true;
    }
  } else if (!r.Salida) {
    const tarde = num(r.MinRetraso) > 0;
    clase = tarde ? 'bg-amber-50 text-amber-800 border border-amber-200' : 'bg-emerald-50 text-emerald-800 border border-emerald-200';
    html = `Entrada registrada a las <b>${fmtHora(r.Entrada)}</b>${tarde ? ` · ${fmtMin(r.MinRetraso)} de retraso` : ' · a tiempo'}`;
    puedeS = r.EstadoDomingo !== 'Rechazado';
  } else {
    clase = 'bg-marca-50 text-marca-800 border border-marca-200';
    html = `Jornada completa: <b>${fmtHora(r.Entrada)}</b> → <b>${fmtHora(r.Salida)}</b> · ${fmtMin(r.MinTrabajados)}` +
      (num(r.MinExtra) > 0 ? ` · ${fmtMin(r.MinExtra)} extra` : '');
  }
  if (r?.EstadoDomingo) html += ' · Domingo ' + esc(r.EstadoDomingo === 'Pendiente' ? 'pendiente de RRHH' : r.EstadoDomingo.toLowerCase());
  else if (s.empleadoId && !r?.Entrada && diaSemana(momentoCaracas().fecha) === 7) html += ' El domingo exige una foto en vivo y el motivo para cada marcaje.';
  if (s.empleadoId && !r?.Entrada && (diaSemana(ahora.fecha) === 7 || diaSemana(sumarDias(ahora.fecha, -1)) === 7)) {
    html += ' El cierre nocturno no aplica si la jornada empieza o termina un domingo.';
  }
  el.className = 'mt-5 rounded-xl px-4 py-3 text-sm font-medium ' + clase;
  el.innerHTML = html;
  bE.disabled = bloqueado || S.marcando || S.refrescandoMarcaje || !puedeE;
  bS.disabled = bloqueado || S.marcando || S.refrescandoMarcaje || !puedeS;
  pintarPausasEmp();
}

function obtenerPosicion(precisionObjetivo, maxMs = 15000) {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(Object.assign(new Error('Este navegador no permite obtener la ubicación.'), { gps: true }));
    let mejor = null, fin = false, id = null, t = null;
    const terminar = err => {
      if (fin) return;
      fin = true;
      if (id !== null) navigator.geolocation.clearWatch(id);
      clearTimeout(t);
      if (mejor) return resolve(mejor);
      const e2 = err || new Error('No se pudo obtener tu ubicación. Activa el GPS e inténtalo de nuevo.');
      e2.gps = true;
      reject(e2);
    };
    t = setTimeout(() => terminar(), maxMs);
    const mensajes = {
      1: 'Debes permitir el acceso a tu ubicación. Revisa los permisos del navegador para este sitio.',
      2: 'Ubicación no disponible. Activa el GPS (ubicación precisa) de tu teléfono.',
      3: 'Se agotó el tiempo buscando tu ubicación. Inténtalo de nuevo.'
    };
    id = navigator.geolocation.watchPosition(
      p => { if (!mejor || p.coords.accuracy < mejor.coords.accuracy) mejor = p; if (p.coords.accuracy <= precisionObjetivo) terminar(); },
      e => { if (e.code === 1 || !mejor) terminar(new Error(mensajes[e.code] || e.message)); },
      { enableHighAccuracy: true, maximumAge: 0, timeout: maxMs }
    );
  });
}

function pintarGeo(texto, tipo = 'info') {
  const c = { ok: 'text-emerald-700', error: 'text-rose-600', aviso: 'text-amber-600', info: 'text-slate-500' }[tipo];
  $('#mc-geo').className = `mt-5 flex items-center justify-center gap-2 text-xs font-medium ${c}`;
  $('#mc-geo-texto').textContent = texto;
}

async function verificarUbicacion(silencioso = false) {
  const g = S.sesion.geocerca;
  pintarGeo('Buscando señal GPS…');
  try {
    const p = await obtenerPosicion(g.precisionMax, 10000);
    const d = Math.round(distanciaMetros(p.coords.latitude, p.coords.longitude, g.lat, g.lng));
    const prec = Math.round(p.coords.accuracy);
    if (d <= g.radio) pintarGeo(`Estás dentro del área permitida · ${d} m (±${prec} m)`, prec > g.precisionMax ? 'aviso' : 'ok');
    else pintarGeo(`Fuera del área: estás a ${d} m (máx. ${g.radio} m)`, 'error');
    return p;
  } catch (e) {
    pintarGeo(e.message, 'error');
    if (!silencioso) toast(e.message, 'error', 6000);
    return null;
  }
}

/** Detiene la cámara al cerrar la captura y devuelve el resultado al marcaje. */
function terminarCamaraDomingo(resultado = null) {
  const captura = S.camaraDomingo;
  if (!captura) return;
  S.camaraDomingo = null;
  captura.flujo?.getTracks().forEach(t => t.stop());
  captura.resolver(resultado);
}

/** Abre una captura en vivo con cámara y motivo para una entrada o salida dominical. */
function abrirCamaraDomingo(tipo) {
  abrirModal({
    titulo: tipo === 'ENTRADA' ? 'Entrada del domingo' : 'Salida del domingo',
    ancho: 'sm:max-w-lg',
    cuerpo: `<div class="space-y-3"><video id="domingo-video" autoplay playsinline muted class="w-full max-h-56 rounded-xl bg-slate-900"></video>
      <p id="domingo-camara-estado" class="text-sm text-slate-600" role="status">Abriendo la cámara…</p>
      <label for="domingo-motivo" class="etiqueta">Motivo detallado del trabajo</label>
      <textarea id="domingo-motivo" rows="3" maxlength="500" class="campo" placeholder="Describe el trabajo que viniste a realizar."></textarea></div>`,
    pie: '<button data-acc="cancelar-modal" class="btn-sec">Cancelar</button><button id="domingo-capturar" data-acc="capturar-domingo" class="btn-primario min-h-[44px]" disabled>Capturar y marcar</button>'
  });
  return new Promise(resolver => {
    const captura = { resolver, flujo: null };
    S.camaraDomingo = captura;
    activarCamaraDomingo(captura, tipo);
  });
}

/** Enciende la cámara y suelta el permiso si el modal se cerró mientras se pedía. */
async function activarCamaraDomingo(captura, tipo) {
  try {
    const flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
    if (S.camaraDomingo !== captura) { flujo.getTracks().forEach(t => t.stop()); return; }
    captura.flujo = flujo;
    const video = $('#domingo-video');
    video.srcObject = flujo;
    await video.play();
    if (S.camaraDomingo !== captura) return;
    $('#domingo-camara-estado').textContent = 'Cuando la imagen esté lista, captura para marcar con GPS.';
    $('#domingo-capturar').disabled = false;
  } catch (err) {
    if (S.camaraDomingo !== captura) return;
    $('#domingo-camara-estado').textContent = 'No se pudo abrir la cámara. Revisa el permiso de cámara e inténtalo otra vez.';
    captura.flujo?.getTracks().forEach(t => t.stop());
    api('intentoMarcaje', { tipo, motivo: 'No se pudo abrir la cámara del domingo.' }, { silencioso: true }).catch(() => {});
  }
}

/** Comprime un fotograma de la cámara para enviarlo junto al marcaje. */
function capturarDomingo() {
  const video = $('#domingo-video'), motivo = $('#domingo-motivo').value.trim().replace(/\s+/g, ' ');
  if (motivo.length < 10 || motivo.length > 500) return toast('Describe el motivo entre 10 y 500 caracteres.', 'aviso');
  if (!S.camaraDomingo?.flujo?.active || !video.videoWidth) return toast('Espera a que aparezca la imagen de la cámara.', 'aviso');
  const escala = Math.min(1, 960 / Math.max(video.videoWidth, video.videoHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(video.videoWidth * escala); canvas.height = Math.round(video.videoHeight * escala);
  canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
  let base64 = canvas.toDataURL('image/jpeg', 0.72).split(',')[1];
  if (base64?.length > 1300000) base64 = canvas.toDataURL('image/jpeg', 0.5).split(',')[1];
  if (!base64 || base64.length > 1300000) return toast('Intenta capturar la foto otra vez.', 'aviso');
  terminarCamaraDomingo({ motivo, foto: { nombre: 'captura.jpg', base64 } });
  cerrarModal();
}

async function marcar(tipo) {
  if (S.marcando || S.refrescandoMarcaje) return;
  const sesion = S.sesion, g = sesion.geocerca;
  const ahora = momentoCaracas();
  const hoy = sesion.marcajeHoy?.Fecha === ahora.fecha ? sesion.marcajeHoy : null;
  const jornada = tipo === 'SALIDA' ? (hoy?.Entrada ? hoy : salidaPendienteMarcaje(sesion, ahora)) : null;
  if (tipo === 'SALIDA' && !jornada?.ID) {
    pintarEstadoMarcaje();
    return;
  }
  S.marcando = true;
  pintarEstadoMarcaje(true);
  try {
    const domingo = diaSemana(ahora.fecha) === 7;
    const intento = domingo ? await api('prepararMarcajeDomingo', { tipo }, { silencioso: true }) : null;
    if (S.sesion !== sesion) return;
    const soporte = intento ? await abrirCamaraDomingo(tipo) : null;
    if (domingo && !soporte) return;
    pintarGeo('Obteniendo tu ubicación GPS…');
    const p = await obtenerPosicion(g.precisionMax, 15000);
    const { latitude: lat, longitude: lng, accuracy } = p.coords;
    const d = Math.round(distanciaMetros(lat, lng, g.lat, g.lng));
    pintarGeo(`Ubicación obtenida · ${d} m de la empresa (±${Math.round(accuracy)} m)`, d <= g.radio && accuracy <= g.precisionMax ? 'ok' : 'aviso');
    // El servidor valida distancia y precisión y deja constancia de cada rechazo en el registro de actividad
    if (S.sesion !== sesion) return;
    const r = await api('marcar', { tipo, lat, lng, precision: accuracy, jornadaId: jornada?.ID, versionPagina: VERSION, ...intento, ...soporte }, { texto: tipo === 'ENTRADA' ? 'Registrando entrada…' : 'Registrando salida…' });
    if (S.sesion !== sesion) return;
    S.sesion.marcajeHoy = r.registro.Fecha === r.fecha ? r.registro : null;
    S.sesion.salidaPendiente = null;
    const extra = r.registro.EstadoDomingo ? ' · Pendiente de RRHH' : tipo === 'ENTRADA'
      ? (num(r.minRetraso) > 0 ? ` (${fmtMin(r.minRetraso)} de retraso)` : ' ¡A tiempo!')
      : (num(r.minExtra) > 0 ? ` (${fmtMin(r.minExtra)} extra)` : '');
    toast(`${tipo === 'ENTRADA' ? 'Entrada' : 'Salida'} registrada a las ${fmtHora(r.hora)}${r.registro.Fecha !== r.fecha ? ' · jornada del ' + fmtFecha(r.registro.Fecha) : ''}${extra}`, 'ok', 6000);
    if (navigator.vibrate) navigator.vibrate(150);
    cargarHistorial();
  } catch (e) {
    if (S.sesion !== sesion) return;
    const msg = `No se registró tu ${tipo === 'ENTRADA' ? 'entrada' : 'salida'}. ${e.message}`;
    pintarGeo(msg, 'error');
    toast(msg, 'error', 9000);
    if (e.gps && S.token) api('intentoMarcaje', { tipo, motivo: e.message }, { silencioso: true }).catch(() => {});
  } finally {
    S.marcando = false;
    if (S.sesion) pintarEstadoMarcaje(false);
  }
}

async function cargarHistorial() {
  const cont = $('#mc-historial');
  if (!S.sesion.empleadoId) { cont.innerHTML = '<p class="px-5 py-6 text-sm text-slate-400 text-center">Sin registros.</p>'; return; }
  cont.innerHTML = '<p class="px-5 py-6 text-sm text-slate-400 text-center pulso">Cargando…</p>';
  try {
    const lista = await api('miHistorial', {}, { silencioso: true });
    if (!lista.length) { cont.innerHTML = '<p class="px-5 py-6 text-sm text-slate-400 text-center">Aún no tienes marcajes.</p>'; return; }
    cont.innerHTML = lista.map(a => `
      <div class="px-5 py-3 flex items-center justify-between gap-3">
        <div>
          <p class="text-sm font-semibold cap1">${esc(fmtFechaCorta(a.Fecha))}</p>
          <p class="text-xs text-slate-500">${fmtHora(a.Entrada)} → ${esc(fmtSalida(a))}${a.MinTrabajados ? ' · ' + fmtMin(a.MinTrabajados) : ''}${a.Origen && a.Origen !== 'GPS' ? ' · ' + esc(a.Justificativo || 'manual') : ''}</p>
          ${a.ComentarioDomingo ? `<p class="mt-1 text-xs text-slate-600">${esc(a.ComentarioDomingo)}</p>` : ''}
        </div>
        ${a.EstadoDomingo ? insigniaEstado(a.EstadoDomingo) : num(a.MinRetraso) > 0 ? `<span class="insignia bg-amber-100 text-amber-700">+${Math.round(num(a.MinRetraso))} min</span>` : '<span class="insignia bg-emerald-100 text-emerald-700">A tiempo</span>'}
      </div>`).join('');
  } catch (e) {
    cont.innerHTML = `<p class="px-5 py-6 text-sm text-rose-600 text-center">${esc(e.message)}</p>`;
  }
}

/* ======================= 8. PANEL DE GESTIÓN ======================= */
function mostrarAdmin() {
  const s = S.sesion;
  invalidarCache();
  detenerReloj();
  mostrarVista('v-admin');
  document.body.classList.toggle('rol-direccion', s.rol === 'DIRECCION');
  document.body.classList.toggle('rol-rrhh', s.rol === 'RRHH');
  document.body.classList.toggle('dir-aprueba', s.rol === 'DIRECCION' && !!s.direccionPuedeAprobar);
  if (Array.isArray(s.criteriosEvaluacion) && s.criteriosEvaluacion.length) CRITERIOS = s.criteriosEvaluacion;
  const rolTxt = s.rol === 'RRHH' ? 'Recursos Humanos' : 'Dirección';
  $('#ad-nombre').textContent = s.nombre;
  $('#ad-rol').textContent = rolTxt;
  $('#ad-rol-movil').textContent = rolTxt;
  pintarAvatarPropio();

  construirNavegacion();
  pintarSelectoresDepto();
  $('#emp-estado').innerHTML = opciones(s.catalogos.estados, '', 'Todos los estados');
  $('#per-tipo').innerHTML = opciones(s.catalogos.tiposPermiso, '', 'Todos los tipos');
  $('#per-estado').innerHTML = opciones(s.catalogos.estadosPermiso, '', 'Todos los estados');
  aplicarPendientes();
  iniciarSondeoPendientes();
  navegar(S.seccion === 'mi-marcaje' ? 'dashboard' : S.seccion);
}

function pintarSelectoresDepto() {
  const deptos = opciones(S.sesion.departamentos || [], '', 'Todos los departamentos');
  ['#emp-depto', '#per-depto', '#ev-depto', '#dash-depto', '#asis-depto', '#cv-depto', '#pd-depto', '#ih-depto'].forEach(id => {
    const el = $(id); if (!el) return;
    const v = el.value; el.innerHTML = deptos;
    if (v && (S.sesion.departamentos || []).includes(v)) el.value = v;
  });
}

/* ---------- Menú lateral agrupado (v4.2.1) ---------- */
/** Categorías del menú lateral. Dashboard queda suelto arriba; el resto se pliega por grupo. */
const GRUPOS_MENU = [
  { id: 'personal', titulo: 'Personal', secciones: ['empleados', 'asistencia', 'permisos', 'evaluaciones', 'curriculums', 'constancias', 'horas-extra'] },
  { id: 'operacion', titulo: 'Operación', secciones: ['tareas', 'agenda', 'pedidos', 'materiales'] },
  { id: 'gestion', titulo: 'Gestión', secciones: ['clima', 'indicadores', 'registro'] },
  { id: 'sistema', titulo: 'Sistema', secciones: ['ajustes', 'ayuda', 'mi-marcaje'] }
];

/** Grupos que la persona dejó abiertos (se recuerdan en este navegador). */
function gruposAbiertos() {
  try { const g = JSON.parse(localStorage.getItem('aa_menu_abiertos') || 'null'); return Array.isArray(g) ? g : ['personal']; } catch (e) { return ['personal']; }
}
function guardarGruposAbiertos(lista) {
  try { localStorage.setItem('aa_menu_abiertos', JSON.stringify(lista)); } catch (e) { /* navegador sin almacenamiento */ }
}

/** Botón de una sección del menú (con su insignia de pendientes si la tiene). */
function botonMenuHTML(s, movil = false) {
  const ins = CON_INSIGNIA.includes(s.id) ? `<span data-insignia="${s.id}" class="hidden ${movil ? '' : 'ml-auto '}insignia bg-oro-400 text-navy-950">0</span>` : '';
  return movil
    ? `<button data-acc="nav" data-sec="${s.id}" class="nav-movil"><i data-lucide="${s.icono}" class="w-4 h-4"></i>${s.titulo}${ins}</button>`
    : `<button data-acc="nav" data-sec="${s.id}" class="nav-item"><i data-lucide="${s.icono}" class="w-5 h-5"></i>${s.titulo}${ins}</button>`;
}

/** Reserva el banco de currículums al personal de RRHH. */
function seccionPermitida(id) { return id !== 'curriculums' || esRRHH(); }

function construirNavegacion() {
  const porId = id => SECCIONES.find(s => s.id === id);
  const abiertos = gruposAbiertos();
  $('#nav-lateral').innerHTML = botonMenuHTML(porId('dashboard')) + GRUPOS_MENU.map(g => {
    const abierto = abiertos.includes(g.id);
    return `<div class="pt-2" data-grupo="${g.id}">
      <button data-acc="nav-grupo" data-grupo="${g.id}" aria-expanded="${abierto}" class="nav-grupo">
        <span>${g.titulo}</span>
        <span data-total-grupo="${g.id}" class="hidden ml-auto insignia bg-oro-400 text-navy-950">0</span>
        <i data-lucide="chevron-down" class="w-4 h-4 transition-transform ${abierto ? 'rotate-180' : ''}"></i>
      </button>
      <div data-grupo-items="${g.id}" class="space-y-1 ${abierto ? '' : 'hidden'}">${g.secciones.filter(seccionPermitida).map(id => botonMenuHTML(porId(id))).join('')}</div></div>`;
  }).join('');
  // En el teléfono el menú es una fila deslizable: se mantiene completo, en el mismo orden
  const orden = ['dashboard'].concat(...GRUPOS_MENU.map(g => g.secciones));
  $('#nav-movil-items').innerHTML = orden.filter(seccionPermitida).map(id => botonMenuHTML(porId(id), true)).join('');
}

/** Abre o cierra una categoría del menú y lo recuerda. */
function alternarGrupoMenu(id, forzarAbierto = null) {
  const caja = $(`[data-grupo-items="${id}"]`), btn = $(`[data-acc="nav-grupo"][data-grupo="${id}"]`);
  if (!caja || !btn) return;
  const abrir = forzarAbierto === null ? caja.classList.contains('hidden') : forzarAbierto;
  caja.classList.toggle('hidden', !abrir);
  btn.setAttribute('aria-expanded', String(abrir));
  btn.querySelector('svg, i')?.classList.toggle('rotate-180', abrir);
  const lista = gruposAbiertos().filter(x => x !== id);
  guardarGruposAbiertos(abrir ? lista.concat(id) : lista);
}

/** Suma de pendientes de cada categoría, visible aunque la categoría esté cerrada. */
function actualizarTotalesMenu() {
  GRUPOS_MENU.forEach(g => {
    const total = g.secciones.reduce((s, id) => s + (Number($(`#nav-lateral [data-insignia="${id}"]`)?.textContent) || 0), 0);
    $$(`[data-total-grupo="${g.id}"]`).forEach(b => { b.textContent = total; b.classList.toggle('hidden', !total); });
  });
}

function actualizarInsignia(n, sec = 'asistencia') {
  $$(`[data-insignia="${sec}"]`).forEach(b => { b.textContent = n || 0; b.classList.toggle('hidden', !n); });
  actualizarTotalesMenu();
}

/* ---------- Pendientes en tiempo real (v4.2.1) ---------- */
/** Qué se muestra en la franja "Pendientes" del dashboard: clave de la sesión, texto y sección a la que lleva. */
const PENDIENTES = [
  { k: 'solicitudesPendientes', t: 'Marcajes por aprobar', sec: 'asistencia', icono: 'clock' },
  { k: 'accesosPendientes', t: 'Accesos por aprobar', sec: 'empleados', icono: 'user-plus' },
  { k: 'permisosPendientes', t: 'Permisos por aprobar', sec: 'permisos', icono: 'calendar-days' },
  { k: 'tareasPorAprobar', t: 'Actividades propuestas', sec: 'tareas', icono: 'square-kanban' },
  { k: 'pedidosPorAutorizar', t: 'Pedidos por autorizar', sec: 'pedidos', icono: 'package' },
  { k: 'pedidosPorRevisar', t: 'Trabajos por revisar', sec: 'pedidos', icono: 'search-check' },
  { k: 'constanciasPendientes', t: 'Constancias', sec: 'constancias', icono: 'file-badge' },
  { k: 'consultasExtraPendientes', t: 'Consultas de horas extra', sec: 'horas-extra', icono: 'timer' },
  { k: 'domingosPendientes', t: 'Domingos por revisar', sec: 'asistencia', icono: 'camera' },
  { k: 'materialPendiente', t: 'Material faltante', sec: 'materiales', icono: 'wrench' },
  { k: 'postulacionesNuevas', t: 'Postulaciones nuevas', sec: 'curriculums', icono: 'file-user' }
];

/** Pasa los contadores de la sesión a las insignias del menú y a la franja del dashboard. */
function aplicarPendientes() {
  const s = S.sesion || {};
  actualizarInsignia((s.solicitudesPendientes || 0) + (s.domingosPendientes || 0));
  actualizarInsignia(s.accesosPendientes || 0, 'empleados');
  actualizarInsignia(s.permisosPendientes || 0, 'permisos');
  actualizarInsignia(s.tareasPorAprobar || 0, 'tareas');
  actualizarInsignia((s.pedidosPorAutorizar || 0) + (s.pedidosPorRevisar || 0), 'pedidos');
  actualizarInsignia(s.constanciasPendientes || 0, 'constancias');
  actualizarInsignia(s.consultasExtraPendientes || 0, 'horas-extra');
  actualizarInsignia(s.materialPendiente || 0, 'materiales');
  actualizarInsignia(s.postulacionesNuevas || 0, 'curriculums');
  pintarFranjaPendientes();
}

/** Franja de números del dashboard: solo cantidades; cada una lleva a su sección. */
function pintarFranjaPendientes() {
  const cont = $('#dash-pendientes');
  if (!cont || !S.sesion) return;
  const s = S.sesion;
  const items = PENDIENTES.filter(p => !p.sec || seccionPermitida(p.sec)).map(p => ({ ...p, n: Number(s[p.k]) || 0 }));
  if (S.alertasN !== undefined) items.push({ k: 'alertas', t: 'Alertas del dashboard', sec: '', icono: 'triangle-alert', n: S.alertasN });
  // Primero lo que tiene pendientes (en el teléfono se ve sin deslizar); las alertas siempre al final
  items.sort((a, b) => (a.k === 'alertas') - (b.k === 'alertas') || (b.n > 0) - (a.n > 0));
  const total = items.filter(x => x.k !== 'alertas').reduce((t, x) => t + x.n, 0); // las alertas son avisos, no trámites
  const hora = S.pendientesT ? new Date(S.pendientesT).toLocaleTimeString('es-VE', { hour: 'numeric', minute: '2-digit' }) : '';
  cont.innerHTML = `<div class="tarjeta p-3 sm:p-4">
    <div class="flex items-center justify-between gap-2 mb-2">
      <p class="text-sm font-bold text-slate-800 whitespace-nowrap">Pendientes <span class="ml-1 insignia ${total ? 'bg-oro-400 text-navy-950' : 'bg-emerald-100 text-emerald-700'}">${total ? total : 'Todo al día'}</span></p>
      <span class="text-[11px] text-slate-400 text-right">${hora ? `Actualizado ${hora}<span class="hidden sm:inline"> · se renueva solo</span>` : ''}</span></div>
    <div class="flex gap-2 overflow-x-auto scroll-fino pb-1 sm:grid sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-11 sm:overflow-visible">
      ${items.map(x => `<button data-acc="${x.sec ? 'nav' : 'ver-alertas'}" ${x.sec ? `data-sec="${x.sec}"` : ''} data-pendiente="${x.k}"
        class="shrink-0 w-28 sm:w-auto rounded-xl border px-2.5 py-2 text-left transition ${x.n ? (x.k === 'pedidosPorRevisar' && s.revisionAtrasada ? 'border-rose-300 bg-rose-50' : 'border-oro-300 bg-oro-50') : 'border-slate-200 opacity-60'}">
        <span class="block text-xl font-extrabold tabular-nums ${x.n ? 'text-navy-900' : 'text-slate-400'}">${x.n}</span>
        <span class="block text-[11px] leading-tight text-slate-600">${esc(x.t)}</span></button>`).join('')}
    </div></div>`;
}

/** Consulta solo los contadores al servidor (acción liviana) y actualiza menú y franja. */
async function refrescarPendientes() {
  if (!S.sesion || !['RRHH', 'DIRECCION'].includes(S.sesion.rol)) return;
  if (document.visibilityState !== 'visible' || $('#v-admin').classList.contains('hidden')) return;
  try {
    const r = await api('pendientes', {}, { silencioso: true });
    Object.assign(S.sesion, r);
    S.pendientesT = Date.now();
    aplicarPendientes();
  } catch (e) { /* sin conexión: se reintenta en la próxima vuelta */ }
}

/** Cada 90 segundos (y al volver a la app) se renuevan los números. Se detiene al cerrar sesión. */
function iniciarSondeoPendientes() {
  S.pendientesT = Date.now();
  clearInterval(S.pendTimer);
  S.pendTimer = setInterval(refrescarPendientes, 90000);
}

function navegar(sec) {
  if (sec === 'mi-marcaje') { S.seccion = 'mi-marcaje'; mostrarMarcaje(); return; }
  if (!$('#s-' + sec) || !seccionPermitida(sec)) sec = 'dashboard';
  S.seccion = sec;
  fijarHash('#/gestion/' + sec);
  if ($('#v-admin').classList.contains('hidden')) { mostrarVista('v-admin'); detenerReloj(); }
  if (!S.pendTimer) iniciarSondeoPendientes(); // por si se entró al panel sin pasar por mostrarAdmin
  $$('.seccion').forEach(x => x.classList.toggle('hidden', x.id !== 's-' + sec));
  $$('[data-acc="nav"]').forEach(b => b.classList.toggle('activo', b.dataset.sec === sec));
  const grupo = GRUPOS_MENU.find(g => g.secciones.includes(sec));
  if (grupo && $(`[data-grupo-items="${grupo.id}"]`)?.classList.contains('hidden')) alternarGrupoMenu(grupo.id, true);
  ({ dashboard: cargarDashboard, empleados: cargarEmpleados, asistencia: cargarAsistencia,
     permisos: cargarPermisos, evaluaciones: cargarEvaluaciones, ajustes: cargarAjustes, tareas: cargarTareas,
     agenda: cargarAgenda, curriculums: cargarCurriculums, registro: cargarRegistro, ayuda: cargarAyuda,
     pedidos: cargarPedidosAdmin, clima: cargarClima, constancias: cargarConstanciasAdmin, 'horas-extra': cargarHorasExtraAdmin,
     indicadores: cargarIndicadores, materiales: cargarMaterialAdmin })[sec]();
  iconos();
}

/* ---------- Filtros de fecha reutilizables ---------- */
function filtroHTML(p) {
  return `<div class="tarjeta p-4 grid sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
    <div><label class="etiqueta">Período</label>
      <select id="${p}-preset" class="campo">
        <option value="hoy">Hoy</option><option value="ayer">Ayer</option>
        <option value="semana">Esta semana (lun–sáb)</option><option value="semana_ant">Semana anterior</option>
        <option value="mes">Este mes</option><option value="mes_ant">Mes anterior</option>
        <option value="anio">Este año</option><option value="custom">Personalizado</option>
      </select></div>
    <div><label class="etiqueta">Desde</label><input id="${p}-desde" type="date" class="campo"></div>
    <div><label class="etiqueta">Hasta</label><input id="${p}-hasta" type="date" class="campo"></div>
    <div><label class="etiqueta">Departamento</label><select id="${p}-depto" class="campo"></select></div>
    <div><label class="etiqueta">Empleado</label>
      <div class="relative"><i data-lucide="search" class="w-4 h-4 absolute left-3 top-3 text-slate-400"></i>
      <input id="${p}-buscar" class="campo pl-9" placeholder="Nombre o cédula…"></div></div>
    <div><button id="${p}-aplicar" class="btn-primario w-full"><i data-lucide="refresh-cw" class="w-4 h-4"></i>Actualizar</button></div>
  </div>`;
}

function rangoPreset(p) {
  const h = hoyStr(), lunes = sumarDias(h, -(diaSemana(h) - 1)), d = aFecha(h);
  switch (p) {
    case 'hoy': return [h, h];
    case 'ayer': { const a = sumarDias(h, -1); return [a, a]; }
    case 'semana': return [lunes, sumarDias(lunes, 5)];
    case 'semana_ant': { const l = sumarDias(lunes, -7); return [l, sumarDias(l, 5)]; }
    case 'mes': return [fechaStr(new Date(d.getFullYear(), d.getMonth(), 1)), fechaStr(new Date(d.getFullYear(), d.getMonth() + 1, 0))];
    case 'mes_ant': return [fechaStr(new Date(d.getFullYear(), d.getMonth() - 1, 1)), fechaStr(new Date(d.getFullYear(), d.getMonth(), 0))];
    case 'anio': return [`${d.getFullYear()}-01-01`, `${d.getFullYear()}-12-31`];
    default: return null;
  }
}

function prepararFiltro(p, presetInicial, alCambiar) {
  $(`#${p}-filtros`).innerHTML = filtroHTML(p);
  const pre = $(`#${p}-preset`), de = $(`#${p}-desde`), ha = $(`#${p}-hasta`);
  const aplicar = () => { const r = rangoPreset(pre.value); if (r) { de.value = r[0]; ha.value = r[1]; } };
  pre.value = presetInicial; aplicar();
  pre.addEventListener('change', () => { aplicar(); if (pre.value !== 'custom') alCambiar(true); });
  [de, ha].forEach(i => i.addEventListener('change', () => { pre.value = 'custom'; }));
  $(`#${p}-aplicar`).addEventListener('click', () => alCambiar(true));
  $(`#${p}-depto`).addEventListener('change', () => alCambiar(false));
  let t; $(`#${p}-buscar`).addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => alCambiar(false), 250); });
}

function leerFiltro(p) {
  let desde = $(`#${p}-desde`).value, hasta = $(`#${p}-hasta`).value;
  if (!desde || !hasta) { [desde, hasta] = rangoPreset('hoy'); }
  if (hasta < desde) [desde, hasta] = [hasta, desde];
  return { desde, hasta, depto: $(`#${p}-depto`).value, q: $(`#${p}-buscar`).value.trim(), preset: $(`#${p}-preset`).value };
}

function textoPeriodo(f) {
  return f.desde === f.hasta ? fmtFecha(f.desde) : `${fmtFecha(f.desde)} — ${fmtFecha(f.hasta)}`;
}

/* ---------- Almacén local: los datos se muestran al instante y se actualizan en segundo plano ---------- */
const VIDA_DATOS_MS = 60000;
function ventanaInicial() {
  const d = aFecha(hoyStr());
  return [fechaStr(new Date(d.getFullYear(), d.getMonth() - 1, 1)), fechaStr(new Date(d.getFullYear(), d.getMonth() + 1, 0))];
}

function aplicarDatos(d) {
  S.empleados = d.empleados; S.permisos = d.permisos; S.evaluaciones = d.evaluaciones;
  S.solicitudes = d.solicitudes || []; S.accesos = d.accesos || [];
  S.domingosPendientes = d.domingosPendientes || [];
  if (S.sesion?.rol === 'RRHH') S.sesion.domingosPendientes = S.domingosPendientes.length;
  S.cierresDesempeno = d.cierresDesempeno || [];
  S.catalogoListo = true;
  actualizarInsignia(S.permisos.filter(x => x.Estado === 'Pendiente').length, 'permisos');
  actualizarInsignia(S.solicitudes.filter(x => x.Estado === 'Pendiente').length + S.domingosPendientes.length);
  actualizarInsignia(S.accesos.filter(x => x.Estado === 'Pendiente').length, 'empleados');
}

async function cargarStore(desde, hasta) {
  const primera = !S.store;
  if (primera) cargando(true, 'Cargando datos…'); else barra(1);
  try {
    const d = await api('datosPeriodo', { desde, hasta }, { silencioso: true });
    aplicarDatos(d);
    S.store = { desde, hasta, asistencia: d.asistencia, t: Date.now() };
  } finally {
    if (primera) cargando(false); else barra(-1);
  }
}

/** Garantiza que el almacén cubra [desde, hasta]. Si está viejo, lo devuelve igual y lo refresca por detrás. */
async function asegurarStore(desde = null, hasta = null, { forzar = false } = {}) {
  if (!desde) [desde, hasta] = ventanaInicial();
  const st = S.store;
  if (st && !forzar && st.desde <= desde && st.hasta >= hasta) {
    if (Date.now() - st.t > VIDA_DATOS_MS) refrescarFondo();
    return;
  }
  if (S.cargandoStore) await S.cargandoStore;
  const d0 = st ? (desde < st.desde ? desde : st.desde) : desde;
  const h0 = st ? (hasta > st.hasta ? hasta : st.hasta) : hasta;
  const largo = (aFecha(h0) - aFecha(d0)) / 864e5 > 390;
  S.cargandoStore = cargarStore(largo ? desde : d0, largo ? hasta : h0);
  try { await S.cargandoStore; } finally { S.cargandoStore = null; }
}

function refrescarFondo() {
  if (S.refrescando || !S.store) return;
  S.refrescando = true;
  cargarStore(S.store.desde, S.store.hasta)
    .then(() => redibujar())
    .catch(() => { /* se reintenta en la próxima navegación */ })
    .finally(() => { S.refrescando = false; });
}

function redibujar() {
  if (!S.sesion || $('#v-admin').classList.contains('hidden')) return;
  const fn = { dashboard: cargarDashboard, empleados: cargarEmpleados, asistencia: cargarAsistencia,
    permisos: cargarPermisos, evaluaciones: cargarEvaluaciones, ajustes: () => {}, tareas: pintarTareas, agenda: pintarAgenda,
    curriculums: pintarCurriculums, registro: () => {}, ayuda: () => {},
    pedidos: pintarPedidosAdmin, clima: pintarClima, constancias: pintarConstanciasAdmin, indicadores: pintarIndicadores, materiales: pintarMaterialAdmin }[S.seccion];
  if (fn) fn();
}

async function datosPeriodo(p, forzar) {
  const f = leerFiltro(p);
  await asegurarStore(f.desde, f.hasta, { forzar });
  return { f, asistencia: S.store.asistencia.filter(a => a.Fecha >= f.desde && a.Fecha <= f.hasta) };
}

async function asegurarCatalogo(forzar = false) {
  if (forzar) { refrescarFondo(); if (S.store) return; }
  await asegurarStore();
}

/** Marca los datos como viejos: se muestran igual y se actualizan por detrás. */
function invalidarCache() { if (S.store) S.store.t = 0; }

/* ======================= 9. MOTOR DE KPIs ======================= */
function empleadosDelPeriodo(desde, hasta, depto, q) {
  return S.empleados
    .filter(e => (!e.FechaIngreso || e.FechaIngreso <= hasta) && (e.Estado !== 'Inactivo' || (e.FechaEgreso && e.FechaEgreso >= desde)))
    .filter(e => !depto || e.Departamento === depto)
    .filter(e => coincide(e, q))
    .sort(ordenarNombre);
}

function resumir(filas) {
  const t = { n: filas.length, esperados: 0, asistidos: 0, asistidosLab: 0, laborables: 0, aTiempo: 0, tardes: 0, justificados: 0, ausencias: 0,
    pendientes: 0, sinSalida: 0, minRetraso: 0, minTrabajados: 0, minExtra: 0, conExtra: 0, evalSuma: 0, evalN: 0 };
  filas.forEach(r => {
    ['esperados', 'asistidos', 'asistidosLab', 'laborables', 'aTiempo', 'tardes', 'justificados', 'ausencias', 'pendientes', 'sinSalida', 'minRetraso', 'minTrabajados', 'minExtra']
      .forEach(k => { t[k] += r[k]; });
    if (r.minExtra > 0) t.conExtra++;
    if (r.evalProm !== null) { t.evalSuma += r.evalProm; t.evalN++; }
  });
  const base = t.esperados - t.justificados;
  t.pctAsistencia = base > 0 ? t.asistidosLab / base * 100 : null;
  t.pctPuntualidad = t.asistidos > 0 ? t.aTiempo / t.asistidos * 100 : null;
  t.evalProm = t.evalN ? t.evalSuma / t.evalN : null;
  return t;
}

/**
 * Indicadores de asistencia por persona y por departamento en un período.
 * v4.3: "laborables" = todos los días laborables del contrato que ya pasaron (hoy, solo si ya cerró la jornada
 * o si la persona vino). Es la base de "Asistidas" (asistidosLab / laborables): los permisos NO la reducen.
 * El % de asistencia sigue igual (asistidosLab / (esperados − justificados)). Un permiso de medio día o por
 * horas no justifica faltar todo el día: sin marcaje, ese día es ausencia.
 */
function calcularKPIs(empleados, asistencia, permisos, evaluaciones, desde, hasta) {
  // v4.2: antes de la fecha de inicio del sistema no hay datos (no se cuentan ausencias)
  const inicio = S.sesion.inicioSistema || '';
  if (inicio && desde < inicio) desde = inicio;
  const hoy = hoyStr();
  const ahora = new Date();
  const finHoy = minutos(diaSemana(hoy) === 6 ? S.sesion.horario.salidaSabado : S.sesion.horario.salida);
  const hoyCerrado = ahora.getHours() * 60 + ahora.getMinutes() >= finHoy;
  const fechas = rangoFechas(desde, hasta);
  const idx = new Map();
  asistencia.forEach(a => idx.set(a.EmpleadoID + '|' + a.Fecha, a));
  const aprobados = permisos.filter(p => p.Estado === 'Aprobado' && !esParcial(p));   // v4.3: los parciales no justifican el día
  const diario = {};
  fechas.forEach(f => { diario[f] = { aTiempo: 0, tarde: 0, ausente: 0, justificado: 0 }; });

  const filas = empleados.map(e => {
    const lab = diasLabDe(e);   // v4: cada persona con su horario (general o especial)
    const r = { e, esperados: 0, asistidos: 0, asistidosLab: 0, laborables: 0, aTiempo: 0, tardes: 0, justificados: 0, ausencias: 0,
      pendientes: 0, sinSalida: 0, minRetraso: 0, minTrabajados: 0, minExtra: 0, fechasAusente: [] };
    const permE = aprobados.filter(p => p.EmpleadoID === e.ID);
    fechas.forEach(f => {
      if (f > hoy) return;
      const enContrato = (!e.FechaIngreso || f >= e.FechaIngreso) && (!e.FechaEgreso || f <= e.FechaEgreso);
      const laborable = lab.includes(diaSemana(f));
      const reg = idx.get(e.ID + '|' + f);
      if (reg && reg.Entrada) {
        r.asistidos++;
        if (laborable && enContrato) { r.esperados++; r.asistidosLab++; r.laborables++; }
        const ret = num(reg.MinRetraso);
        if (ret > 0) { r.tardes++; r.minRetraso += ret; diario[f].tarde++; } else { r.aTiempo++; diario[f].aTiempo++; }
        r.minTrabajados += num(reg.MinTrabajados);
        r.minExtra += num(reg.MinExtra);
        if (!reg.Salida && f < hoy) r.sinSalida++;
        return;
      }
      if (!laborable || !enContrato) return;
      if (f < hoy || hoyCerrado) r.laborables++;
      const justificado = permE.some(p => p.FechaInicio <= f && p.FechaFin >= f) ||
        (f === hoy && ['Vacaciones', 'Reposo', 'Permiso'].includes(e.Estado));
      if (justificado) { r.esperados++; r.justificados++; diario[f].justificado++; return; }
      if (f === hoy && !hoyCerrado) { r.pendientes++; return; }
      r.esperados++; r.ausencias++; r.fechasAusente.push(f); diario[f].ausente++;
    });
    const base = r.esperados - r.justificados;
    r.pctAsistencia = base > 0 ? r.asistidosLab / base * 100 : null;
    r.pctPuntualidad = r.asistidos > 0 ? r.aTiempo / r.asistidos * 100 : null;
    const evs = evaluaciones.filter(v => v.EmpleadoID === e.ID && v.Periodo >= desde.slice(0, 7) && v.Periodo <= hasta.slice(0, 7));
    r.evalProm = evs.length ? evs.reduce((s, v) => s + num(v.Promedio), 0) / evs.length : null;
    return r;
  });

  const grupos = {};
  filas.forEach(r => { const d = r.e.Departamento || 'Sin departamento'; (grupos[d] = grupos[d] || []).push(r); });
  const porDepto = Object.keys(grupos).sort((a, b) => a.localeCompare(b, 'es'))
    .map(d => Object.assign({ depto: d }, resumir(grupos[d])));
  return { filas, tot: resumir(filas), porDepto, diario, fechas };
}

/** v4.3: "4/6" = días asistidos de todos los laborables que ya pasaron (los permisos no restan). */
const textoAsistidas = r => `${r.asistidosLab}<span class="text-xs text-slate-400">/${r.laborables}</span>`;

function saldoVacaciones(e, permisos = S.permisos, hoy = hoyStr()) {
  if (!e.FechaIngreso) return null;
  const ing = aFecha(e.FechaIngreso), h = aFecha(hoy);
  let anios = h.getFullYear() - ing.getFullYear();
  if (h.getMonth() < ing.getMonth() || (h.getMonth() === ing.getMonth() && h.getDate() < ing.getDate())) anios--;
  anios = Math.max(0, anios);
  let generados = 0;
  for (let k = 1; k <= anios; k++) generados += Math.min(15 + (k - 1), 30);
  const previos = totalVacPrevias(e);          // v4.2: días disfrutados antes del sistema
  const disfrutados = permisos.filter(p => p.EmpleadoID === e.ID && p.Tipo === 'Vacaciones' && p.Estado === 'Aprobado')
    .reduce((s, p) => s + num(p.Dias), 0) + previos;
  const prox = new Date(ing); prox.setFullYear(ing.getFullYear() + anios + 1);
  return { anios, generados, disfrutados, previos, pendientes: generados - disfrutados, proximo: fechaStr(prox), diasProximo: Math.min(15 + anios, 30) };
}

function rotacion(empleados, desde, hasta) {
  const activosEn = f => empleados.filter(e => e.FechaIngreso && e.FechaIngreso <= f && (!e.FechaEgreso || e.FechaEgreso > f)).length;
  const egresos = empleados.filter(e => e.FechaEgreso && e.FechaEgreso >= desde && e.FechaEgreso <= hasta).length;
  const ingresos = empleados.filter(e => e.FechaIngreso && e.FechaIngreso >= desde && e.FechaIngreso <= hasta).length;
  const promedio = (activosEn(desde) + activosEn(hasta)) / 2;
  return { egresos, ingresos, pct: promedio > 0 ? egresos / promedio * 100 : 0 };
}

/* ======================= 10. TABLAS GENÉRICAS ======================= */
/** columnas: [{ t: título, v: fila => html, s: fila => valor para ordenar, c: fila => valor CSV, cls }] */
function renderTabla(contId, id, columnas, filas, opts = {}) {
  S.tablas[id] = { contId, columnas, filas, opts };
  pintarTabla(id);
}

function pintarTabla(id) {
  const { contId, columnas, filas, opts } = S.tablas[id];
  const o = S.orden[id];
  let lista = filas.slice();
  if (o && columnas[o.col] && columnas[o.col].s) {
    const fn = columnas[o.col].s;
    lista.sort((a, b) => {
      const x = fn(a), y = fn(b);
      if (typeof x === 'string' || typeof y === 'string') return String(x).localeCompare(String(y), 'es') * o.dir;
      return ((x ?? -1e15) - (y ?? -1e15)) * o.dir;
    });
  }
  const cont = $('#' + contId);
  if (!lista.length) {
    cont.innerHTML = `<div class="px-6 py-12 text-center text-sm text-slate-400"><i data-lucide="inbox" class="w-8 h-8 mx-auto mb-2"></i>${esc(opts.vacio || 'No hay registros para mostrar.')}</div>`;
    iconos();
    return;
  }
  const th = columnas.map((c, i) => {
    const flecha = o && o.col === i ? (o.dir > 0 ? ' ▲' : ' ▼') : '';
    return `<th ${c.s ? `data-acc="ordenar" data-tabla="${id}" data-col="${i}"` : ''} class="${c.cls || ''}">${esc(c.t)}${flecha}</th>`;
  }).join('');
  const tr = lista.map(f => `<tr ${opts.fila ? opts.fila(f) : ''}>${columnas.map(c => `<td class="${c.cls || ''}">${c.v(f)}</td>`).join('')}</tr>`).join('');
  const pie = opts.pie !== false ? `<div class="px-4 py-3 text-xs text-slate-400">${lista.length} registro${lista.length === 1 ? '' : 's'}</div>` : '';
  cont.innerHTML = `<table class="tabla"><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table>${pie}`;
  iconos();
}

function ordenarTabla(id, col) {
  col = Number(col);
  const o = S.orden[id];
  S.orden[id] = o && o.col === col ? { col, dir: -o.dir } : { col, dir: 1 };
  pintarTabla(id);
}

function exportarTabla(id, nombre) {
  const t = S.tablas[id];
  if (!t || !t.filas.length) return toast('No hay datos para exportar.', 'aviso');
  const cols = t.columnas.filter(c => c.c);
  const celda = v => {
    let s = String(v ?? '');
    // Evita fórmulas al abrir el CSV en Excel o Sheets (v4.3: también "-" seguido de texto y tabuladores; los números negativos quedan igual)
    if (/^[=+@\t\r]/.test(s) || /^-(?![\d.,]*$)/.test(s)) s = "'" + s;
    return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const lineas = [cols.map(c => celda(c.t)).join(';')].concat(t.filas.map(f => cols.map(c => celda(c.c(f))).join(';')));
  descargarBlob(new Blob(['﻿' + lineas.join('\r\n')], { type: 'text/csv;charset=utf-8' }), `${nombre}_${hoyStr()}.csv`);
  toast('Archivo descargado. Ábrelo con Excel o Google Sheets.', 'ok');
}

const pctCSV = v => v === null || !isFinite(v) ? '' : Math.round(v);
const hCSV = m => (num(m) / 60).toFixed(2).replace('.', ',');

/* ======================= 11. GRÁFICOS ======================= */
function grafico(id, config) {
  if (!window.Chart) return;
  if (S.charts[id]) S.charts[id].destroy();
  const el = document.getElementById(id);
  if (!el) return;
  S.charts[id] = new Chart(el, config);
}

function baseOpciones(extra = {}) {
  return Object.assign({
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, padding: 14 } }, tooltip: { padding: 10, cornerRadius: 8 } }
  }, extra);
}

function agruparSerie(diario, fechas) {
  const lab = S.sesion.diasLaborables || [1, 2, 3, 4, 5, 6];
  let clave, etiqueta, modo;
  if (fechas.length <= 31) {
    modo = 'por día';
    fechas = fechas.filter(f => lab.includes(diaSemana(f)) || Object.values(diario[f]).some(v => v > 0));
    clave = f => f;
    etiqueta = f => aFecha(f).toLocaleDateString('es-VE', { weekday: 'short', day: '2-digit' });
  } else if (fechas.length <= 120) {
    modo = 'por semana';
    clave = f => sumarDias(f, -(diaSemana(f) - 1));
    etiqueta = k => 'Sem ' + k.slice(8, 10) + '/' + k.slice(5, 7);
  } else {
    modo = 'por mes';
    clave = f => f.slice(0, 7);
    etiqueta = k => aFecha(k + '-01').toLocaleDateString('es-VE', { month: 'short', year: '2-digit' });
  }
  const g = new Map();
  fechas.forEach(f => {
    const k = clave(f);
    if (!g.has(k)) g.set(k, { aTiempo: 0, tarde: 0, ausente: 0, justificado: 0 });
    const a = g.get(k), d = diario[f];
    Object.keys(a).forEach(x => { a[x] += d[x]; });
  });
  return { modo, labels: Array.from(g.keys()).map(etiqueta), series: Array.from(g.values()) };
}

/* ======================= 12. DASHBOARD ======================= */
function tarjetaKPI(icono, titulo, valor, sub, color = 'marca') {
  const c = {
    marca: 'bg-marca-50 text-marca-700', azul: 'bg-sky-50 text-sky-700', ambar: 'bg-amber-50 text-amber-700',
    rosa: 'bg-rose-50 text-rose-700', violeta: 'bg-violet-50 text-violet-700', gris: 'bg-slate-100 text-slate-700', verde: 'bg-emerald-50 text-emerald-700'
  }[color];
  return `<div class="tarjeta p-5">
    <div class="flex items-start justify-between gap-2">
      <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">${esc(titulo)}</p>
      <span class="h-9 w-9 rounded-xl ${c} flex items-center justify-center shrink-0"><i data-lucide="${icono}" class="w-5 h-5"></i></span>
    </div>
    <p class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1 tabular-nums">${valor}</p>
    <p class="text-xs text-slate-500 mt-1">${sub}</p>
  </div>`;
}

async function cargarDashboard(forzar = false) {
  let datos;
  try { datos = await datosPeriodo('dash', forzar); } catch (e) { return toast(e.message, 'error', 6000); }
  const { f, asistencia } = datos;
  const emps = empleadosDelPeriodo(f.desde, f.hasta, f.depto, f.q);
  const k = calcularKPIs(emps, asistencia, S.permisos, S.evaluaciones, f.desde, f.hasta);
  const t = k.tot;
  const hoy = hoyStr();
  const activos = emps.filter(e => e.Estado !== 'Inactivo');
  const ausentesHoy = activos.filter(e => ['Vacaciones', 'Reposo', 'Permiso'].includes(e.Estado) ||
    S.permisos.some(p => p.EmpleadoID === e.ID && p.Estado === 'Aprobado' && p.FechaInicio <= hoy && p.FechaFin >= hoy)).length;
  const semanal = activos.reduce((s, e) => s + num(e.SalarioSemanal), 0);
  const diaPago = S.sesion.diaPago || 6;
  const semanasMes = diasEnMes(f.hasta, diaPago);
  const nomina = semanal * semanasMes;
  const nombreMes = aFecha(f.hasta).toLocaleDateString('es-VE', { month: 'long' });
  const empsRot = S.empleados.filter(e => (!f.depto || e.Departamento === f.depto) && coincide(e, f.q));
  const rot = rotacion(empsRot, f.desde, f.hasta);

  $('#dash-subtitulo').textContent = `${textoPeriodo(f)}${f.depto ? ' · ' + f.depto : ''}${f.q ? ' · “' + f.q + '”' : ''}`;
  $('#print-detalle').textContent = 'Dashboard gerencial · ' + $('#dash-subtitulo').textContent + ' · Impreso: ' + new Date().toLocaleString('es-VE');

  $('#dash-kpis').innerHTML = [
    tarjetaKPI('users', 'Personal activo', activos.length, `${ausentesHoy} de vacaciones/permiso hoy`, 'marca'),
    tarjetaKPI('user-check', 'Asistencia', fmtPct(t.pctAsistencia), `${t.asistidosLab} de ${Math.max(0, t.esperados - t.justificados)} jornadas esperadas`, 'verde'),
    tarjetaKPI('timer', 'Puntualidad', fmtPct(t.pctPuntualidad), `${t.tardes} llegada${t.tardes === 1 ? '' : 's'} tarde · ${fmtMin(t.minRetraso)}`, 'ambar'),
    tarjetaKPI('user-x', 'Ausencias injustificadas', t.ausencias, `${t.justificados} justificadas · del ${esc(fmtFechaCorta(f.desde))} al ${esc(fmtFechaCorta(f.hasta > hoyStr() ? hoyStr() : f.hasta))}${t.pendientes ? ` · ${t.pendientes} sin marcar aún hoy` : ''} (domingos no cuentan)`, 'rosa'),
    tarjetaKPI('hourglass', 'Horas extra (netas)', fmtHoras(t.minExtra), `${t.conExtra} empleado${t.conExtra === 1 ? '' : 's'} · ${fmtHoras(t.minRetraso)} de retraso acumulado`, 'violeta'),
    tarjetaKPI('clock', 'Horas trabajadas', fmtHoras(t.minTrabajados), `${t.asistidos ? fmtHoras(t.minTrabajados / t.asistidos) : '0 h'} promedio por jornada${t.sinSalida ? ` · ${t.sinSalida} sin salida` : ''}`, 'azul'),
    tarjetaKPI('wallet', `Nómina estimada · ${nombreMes}`, fmtDinero(nomina), `${semanasMes} ${DIAS_SEMANA[diaPago]} × ${fmtDinero(semanal)} semanales`, 'gris'),
    tarjetaKPI('trending-up', 'Rotación', fmtPct(rot.pct), `${rot.ingresos} ingreso${rot.ingresos === 1 ? '' : 's'} · ${rot.egresos} egreso${rot.egresos === 1 ? '' : 's'}`, 'gris')
  ].join('');

  // Gráfico de asistencia
  const ser = agruparSerie(k.diario, k.fechas);
  $('#dash-agrupado').textContent = ser.modo;
  grafico('ch-diario', {
    type: 'bar',
    data: {
      labels: ser.labels,
      datasets: [
        { label: 'A tiempo', data: ser.series.map(s => s.aTiempo), backgroundColor: COLORES.aTiempo, borderRadius: 6, borderSkipped: false, stack: 'a' },
        { label: 'Tarde', data: ser.series.map(s => s.tarde), backgroundColor: COLORES.tarde, borderRadius: 6, borderSkipped: false, stack: 'a' },
        { label: 'Justificado', data: ser.series.map(s => s.justificado), backgroundColor: COLORES.justificado, borderRadius: 6, borderSkipped: false, stack: 'a' },
        { label: 'Ausente', data: ser.series.map(s => s.ausente), backgroundColor: COLORES.ausente, borderRadius: 6, borderSkipped: false, stack: 'a' }
      ]
    },
    options: baseOpciones({ scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, beginAtZero: true, ticks: { precision: 0 } } } })
  });

  // Distribución por departamento
  const dist = {};
  activos.forEach(e => { const d = e.Departamento || 'Sin departamento'; dist[d] = (dist[d] || 0) + 1; });
  const dl = Object.keys(dist).sort((a, b) => dist[b] - dist[a]);
  grafico('ch-deptos', {
    type: 'doughnut',
    data: { labels: dl, datasets: [{ data: dl.map(d => dist[d]), backgroundColor: dl.map((_, i) => colorSerie(i)), borderWidth: 3, borderColor: temaOscuro() ? '#131c31' : '#fff', hoverOffset: 10, borderRadius: 6 }] },
    options: baseOpciones({ cutout: '62%', plugins: { legend: { position: 'right', labels: { usePointStyle: true, boxWidth: 8, font: { size: 11 } } } } })
  });

  const pd = k.porDepto.filter(d => d.n > 0);
  grafico('ch-puntualidad', {
    type: 'bar',
    data: { labels: pd.map(d => d.depto), datasets: [{ label: 'Puntualidad %', data: pd.map(d => d.pctPuntualidad === null ? 0 : Math.round(d.pctPuntualidad)), backgroundColor: pd.map((d, i) => colorSerie(i)), borderRadius: 8, borderSkipped: false }] },
    options: baseOpciones({ indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { min: 0, max: 100, ticks: { callback: v => v + '%' } }, y: { grid: { display: false } } } })
  });
  grafico('ch-extras', {
    type: 'bar',
    data: { labels: pd.map(d => d.depto), datasets: [
      { label: 'Horas extra (netas)', data: pd.map(d => +(d.minExtra / 60).toFixed(1)), backgroundColor: COLORES.extra, borderRadius: 8, borderSkipped: false },
      { label: 'Horas de retraso', data: pd.map(d => +(d.minRetraso / 60).toFixed(1)), backgroundColor: COLORES.retraso, borderRadius: 8, borderSkipped: false }
    ] },
    options: baseOpciones({ scales: { x: { grid: { display: false }, ticks: { maxRotation: 45, minRotation: 0, font: { size: 10 } } }, y: { beginAtZero: true, ticks: { callback: v => v + ' h' } } } })
  });

  pintarAlertas(f.depto, f.q);
  pintarEmpleadoMesDash();
  pintarManualesDashboard(asistencia, new Set(emps.map(e => e.ID)));

  renderTabla('dash-tabla-deptos', 't-dash-deptos', [
    { t: 'Departamento', v: d => `<b>${esc(d.depto)}</b>`, s: d => d.depto, c: d => d.depto },
    { t: 'Empleados', v: d => d.n, s: d => d.n, c: d => d.n, cls: 'text-right' },
    { t: 'Asistencia', v: d => `<span class="${colorPuntaje(d.pctAsistencia)} font-semibold">${fmtPct(d.pctAsistencia)}</span>`, s: d => d.pctAsistencia, c: d => pctCSV(d.pctAsistencia), cls: 'text-right' },
    { t: 'Puntualidad', v: d => `<span class="${colorPuntaje(d.pctPuntualidad)} font-semibold">${fmtPct(d.pctPuntualidad)}</span>`, s: d => d.pctPuntualidad, c: d => pctCSV(d.pctPuntualidad), cls: 'text-right' },
    { t: 'Retrasos', v: d => d.tardes, s: d => d.tardes, c: d => d.tardes, cls: 'text-right' },
    { t: 'Horas retraso', v: d => d.minRetraso ? `<span class="text-marca-700 font-semibold">${fmtHoras(d.minRetraso)}</span>` : '—', s: d => d.minRetraso, c: d => hCSV(d.minRetraso), cls: 'text-right' },
    { t: 'Ausencias', v: d => d.ausencias, s: d => d.ausencias, c: d => d.ausencias, cls: 'text-right' },
    { t: 'Justificadas', v: d => d.justificados, s: d => d.justificados, c: d => d.justificados, cls: 'text-right' },
    { t: 'Horas trabajadas', v: d => fmtHoras(d.minTrabajados), s: d => d.minTrabajados, c: d => hCSV(d.minTrabajados), cls: 'text-right' },
    { t: 'Horas extra', v: d => d.minExtra ? `<span class="text-navy-700 font-semibold">${fmtHoras(d.minExtra)}</span>` : '—', s: d => d.minExtra, c: d => hCSV(d.minExtra), cls: 'text-right' },
    { t: 'Desempeño', v: d => `<span class="${colorPuntaje(d.evalProm)} font-semibold">${d.evalProm === null ? '—' : fmtNum(d.evalProm)}</span>`, s: d => d.evalProm, c: d => d.evalProm === null ? '' : d.evalProm.toFixed(1).replace('.', ','), cls: 'text-right' }
  ], k.porDepto, { vacio: 'No hay empleados para estos filtros.' });

  renderTabla('dash-tabla-emp', 't-dash-emp', [
    { t: 'Empleado', v: r => `<button data-acc="ver-expediente" data-id="${esc(r.e.ID)}" class="font-semibold text-navy-900 hover:text-marca-700 text-left">${esc(nombreCompleto(r.e))}</button><div class="text-xs text-slate-400">${esc(r.e.Cargo || '')}</div>`, s: r => nombreCompleto(r.e), c: r => nombreCompleto(r.e) },
    { t: 'Cédula', v: r => esc(r.e.Cedula), c: r => r.e.Cedula },
    { t: 'Departamento', v: r => esc(r.e.Departamento), s: r => r.e.Departamento, c: r => r.e.Departamento },
    { t: 'Jornadas', v: r => r.esperados, s: r => r.esperados, c: r => r.esperados, cls: 'text-right' },
    { t: 'Asistidas', v: r => textoAsistidas(r), s: r => r.asistidosLab, c: r => `${r.asistidosLab} de ${r.laborables}`, cls: 'text-right whitespace-nowrap' },
    { t: 'Ausencias', v: r => r.ausencias ? `<span class="text-rose-600 font-semibold" title="${esc(r.fechasAusente.map(fmtFecha).join(', '))}">${r.ausencias}</span>` : '0', s: r => r.ausencias, c: r => r.ausencias, cls: 'text-right' },
    { t: 'Justif.', v: r => r.justificados, s: r => r.justificados, c: r => r.justificados, cls: 'text-right' },
    { t: 'Retrasos', v: r => r.tardes ? `<span class="text-amber-600 font-semibold">${r.tardes}</span> <span class="text-xs text-slate-400">(${fmtMin(r.minRetraso)})</span>` : '0', s: r => r.minRetraso, c: r => r.tardes, cls: 'text-right whitespace-nowrap' },
    { t: 'Horas retraso', v: r => r.minRetraso ? `<span class="text-marca-700 font-semibold">${fmtHoras(r.minRetraso)}</span>` : '—', s: r => r.minRetraso, c: r => hCSV(r.minRetraso), cls: 'text-right whitespace-nowrap' },
    { t: 'Horas trab.', v: r => fmtHoras(r.minTrabajados), s: r => r.minTrabajados, c: r => hCSV(r.minTrabajados), cls: 'text-right whitespace-nowrap' },
    { t: 'Horas extra', v: r => r.minExtra ? `<b class="text-navy-700">${fmtHoras(r.minExtra)}</b>` : '—', s: r => r.minExtra, c: r => hCSV(r.minExtra), cls: 'text-right whitespace-nowrap' },
    { t: 'Asistencia', v: r => `<span class="${colorPuntaje(r.pctAsistencia)} font-semibold">${fmtPct(r.pctAsistencia)}</span>`, s: r => r.pctAsistencia, c: r => pctCSV(r.pctAsistencia), cls: 'text-right' },
    { t: 'Puntualidad', v: r => `<span class="${colorPuntaje(r.pctPuntualidad)} font-semibold">${fmtPct(r.pctPuntualidad)}</span>`, s: r => r.pctPuntualidad, c: r => pctCSV(r.pctPuntualidad), cls: 'text-right' },
    { t: 'Desempeño', v: r => `<span class="${colorPuntaje(r.evalProm)} font-semibold">${r.evalProm === null ? '—' : fmtNum(r.evalProm)}</span>`, s: r => r.evalProm, c: r => r.evalProm === null ? '' : r.evalProm.toFixed(1).replace('.', ','), cls: 'text-right' }
  ], k.filas, { vacio: 'No hay empleados para estos filtros.' });
  iconos();
}

/* ---------- Marcajes manuales y justificativos en el dashboard ---------- */
const esManual = a => a.Origen && a.Origen !== 'GPS';
function insigniaJustificativo(a) {
  if (!esManual(a)) return '<span class="text-slate-300">—</span>';
  const j = a.Justificativo || 'Sin justificativo (registro antiguo)';
  const clip = a.SoporteFileID ? `<button data-acc="ver-soporte" data-id="${esc(a.ID)}" class="ml-1 text-navy-700 hover:text-marca-700" title="Ver soporte"><i data-lucide="paperclip" class="w-4 h-4 inline"></i></button>` : '';
  return `<span class="insignia bg-oro-100 text-oro-700" title="${esc(a.Observacion || '')}">${esc(j)}</span>${clip}`;
}

function pintarManualesDashboard(asistencia, ids) {
  const lista = asistencia.filter(a => esManual(a) && ids.has(a.EmpleadoID))
    .map(a => Object.assign({ _e: empPorId(a.EmpleadoID) || { Nombres: a.Email, Apellidos: '' } }, a))
    .sort((a, b) => a.Fecha < b.Fecha ? 1 : -1);
  const conteo = {};
  lista.forEach(a => { const j = a.Justificativo || 'Sin justificativo (registro antiguo)'; conteo[j] = (conteo[j] || 0) + 1; });
  const etq = Object.keys(conteo).sort((a, b) => conteo[b] - conteo[a]);
  grafico('ch-justif', {
    type: 'bar',
    data: { labels: etq, datasets: [{ label: 'Marcajes', data: etq.map(j => conteo[j]), backgroundColor: etq.map((_, i) => colorSerie(i + 3)), borderRadius: 8, borderSkipped: false }] },
    options: baseOpciones({ indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, ticks: { precision: 0 } }, y: { grid: { display: false }, ticks: { font: { size: 10 } } } } })
  });
  renderTabla('dash-manuales', 't-dash-manuales', [
    { t: 'Fecha', v: a => `<span class="cap1">${esc(fmtFechaCorta(a.Fecha))}</span>`, s: a => a.Fecha, c: a => a.Fecha },
    { t: 'Empleado', v: a => `<button data-acc="ver-expediente" data-id="${esc(a.EmpleadoID)}" class="font-semibold text-slate-800 hover:text-marca-700 text-left">${esc(nombreCompleto(a._e))}</button><div class="text-xs text-slate-400">${esc(a._e.Departamento || '')}</div>`, s: a => nombreCompleto(a._e), c: a => nombreCompleto(a._e) },
    { t: 'Departamento', v: a => esc(a._e.Departamento), c: a => a._e.Departamento, cls: 'hidden' },
    { t: 'Horario', v: a => `${fmtHora(a.Entrada)} → ${esc(fmtSalida(a))}`, c: a => `${fmtHora(a.Entrada)} - ${fmtSalida(a)}` },
    { t: 'Justificativo', v: a => insigniaJustificativo(a), s: a => a.Justificativo || '', c: a => a.Justificativo || 'Sin justificativo' },
    { t: 'Detalle', v: a => `<span class="text-xs text-slate-500">${esc(a.Observacion)}</span>`, c: a => a.Observacion, cls: 'envolver' },
    { t: 'Vía', v: a => a.SolicitudID ? '<span class="insignia bg-navy-50 text-navy-700">Solicitud</span>' : '<span class="insignia bg-slate-100 text-slate-600">RRHH</span>', c: a => a.SolicitudID ? 'Solicitud del empleado' : 'Registro de RRHH' },
    { t: 'Soporte', v: a => a.SoporteFileID ? 'Sí' : 'No', c: a => a.SoporteFileID ? 'Sí' : 'No', cls: 'hidden' }
  ], lista, { vacio: 'No hubo marcajes manuales en este período.' });
}

/** Próximo cumpleaños de un empleado: { fecha, dias, edad }. */
function proximoCumple(e, hoy = hoyStr()) {
  if (!/^\d{4}-\d{2}-\d{2}/.test(String(e.FechaNacimiento || ''))) return null;
  const md = e.FechaNacimiento.slice(5, 10) === '02-29' ? '02-28' : e.FechaNacimiento.slice(5, 10);
  let fecha = hoy.slice(0, 4) + '-' + md;
  if (fecha < hoy) fecha = (Number(hoy.slice(0, 4)) + 1) + '-' + md;
  return { fecha, dias: Math.round((aFecha(fecha) - aFecha(hoy)) / 864e5), edad: Number(fecha.slice(0, 4)) - Number(e.FechaNacimiento.slice(0, 4)) };
}

function pintarAlertas(depto, q) {
  const hoy = hoyStr(), en30 = sumarDias(hoy, 30), en7 = sumarDias(hoy, 7);
  const emps = S.empleados.filter(e => e.Estado !== 'Inactivo' && (!depto || e.Departamento === depto) && coincide(e, q));
  const ids = new Set(emps.map(e => e.ID));
  const a = [];
  const item = (icono, color, titulo, detalle, id, acc = `data-acc="ver-expediente" data-id="${esc(id)}"`) => a.push({ icono, color, titulo, detalle, id, acc });
  (S.accesos || []).filter(x => x.Estado === 'Pendiente' && (!depto || x.Departamento === depto)).forEach(x =>
    item('user-plus', 'ambar', `Solicitud de acceso: ${x.Nombres} ${x.Apellidos}`, `${x.Departamento} · ${x.Email}`, '', 'data-acc="nav" data-sec="empleados"'));
  const ses = S.sesion;
  if (ses.pedidosPorRevisar) item('search-check', ses.revisionAtrasada ? 'rosa' : 'ambar', `${ses.pedidosPorRevisar} trabajo${ses.pedidosPorRevisar === 1 ? '' : 's'} por revisar`, ses.revisionAtrasada ? `${ses.revisionAtrasada} lleva${ses.revisionAtrasada === 1 ? '' : 'n'} más de ${ses.horasRevision} h esperando: la producción está detenida` : 'Revísalos para que el pedido pase al siguiente departamento', '', 'data-acc="nav" data-sec="pedidos"');
  if (ses.consultasExtraPendientes) item('timer', 'ambar', `${ses.consultasExtraPendientes} consulta${ses.consultasExtraPendientes === 1 ? '' : 's'} de horas extra`, 'Personas que pidieron consultar sus horas extra', '', 'data-acc="nav" data-sec="horas-extra"');
  if (ses.materialPendiente) item('wrench', 'ambar', `${ses.materialPendiente} alerta${ses.materialPendiente === 1 ? '' : 's'} de material faltante`, 'Departamentos que necesitan material', '', 'data-acc="nav" data-sec="materiales"');
  if (ses.pedidosPorAutorizar) item('package', 'ambar', `${ses.pedidosPorAutorizar} pedido${ses.pedidosPorAutorizar === 1 ? '' : 's'} por autorizar`, 'Ventas espera tu autorización para pasar a producción', '', 'data-acc="nav" data-sec="pedidos"');
  if (ses.constanciasPendientes) item('file-badge', 'ambar', `${ses.constanciasPendientes} constancia${ses.constanciasPendientes === 1 ? '' : 's'} por aprobar`, 'Solicitadas desde la app', '', 'data-acc="nav" data-sec="constancias"');
  if (ses.postulacionesNuevas) item('globe', 'marca', `${ses.postulacionesNuevas} postulación${ses.postulacionesNuevas === 1 ? '' : 'es'} nueva${ses.postulacionesNuevas === 1 ? '' : 's'} del portal`, 'Trabaja con nosotros', '', 'data-acc="nav" data-sec="curriculums"');
  S.solicitudes.filter(x => x.Estado === 'Pendiente' && ids.has(x.EmpleadoID)).forEach(x =>
    item('clipboard-pen', 'ambar', `Marcaje por aprobar: ${nombreCompleto(empPorId(x.EmpleadoID))}`, `${fmtFecha(x.Fecha)} · ${x.Justificativo}`, x.EmpleadoID, 'data-acc="nav" data-sec="asistencia"'));

  emps.forEach(e => {
    if (e.FinContrato && e.FinContrato < hoy) item('file-x', 'rosa', `Contrato vencido: ${nombreCompleto(e)}`, `Venció el ${fmtFecha(e.FinContrato)}`, e.ID);
    else if (e.FinContrato && e.FinContrato <= en30) item('file-clock', 'ambar', `Contrato por vencer: ${nombreCompleto(e)}`, `Vence el ${fmtFecha(e.FinContrato)}`, e.ID);
    const v = saldoVacaciones(e);
    if (v && v.pendientes >= 30) item('sun', 'azul', `Vacaciones acumuladas: ${nombreCompleto(e)}`, `${v.pendientes} días pendientes por disfrutar`, e.ID);
    // La cédula es femenina ("vencida") y el RIF masculino ("vencido")
    [['Cédula', e.CedulaVencimiento, 'vencida'], ['RIF', e.RifVencimiento, 'vencido']].forEach(([doc, f, vencidoTxt]) => {
      const st = estadoDoc(f);
      if (st === 'vencido') item('id-card', 'rosa', `${doc} ${vencidoTxt}: ${nombreCompleto(e)}`, `Venció el ${fmtFecha(f)}. Pide el documento actualizado.`, e.ID);
      else if (st === 'por vencer') item('id-card', 'ambar', `${doc} por vencer: ${nombreCompleto(e)}`, `Vence el ${fmtFecha(f)}`, e.ID);
    });
    if (!e.Email) item('mail-x', 'gris', `Sin correo registrado: ${nombreCompleto(e)}`, 'No podrá marcar asistencia', e.ID);
    const pc = proximoCumple(e, hoy);
    if (pc && pc.dias <= 15) item('cake', 'violeta', `Cumpleaños: ${nombreCompleto(e)} cumple ${pc.edad} años`, pc.dias === 0 ? '¡Hoy!' : `${fmtFecha(pc.fecha)} · ${cuando(pc.dias).toLowerCase()}`, e.ID);
  });
  S.permisos.filter(p => ids.has(p.EmpleadoID)).forEach(p => {
    const e = empPorId(p.EmpleadoID);
    if (p.Estado === 'Pendiente') item('hourglass', 'ambar', `Permiso por aprobar: ${nombreCompleto(e)}`, `${p.Tipo} · ${fmtFecha(p.FechaInicio)} al ${fmtFecha(p.FechaFin)}${p.Origen === 'EMPLEADO' ? ' · desde el celular' : ''}`, e.ID, 'data-acc="nav" data-sec="permisos"');
    else if (p.Estado === 'Aprobado' && p.FechaInicio <= hoy && p.FechaFin >= hoy) item('calendar-check', 'azul', `Hoy de ${p.Tipo.toLowerCase()}: ${nombreCompleto(e)}`, `Hasta el ${fmtFecha(p.FechaFin)}`, e.ID);
    else if (p.Estado === 'Aprobado' && p.Tipo === 'Vacaciones' && p.FechaInicio > hoy && p.FechaInicio <= en7) item('plane', 'marca', `Vacaciones próximas: ${nombreCompleto(e)}`, `Desde el ${fmtFecha(p.FechaInicio)}`, e.ID);
  });

  const colores = { rosa: 'bg-rose-50 text-rose-600', ambar: 'bg-oro-100 text-oro-700', azul: 'bg-navy-50 text-navy-700',
    gris: 'bg-slate-100 text-slate-500', violeta: 'bg-violet-50 text-violet-600', marca: 'bg-marca-50 text-marca-700' };
  const orden = { rosa: 0, ambar: 1, azul: 2, marca: 3, violeta: 4, gris: 5 };
  a.sort((x, y) => orden[x.color] - orden[y.color]);
  $('#dash-alertas-total').textContent = a.length;
  S.alertasN = a.length; pintarFranjaPendientes();
  $('#dash-alertas').innerHTML = a.length ? a.map(x => `
    <button ${x.acc} class="w-full text-left flex items-start gap-3 rounded-xl p-2.5 hover:bg-slate-50">
      <span class="h-8 w-8 rounded-lg ${colores[x.color]} flex items-center justify-center shrink-0"><i data-lucide="${x.icono}" class="w-4 h-4"></i></span>
      <span class="min-w-0"><span class="block text-sm font-medium text-slate-800">${esc(x.titulo)}</span><span class="block text-xs text-slate-500">${esc(x.detalle)}</span></span>
    </button>`).join('') : '<p class="text-sm text-slate-400 text-center py-8">Sin alertas. ¡Todo en orden!</p>';
}

/* ======================= 13. EMPLEADOS ======================= */
async function cargarEmpleados(forzar = false) {
  try { await asegurarStore(null, null, { forzar }); } catch (e) { return toast(e.message, 'error'); }
  pintarEmpleados();
  pintarAccesos();
}

function pintarAccesos() {
  const pend = (S.accesos || []).filter(x => x.Estado === 'Pendiente')
    .sort((a, b) => a.Creado < b.Creado ? -1 : 1);
  actualizarInsignia(pend.length, 'empleados');
  $('#acc-panel').classList.toggle('hidden', !pend.length);
  $('#acc-total').textContent = `${pend.length} pendiente${pend.length === 1 ? '' : 's'}`;
  renderTabla('acc-tabla', 't-accesos', [
    { t: 'Persona', v: x => `<b>${esc(x.Nombres)} ${esc(x.Apellidos)}</b><div class="text-xs text-slate-400">${esc(x.Email)}</div>`, s: x => x.Nombres },
    { t: 'Cédula', v: x => esc(x.Cedula) },
    { t: 'Nacimiento', v: x => fmtFecha(x.FechaNacimiento) },
    { t: 'Departamento', v: x => esc(x.Departamento), s: x => x.Departamento },
    { t: 'Teléfono', v: x => esc(x.Telefono || '—') },
    { t: 'Enviada', v: x => `<span class="text-xs text-slate-500">${esc(String(x.Creado).slice(0, 16))}</span>`, s: x => x.Creado },
    { t: 'Observación', v: x => (x.Nota || x.NotaTelefono) ? [x.Nota, x.NotaTelefono].filter(Boolean).map(n => `<p class="text-xs font-semibold text-amber-700">${esc(n)}</p>`).join('') : '<span class="text-xs text-emerald-600">Sin coincidencias</span>', cls: 'envolver' },
    { t: '', v: x => `<div class="flex justify-end gap-1 solo-rrhh whitespace-nowrap">
        <button data-acc="revisar-solicitud-acceso" data-id="${esc(x.ID)}" class="btn btn-sm bg-emerald-50 text-emerald-700 hover:bg-emerald-100"><i data-lucide="user-check" class="w-4 h-4"></i>Revisar y aprobar</button>
        <button data-acc="rechazar-acceso" data-id="${esc(x.ID)}" class="btn btn-sm bg-rose-50 text-rose-700 hover:bg-rose-100"><i data-lucide="x" class="w-4 h-4"></i>Rechazar</button></div>`, cls: 'text-right' }
  ], pend, { pie: false });
}

function revisarAcceso(id) {
  const x = (S.accesos || []).find(a => a.ID === id);
  if (!x) return toast('Solicitud no encontrada.', 'error');
  formEmpleado(null, {
    acceso: x,
    base: { Nombres: x.Nombres, Apellidos: x.Apellidos, Cedula: x.Cedula, FechaNacimiento: x.FechaNacimiento,
      Departamento: x.Departamento, Telefono: x.Telefono, Email: x.Email, Sexo: x.Sexo }
  });
}

async function rechazarAcceso(id) {
  const x = (S.accesos || []).find(a => a.ID === id);
  const motivo = await dialogo({ titulo: 'Rechazar solicitud de acceso', mensaje: `${x ? x.Nombres + ' ' + x.Apellidos : 'La persona'} verá este motivo al iniciar sesión y podrá enviar una nueva solicitud.`,
    boton: 'Rechazar', peligro: true, conTexto: true, placeholder: 'Ej.: No trabajas en Sumanpek / La cédula no coincide.' });
  if (!motivo) return;
  try {
    await api('resolverAcceso', { id, decision: 'Rechazada', comentario: motivo }, { texto: 'Rechazando…' });
    toast('Solicitud rechazada.', 'ok');
    cargarEmpleados(true);
  } catch (e) { toast(e.message, 'error', 6000); }
}

async function vincularAcceso(id, empId) {
  const emp = empPorId(empId);
  if (!await dialogo({ titulo: 'Vincular correo', mensaje: `El correo se agregará al expediente existente ${empId}${emp ? ' (' + nombreCompleto(emp) + ')' : ''}, sin crear uno nuevo.`, boton: 'Vincular' })) return;
  try {
    await api('resolverAcceso', { id, decision: 'Aprobada', vincularA: empId }, { texto: 'Vinculando…' });
    toast('Correo vinculado. La persona ya puede entrar.', 'ok', 6000);
    cerrarModal(); invalidarCache(); cargarEmpleados(true);
  } catch (e) { toast(e.message, 'error', 6000); }
}

function pintarEmpleados() {
  const q = $('#emp-buscar').value.trim(), dep = $('#emp-depto').value, est = $('#emp-estado').value;
  const lista = S.empleados.filter(e => coincide(e, q) && (!dep || e.Departamento === dep) && (!est || e.Estado === est)).sort(ordenarNombre);
  const activos = S.empleados.filter(e => e.Estado !== 'Inactivo').length;
  $('#emp-subtitulo').textContent = `${activos} activos · ${S.empleados.length} expedientes en total`;
  $('#print-detalle').textContent = `Listado de empleados · ${lista.length} registros · Impreso: ${new Date().toLocaleString('es-VE')}`;
  renderTabla('emp-tabla', 't-empleados', [
    { t: 'Empleado', v: e => `<div class="flex items-center gap-3">${avatarHTML(e.FotoMini, nombreCompleto(e))}<div><button data-acc="ver-expediente" data-id="${esc(e.ID)}" class="font-semibold text-slate-800 hover:text-marca-700 text-left">${esc(nombreCompleto(e))}</button><div class="text-xs text-slate-400">${esc(e.Email || 'sin correo')}</div></div></div>`, s: e => nombreCompleto(e), c: e => nombreCompleto(e) },
    { t: 'ID', v: e => `<span class="text-xs font-mono text-slate-500">${esc(e.ID)}</span>`, s: e => e.ID, c: e => e.ID },
    { t: 'Cédula', v: e => esc(e.Cedula), s: e => e.Cedula, c: e => e.Cedula },
    { t: 'Departamento', v: e => esc(e.Departamento), s: e => e.Departamento, c: e => e.Departamento },
    { t: 'Cargo', v: e => esc(e.Cargo || '—'), s: e => e.Cargo, c: e => e.Cargo },
    { t: 'Edad', v: e => edad(e.FechaNacimiento) ?? '—', s: e => edad(e.FechaNacimiento), c: e => edad(e.FechaNacimiento) ?? '', cls: 'text-right' },
    { t: 'Ingreso', v: e => fmtFecha(e.FechaIngreso), s: e => e.FechaIngreso, c: e => e.FechaIngreso },
    { t: 'Estado', v: e => insigniaEstado(e.Estado), s: e => e.Estado, c: e => e.Estado },
    { t: 'Teléfono', v: e => esc(e.Telefono || '—'), c: e => e.Telefono, cls: 'hidden xl:table-cell' },
    { t: 'Correo', v: e => esc(e.Email), c: e => e.Email, cls: 'hidden' },
    { t: 'Salario semanal', v: e => esc(e.SalarioSemanal), c: e => String(e.SalarioSemanal || '').replace('.', ','), cls: 'hidden' },
    { t: 'Tipo de sangre', v: e => esc(e.TipoSangre), c: e => e.TipoSangre, cls: 'hidden' },
    { t: 'Alergias', v: e => esc(e.Alergias), c: e => e.Alergias, cls: 'hidden' },
    { t: 'Condiciones especiales', v: e => esc(e.CondicionesEspeciales), c: e => e.CondicionesEspeciales, cls: 'hidden' },
    { t: 'Tipo contrato', v: e => esc(e.TipoContrato), c: e => e.TipoContrato, cls: 'hidden' },
    { t: 'Fin contrato', v: e => esc(e.FinContrato), c: e => e.FinContrato, cls: 'hidden' },
    { t: 'Rol', v: e => esc(e.Rol), c: e => e.Rol, cls: 'hidden' },
    { t: '', v: e => `<div class="flex justify-end gap-1 no-print">
        <button data-acc="ver-expediente" data-id="${esc(e.ID)}" class="btn-fantasma btn-sm" title="Ver expediente"><i data-lucide="folder-open" class="w-4 h-4"></i></button>
        <button data-acc="editar-empleado" data-id="${esc(e.ID)}" class="btn-fantasma btn-sm solo-rrhh" title="Editar"><i data-lucide="pencil" class="w-4 h-4"></i></button></div>`, cls: 'text-right' }
  ], lista, { vacio: S.empleados.length ? 'Ningún empleado coincide con la búsqueda.' : 'Aún no hay empleados. Pulsa "Nuevo empleado" para comenzar.' });
}

function formEmpleado(id = null, { acceso = null, base = {}, cv = null } = {}) {
  const e = id ? empPorId(id) : Object.assign({ Estado: 'Activo', Rol: 'EMPLEADO', TipoContrato: 'Tiempo indeterminado', FechaIngreso: hoyStr() }, base);
  if (!e) return toast('Empleado no encontrado.', 'error');
  const c = (name, label, type = 'text', extra = '') =>
    `<div><label class="etiqueta">${label}</label><input name="${name}" type="${type}" class="campo" value="${esc(e[name] || '')}" ${extra}></div>`;
  const s = (name, label, lista, extra = '') =>
    `<div><label class="etiqueta">${label}</label><select name="${name}" class="campo" ${extra}>${opciones(lista, e[name] || '')}</select></div>`;
  const cat = S.sesion.catalogos;
  const volver = S.exp && S.exp.empleado.ID === id ? (() => verExpediente(id, S.expTab)) : null;
  abrirModal({
    titulo: acceso ? `Aprobar acceso: ${nombreCompleto(e)}` : id ? `Editar: ${nombreCompleto(e)}` : 'Nuevo empleado',
    ancho: 'sm:max-w-3xl',
    volver,
    cuerpo: `${acceso ? `<div class="mb-5 rounded-xl bg-navy-50 border border-navy-100 px-4 py-3 text-sm text-navy-900">
        <b>Verifica los datos que envió la persona</b> (nombre, cédula, fecha de nacimiento y departamento) y completa el resto del expediente.
        Al guardar se crea el expediente y podrá entrar con <b>${esc(acceso.Email)}</b>.
        ${acceso.Nota ? `<p class="mt-2 font-semibold text-amber-700">${esc(acceso.Nota)}</p>
          ${/(E\d+)/.test(acceso.Nota) && /sin correo\)$/.test(acceso.Nota) ? `<button type="button" data-acc="vincular-acceso" data-id="${esc(acceso.ID)}" data-emp="${esc(acceso.Nota.match(/(E\d+)/)[1])}" class="btn btn-sm mt-2 bg-white border border-navy-200 text-navy-900 hover:bg-navy-50"><i data-lucide="link" class="w-4 h-4"></i>Es la misma persona: vincular el correo a ${esc(acceso.Nota.match(/(E\d+)/)[1])}</button>`
            : '<p class="mt-1 text-xs text-amber-700">Ese expediente ya tiene su propio correo. Si es la misma persona, lo correcto es <b>rechazar</b> esta solicitud indicándole qué correo usar.</p>'}` : ''}
      </div>` : ''}
      ${cv ? `<div class="mb-5 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">Datos tomados del currículum de <b>${esc(cv.Nombres + ' ' + (cv.Apellidos || ''))}</b>. Completa el resto: al guardar, el currículum queda como <b>Contratado</b> y sus archivos (currículum${cv && cv.CedulaFileID ? ', cédula y RIF' : ''}) se copian al expediente.${cv && cv.LecturaDocs ? `<br><b>Lectura de documentos:</b> ${esc(cv.LecturaDocs)}` : ''}</div>` : ''}
      <form id="f-empleado" class="space-y-6" autocomplete="off" ${acceso ? `data-acceso="${esc(acceso.ID)}"` : ''} ${cv ? `data-cv="${esc(cv.ID)}"` : ''}>
      <input type="hidden" name="ID" value="${esc(e.ID || '')}">
      <fieldset><legend class="text-sm font-bold text-marca-700 mb-3">Datos personales</legend>
        <div class="grid sm:grid-cols-2 gap-4">
          ${c('Nombres', 'Nombres *', 'text', 'required ' + ATRIB_NOMBRE)}${c('Apellidos', 'Apellidos *', 'text', 'required ' + ATRIB_NOMBRE)}
          ${campoCedulaHTML(e.Cedula)}
          <div class="grid grid-cols-2 gap-3">${c('FechaNacimiento', 'Fecha de nacimiento', 'date')}${s('Sexo', 'Sexo', [{ v: '', t: 'Sin indicar' }].concat(OPC_SEXO))}</div>
          ${c('Telefono', 'Teléfono', 'tel', 'data-tel inputmode="tel" placeholder="0412-1234567"')}
          ${c('Email', 'Correo de Google (Gmail) para iniciar sesión', 'email', acceso ? 'readonly style="background:#f8fafc;color:#64748b"' : 'placeholder="nombre@gmail.com"')}
          <div class="sm:col-span-2">${c('Direccion', 'Dirección de habitación')}</div>
        </div></fieldset>
      <fieldset><legend class="text-sm font-bold text-marca-700 mb-3">Datos laborales</legend>
        <div class="grid sm:grid-cols-3 gap-4">
          ${s('Departamento', 'Departamento *', e.Departamento && !S.sesion.departamentos.includes(e.Departamento) ? S.sesion.departamentos.concat([e.Departamento]) : S.sesion.departamentos, 'required')}${c('Cargo', 'Cargo')}${c('FechaIngreso', 'Fecha de ingreso *', 'date', 'required')}
          ${c('SalarioSemanal', `Salario semanal (${esc(S.sesion.moneda)})`, 'number', 'min="0" step="0.01"')}
          ${s('TipoContrato', 'Tipo de contrato', ['Tiempo indeterminado', 'Tiempo determinado', 'Por obra determinada', 'Pasantía', 'Honorarios profesionales'])}
          <div data-si="contrato">${c('FinContrato', 'Fin de contrato', 'date')}</div>
          ${s('Estado', 'Estado *', cat.estados, 'required')}
          <div data-si="egreso">${c('FechaEgreso', 'Fecha de egreso', 'date')}</div>
          ${s('Rol', 'Rol en el sistema', [{ v: 'EMPLEADO', t: 'Empleado (solo marcaje)' }, { v: 'DIRECCION', t: 'Dirección (ver todo)' }, { v: 'RRHH', t: 'RRHH (gestionar todo)' }])}
        </div></fieldset>
      <fieldset><legend class="text-sm font-bold text-marca-700 mb-1">Documentos de identidad</legend>
        <p class="text-xs text-slate-500 mb-3">Se llenan solos al subir la cédula o el RIF en PDF en "Documentos". Puedes corregirlos aquí.</p>
        <div class="grid sm:grid-cols-3 gap-4">
          ${c('CedulaExpedicion', 'Expedición de la cédula', 'date')}${c('CedulaVencimiento', 'Vencimiento de la cédula', 'date')}${c('RIF', 'RIF', 'text', 'placeholder="V-12345678-9" maxlength="14"')}
          ${c('RifVencimiento', 'Vencimiento del RIF', 'date')}<div class="sm:col-span-2">${c('DomicilioFiscal', 'Domicilio fiscal (según el RIF)', 'text', 'maxlength="250"')}</div>
        </div></fieldset>
      ${camposHorarioHTML(e)}
      <fieldset><legend class="text-sm font-bold text-marca-700 mb-3">Salud y datos complementarios</legend>
        <div class="grid sm:grid-cols-3 gap-4">
          ${s('TipoSangre', 'Tipo de sangre', OPC.sangre)}${s('EstadoCivil', 'Estado civil', OPC.civil)}${c('NumeroHijos', 'Número de hijos', 'number', 'min="0" step="1"')}
          <div class="sm:col-span-3">${c('Alergias', 'Alergias', 'text', 'placeholder="Ej.: Penicilina, mariscos… (vacío si no tiene)"')}</div>
          <div class="sm:col-span-3"><label class="etiqueta">Condiciones especiales</label><textarea name="CondicionesEspeciales" rows="2" class="campo" placeholder="Condiciones médicas, discapacidad, tratamientos, embarazo, restricciones laborales…">${esc(e.CondicionesEspeciales || '')}</textarea></div>
          ${s('NivelInstruccion', 'Nivel de instrucción', OPC.instruccion)}${s('TallaCamisa', 'Talla de camisa', OPC.camisa)}
          <div class="grid grid-cols-2 gap-3">${c('TallaPantalon', 'Talla pantalón')}${c('TallaCalzado', 'Talla calzado')}</div>
        </div></fieldset>
      <fieldset><legend class="text-sm font-bold text-marca-700 mb-3">Contacto de emergencia</legend>
        <div class="grid sm:grid-cols-3 gap-4">
          ${c('EmergenciaNombre', 'Nombre')}${c('EmergenciaTelefono', 'Teléfono', 'tel', 'data-tel inputmode="tel" placeholder="0412-1234567"')}${c('EmergenciaParentesco', 'Parentesco')}
        </div></fieldset>
      <div><label class="etiqueta">Notas internas</label><textarea name="Notas" rows="2" class="campo">${esc(e.Notas || '')}</textarea></div>
    </form>`,
    pie: `<button data-acc="cancelar-modal" class="btn-sec">Cancelar</button><button data-acc="guardar-empleado" class="btn-primario"><i data-lucide="check" class="w-4 h-4"></i>${acceso ? 'Aprobar y crear expediente' : 'Guardar'}</button>`
  });
  const form = $('#f-empleado');
  const condicionales = () => {
    $('[data-si="egreso"]', form).classList.toggle('hidden', form.Estado.value !== 'Inactivo');
    $('[data-si="contrato"]', form).classList.toggle('hidden', form.TipoContrato.value === 'Tiempo indeterminado');
  };
  form.Estado.addEventListener('change', condicionales);
  form.TipoContrato.addEventListener('change', condicionales);
  condicionales();
  prepararCamposHorario(form);
}

async function guardarEmpleado() {
  const form = $('#f-empleado');
  if (!form.reportValidity()) return;
  const datos = datosFormulario(form);
  if (!leerCamposHorario(form, datos)) return;
  try {
    let r;
    if (form.dataset.acceso) {
      const res = await api('resolverAcceso', { id: form.dataset.acceso, decision: 'Aprobada', empleado: datos }, { texto: 'Aprobando acceso…' });
      r = res.empleado;
      S.accesos = (S.accesos || []).filter(a => a.ID !== form.dataset.acceso);
      pintarAccesos();
      toast(`Acceso aprobado. ${nombreCompleto(r)} ya puede iniciar sesión.`, 'ok', 6000);
    } else {
      r = await api('guardarEmpleado', { empleado: datos }, { texto: 'Guardando expediente…' });
    }
    const antes = datos.ID ? empPorId(datos.ID) : null;
    const horarioCambio = antes && String(antes.HorarioEspecial || '') !== String(r.HorarioEspecial || '');
    const i = S.empleados.findIndex(e => e.ID === r.ID);
    if (i >= 0) S.empleados[i] = r; else S.empleados.push(r);
    invalidarCache();
    toast(datos.ID ? 'Expediente actualizado.' : `Empleado creado con ID ${r.ID}.`, 'ok');
    if (form.dataset.cv && S.cv) {
      const c = S.cv.curriculums.find(x => x.ID === form.dataset.cv);
      try {
        const rc = await api('guardarCurriculum', { curriculum: Object.assign({}, c, { Estado: 'Contratado', EmpleadoID: r.ID }) }, { texto: 'Actualizando currículum…' });
        Object.assign(c, rc);
        if (S.seccion === 'curriculums') pintarCurriculums();
      } catch (e2) { toast('El expediente se creó, pero no se pudo marcar el currículum: ' + e2.message, 'aviso', 8000); }
    }
    (r._avisos || []).forEach(a => toast(a, 'aviso', 9000));
    if (horarioCambio) await ofrecerRecalculoEmpleado(r);
    if (datos.ID && S.modalVolver) verExpediente(r.ID, S.expTab);
    else if (!datos.ID) verExpediente(r.ID, 'documentos');
    else cerrarModal();
    if (S.seccion === 'empleados') pintarEmpleados();
  } catch (e) { toast(e.message, 'error', 6000); }
}

/* ======================= 14. EXPEDIENTE DIGITAL ======================= */
async function verExpediente(id, tab = 'datos') {
  try {
    const d = await api('expediente', { id }, { texto: 'Abriendo expediente…' });
    const i = S.empleados.findIndex(e => e.ID === d.empleado.ID);
    if (i >= 0) S.empleados[i] = d.empleado; else S.empleados.push(d.empleado);
    const e = d.empleado;
    abrirModal({
      titulo: 'Expediente digital',
      ancho: 'sm:max-w-5xl',
      cuerpo: `
        <div class="flex flex-wrap items-center gap-4 mb-5">
          <div class="relative shrink-0">
            ${fotoValida(e.FotoMini) ? `<img src="data:image/jpeg;base64,${e.FotoMini}" alt="" class="h-16 w-16 rounded-2xl object-cover">`
              : `<div class="h-16 w-16 rounded-2xl bg-marca-700 text-white flex items-center justify-center text-xl font-extrabold">${esc(iniciales(nombreCompleto(e)))}</div>`}
            <button data-acc="cambiar-foto" data-id="${esc(e.ID)}" class="solo-rrhh no-print absolute -bottom-1 -right-1 h-7 w-7 rounded-full bg-oro-400 text-navy-950 flex items-center justify-center ring-2 ring-white" title="Cambiar foto"><i data-lucide="camera" class="w-3.5 h-3.5"></i></button>
          </div>
          <div class="flex-1 min-w-0">
            <div class="flex flex-wrap items-center gap-2"><h4 class="text-xl font-extrabold text-slate-900">${esc(nombreCompleto(e))}</h4>${insigniaEstado(e.Estado)}</div>
            <p class="text-sm text-slate-500">${esc([e.Cargo, e.Departamento].filter(Boolean).join(' · '))} · <span class="font-mono text-xs">${esc(e.ID)}</span> · C.I. ${esc(e.Cedula)}</p>
            ${alertasDocumentosHTML(e)}
            ${e.Alergias || e.CondicionesEspeciales ? `<p class="mt-1.5 inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700"><i data-lucide="heart-pulse" class="w-3.5 h-3.5"></i>${esc([e.Alergias ? 'Alergias: ' + e.Alergias : '', e.CondicionesEspeciales ? 'Condición especial registrada' : ''].filter(Boolean).join(' · '))}</p>` : ''}
          </div>
          <div class="flex gap-2 no-print">
            <button data-acc="reporte" data-id="${esc(e.ID)}" class="btn-sec btn-sm"><i data-lucide="file-text" class="w-4 h-4"></i>Reporte del mes</button>
            <button data-acc="imprimir-modal" class="btn-sec btn-sm"><i data-lucide="printer" class="w-4 h-4"></i>Imprimir</button>
            <button data-acc="editar-empleado" data-id="${esc(e.ID)}" class="btn-primario btn-sm solo-rrhh"><i data-lucide="pencil" class="w-4 h-4"></i>Editar</button>
          </div>
        </div>
        <div class="border-b border-slate-200 flex gap-1 overflow-x-auto scroll-fino mb-5 no-print">
          ${[['datos', 'Datos'], ['documentos', `Documentos (${d.documentos.length})`], ['permisos', 'Vacaciones y permisos'], ['asistencia', 'Asistencia'], ['evaluaciones', `Desempeño (${d.evaluaciones.length})`]]
            .map(([k, t]) => `<button data-acc="exp-tab" data-tab="${k}" class="pestana">${t}</button>`).join('')}
        </div>
        <div id="exp-contenido"></div>`
    });
    S.exp = d;
    pintarExpTab(tab);
  } catch (err) { toast(err.message, 'error'); }
}

function pintarExpTab(tab) {
  if (!S.exp) return;
  S.expTab = tab;
  $$('[data-acc="exp-tab"]').forEach(b => b.classList.toggle('activo', b.dataset.tab === tab));
  const fn = { datos: expDatos, documentos: expDocumentos, permisos: expPermisos, asistencia: expAsistencia, evaluaciones: expEvaluaciones }[tab];
  $('#exp-contenido').innerHTML = fn(S.exp);
  if (tab === 'asistencia') expAsistenciaGrafico(S.exp);
  iconos();
}

function campoLectura(t, v) {
  return `<div><p class="text-xs font-semibold text-slate-400 uppercase tracking-wide">${esc(t)}</p><p class="text-sm text-slate-800 mt-0.5 break-words">${v || '<span class="text-slate-300">—</span>'}</p></div>`;
}

function expDatos({ empleado: e }) {
  const antig = e.FechaIngreso ? (() => {
    const m = Math.max(0, Math.floor((aFecha(e.FechaEgreso || hoyStr()) - aFecha(e.FechaIngreso)) / (1000 * 60 * 60 * 24 * 30.4375)));
    return `${Math.floor(m / 12)} año(s) y ${m % 12} mes(es)`;
  })() : '';
  const bloque = (t, campos) => `<div class="tarjeta p-5"><h5 class="font-bold text-sm text-marca-700 mb-4">${t}</h5><div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">${campos.join('')}</div></div>`;
  return `<div class="space-y-4">
    ${bloque('Datos personales', [campoLectura('Cédula', esc(e.Cedula)), campoLectura('Fecha de nacimiento', e.FechaNacimiento ? `${fmtFecha(e.FechaNacimiento)} <span class="text-slate-500">(${edad(e.FechaNacimiento)} años)</span>` : ''),
      campoLectura('Teléfono', esc(e.Telefono)), campoLectura('Correo (inicio de sesión)', esc(e.Email)), campoLectura('Dirección', esc(e.Direccion))])}
    ${bloque('Datos laborales', [campoLectura('Departamento', esc(e.Departamento)), campoLectura('Cargo', esc(e.Cargo)),
      campoLectura('Fecha de ingreso', e.FechaIngreso ? fmtFecha(e.FechaIngreso) : ''), campoLectura('Antigüedad', antig),
      campoLectura('Tipo de contrato', esc(e.TipoContrato)),
      ...(e.TipoContrato && e.TipoContrato !== 'Tiempo indeterminado' ? [campoLectura('Fin de contrato', e.FinContrato ? fmtFecha(e.FinContrato) : '')] : []),
      campoLectura('Salario semanal', e.SalarioSemanal ? fmtDinero(e.SalarioSemanal) : ''),
      ...(e.Estado === 'Inactivo' ? [campoLectura('Fecha de egreso', e.FechaEgreso ? fmtFecha(e.FechaEgreso) : '')] : []),
      campoLectura('Rol en el sistema', esc(e.Rol)),
      campoLectura('Horario', textoHorario(e) ? `<span class="insignia bg-sky-50 text-sky-700">Especial</span> ${esc(textoHorario(e))}` : 'General de la empresa'),
      ...(e.PuedeCrearPedidos === 'SI' ? [campoLectura('Pedidos de clientes', 'Puede crearlos')] : [])])}
    ${bloque('Salud y datos complementarios', [campoLectura('Tipo de sangre', esc(e.TipoSangre)),
      campoLectura('Alergias', e.Alergias ? `<span class="font-semibold text-rose-700">${esc(e.Alergias)}</span>` : ''),
      campoLectura('Condiciones especiales', e.CondicionesEspeciales ? `<span class="whitespace-pre-line">${esc(e.CondicionesEspeciales)}</span>` : ''),
      campoLectura('Estado civil', esc(e.EstadoCivil)), campoLectura('Número de hijos', esc(e.NumeroHijos)),
      campoLectura('Nivel de instrucción', esc(e.NivelInstruccion)),
      campoLectura('Tallas (camisa · pantalón · calzado)', [e.TallaCamisa, e.TallaPantalon, e.TallaCalzado].some(Boolean) ? esc([e.TallaCamisa || '—', e.TallaPantalon || '—', e.TallaCalzado || '—'].join(' · ')) : '')])}
    ${bloque('Documentos de identidad', [campoLectura('Cédula', esc(e.Cedula)),
      campoLectura('Expedición de la cédula', e.CedulaExpedicion ? fmtFecha(e.CedulaExpedicion) : ''),
      campoLectura('Vencimiento de la cédula', fechaConEstado(e.CedulaVencimiento, '', true)), campoLectura('RIF', esc(e.RIF)),
      campoLectura('Vencimiento del RIF', fechaConEstado(e.RifVencimiento)), campoLectura('Domicilio fiscal', esc(e.DomicilioFiscal))])}
    ${bloque('Contacto de emergencia', [campoLectura('Nombre', esc(e.EmergenciaNombre)), campoLectura('Teléfono', esc(e.EmergenciaTelefono)), campoLectura('Parentesco', esc(e.EmergenciaParentesco))])}
    ${e.Notas ? `<div class="tarjeta p-5"><h5 class="font-bold text-sm text-marca-700 mb-2">Notas internas</h5><p class="text-sm whitespace-pre-line">${esc(e.Notas)}</p></div>` : ''}
    <p class="text-xs text-slate-400">Creado: ${esc(e.Creado || '—')} · Última actualización: ${esc(e.Actualizado || '—')}</p>
  </div>`;
}

function iconoArchivo(mime) {
  if (/pdf/.test(mime)) return ['file-text', 'bg-rose-50 text-rose-600'];
  if (/image/.test(mime)) return ['image', 'bg-sky-50 text-sky-600'];
  if (/sheet|excel|csv/.test(mime)) return ['file-spreadsheet', 'bg-emerald-50 text-emerald-600'];
  if (/word|document/.test(mime)) return ['file-type', 'bg-blue-50 text-blue-600'];
  return ['file', 'bg-slate-100 text-slate-600'];
}

function expDocumentos({ empleado: e, documentos }) {
  const subir = `<div class="tarjeta p-5 mb-5 solo-rrhh no-print">
    <h5 class="font-bold text-sm text-marca-700 mb-4">Subir documento al expediente</h5>
    <div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
      <div><label class="etiqueta">Tipo de documento</label><select id="doc-tipo" class="campo">${opciones(TIPOS_DOCUMENTO)}</select></div>
      <div class="lg:col-span-2"><label class="etiqueta">Archivo (PDF, imagen, Word, Excel · máx. ${esc(S.sesion.tamanoMaxMB)} MB)</label>
        <input id="doc-archivo" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.heic,.doc,.docx,.xls,.xlsx,.txt" class="campo file:mr-3 file:rounded-lg file:border-0 file:bg-marca-50 file:px-3 file:py-1 file:text-marca-700 file:font-semibold"></div>
      <div><button data-acc="subir-doc" data-id="${esc(e.ID)}" class="btn-primario w-full"><i data-lucide="upload" class="w-4 h-4"></i>Subir</button></div>
      <div class="sm:col-span-2 lg:col-span-4"><input id="doc-notas" class="campo" placeholder="Notas (opcional): ej. Amonestación por retrasos reiterados, firmada el 05/11"></div>
    </div>
    <p class="text-xs text-slate-400 mt-3">Los archivos se guardan en Google Drive de RRHH, en la carpeta del empleado.</p>
  </div>`;
  const lista = documentos.length ? `<div class="grid sm:grid-cols-2 gap-3">${documentos.map(d => {
    const [ic, col] = iconoArchivo(d.MimeType);
    return `<div class="tarjeta p-4 flex items-start gap-3">
      <span class="h-10 w-10 rounded-xl ${col} flex items-center justify-center shrink-0"><i data-lucide="${ic}" class="w-5 h-5"></i></span>
      <div class="min-w-0 flex-1">
        <p class="text-xs font-semibold text-marca-700">${esc(d.Tipo)}</p>
        <p class="text-sm font-medium text-slate-800 truncate" title="${esc(d.Nombre)}">${esc(d.Nombre)}</p>
        <p class="text-xs text-slate-400">${esc(String(d.Creado).slice(0, 10))} · ${fmtTamano(d.Tamano)}</p>
        ${d.Notas ? `<p class="text-xs text-slate-500 mt-1">${esc(d.Notas)}</p>` : ''}
      </div>
      <div class="flex flex-col gap-1 no-print">
        <button data-acc="ver-doc" data-id="${esc(d.ID)}" class="btn-fantasma btn-sm" title="Ver / descargar"><i data-lucide="eye" class="w-4 h-4"></i></button>
        <button data-acc="borrar-doc" data-id="${esc(d.ID)}" class="btn-fantasma btn-sm text-rose-600 solo-rrhh" title="Eliminar"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
      </div></div>`;
  }).join('')}</div>` : '<div class="text-center text-sm text-slate-400 py-10"><i data-lucide="folder-open" class="w-8 h-8 mx-auto mb-2"></i>Este expediente aún no tiene documentos.</div>';
  return subir + lista;
}

function expPermisos({ empleado: e, permisos }) {
  const v = saldoVacaciones(e, permisos);
  const tarjetas = v ? `<div class="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
    ${[['Años de servicio', v.anios], ['Días generados', v.generados], ['Disfrutados / programados', v.disfrutados], ['Pendientes', `<span class="${v.pendientes > 0 ? 'text-marca-700' : 'text-slate-800'}">${v.pendientes}</span>`]]
      .map(([t, x]) => `<div class="tarjeta p-4"><p class="text-xs font-semibold text-slate-500">${t}</p><p class="text-2xl font-extrabold mt-1">${x}</p></div>`).join('')}
    </div><p class="text-xs text-slate-500 mb-5">Próximo aniversario: <b>${fmtFecha(v.proximo)}</b> · le corresponderán <b>${v.diasProximo}</b> días hábiles. ${v.previos ? `Incluye <b>${v.previos}</b> día(s) disfrutados antes del sistema.` : ''}</p>
    <button data-acc="vac-previas" data-id="${esc(e.ID)}" class="btn-sec btn-sm mb-5 solo-rrhh no-print"><i data-lucide="calendar-check" class="w-4 h-4"></i>Vacaciones tomadas antes del sistema</button>` : '';
  const filas = permisos.length ? `<div class="tarjeta overflow-x-auto"><table class="tabla"><thead><tr><th>Tipo</th><th>Desde</th><th>Hasta</th><th class="text-right">Días</th><th>Duración</th><th class="text-right">Horas</th><th>Remunerado</th><th>Estado</th><th>Observación</th><th class="no-print"></th></tr></thead><tbody>
    ${permisos.map(p => `<tr><td class="font-medium">${esc(p.Tipo)}</td><td>${fmtFecha(p.FechaInicio)}</td><td>${fmtFecha(p.FechaFin)}</td><td class="text-right">${esParcial(p) ? '—' : esc(p.Dias)}</td>
      <td>${esc(duracionDe(p))}${ventanaPermiso(p) ? `<div class="text-xs text-slate-400">${esc(ventanaPermiso(p).desde)}–${esc(ventanaPermiso(p).hasta)}</div>` : ''}</td><td class="text-right whitespace-nowrap">${horasDePermiso(p)}</td>
      <td class="text-xs">${esc(textoRemunerado(p, true))}</td><td>${insigniaEstado(p.Estado)}</td><td class="envolver text-xs text-slate-500">${esc(p.Observacion)}</td>
      <td class="text-right no-print whitespace-nowrap solo-rrhh"><button data-acc="editar-permiso" data-id="${esc(p.ID)}" class="btn-fantasma btn-sm"><i data-lucide="pencil" class="w-4 h-4"></i></button><button data-acc="borrar-permiso" data-id="${esc(p.ID)}" class="btn-fantasma btn-sm text-rose-600"><i data-lucide="trash-2" class="w-4 h-4"></i></button></td></tr>`).join('')}
    </tbody></table></div>` : '<p class="text-center text-sm text-slate-400 py-8">Sin permisos registrados.</p>';
  return `${tarjetas}<div class="flex justify-between items-center mb-3"><h5 class="font-bold text-sm text-marca-700">Historial</h5>
    <button data-acc="nuevo-permiso" data-emp="${esc(e.ID)}" class="btn-primario btn-sm solo-rrhh no-print"><i data-lucide="plus" class="w-4 h-4"></i>Registrar permiso</button></div>${filas}`;
}

function expAsistencia({ empleado: e, asistencia, permisos, evaluaciones }) {
  const hasta = hoyStr(), desde = sumarDias(hasta, -29);
  const k = calcularKPIs([e], asistencia.filter(a => a.Fecha >= desde), permisos, evaluaciones, desde, hasta).filas[0];
  const tarjetas = [['Asistencia (30 días)', fmtPct(k.pctAsistencia)], ['Puntualidad', fmtPct(k.pctPuntualidad)], ['Retrasos', `${k.tardes} · ${fmtMin(k.minRetraso)}`],
    ['Ausencias', k.ausencias], ['Horas trabajadas', fmtHoras(k.minTrabajados)], ['Horas extra', fmtHoras(k.minExtra)]]
    .map(([t, x]) => `<div class="tarjeta p-4"><p class="text-xs font-semibold text-slate-500">${t}</p><p class="text-xl font-extrabold mt-1">${x}</p></div>`).join('');
  const filas = asistencia.length ? asistencia.map(a => `<tr><td class="cap1">${esc(fmtFechaCorta(a.Fecha))}</td><td>${fmtHora(a.Entrada)}</td><td>${esc(fmtSalida(a))}</td>
    <td>${num(a.MinRetraso) > 0 ? `<span class="text-amber-600 font-semibold">${fmtMin(a.MinRetraso)}</span>` : '—'}</td><td>${a.MinTrabajados ? fmtMin(a.MinTrabajados) : '—'}</td>
    <td>${num(a.MinExtra) > 0 ? fmtMin(a.MinExtra) : '—'}</td><td class="text-xs">${esManual(a) ? insigniaJustificativo(a) : `GPS · ${esc(a.DistEntrada)} m`}</td></tr>`).join('')
    : '<tr><td colspan="7" class="text-center text-slate-400 py-8">Sin marcajes en los últimos 90 días.</td></tr>';
  return `<div class="grid grid-cols-2 lg:grid-cols-6 gap-3 mb-5">${tarjetas}</div>
    <div class="tarjeta p-5 mb-5"><h5 class="font-bold text-sm text-marca-700 mb-3">Hora de entrada · últimos 30 días</h5><div class="h-56"><canvas id="ch-exp-asis"></canvas></div></div>
    <div class="tarjeta overflow-x-auto"><table class="tabla"><thead><tr><th>Fecha</th><th>Entrada</th><th>Salida</th><th>Retraso</th><th>Trabajado</th><th>Extra</th><th>Origen / justificativo</th></tr></thead><tbody>${filas}</tbody></table></div>`;
}

function expAsistenciaGrafico({ asistencia }) {
  const hasta = hoyStr(), desde = sumarDias(hasta, -29);
  const regs = asistencia.filter(a => a.Fecha >= desde && a.Entrada).sort((a, b) => a.Fecha < b.Fecha ? -1 : 1);
  const lim = minutos(S.sesion.horario.entrada) + num(S.sesion.horario.tolerancia);
  const aHora = v => `${pad(Math.floor(v / 60))}:${pad(Math.round(v % 60))}`;
  grafico('ch-exp-asis', {
    type: 'line',
    data: {
      labels: regs.map(a => fmtFechaCorta(a.Fecha)),
      datasets: [
        { label: 'Hora de entrada', data: regs.map(a => +minutos(a.Entrada).toFixed(1)), borderColor: PALETA.azul, backgroundColor: conAlfa(PALETA.cian, 0.12), fill: true, pointBackgroundColor: regs.map(a => num(a.MinRetraso) > 0 ? COLORES.ausente : COLORES.aTiempo), pointBorderColor: '#fff', pointBorderWidth: 2, pointRadius: 6, tension: 0.35 },
        { label: 'Límite (con tolerancia)', data: regs.map(() => lim), borderColor: PALETA.magenta, borderDash: [6, 4], pointRadius: 0 }
      ]
    },
    options: baseOpciones({ scales: { y: { ticks: { callback: aHora } }, x: { grid: { display: false } } }, plugins: { legend: { position: 'bottom' }, tooltip: { callbacks: { label: c => `${c.dataset.label}: ${aHora(c.parsed.y)}` } } } })
  });
}

function expEvaluaciones({ empleado: e, evaluaciones }) {
  const filas = evaluaciones.length ? `<div class="tarjeta overflow-x-auto"><table class="tabla"><thead><tr><th>Período</th>${GRUPOS_EVAL().map(g => `<th class="text-right">${g}</th>`).join('')}<th class="text-right">Promedio</th><th>Comentarios</th><th class="no-print"></th></tr></thead><tbody>
    ${evaluaciones.map(v => `<tr><td class="font-medium"><button data-acc="ver-eval" data-id="${esc(v.ID)}" class="hover:text-marca-700 text-left cap1">${esc(fmtPeriodo(v.Periodo))}</button></td>${GRUPOS_EVAL().map(g => { const x = promGrupo(v, g); return `<td class="text-right ${colorPuntaje(x)}">${x === null ? '—' : fmtNum(x)}</td>`; }).join('')}
      <td class="text-right font-extrabold ${colorPuntaje(num(v.Promedio))}">${esc(v.Promedio)}</td><td class="envolver text-xs text-slate-500">${esc(v.Comentarios)}</td>
      <td class="no-print solo-rrhh">${v.Cerrada ? 'Mes cerrado' : `<button data-acc="borrar-eval" data-id="${esc(v.ID)}" class="btn-fantasma btn-sm text-rose-600"><i data-lucide="trash-2" class="w-4 h-4"></i></button>`}</td></tr>`).join('')}
    </tbody></table></div>` : '<p class="text-center text-sm text-slate-400 py-8">Sin evaluaciones registradas.</p>';
  return `<div class="flex justify-end mb-3"><button data-acc="nueva-eval" data-emp="${esc(e.ID)}" class="btn-primario btn-sm solo-rrhh no-print"><i data-lucide="plus" class="w-4 h-4"></i>Nueva evaluación</button></div>${filas}`;
}

/* ---------- Selector de mes por botones (funciona en todos los navegadores) ---------- */
function selectorMesHTML(id, valor = '', { vacio = '', name = '' } = {}) {
  const etq = valor ? fmtPeriodo(valor) : (vacio || 'Selecciona un mes…');
  return `<div class="relative selector-mes" data-id="${id}" data-vacio="${esc(vacio)}">
    <input type="hidden" id="${id}" ${name ? `name="${name}"` : ''} value="${esc(valor)}">
    <button type="button" data-acc="mes-abrir" data-id="${id}" class="campo text-left flex items-center justify-between gap-2">
      <span data-etq class="cap1">${esc(etq)}</span><i data-lucide="calendar" class="w-4 h-4 text-slate-400"></i></button>
    <div data-pop class="hidden absolute left-0 z-50 mt-1 w-72 bg-white rounded-2xl border border-slate-200 p-3 shadow-xl"></div>
  </div>`;
}

function pintarPopMes(id, anio) {
  const cont = document.querySelector(`.selector-mes[data-id="${id}"]`);
  const val = $('#' + id).value, vacio = cont.dataset.vacio;
  cont.querySelector('[data-pop]').innerHTML = `
    <div class="flex items-center justify-between mb-2">
      <button type="button" data-acc="mes-anio" data-id="${id}" data-anio="${anio - 1}" class="btn-fantasma btn-sm"><i data-lucide="chevron-left" class="w-4 h-4"></i></button>
      <b class="text-navy-900">${anio}</b>
      <button type="button" data-acc="mes-anio" data-id="${id}" data-anio="${anio + 1}" class="btn-fantasma btn-sm"><i data-lucide="chevron-right" class="w-4 h-4"></i></button>
    </div>
    <div class="grid grid-cols-4 gap-1.5">${MESES.map((m, i) => {
      const v = `${anio}-${pad(i + 1)}`;
      return `<button type="button" data-acc="mes-elegir" data-id="${id}" data-valor="${v}" class="rounded-lg py-2 text-sm font-semibold ${v === val ? 'bg-marca-700 text-white' : v === hoyStr().slice(0, 7) ? 'bg-oro-100 text-navy-900 hover:bg-oro-200' : 'text-slate-700 hover:bg-slate-100'}">${m}</button>`;
    }).join('')}</div>
    ${vacio ? `<button type="button" data-acc="mes-elegir" data-id="${id}" data-valor="" class="w-full mt-2 btn-fantasma btn-sm">${esc(vacio)}</button>` : ''}`;
  iconos();
}

function cerrarSelectoresMes(excepto = null) {
  $$('.selector-mes').forEach(c => { if (c !== excepto) c.querySelector('[data-pop]').classList.add('hidden'); });
}

function abrirSelectorMes(id) {
  const cont = document.querySelector(`.selector-mes[data-id="${id}"]`), pop = cont.querySelector('[data-pop]');
  cerrarSelectoresMes(cont);
  if (!pop.classList.contains('hidden')) return pop.classList.add('hidden');
  const val = $('#' + id).value;
  pintarPopMes(id, val ? Number(val.slice(0, 4)) : new Date().getFullYear());
  pop.classList.remove('hidden');
}

function elegirMes(id, valor) {
  const cont = document.querySelector(`.selector-mes[data-id="${id}"]`), inp = $('#' + id);
  inp.value = valor;
  cont.querySelector('[data-etq]').textContent = valor ? fmtPeriodo(valor) : (cont.dataset.vacio || 'Selecciona un mes…');
  cont.querySelector('[data-pop]').classList.add('hidden');
  inp.dispatchEvent(new Event('change'));
}

const fmtPeriodo = p => p ? aFecha(p + '-01').toLocaleDateString('es-VE', { month: 'long', year: 'numeric' }) : '—';

function leerBase64(archivo) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] || '');
    r.onerror = () => reject(new Error('No se pudo leer el archivo.'));
    r.readAsDataURL(archivo);
  });
}

async function subirDocumento(empId) {
  const f = $('#doc-archivo').files[0];
  if (!f) return toast('Selecciona un archivo primero.', 'aviso');
  const maxMB = num(S.sesion.tamanoMaxMB) || 10;
  if (f.size > maxMB * 1024 * 1024) return toast(`El archivo pesa ${fmtTamano(f.size)}. El máximo es ${maxMB} MB.`, 'error');
  try {
    cargando(true, 'Preparando archivo…');
    let base64;
    try { base64 = await leerBase64(f); } finally { cargando(false); }
    const tipo = $('#doc-tipo').value;
    const leer = ['Cédula de identidad', 'RIF'].includes(tipo) && /pdf$/i.test(f.type || f.name);
    const r = await api('subirDocumento', { empleadoId: empId, tipo, nombre: f.name, mimeType: f.type || 'application/octet-stream', base64, notas: $('#doc-notas').value.trim() },
      { texto: leer ? 'Subiendo y leyendo el documento…' : 'Subiendo documento a Drive…' });
    toast('Documento guardado en el expediente.', 'ok');
    if (r && r._lectura) toast(r._lectura.resumen + (Object.keys(r._lectura.cambios).length ? ' Se actualizó: ' + Object.keys(r._lectura.cambios).map(k => ETQ_DATO_DOC[k] || k).join(', ') + '.' : ''), /⚠️|No se pudieron/.test(r._lectura.resumen) ? 'aviso' : 'info', 12000);
    verExpediente(empId, r && r._lectura ? 'datos' : 'documentos');
  } catch (e) { toast(e.message, 'error', 6000); }
}

const verDocumento = id => abrirArchivo('descargarDocumento', id);
const verSoporte = id => abrirArchivo('descargarSoporte', id);

async function abrirArchivo(accion, id, datos = {}) {
  const ventana = window.open('', '_blank');
  if (ventana) ventana.document.write('<p style="font-family:sans-serif;padding:24px;color:#475569">Cargando documento…</p>');
  try {
    const d = await api(accion, { id, ...datos }, { texto: 'Descargando documento…' });
    const bytes = Uint8Array.from(atob(d.base64), c => c.charCodeAt(0));
    const blob = new Blob([bytes], { type: d.mimeType });
    if (ventana && /^(application\/pdf|image\/|text\/plain)/.test(d.mimeType)) {
      const url = URL.createObjectURL(blob);
      ventana.location.href = url;
      setTimeout(() => URL.revokeObjectURL(url), 120000);
    } else {
      if (ventana) ventana.close();
      descargarBlob(blob, d.nombre);
    }
  } catch (e) {
    if (ventana) ventana.close();
    toast(e.message, 'error');
  }
}

async function borrarDocumento(id) {
  const empId = S.exp?.empleado.ID;
  if (!await confirmar('El documento se moverá a la papelera de Google Drive y se quitará del expediente.', { titulo: '¿Eliminar documento?' })) return;
  try {
    await api('eliminarDocumento', { id }, { texto: 'Eliminando…' });
    toast('Documento eliminado.', 'ok');
    if (empId) verExpediente(empId, 'documentos');
  } catch (e) { toast(e.message, 'error'); }
}

/* ======================= 15. ASISTENCIA ======================= */
async function cargarAsistencia(forzar = false) {
  let datos;
  try { datos = await datosPeriodo('asis', forzar); } catch (e) { return toast(e.message, 'error', 6000); }
  const { f, asistencia } = datos;
  const ids = new Set(empleadosDelPeriodo(f.desde, f.hasta, f.depto, f.q).map(e => e.ID));
  if (!f.depto && !f.q) asistencia.forEach(a => ids.add(a.EmpleadoID));
  const lista = asistencia.filter(a => ids.has(a.EmpleadoID)).map(a => Object.assign({ _e: empPorId(a.EmpleadoID) || { Nombres: a.Email, Apellidos: '' } }, a));
  lista.sort((a, b) => a.Fecha === b.Fecha ? String(a.Entrada).localeCompare(String(b.Entrada)) : (a.Fecha < b.Fecha ? 1 : -1));

  $('#asis-subtitulo').textContent = `${textoPeriodo(f)}${f.depto ? ' · ' + f.depto : ''}`;
  $('#print-detalle').textContent = `Control de asistencia · ${$('#asis-subtitulo').textContent} · Impreso: ${new Date().toLocaleString('es-VE')}`;
  const tarde = lista.filter(a => num(a.MinRetraso) > 0).length;
  const sinSalida = lista.filter(a => !a.Salida && a.Fecha < hoyStr()).length;
  const extra = lista.reduce((s, a) => s + num(a.MinExtra), 0);
  pintarSolicitudes();
  $('#asis-resumen').innerHTML = [
    tarjetaKPI('fingerprint', 'Marcajes', lista.length, `${lista.filter(esManual).length} manuales con justificativo`, 'marca'),
    tarjetaKPI('timer', 'Llegadas tarde', tarde, lista.length ? `${Math.round(tarde / lista.length * 100)}% de los marcajes` : '—', 'ambar'),
    tarjetaKPI('log-out', 'Sin salida', sinSalida, 'Jornadas pasadas sin marcar salida', 'rosa'),
    tarjetaKPI('hourglass', 'Horas extra (netas)', fmtHoras(extra), `Retraso acumulado: ${fmtHoras(lista.reduce((s, a) => s + num(a.MinRetraso), 0))}`, 'violeta')
  ].join('');
  prepararGraficoEntradas(f, ids);
  pintarRevisionDomingos(asistencia);

  renderTabla('asis-tabla', 't-asistencia', [
    { t: 'Fecha', v: a => `<span class="cap1 whitespace-nowrap">${esc(fmtFechaCorta(a.Fecha))}</span>`, s: a => a.Fecha, c: a => a.Fecha },
    { t: 'Empleado', v: a => `<button data-acc="ver-expediente" data-id="${esc(a.EmpleadoID)}" class="font-semibold text-slate-800 hover:text-marca-700 text-left">${esc(nombreCompleto(a._e))}</button>`, s: a => nombreCompleto(a._e), c: a => nombreCompleto(a._e) },
    { t: 'Cédula', v: a => esc(a._e.Cedula || ''), c: a => a._e.Cedula || '', cls: 'hidden' },
    { t: 'Departamento', v: a => esc(a._e.Departamento || '—'), s: a => a._e.Departamento || '', c: a => a._e.Departamento || '' },
    { t: 'Entrada', v: a => `<b>${fmtHora(a.Entrada)}</b>`, s: a => a.Entrada, c: a => a.Entrada },
    { t: 'Salida', v: a => a.Salida ? `<b>${esc(fmtSalida(a))}</b>` : (a.Fecha < hoyStr() ? '<span class="insignia bg-rose-100 text-rose-700">Sin salida</span>' : '<span class="text-slate-400">—</span>'), s: a => a.Salida ? `${a.FechaSalida || a.Fecha} ${a.Salida}` : '', c: a => a.Salida ? fmtSalida(a) : '' },
    { t: 'Retraso', v: a => a.EstadoDomingo ? insigniaEstado(a.EstadoDomingo) : num(a.MinRetraso) > 0 ? `<span class="text-amber-600 font-semibold">${fmtMin(a.MinRetraso)}</span>` : '<span class="text-emerald-600">A tiempo</span>', s: a => num(a.MinRetraso), c: a => Math.round(num(a.MinRetraso)) },
    { t: 'Trabajado', v: a => a.MinTrabajados ? fmtMin(a.MinTrabajados) : '—', s: a => num(a.MinTrabajados), c: a => hCSV(a.MinTrabajados) },
    { t: 'Extra', v: a => num(a.MinExtra) > 0 || num(a.MinExtraBruto) > 0 ? `<b class="text-navy-700" title="${num(a.MinExtraBruto) !== num(a.MinExtra) ? esc(`Brutas: ${fmtMin(a.MinExtraBruto)} − retraso ${fmtMin(a.MinRetraso)}`) : ''}">${fmtMin(a.MinExtra)}</b>${num(a.MinExtraBruto) > num(a.MinExtra) ? '<span class="block text-[10px] text-slate-400">compensado</span>' : ''}` : '—', s: a => num(a.MinExtra), c: a => hCSV(a.MinExtra) },
    { t: 'Extra bruta', v: a => esc(a.MinExtraBruto), c: a => hCSV(a.MinExtraBruto), cls: 'hidden' },
    { t: 'Pausas', v: a => num(a.MinPausa) > 0 ? `<button data-acc="ver-pausas" data-id="${esc(a.ID)}" class="insignia bg-sky-50 text-sky-700 whitespace-nowrap" title="Ver o quitar pausas">⏸ ${fmtMin(a.MinPausa)}</button>` : '—', s: a => num(a.MinPausa), c: a => hCSV(a.MinPausa) },
    { t: 'Ubicación', v: a => a.Origen === 'MANUAL' ? '<span class="text-xs text-slate-400">Manual</span>' : `<span class="text-xs text-slate-500 whitespace-nowrap">${a.DistEntrada ? esc(a.DistEntrada) + ' m' : '—'}${a.DistSalida ? ' / ' + esc(a.DistSalida) + ' m' : (a.Origen === 'GPS+MANUAL' ? ' / manual' : '')}</span>`, c: a => a.Origen === 'GPS' ? `${a.DistEntrada} m` : a.Origen },
    { t: 'Justificativo', v: a => insigniaJustificativo(a), s: a => a.Justificativo || '', c: a => a.Justificativo },
    { t: 'Observación', v: a => esc(a.Observacion), c: a => a.Observacion, cls: 'hidden' },
    { t: '', v: a => diaSemana(a.Fecha) === 7 ? '' : `<div class="flex justify-end gap-1 no-print solo-rrhh"><button data-acc="marcaje-manual" data-id="${esc(a.ID)}" class="btn-fantasma btn-sm" title="Corregir"><i data-lucide="pencil" class="w-4 h-4"></i></button><button data-acc="borrar-asis" data-id="${esc(a.ID)}" class="btn-fantasma btn-sm text-rose-600" title="Eliminar"><i data-lucide="trash-2" class="w-4 h-4"></i></button></div>`, cls: 'text-right' }
  ], lista, { vacio: 'No hay marcajes en este período.' });
}

/** Conserva la selección individual cuando cambian los filtros de Asistencia. */
function prepararGraficoEntradas(filtro, ids) {
  const selector = $('#asis-graf-empleado'), anterior = selector.value;
  const personas = S.empleados.filter(e => ids.has(e.ID)).sort(ordenarNombre);
  const elegido = personas.some(e => e.ID === anterior) ? anterior : personas.length === 1 ? personas[0].ID : '';
  selector.innerHTML = opciones(personas.map(e => ({ v: e.ID, t: nombreCompleto(e) })), elegido, 'Selecciona a una persona');
  selector.onchange = () => cargarGraficoEntradas(filtro, selector.value);
  cargarGraficoEntradas(filtro, elegido);
}

/** Dibuja las dos series con su salvedad por fecha. */
async function cargarGraficoEntradas(f, empleadoId) {
  const peticion = S.grafEntradasPeticion = (S.grafEntradasPeticion || 0) + 1;
  const nota = $('#asis-graf-nota'), caja = $('#asis-graf-caja');
  caja.classList.add('hidden');
  if (!empleadoId) { nota.textContent = 'Selecciona a una persona para comparar sus entradas.'; return; }
  nota.textContent = 'Cargando entradas…';
  try {
    const dias = await api('graficoEntradas', { empleadoId, desde: f.desde, hasta: f.hasta }, { silencioso: true });
    if (S.grafEntradasPeticion !== peticion || S.seccion !== 'asistencia') return;
    const conHora = dias.some(d => d.esperada !== null || d.real !== null);
    const avisos = Array.from(new Set(dias.map(d => d.nota).filter(Boolean)));
    nota.textContent = [conHora ? 'La entrada esperada se basa en el horario vigente.' : 'No hay horas de entrada para graficar en este período.', ...avisos].join(' ');
    if (!conHora) return;
    caja.classList.remove('hidden');
    const hora = v => `${pad(Math.floor(Math.round(v) / 60))}:${pad(Math.round(v) % 60)}`;
    grafico('asis-graf', {
      type: 'line',
      data: {
        labels: dias.map(d => fmtFechaCorta(d.fecha)),
        datasets: [
          { label: 'Entrada real', data: dias.map(d => d.real), borderColor: PALETA.azul, pointRadius: 3 },
          { label: 'Entrada esperada', data: dias.map(d => d.esperada), borderColor: PALETA.magenta, borderDash: [6, 4], pointRadius: 3 }
        ]
      },
      options: baseOpciones({ scales: { y: { ticks: { callback: hora } }, x: { grid: { display: false } } },
        plugins: { legend: { position: 'bottom' }, tooltip: { callbacks: {
          label: c => `${c.dataset.label}: ${hora(c.parsed.y)}`,
          footer: puntos => puntos.length ? dias[puntos[0].dataIndex].nota : ''
        } } } })
    });
  } catch (e) {
    if (S.grafEntradasPeticion === peticion) nota.textContent = e.message;
  }
}

/** Muestra los domingos por revisar y las revisiones del período visible. */
function pintarRevisionDomingos(asistencia) {
  const candidatos = new Map();
  [...(S.domingosPendientes || []), ...asistencia.filter(a => a.EstadoDomingo)].forEach(a => candidatos.set(a.ID, a));
  const lista = Array.from(candidatos.values()).sort((a, b) => b.Fecha.localeCompare(a.Fecha));
  const panel = $('#domingo-revision');
  panel.classList.toggle('hidden', !lista.length || S.sesion.rol !== 'RRHH');
  if (S.sesion.rol !== 'RRHH' || !lista.length) { $('#domingo-tabla').innerHTML = ''; return; }
  S.domingosRevision = candidatos;
  renderTabla('domingo-tabla', 't-domingos', [
    { t: 'Fecha', v: a => fmtFecha(a.Fecha) },
    { t: 'Persona', v: a => esc(nombreCompleto(empPorId(a.EmpleadoID)) || a.EmpleadoID) },
    { t: 'Marcaje', v: a => `${fmtHora(a.Entrada)} → ${esc(fmtSalida(a))}` },
    { t: 'Estado', v: a => insigniaEstado(a.EstadoDomingo) },
    { t: '', v: a => `<button data-acc="ver-domingo" data-id="${esc(a.ID)}" class="btn-sec btn-sm">Ver ${a.EstadoDomingo === 'Pendiente' ? 'y revisar' : 'soportes'}</button>` }
  ], lista, { pie: false });
}

/** Presenta motivos y pruebas por separado para que RRHH pueda revisar el intervalo. */
function verDomingo(id) {
  const a = S.domingosRevision?.get(id);
  if (!a) return;
  const prueba = (clave, titulo) => `<button data-acc="prueba-domingo" data-id="${esc(id)}" data-prueba="${clave}" class="btn-sec btn-sm">${titulo}</button>`;
  const puedeAprobar = a.EstadoDomingo === 'Pendiente' && a.Salida && a.TieneFotoEntrada && a.TieneFotoSalida;
  abrirModal({
    titulo: 'Marcaje del domingo · ' + fmtFecha(a.Fecha),
    cuerpo: `<div class="space-y-3"><p><b>${esc(nombreCompleto(empPorId(a.EmpleadoID)))}</b> · ${insigniaEstado(a.EstadoDomingo)}</p>
      <div><p class="text-sm"><b>Entrada ${fmtHora(a.Entrada)}</b> · ${esc(a.MotivoEntradaDomingo || '—')}</p>${a.TieneFotoEntrada ? prueba('entrada', 'Ver foto de entrada') : ''}</div>
      <div><p class="text-sm"><b>Salida ${fmtHora(a.Salida)}</b> · ${esc(a.MotivoSalidaDomingo || '—')}</p>${a.TieneFotoSalida ? prueba('salida', 'Ver foto de salida') : ''}</div>
      ${a.MotivoExcepcionDomingo ? `<p class="text-sm"><b>Motivo excepcional</b> · ${esc(a.MotivoExcepcionDomingo)}</p>` : ''}
      <div class="flex flex-wrap gap-2">${Array.from({ length: a.CantidadSoportesDomingo || 0 }, (_, i) => prueba('soporte-' + i, 'Ver soporte ' + (i + 1))).join('')}</div>
      ${a.ComentarioDomingo ? `<p class="text-sm">${esc(a.ComentarioDomingo)}</p>` : ''}</div>`,
    pie: `<button data-acc="cerrar-modal" class="btn-sec">Cerrar</button>
      ${a.EstadoDomingo !== 'Aprobado' ? `<button data-acc="domingo-excepcional" data-id="${esc(id)}" class="btn-sec">Registro excepcional</button>` : ''}
      ${a.EstadoDomingo === 'Pendiente' ? `<button data-acc="resolver-domingo" data-id="${esc(id)}" data-ok="0" class="btn-sec">Rechazar</button>` : ''}
      ${puedeAprobar ? `<button data-acc="resolver-domingo" data-id="${esc(id)}" data-ok="1" class="btn-primario">Aprobar</button>` : ''}`
  });
}

/** Confirma la revisión del domingo y actualiza asistencia. */
async function resolverDomingo(id, aprobar) {
  const comentario = aprobar
    ? await confirmar('Se reconocerán las horas trabajadas del domingo, descontando las pausas.', { titulo: '¿Aprobar domingo?', boton: 'Aprobar', peligro: false })
    : await dialogo({ titulo: 'Rechazar marcaje del domingo', mensaje: 'La persona recibirá tu explicación.', conTexto: true, boton: 'Rechazar', peligro: true });
  if (!comentario) return;
  try {
    await api('resolverDomingo', { id, aprobar, comentario: aprobar ? '' : comentario });
    cerrarModal(); invalidarCache(); cargarAsistencia(true);
    toast(aprobar ? 'Domingo aprobado.' : 'Marcaje rechazado.', 'ok');
  } catch (e) { toast(e.message, 'error'); }
}

/** Abre el formulario con soportes para un domingo excepcional. */
async function formDomingoExcepcional(id) {
  try { await asegurarCatalogo(); } catch (e) { toast(e.message, 'error'); return; }
  const a = S.domingosRevision?.get(id), hoy = momentoCaracas().fecha;
  const domingo = a?.Fecha || sumarDias(hoy, -(diaSemana(hoy) % 7));
  const personas = S.empleados.slice().sort(ordenarNombre).map(e => ({ v: e.ID, t: nombreCompleto(e) }));
  abrirModal({
    titulo: 'Registrar domingo excepcional',
    cuerpo: `<form id="f-domingo-excepcion" class="space-y-3" onsubmit="return false">
      <label class="block">Persona <select name="empleadoId" class="campo" required>${opciones(personas, a?.EmpleadoID, 'Selecciona…')}</select></label>
      <label class="block">Domingo <input name="fecha" type="date" class="campo" max="${esc(hoy)}" value="${esc(domingo)}" required></label>
      <div class="grid grid-cols-2 gap-2"><label>Entrada <input name="entrada" type="time" class="campo" value="${esc((a?.Entrada || '').slice(0, 5))}" required></label>
      <label>Salida <input name="salida" type="time" class="campo" value="${esc((a?.Salida || '').slice(0, 5))}" required></label></div>
      <label class="block">Motivo detallado <textarea name="motivo" class="campo" rows="3" minlength="10" maxlength="500" required></textarea></label>
      <label class="block">Soportes (hasta 5 fotos o PDF) <input name="archivos" type="file" class="campo" accept="image/jpeg,image/png,application/pdf" multiple required></label>
    </form>`,
    pie: '<button data-acc="cancelar-modal" class="btn-sec">Cancelar</button><button data-acc="guardar-domingo-excepcional" class="btn-primario">Registrar y validar</button>'
  });
}

/** Envía el intervalo y los soportes del registro excepcional. */
async function guardarDomingoExcepcional() {
  const f = $('#f-domingo-excepcion');
  if (!f.reportValidity()) return;
  if (diaSemana(f.fecha.value) !== 7) return toast('Selecciona un domingo.', 'aviso');
  const archivos = Array.from(f.archivos.files);
  if (archivos.length > 5) return toast('Adjunta hasta cinco soportes.', 'aviso');
  if (!await confirmar('El registro se guardará como aprobado por RRHH.', { titulo: '¿Registrar el domingo?', boton: 'Registrar', peligro: false })) return;
  try {
    const datos = Object.fromEntries(new FormData(f).entries());
    datos.archivos = await Promise.all(archivos.map(archivoParaEnviar));
    await api('registrarDomingoExcepcional', datos);
    cerrarModal(); invalidarCache(); cargarAsistencia(true);
    toast('Domingo registrado y validado.', 'ok');
  } catch (e) { toast(e.message, 'error'); }
}

/* ---------- Bandeja de solicitudes de marcaje (RRHH aprueba) ---------- */
function pintarSolicitudes() {
  const todas = $('#sol-todas').checked;
  const pend = S.solicitudes.filter(x => x.Estado === 'Pendiente').length;
  $('#sol-total').textContent = `${pend} pendiente${pend === 1 ? '' : 's'}`;
  $('#sol-total').className = `insignia ${pend ? 'bg-oro-400 text-navy-950' : 'bg-slate-100 text-slate-500'}`;
  actualizarInsignia(pend + (S.domingosPendientes?.length || 0));
  const lista = S.solicitudes.filter(x => todas || x.Estado === 'Pendiente')
    .map(x => Object.assign({ _e: empPorId(x.EmpleadoID) || { Nombres: x.Email, Apellidos: '' } }, x))
    .sort((a, b) => (a.Estado === 'Pendiente') !== (b.Estado === 'Pendiente') ? (a.Estado === 'Pendiente' ? -1 : 1) : (a.Creado < b.Creado ? 1 : -1));
  renderTabla('sol-tabla', 't-solicitudes', [
    { t: 'Fecha', v: x => `<span class="cap1 whitespace-nowrap">${esc(fmtFechaCorta(x.Fecha))}</span>`, s: x => x.Fecha },
    { t: 'Empleado', v: x => `<b>${esc(nombreCompleto(x._e))}</b><div class="text-xs text-slate-400">${esc(x._e.Departamento || '')}</div>`, s: x => nombreCompleto(x._e) },
    { t: 'Solicita', v: x => `${x.Entrada ? 'Entrada <b>' + fmtHora(x.Entrada) + '</b>' : ''}${x.Entrada && x.Salida ? '<br>' : ''}${x.Salida ? 'Salida <b>' + fmtHora(x.Salida) + '</b>' : ''}` },
    { t: 'Justificativo', v: x => `<span class="insignia bg-oro-100 text-oro-700">${esc(x.Justificativo)}</span>${x.Detalle ? `<p class="text-xs text-slate-500 mt-1">${esc(x.Detalle)}</p>` : ''}`, cls: 'envolver' },
    { t: 'Soporte', v: x => x.SoporteFileID ? `<button data-acc="ver-soporte" data-id="${esc(x.ID)}" class="btn-fantasma btn-sm"><i data-lucide="paperclip" class="w-4 h-4"></i>Ver</button>` : '<span class="text-xs text-slate-300">—</span>' },
    { t: 'Enviada', v: x => `<span class="text-xs text-slate-500">${esc(String(x.Creado).slice(0, 16))}</span>`, s: x => x.Creado },
    { t: 'Estado', v: x => insigniaEstado(x.Estado) + (x.ComentarioRevision ? `<p class="text-xs text-slate-500 mt-1">${esc(x.ComentarioRevision)}</p>` : ''), s: x => x.Estado },
    { t: '', v: x => x.Estado === 'Pendiente' ? `<div class="flex justify-end gap-1 aprobador whitespace-nowrap">
        <button data-acc="aprobar-solicitud" data-id="${esc(x.ID)}" class="btn btn-sm bg-emerald-50 text-emerald-700 hover:bg-emerald-100"><i data-lucide="check" class="w-4 h-4"></i>Aprobar</button>
        <button data-acc="rechazar-solicitud" data-id="${esc(x.ID)}" class="btn btn-sm bg-rose-50 text-rose-700 hover:bg-rose-100"><i data-lucide="x" class="w-4 h-4"></i>Rechazar</button></div>` : '', cls: 'text-right' }
  ], lista, { vacio: todas ? 'No hay solicitudes en este período.' : 'No hay solicitudes pendientes. ¡Todo al día!', pie: false });
}

async function resolverSolicitud(id, decision) {
  const x = S.solicitudes.find(y => y.ID === id);
  const quien = x ? nombreCompleto(empPorId(x.EmpleadoID)) : 'el empleado';
  let comentario = '';
  if (decision === 'Aprobada') {
    if (!await dialogo({ titulo: '¿Aprobar solicitud?', mensaje: `Se registrará el marcaje de ${quien} del ${x ? fmtFecha(x.Fecha) : ''} y se recalcularán sus horas.`, boton: 'Aprobar' })) return;
  } else {
    comentario = await dialogo({ titulo: 'Rechazar solicitud', mensaje: `${quien} verá este motivo en su celular.`, boton: 'Rechazar', peligro: true, conTexto: true, placeholder: 'Ej.: No hay soporte de la salida a campo.' });
    if (!comentario) return;
  }
  try {
    await api('resolverSolicitud', { id, decision, comentario }, { texto: decision === 'Aprobada' ? 'Aprobando…' : 'Rechazando…' });
    toast(`Solicitud ${decision.toLowerCase()}.`, 'ok');
    invalidarCache();
    cargarAsistencia(true);
  } catch (e) { toast(e.message, 'error', 6000); }
}

/** Lunes a sábado de la última semana completa (un domingo, la que acaba de terminar). */
function semanaAnterior() {
  const hoy = hoyStr(), d = diaSemana(hoy);
  const lunes = sumarDias(hoy, -(d - 1) - (d === 7 ? 0 : 7));
  return { desde: lunes, hasta: sumarDias(lunes, 5) };
}

/** Días que se van a registrar en modo "varios días": del rango, solo los días de semana marcados, nunca domingo ni futuro. */
function diasDelLote(form) {
  const desde = form.desde.value, hasta = form.hasta.value;
  const sem = new Set($$('[name=dsem]:checked', form).map(c => Number(c.value)));
  if (!desde || !hasta || hasta < desde) return [];
  const out = [];
  for (let f = desde, n = 0; f <= hasta && n < 62; f = sumarDias(f, 1), n++) {
    const d = diaSemana(f);
    if (d !== 7 && sem.has(d) && f <= hoyStr()) out.push(f);
  }
  return out;
}

const diaCorto = f => aFecha(f).toLocaleDateString('es-VE', { weekday: 'short', day: 'numeric', month: 'short' });

async function formMarcajeManual(id = null) {
  try { await asegurarCatalogo(); } catch (e) { return toast(e.message, 'error'); }
  let a = { Fecha: hoyStr(), Entrada: '', Salida: '', Observacion: '', Justificativo: id ? '' : 'Autorización de RRHH' };
  if (id) {
    const todos = S.store ? S.store.asistencia : [];
    a = todos.find(x => x.ID === id) || a;
  } else S.manualHechos = [];
  const hoyCaracas = momentoCaracas().fecha, diaSiguiente = sumarDias(a.Fecha, 1);
  const activos = S.empleados.filter(e => e.Estado !== 'Inactivo').sort(ordenarNombre);
  const hora = h => (fmtHora(h) === '—' ? '' : fmtHora(h));
  const sem = semanaAnterior();
  const radio = (v, t, chk) => `<label class="cursor-pointer"><input type="radio" name="dias" value="${v}" class="peer sr-only" ${chk ? 'checked' : ''}>
    <span class="block text-center rounded-xl border border-slate-300 px-2 py-2.5 text-xs font-semibold text-slate-600 peer-checked:bg-navy-900 peer-checked:text-white peer-checked:border-navy-900">${t}</span></label>`;
  abrirModal({
    titulo: id ? 'Corregir marcaje' : 'Registro manual de asistencia',
    cuerpo: `<form id="f-manual" class="space-y-4">
      <div><label class="etiqueta">Empleado *</label><select name="empleadoId" class="campo" required ${id ? 'disabled' : ''}>${opciones(activos.map(e => ({ v: e.ID, t: `${nombreCompleto(e)} · ${e.Departamento}` })), a.EmpleadoID || '', 'Selecciona…')}</select>
        ${id ? `<input type="hidden" name="empleadoId" value="${esc(a.EmpleadoID)}">` : ''}</div>
      ${id ? '' : `<div><label class="etiqueta">¿Qué días?</label><div class="grid grid-cols-2 gap-2">${radio('uno', 'Un día', true)}${radio('varios', 'Varios días, mismo horario', false)}</div></div>
      <div data-dias="varios" class="hidden space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <div class="grid grid-cols-2 gap-3">
          <div><label class="etiqueta">Desde *</label><input name="desde" type="date" class="campo" max="${hoyStr()}" value="${sem.desde}"></div>
          <div><label class="etiqueta">Hasta *</label><input name="hasta" type="date" class="campo" max="${hoyStr()}" value="${sem.hasta}"></div>
        </div>
        <div><label class="etiqueta">Días de la semana</label>
          <div class="flex flex-wrap gap-2">${['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'].map((t, i) => `<label class="cursor-pointer"><input type="checkbox" name="dsem" value="${i + 1}" class="peer sr-only" checked>
            <span class="block rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 peer-checked:bg-marca-600 peer-checked:text-white peer-checked:border-marca-600">${t}</span></label>`).join('')}</div>
          <p class="text-xs text-slate-400 mt-1">Los domingos nunca se registran. Si el sábado tiene otro horario, desmárcalo y regístralo aparte.</p></div>
        <p id="fm-resumen" class="text-sm font-semibold text-navy-900"></p>
        <label class="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" name="reemplazar" class="h-4 w-4 accent-[#C10866]"> Reemplazar los días que ya tengan marcaje (si no, se respetan)</label>
      </div>`}
      ${camposMarcajeHTML({ conModo: false, max: hoyCaracas, fecha: a.Fecha, entrada: hora(a.Entrada), salida: hora(a.Salida), justificativo: a.Justificativo || '',
        detalle: String(a.Observacion || '').replace(/\s*\((registrado|solicitado|por) .+\)$/, ''), etiquetaDetalle: 'Observación' })}
      ${id ? `<input type="hidden" name="registroId" value="${esc(id)}">
        <label class="flex items-center gap-2 min-h-[44px] text-sm text-slate-700">
          <input name="salidaDiaSiguiente" type="checkbox" value="${esc(diaSiguiente)}" class="h-4 w-4 accent-[#C10866]"
            ${a.FechaSalida === diaSiguiente ? 'checked' : ''} ${diaSiguiente > hoyCaracas || diaSemana(diaSiguiente) === 7 ? 'disabled' : ''}>
          Salida el día siguiente · ${esc(fmtFecha(diaSiguiente))}${diaSemana(diaSiguiente) === 7 ? ' · domingo con soportes' : ''}
        </label>` : ''}
      <p class="text-xs text-slate-500">Como RRHH puedes registrar cualquier fecha pasada. Si ya existe un marcaje ese día, se corregirá. Queda en la auditoría.</p>
      ${id ? '' : `<label class="flex items-center gap-2 rounded-xl bg-navy-50 px-4 py-3 text-sm font-semibold text-navy-900"><input type="checkbox" name="seguir" checked class="h-4 w-4 accent-[#C10866]"> Mantener la ventana abierta para seguir registrando</label>
      <div id="fm-hechos" class="hidden rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"></div>`}
    </form>`,
    pie: `<button data-acc="cancelar-modal" class="btn-sec">${id ? 'Cancelar' : 'Cerrar'}</button><button data-acc="guardar-manual" class="btn-primario min-h-[44px]"><i data-lucide="check" class="w-4 h-4"></i>Guardar</button>`
  });
  const form = $('#f-manual');
  form.entrada.required = true;
  if (id) {
    form.fecha.readOnly = true;
    const ajustarSalida = () => {
      const nocturna = form.salidaDiaSiguiente.checked;
      form.entrada.readOnly = !!nocturna;
      form.salida.required = !!nocturna;
    };
    form.salidaDiaSiguiente.addEventListener('change', ajustarSalida);
    ajustarSalida();
    return;
  }
  const cajaFecha = form.fecha.closest('div');
  const ajustar = () => {
    const varios = form.querySelector('[name=dias]:checked').value === 'varios';
    $('[data-dias=varios]', form).classList.toggle('hidden', !varios);
    cajaFecha.classList.toggle('hidden', varios);
    form.fecha.required = !varios;
    form.desde.required = form.hasta.required = varios;
    const dias = diasDelLote(form), r = $('#fm-resumen');
    r.className = 'text-sm font-semibold ' + (dias.length ? 'text-navy-900' : 'text-rose-600');
    r.textContent = !form.desde.value || !form.hasta.value ? 'Elige el rango de fechas.'
      : form.hasta.value < form.desde.value ? 'La fecha final debe ser igual o posterior a la inicial.'
      : !dias.length ? 'Ningún día del rango coincide (o son fechas futuras).'
      : dias.length > 31 ? `Son ${dias.length} días: el máximo es 31 por registro.`
      : `Se registrarán ${dias.length} ${dias.length === 1 ? 'día' : 'días'}: ${dias.map(diaCorto).join(' · ')}`;
  };
  form.addEventListener('change', ajustar);
  form.addEventListener('input', ev => { if (ev.target.type === 'date') ajustar(); });
  ajustar();
}

async function guardarManual() {
  const form = $('#f-manual');
  if (!form.reportValidity()) return;
  const sel = form.querySelector('[name=empleadoId]:not([disabled])') || form.empleadoId;
  const empId = sel.value || (form.querySelector('input[name=empleadoId]') || {}).value;
  const varios = form.querySelector('[name=dias]:checked')?.value === 'varios';
  const d = { empleadoId: empId, entrada: form.entrada.value, salida: form.salida.value, justificativo: form.justificativo.value, observacion: form.detalle.value.trim() };
  if (varios) {
    const dias = diasDelLote(form);
    if (!dias.length || dias.length > 31) return toast($('#fm-resumen').textContent, 'aviso', 6000);
    d.fechas = dias; d.reemplazar = !!form.reemplazar.checked;
  } else {
    d.fecha = form.fecha.value;
    if (form.registroId) {
      d.id = form.registroId.value;
      d.fechaSalida = form.salidaDiaSiguiente.checked ? form.salidaDiaSiguiente.value : '';
    }
  }
  const seguir = !!form.seguir?.checked;
  const emp = empPorId(empId), nombre = emp ? nombreCompleto(emp) : 'Empleado';
  try {
    cargando(true, 'Preparando soporte…');
    try { d.archivo = await archivoParaEnviar(form.archivo.files[0]); } finally { cargando(false); }
    const r = await api('marcajeManual', d, { texto: varios ? `Registrando ${d.fechas.length} días…` : 'Guardando…' });
    invalidarCache();
    let msg;
    if (varios) {
      const hechos = r.nuevos + r.corregidos;
      const lista = r.omitidos.map(diaCorto).join(', ').replace(/\.$/, '');
      msg = !hechos ? `${nombre}: ya tenía marcaje en ${r.omitidos.length === 1 ? 'ese día' : 'esos ' + r.omitidos.length + ' días'} (${lista}); no se cambió nada. Marca "Reemplazar" si quieres corregirlos.`
        : `${nombre}: ${hechos} ${hechos === 1 ? 'día registrado' : 'días registrados'}` + (r.corregidos ? ` (${r.corregidos} reemplazado${r.corregidos === 1 ? '' : 's'})` : '') +
          (r.omitidos.length ? `. ${r.omitidos.length} ya tenía${r.omitidos.length === 1 ? '' : 'n'} marcaje y no se ${r.omitidos.length === 1 ? 'tocó' : 'tocaron'}: ${lista}.` : '.');
    } else msg = `Marcaje de ${nombre} guardado (${diaCorto(d.fecha)}).`;
    toast(msg, r.omitidos?.length ? 'aviso' : 'ok', r.omitidos?.length ? 9000 : 4500);
    if (!seguir) { cerrarModal(); if (S.seccion === 'asistencia') cargarAsistencia(true); return; }
    // Ventana abierta: se conserva el horario. Varios días → se elige el siguiente empleado. Un día → mismo empleado, día siguiente.
    form.archivo.value = '';
    S.manualHechos.push(varios ? `${nombre} (${d.fechas.length} ${d.fechas.length === 1 ? 'día' : 'días'})` : `${nombre} · ${diaCorto(d.fecha)}`);
    const caja = $('#fm-hechos');
    caja.classList.remove('hidden');
    caja.innerHTML = `<b>Registrados en esta ventana (${S.manualHechos.length}):</b><br>${S.manualHechos.map(esc).join('<br>')}`;
    if (varios) {
      const op = [...sel.options].find(o => o.value === empId);
      if (op && !op.textContent.startsWith('✓ ')) op.textContent = '✓ ' + op.textContent;
      sel.value = '';
      sel.focus();
    } else {
      let sig = sumarDias(d.fecha, 1);
      if (diaSemana(sig) === 7) sig = sumarDias(sig, 1);
      if (sig <= hoyStr()) form.fecha.value = sig;
      form.fecha.focus();
    }
    $('#modal-cuerpo').scrollTop = 0;
    if (S.seccion === 'asistencia') cargarAsistencia(true);
  } catch (e) { toast(e.message, 'error', 7000); }
}

async function borrarAsistencia(id) {
  if (!await confirmar('Se eliminará este marcaje de forma permanente.', { titulo: '¿Eliminar marcaje?' })) return;
  try {
    await api('eliminarAsistencia', { id }, { texto: 'Eliminando…' });
    toast('Marcaje eliminado.', 'ok'); invalidarCache(); cargarAsistencia(true);
  } catch (e) { toast(e.message, 'error'); }
}

/* ======================= 16. PERMISOS Y VACACIONES ======================= */
/* ---- v4.3: duración, horas y remuneración (las mismas reglas que el servidor) ---- */
const DURACION_COMPLETA = 'Día completo';
const CON_HORAS_POR_RECUPERAR = 'Remunerado con horas por recuperar';
const DURACIONES_PERMISO = ['Día completo', 'Mañana', 'Tarde', 'Por horas'];

/** Duración de un permiso. Los permisos viejos (sin dato) son de día completo. */
const duracionDe = p => (DURACIONES_PERMISO.includes(p?.Duracion) ? p.Duracion : DURACION_COMPLETA);
const esParcial = p => duracionDe(p) !== DURACION_COMPLETA;

/** Horas de mañana y tarde que definió RRHH en Ajustes (iguales para todo el personal). */
function horasPermiso() {
  const h = S.sesion?.horasPermiso || {};
  return { manana: h.manana || { desde: '07:30', hasta: '12:00' }, tarde: h.tarde || { desde: '13:00', hasta: '17:30' } };
}

/** Minutos entre dos horas "HH:mm" sin contar el almuerzo (el de Ajustes; de fábrica, 12:00 a 13:00). */
function minutosSinAlmuerzo(desde, hasta) {
  const a = minutos(desde), b = minutos(hasta);
  if (!(b > a)) return 0;
  const alm = S.sesion?.almuerzo || {}, ad = minutos(alm.desde || '12:00'), ah = minutos(alm.hasta || '13:00');
  return Math.round(b - a - Math.max(0, Math.min(b, ah) - Math.max(a, ad)));
}

/** Horario { desde, hasta } de un permiso de medio día o por horas (null si es de día completo). */
function ventanaPermiso(p) {
  const d = duracionDe(p);
  if (d === DURACION_COMPLETA) return null;
  const h = horasPermiso(), def = d === 'Mañana' ? h.manana : d === 'Tarde' ? h.tarde : {};
  const desde = String(p.HoraDesde || def.desde || '').slice(0, 5), hasta = String(p.HoraHasta || def.hasta || '').slice(0, 5);
  return desde && hasta ? { desde, hasta } : null;
}

/** Minutos de la jornada general de un día, sin almuerzo (igual que el servidor). */
function minutosJornada(f) {
  const dia = diaSemana(f), h = S.sesion?.horario || {};
  if (!(S.sesion?.diasLaborables || [1, 2, 3, 4, 5, 6]).includes(dia)) return 0;
  return minutosSinAlmuerzo(h.entrada || '08:00', dia === 6 ? (h.salidaSabado || '12:00') : (h.salida || '17:00'));
}

/** Minutos que cubre un permiso: su horario si es parcial; si no, la jornada de cada día laborable. */
function minutosPermiso(p) {
  const v = ventanaPermiso(p);
  if (v) return minutosSinAlmuerzo(v.desde, v.hasta);
  if (!p.FechaInicio || !p.FechaFin || p.FechaFin < p.FechaInicio) return 0;
  return rangoFechas(p.FechaInicio, p.FechaFin).reduce((s, f) => s + minutosJornada(f), 0);
}

/** "2 h 30 min" (o "4 h"). */
const textoMin = m => { m = Math.round(num(m)); const h = Math.floor(m / 60), r = m % 60; return h ? (r ? `${h} h ${r} min` : `${h} h`) : `${r} min`; };

/** Texto de la duración: "Mañana · 07:30–12:00 (4 h 30 min)" o "Día completo". */
function textoDuracion(p) {
  const v = ventanaPermiso(p);
  return v ? `${duracionDe(p)} · ${v.desde}–${v.hasta} (${textoMin(minutosPermiso(p))})` : DURACION_COMPLETA;
}

/** Columna "Horas": solo para permisos de medio día o por horas. */
const horasDePermiso = p => (esParcial(p) ? textoMin(minutosPermiso(p)) : '—');

/** Texto de "Remunerado" para RRHH y Dirección (el empleado nunca lo recibe). */
function textoRemunerado(p, corto = false) {
  if (!p.Remunerado) return corto ? '—' : 'Sin indicar';
  if (p.Remunerado !== CON_HORAS_POR_RECUPERAR) return p.Remunerado;
  const t = `${textoMin(p.MinRecuperar)} por recuperar`;
  return corto ? `Sí · ${t}${p.Recuperado === 'SI' ? ' (recuperadas)' : ''}` : `${p.Remunerado} · ${t}${p.Recuperado === 'SI' ? ' ✔ recuperadas' : ''}`;
}

/** Permisos con horas que aún no se han recuperado (solo aprobados). */
const porRecuperar = lista => lista.filter(p => p.Estado === 'Aprobado' && p.Remunerado === CON_HORAS_POR_RECUPERAR && p.Recuperado !== 'SI' && num(p.MinRecuperar) > 0);

async function cargarPermisos(forzar = false) {
  try { await asegurarCatalogo(forzar); } catch (e) { return toast(e.message, 'error'); }
  pintarPermisos();
}

function pintarPermisos() {
  const q = $('#per-buscar').value.trim(), dep = $('#per-depto').value, tipo = $('#per-tipo').value, est = $('#per-estado').value;
  const lista = S.permisos.map(p => Object.assign({ _e: empPorId(p.EmpleadoID) || {} }, p))
    .filter(p => coincide(p._e, q) && (!dep || p._e.Departamento === dep) && (!tipo || p.Tipo === tipo) && (!est || p.Estado === est))
    .sort((a, b) => (a.Estado === 'Pendiente') !== (b.Estado === 'Pendiente') ? (a.Estado === 'Pendiente' ? -1 : 1) : (a.FechaInicio < b.FechaInicio ? 1 : -1));
  $('#print-detalle').textContent = `Permisos y vacaciones · Impreso: ${new Date().toLocaleString('es-VE')}`;
  renderTabla('per-tabla', 't-permisos', [
    { t: 'Empleado', v: p => `<button data-acc="ver-expediente" data-id="${esc(p.EmpleadoID)}" class="font-semibold text-slate-800 hover:text-marca-700 text-left">${esc(nombreCompleto(p._e))}</button><div class="text-xs text-slate-400">${esc(p._e.Departamento || '')}</div>`, s: p => nombreCompleto(p._e), c: p => nombreCompleto(p._e) },
    { t: 'Departamento', v: p => esc(p._e.Departamento), c: p => p._e.Departamento, cls: 'hidden' },
    { t: 'Tipo', v: p => `${esc(p.Tipo)}${p.Origen === 'EMPLEADO' ? '<div class="text-[11px] text-navy-700 font-semibold">📱 Solicitado por el empleado</div>' : ''}${p.SoporteFileID ? `<button data-acc="ver-soporte" data-id="${esc(p.ID)}" class="text-xs text-navy-700 hover:text-marca-700"><i data-lucide="paperclip" class="w-3.5 h-3.5 inline"></i> soporte</button>` : ''}`, s: p => p.Tipo, c: p => p.Tipo },
    { t: 'Desde', v: p => fmtFecha(p.FechaInicio), s: p => p.FechaInicio, c: p => p.FechaInicio },
    { t: 'Hasta', v: p => fmtFecha(p.FechaFin), s: p => p.FechaFin, c: p => p.FechaFin },
    { t: 'Días', v: p => (esParcial(p) ? '—' : esc(p.Dias)), s: p => num(p.Dias), c: p => p.Dias, cls: 'text-right' },
    { t: 'Duración', v: p => { const w = ventanaPermiso(p); return w ? `${esc(duracionDe(p))}<div class="text-xs text-slate-400">${esc(w.desde)}–${esc(w.hasta)}</div>` : esc(DURACION_COMPLETA); }, s: p => duracionDe(p), c: p => duracionDe(p) },
    { t: 'Horas', v: p => horasDePermiso(p), s: p => (esParcial(p) ? minutosPermiso(p) : 0), c: p => horasDePermiso(p), cls: 'text-right whitespace-nowrap' },
    { t: 'Remunerado', v: p => `<span class="text-xs ${p.Remunerado ? 'text-slate-700' : 'text-slate-400'}">${esc(textoRemunerado(p, true))}</span>`, s: p => p.Remunerado || '', c: p => textoRemunerado(p) },
    { t: 'Estado', v: p => insigniaEstado(p.Estado) + (p.ComentarioRevision ? `<p class="text-xs text-slate-500 mt-1">${esc(p.ComentarioRevision)}</p>` : ''), s: p => p.Estado, c: p => p.Estado },
    { t: 'Observación', v: p => `<span class="text-xs text-slate-500">${esc(p.Observacion)}</span>`, c: p => p.Observacion, cls: 'envolver' },
    { t: '', v: p => `<div class="flex justify-end gap-1 no-print whitespace-nowrap">
        ${p.Estado === 'Pendiente' ? `<button data-acc="estado-permiso" data-id="${esc(p.ID)}" data-estado="Aprobado" class="aprobador btn-sm btn bg-emerald-50 text-emerald-700 hover:bg-emerald-100" title="Aprobar"><i data-lucide="check" class="w-4 h-4"></i>Aprobar</button>
        <button data-acc="estado-permiso" data-id="${esc(p.ID)}" data-estado="Rechazado" class="aprobador btn-sm btn bg-rose-50 text-rose-700 hover:bg-rose-100" title="Rechazar"><i data-lucide="x" class="w-4 h-4"></i></button>` : ''}
        <button data-acc="editar-permiso" data-id="${esc(p.ID)}" class="solo-rrhh btn-fantasma btn-sm" title="Editar"><i data-lucide="pencil" class="w-4 h-4"></i></button>
        <button data-acc="borrar-permiso" data-id="${esc(p.ID)}" class="solo-rrhh btn-fantasma btn-sm text-rose-600" title="Eliminar"><i data-lucide="trash-2" class="w-4 h-4"></i></button></div>`, cls: 'text-right' }
  ], lista, { vacio: 'No hay permisos registrados con estos filtros.' });
  pintarHorasPorRecuperar(q, dep);

  const vac = S.empleados.filter(e => e.Estado !== 'Inactivo' && coincide(e, q) && (!dep || e.Departamento === dep)).sort(ordenarNombre)
    .map(e => Object.assign({ e }, saldoVacaciones(e) || { anios: 0, generados: 0, disfrutados: 0, pendientes: 0, proximo: '', diasProximo: 15 }));
  renderTabla('vac-tabla', 't-vacaciones', [
    { t: 'Empleado', v: r => `<button data-acc="ver-expediente" data-id="${esc(r.e.ID)}" data-tab="permisos" class="font-semibold text-slate-800 hover:text-marca-700 text-left">${esc(nombreCompleto(r.e))}</button>`, s: r => nombreCompleto(r.e), c: r => nombreCompleto(r.e) },
    { t: 'Departamento', v: r => esc(r.e.Departamento), s: r => r.e.Departamento, c: r => r.e.Departamento },
    { t: 'Ingreso', v: r => fmtFecha(r.e.FechaIngreso), s: r => r.e.FechaIngreso, c: r => r.e.FechaIngreso },
    { t: 'Años', v: r => r.anios, s: r => r.anios, c: r => r.anios, cls: 'text-right' },
    { t: 'Generados', v: r => r.generados, s: r => r.generados, c: r => r.generados, cls: 'text-right' },
    { t: 'Disfrutados', v: r => r.disfrutados, s: r => r.disfrutados, c: r => r.disfrutados, cls: 'text-right' },
    { t: 'Pendientes', v: r => `<b class="${r.pendientes >= 30 ? 'text-rose-600' : r.pendientes > 0 ? 'text-marca-700' : 'text-slate-500'}">${r.pendientes}</b>`, s: r => r.pendientes, c: r => r.pendientes, cls: 'text-right' },
    { t: 'Próximo aniversario', v: r => r.proximo ? `${fmtFecha(r.proximo)} <span class="text-xs text-slate-400">(+${r.diasProximo} días)</span>` : '—', s: r => r.proximo, c: r => r.proximo }
  ], vac, { vacio: 'Sin empleados activos.' });
}

/** Tarjeta "Horas por recuperar": cuánto debe cada persona; RRHH marca cuando se recuperaron. No toca las horas extra. */
function pintarHorasPorRecuperar(q = '', dep = '') {
  const cont = $('#per-recuperar');
  if (!cont) return;
  const pend = porRecuperar(S.permisos).map(p => Object.assign({ _e: empPorId(p.EmpleadoID) || {} }, p))
    .filter(p => coincide(p._e, q) && (!dep || p._e.Departamento === dep));
  cont.classList.toggle('hidden', !pend.length);
  if (!pend.length) { cont.innerHTML = ''; return; }
  const grupos = {};
  pend.forEach(p => { (grupos[p.EmpleadoID] = grupos[p.EmpleadoID] || []).push(p); });
  const total = pend.reduce((s, p) => s + num(p.MinRecuperar), 0);
  const filas = Object.values(grupos).sort((a, b) => ordenarNombre(a[0]._e, b[0]._e)).map(ps => {
    const e = ps[0]._e, suma = ps.reduce((s, p) => s + num(p.MinRecuperar), 0);
    return `<div class="px-5 py-3">
      <div class="flex items-center justify-between gap-3"><button data-acc="ver-expediente" data-id="${esc(e.ID)}" data-tab="permisos" class="font-semibold text-slate-800 hover:text-marca-700 text-left truncate">${esc(nombreCompleto(e))}</button>
        <span class="shrink-0 text-sm font-extrabold text-marca-700 tabular-nums">${esc(textoMin(suma))}</span></div>
      ${ps.map(p => `<div class="mt-1.5 flex items-center justify-between gap-2 text-xs text-slate-500">
        <span class="min-w-0">${esc(p.Tipo)} · ${esc(fmtFecha(p.FechaInicio))}${p.FechaFin !== p.FechaInicio ? ' → ' + esc(fmtFecha(p.FechaFin)) : ''}${esParcial(p) ? ' · ' + esc(duracionDe(p)) : ''} · <b>${esc(textoMin(p.MinRecuperar))}</b></span>
        <button data-acc="marcar-recuperado" data-id="${esc(p.ID)}" class="solo-rrhh btn-sec btn-sm shrink-0"><i data-lucide="check-check" class="w-4 h-4"></i>Marcar recuperado</button></div>`).join('')}
    </div>`;
  }).join('');
  cont.innerHTML = `<div class="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
      <div><h3 class="titulo-tarjeta">Horas por recuperar</h3><p class="text-xs text-slate-400">Permisos remunerados con horas por recuperar. No cambia las horas extra.</p></div>
      <span class="insignia bg-oro-100 text-navy-900">${Object.keys(grupos).length} persona${Object.keys(grupos).length === 1 ? '' : 's'} · ${esc(textoMin(total))}</span></div>
    <div class="divide-y divide-slate-100">${filas}</div>`;
  iconos();
}

/** RRHH confirma que la persona ya recuperó las horas de ese permiso. */
async function marcarRecuperado(id) {
  const p = S.permisos.find(x => x.ID === id);
  if (!p) return;
  if (!await dialogo({ titulo: '¿Horas recuperadas?', mensaje: `${nombreCompleto(empPorId(p.EmpleadoID))} recuperó ${textoMin(p.MinRecuperar)} del permiso del ${fmtFecha(p.FechaInicio)}. Saldrá de la lista de horas por recuperar.`, boton: 'Marcar recuperado' })) return;
  try {
    const r = await api('marcarRecuperado', { id }, { texto: 'Guardando…' });
    Object.assign(p, r);
    toast('Horas marcadas como recuperadas.', 'ok');
    invalidarCache();
    pintarPermisos();
  } catch (e) { toast(e.message, 'error', 6000); }
}

/* ---- v4.3: planilla semanal de permisos (lunes a sábado), con su propio formato de impresión ---- */

/** Lunes de la semana de una fecha (el domingo pertenece a la semana que empezó el lunes anterior). */
const lunesDe = f => sumarDias(f, -(diaSemana(f) - 1));

/** Abre la planilla semanal con su selector de semana y departamento. */
async function formPlanillaPermisos() {
  try { await asegurarCatalogo(); } catch (e) { return toast(e.message, 'error'); }
  const hoy = hoyStr();
  abrirModal({
    titulo: 'Planilla semanal de permisos',
    ancho: 'sm:max-w-5xl',
    cuerpo: `<div class="no-print grid sm:grid-cols-3 gap-3 mb-4">
        <div><label class="etiqueta">Semana</label><select id="pl-semana" class="campo">${opciones([{ v: 'esta', t: 'Esta semana' }, { v: 'anterior', t: 'Semana anterior' }, { v: 'otra', t: 'Otra semana…' }], 'esta')}</select></div>
        <div id="pl-fecha-caja" class="hidden"><label class="etiqueta">Cualquier día de esa semana</label><input id="pl-fecha" type="date" class="campo" value="${esc(hoy)}"></div>
        <div><label class="etiqueta">Departamento</label><select id="pl-depto" class="campo">${opciones(S.sesion.departamentos || [], $('#per-depto')?.value || '', 'Todos los departamentos')}</select></div>
      </div>
      <p class="no-print text-xs text-slate-500 mb-3">Salen los permisos <b>aprobados</b> de lunes a sábado de la semana elegida. Para guardarla como PDF: pulsa <b>Imprimir / Guardar PDF</b> y en "Destino" elige <b>Guardar como PDF</b>.</p>
      <div id="pl-hoja" class="hoja-impresion rounded-xl border border-slate-200 p-4 sm:p-7"></div>`,
    pie: `<button data-acc="cancelar-modal" class="btn-sec">Cerrar</button><button data-acc="imprimir-planilla" class="btn-primario"><i data-lucide="printer" class="w-4 h-4"></i>Imprimir / Guardar PDF</button>`
  });
  $('#pl-semana').addEventListener('change', () => { $('#pl-fecha-caja').classList.toggle('hidden', $('#pl-semana').value !== 'otra'); pintarPlanillaPermisos(); });
  ['#pl-fecha', '#pl-depto'].forEach(id => $(id).addEventListener('change', pintarPlanillaPermisos));
  pintarPlanillaPermisos();
}

/** Lunes de la semana elegida en el selector. */
function semanaElegida() {
  const hoy = hoyStr(), op = $('#pl-semana')?.value || 'esta';
  if (op === 'anterior') return sumarDias(lunesDe(hoy), -7);
  if (op === 'otra' && /^\d{4}-\d{2}-\d{2}$/.test($('#pl-fecha')?.value || '')) return lunesDe($('#pl-fecha').value);
  return lunesDe(hoy);
}

/**
 * Recorta un permiso a la semana (lunes a sábado): fechas y días solo de la parte que cae en ella,
 * con la nota "Continúa de la semana anterior" o "Sigue la próxima semana".
 */
function recortarASemana(p, lunes, sabado) {
  const ini = p.FechaInicio < lunes ? lunes : p.FechaInicio, fin = p.FechaFin > sabado ? sabado : p.FechaFin;
  const lab = S.sesion.diasLaborables || [1, 2, 3, 4, 5, 6];
  const dias = rangoFechas(ini, fin).filter(f => lab.includes(diaSemana(f))).length;
  const notas = [];
  if (p.FechaInicio < lunes) notas.push('Continúa de la semana anterior');
  if (p.FechaFin > sabado) notas.push('Sigue la próxima semana');
  return Object.assign({}, p, { _ini: ini, _fin: fin, _dias: esParcial(p) ? 0 : dias, _notas: notas });
}

/** Dibuja la planilla semanal: resumen, tabla por departamento y firmas. */
function pintarPlanillaPermisos() {
  const cont = $('#pl-hoja');
  if (!cont) return;
  const lunes = semanaElegida(), sabado = sumarDias(lunes, 5), depto = $('#pl-depto').value;
  const lista = S.permisos.filter(p => p.Estado === 'Aprobado' && p.FechaInicio <= sabado && p.FechaFin >= lunes)
    .map(p => Object.assign({ _e: empPorId(p.EmpleadoID) || {} }, p))
    .filter(p => !depto || p._e.Departamento === depto)
    .map(p => recortarASemana(p, lunes, sabado))
    .sort((a, b) => (a._e.Departamento || '').localeCompare(b._e.Departamento || '', 'es') || ordenarNombre(a._e, b._e) || (a._ini < b._ini ? -1 : 1));
  const cuenta = v => lista.filter(p => p.Remunerado === v).length;
  const semanaTxt = `Semana del ${fmtFecha(lunes)} al ${fmtFecha(sabado)}`;
  const chip = (t, v, cls = '') => `<div class="rounded-xl border border-slate-200 px-3 py-2 ${cls}"><p class="text-[10px] font-semibold uppercase tracking-wide text-slate-500">${t}</p><p class="text-lg font-extrabold text-slate-900 tabular-nums">${v}</p></div>`;
  const fechas = p => p._ini === p._fin ? esc(fmtFechaCorta(p._ini)) : `${esc(fmtFechaCorta(p._ini))} – ${esc(fmtFechaCorta(p._fin))}`;
  const cuanto = p => esParcial(p) ? `${esc(duracionDe(p))}<span class="block text-[10px] text-slate-400">${esc(ventanaPermiso(p)?.desde || '')}–${esc(ventanaPermiso(p)?.hasta || '')}</span>` : `${p._dias} día${p._dias === 1 ? '' : 's'}`;
  const deptos = [...new Set(lista.map(p => p._e.Departamento || 'Sin departamento'))];
  const cuerpo = deptos.map(d => `<tr class="pl-depto"><td colspan="6">${esc(d)}</td></tr>` + lista.filter(p => (p._e.Departamento || 'Sin departamento') === d).map(p => `<tr>
      <td><b>${esc(nombreCompleto(p._e))}</b><span class="block text-[10px] text-slate-400">C.I. ${esc(p._e.Cedula || '')}</span></td>
      <td class="envolver">${esc(p.Tipo)}${p.Observacion ? `<span class="block text-[10px] text-slate-400">${esc(p.Observacion)}</span>` : ''}</td>
      <td>${fechas(p)}${p._notas.map(n => `<span class="block text-[10px] font-semibold text-marca-700">${esc(n)}</span>`).join('')}</td>
      <td>${cuanto(p)}</td><td class="text-right">${horasDePermiso(p)}</td><td class="envolver">${esc(textoRemunerado(p))}</td></tr>`).join('')).join('');
  cont.innerHTML = `<div class="flex flex-wrap items-start justify-between gap-4 pb-4 mb-4 border-b-2 border-navy-900">
      <div class="flex items-center gap-3"><img src="logo.png" alt="" class="h-12 w-12 object-contain">
        <div><p class="text-lg font-extrabold text-navy-900 leading-tight">Sumanpek, C.A.</p><p class="text-xs text-slate-500">Recursos Humanos · Permisos y vacaciones</p></div></div>
      <div class="text-right"><p class="font-extrabold text-slate-900">Planilla semanal de permisos</p><p class="text-sm text-slate-600">${esc(semanaTxt)}${depto ? ' · ' + esc(depto) : ''}</p>
        <p class="text-[11px] text-slate-400">Generada el ${esc(new Date().toLocaleString('es-VE'))}</p></div></div>
    <div class="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-4">
      ${chip('Semana', `<span class="text-sm">${esc(fmtFechaCorta(lunes))} – ${esc(fmtFechaCorta(sabado))}</span>`, 'col-span-2 sm:col-span-1')}${chip('Total', lista.length)}${chip('Remunerados', cuenta('Remunerado'))}${chip('No remunerados', cuenta('No remunerado'))}${chip('Con horas por recuperar', cuenta(CON_HORAS_POR_RECUPERAR))}</div>
    <div class="overflow-x-auto"><table class="rep-tabla pl-tabla"><thead><tr><th>Empleado</th><th>Tipo</th><th>Fechas en la semana</th><th>Duración</th><th class="text-right">Horas</th><th>Remunerado</th></tr></thead>
      <tbody>${cuerpo || '<tr><td colspan="6" class="text-center text-slate-400 py-6">No hay permisos aprobados en esta semana.</td></tr>'}</tbody></table></div>
    <div class="rep-firma grid grid-cols-2 gap-10 mt-14">${['Recursos Humanos', 'Dirección'].map(f => `<div class="text-center"><div class="border-t border-slate-400 pt-1 text-xs text-slate-600">${f}</div></div>`).join('')}</div>
    <p class="text-[10px] text-slate-400 mt-6 text-center">Sumanpek App · © Anabel Martínez RRHH · Solo días de lunes a sábado; el domingo no es laborable.</p>`;
}

/**
 * Imprime solo la planilla (hoja vertical, tema claro, sin página en blanco).
 * Usa una hoja de estilos temporal: la regla general de la app imprime en horizontal.
 */
function imprimirPlanilla() {
  const estilo = document.createElement('style');
  estilo.id = 'print-planilla-estilo';
  estilo.textContent = '@page { size: portrait; margin: 12mm; }';
  document.head.appendChild(estilo);
  document.body.classList.add('print-modal', 'print-planilla');
  const quitar = () => { document.body.classList.remove('print-modal', 'print-planilla'); estilo.remove(); window.removeEventListener('afterprint', quitar); };
  window.addEventListener('afterprint', quitar);
  setTimeout(() => { window.print(); setTimeout(quitar, 1500); }, 50);
}

/** Formulario de RRHH para registrar o editar un permiso (v4.3: duración, horas y remuneración). */
async function formPermiso({ id = null, emp = null } = {}) {
  try { await asegurarCatalogo(); } catch (e) { return toast(e.message, 'error'); }
  const fuente = S.exp ? S.exp.permisos.concat(S.permisos) : S.permisos;
  const p = id ? (fuente.find(x => x.ID === id) || {}) : { EmpleadoID: emp || '', Tipo: 'Vacaciones', Estado: 'Aprobado', FechaInicio: hoyStr(), FechaFin: hoyStr() };
  const activos = S.empleados.filter(e => e.Estado !== 'Inactivo' || e.ID === p.EmpleadoID).sort(ordenarNombre);
  const empExp = S.exp?.empleado.ID;
  const volver = empExp ? (() => verExpediente(empExp, 'permisos')) : null;
  const cat = S.sesion.catalogos;
  const remuneraciones = cat.remuneracionesPermiso || ['Remunerado', 'No remunerado', CON_HORAS_POR_RECUPERAR];
  const horasRec = p.Remunerado === CON_HORAS_POR_RECUPERAR && p.MinRecuperar !== '' && p.MinRecuperar !== undefined ? String(Math.round(num(p.MinRecuperar) / 60 * 100) / 100) : '';
  abrirModal({
    titulo: id ? 'Editar permiso' : 'Registrar permiso o vacaciones',
    volver,
    cuerpo: `<form id="f-permiso" class="grid sm:grid-cols-2 gap-4">
      <input type="hidden" name="ID" value="${esc(p.ID || '')}">
      <div class="sm:col-span-2"><label class="etiqueta">Empleado *</label><select name="EmpleadoID" class="campo" required>${opciones(activos.map(e => ({ v: e.ID, t: `${nombreCompleto(e)} · ${e.Departamento}` })), p.EmpleadoID, 'Selecciona…')}</select></div>
      <div><label class="etiqueta">Tipo *</label><select name="Tipo" class="campo" required>${opciones(cat.tiposPermiso, p.Tipo)}</select></div>
      <div><label class="etiqueta">Estado *</label><select name="Estado" class="campo" required>${opciones(cat.estadosPermiso, p.Estado)}</select></div>
      <div><label class="etiqueta">Duración *</label><select name="Duracion" class="campo">${opciones(cat.duracionesPermiso || DURACIONES_PERMISO, duracionDe(p))}</select>
        <p id="per-dur-ayuda" class="text-xs text-slate-400 mt-1"></p></div>
      <div id="per-horas" class="grid grid-cols-2 gap-3 hidden">
        <div><label class="etiqueta">Desde la hora *</label><input name="HoraDesde" type="time" class="campo" value="${esc(String(p.HoraDesde || '').slice(0, 5))}"></div>
        <div><label class="etiqueta">Hasta la hora *</label><input name="HoraHasta" type="time" class="campo" value="${esc(String(p.HoraHasta || '').slice(0, 5))}"></div>
      </div>
      <div><label id="per-ini-etq" class="etiqueta">Desde *</label><input name="FechaInicio" type="date" class="campo" required value="${esc(p.FechaInicio)}"></div>
      <div id="per-fin-caja"><label class="etiqueta">Hasta *</label><input name="FechaFin" type="date" class="campo" required value="${esc(p.FechaFin)}"></div>
      <div id="per-dias-caja"><label class="etiqueta">Días (hábiles)</label><input name="Dias" type="number" min="0" step="0.5" class="campo" value="${esc(p.Dias || '')}"><p class="text-xs text-slate-400 mt-1">Se calcula solo; puedes ajustarlo.</p></div>
      <div id="per-saldo" class="text-xs text-slate-500 self-center"></div>
      <div><label class="etiqueta">Remunerado</label><select name="Remunerado" class="campo">${opciones(remuneraciones, p.Remunerado || '', 'Sin indicar')}</select>
        <p class="text-xs text-slate-400 mt-1">Solo lo ven RRHH y Dirección; el empleado no.</p></div>
      <div id="per-rec-caja" class="hidden"><label class="etiqueta">Horas por recuperar</label><input name="HorasRecuperar" type="number" min="0" step="0.25" class="campo" value="${esc(horasRec)}">
        <p id="per-rec-ayuda" class="text-xs text-slate-400 mt-1"></p></div>
      <div class="sm:col-span-2"><label class="etiqueta">Observación</label><textarea name="Observacion" rows="2" class="campo" placeholder="Ej.: Reposo según certificado médico N.º…">${esc(p.Observacion || '')}</textarea></div>
    </form>`,
    pie: `<button data-acc="cancelar-modal" class="btn-sec">Cancelar</button><button data-acc="guardar-permiso" class="btn-primario"><i data-lucide="check" class="w-4 h-4"></i>Guardar</button>`
  });
  const form = $('#f-permiso');
  // Las horas escritas solo cuentan en "Por horas": Mañana y Tarde usan siempre las horas de Ajustes
  const borrador = () => { const porHoras = form.Duracion.value === 'Por horas'; return { FechaInicio: form.FechaInicio.value, FechaFin: form.FechaFin.value, Duracion: form.Duracion.value, HoraDesde: porHoras ? form.HoraDesde.value : '', HoraHasta: porHoras ? form.HoraHasta.value : '' }; };
  const recalcular = (cambioFechas) => {
    const ini = form.FechaInicio.value, fin = form.FechaFin.value;
    if (cambioFechas && ini && fin && fin >= ini) {
      const lab = S.sesion.diasLaborables;
      form.Dias.value = rangoFechas(ini, fin).filter(f => lab.includes(diaSemana(f))).length;
    }
    const e = empPorId(form.EmpleadoID.value);
    const v = e ? saldoVacaciones(e) : null;
    $('#per-saldo').innerHTML = v && form.Tipo.value === 'Vacaciones' ? `Saldo actual de vacaciones: <b>${v.pendientes}</b> días pendientes.` : '';
    const conHoras = form.Remunerado.value === CON_HORAS_POR_RECUPERAR;
    $('#per-rec-caja').classList.toggle('hidden', !conHoras);
    $('#per-rec-ayuda').textContent = conHoras ? `Vacío = automático (${textoMin(minutosPermiso(borrador()))}). Puedes escribir otra cantidad.` : '';
  };
  const duracion = () => {
    const vac = form.Tipo.value === 'Vacaciones';
    if (vac) form.Duracion.value = DURACION_COMPLETA;
    [...form.Duracion.options].forEach(o => { o.disabled = vac && o.value !== DURACION_COMPLETA; });
    const d = form.Duracion.value, parcial = d !== DURACION_COMPLETA, h = horasPermiso();
    if (parcial) form.FechaFin.value = form.FechaInicio.value;
    $('#per-fin-caja').classList.toggle('hidden', parcial);
    $('#per-dias-caja').classList.toggle('hidden', parcial);
    $('#per-horas').classList.toggle('hidden', d !== 'Por horas');
    form.HoraDesde.required = form.HoraHasta.required = d === 'Por horas';
    $('#per-ini-etq').textContent = parcial ? 'Fecha *' : 'Desde *';
    const w = ventanaPermiso(borrador());
    $('#per-dur-ayuda').textContent = vac ? 'Las vacaciones son siempre por días completos.'
      : d === 'Mañana' ? `De ${h.manana.desde} a ${h.manana.hasta}.` : d === 'Tarde' ? `De ${h.tarde.desde} a ${h.tarde.hasta}.`
        : d === 'Por horas' && w ? `${textoMin(minutosPermiso(borrador()))} (sin contar el almuerzo de 12:00 a 13:00).` : '';
    recalcular(false);
  };
  // Si cambian las fechas o el horario, las horas por recuperar vuelven a "automático".
  const autoRecuperar = () => { form.HorasRecuperar.value = ''; };
  form.FechaInicio.addEventListener('change', () => { if (form.FechaFin.value < form.FechaInicio.value || form.Duracion.value !== DURACION_COMPLETA) form.FechaFin.value = form.FechaInicio.value; autoRecuperar(); recalcular(true); duracion(); });
  form.FechaFin.addEventListener('change', () => { autoRecuperar(); recalcular(true); });
  form.EmpleadoID.addEventListener('change', () => recalcular(false));
  ['Duracion', 'HoraDesde', 'HoraHasta'].forEach(n => form[n].addEventListener('change', () => { autoRecuperar(); duracion(); }));
  form.Remunerado.addEventListener('change', () => recalcular(false));
  const otro = () => { form.Observacion.required = form.Tipo.value === TIPO_OTRO; form.Observacion.placeholder = form.Tipo.value === TIPO_OTRO ? 'Obligatorio: explica el motivo del permiso.' : 'Ej.: Reposo según certificado médico N.º…'; };
  form.Tipo.addEventListener('change', () => { recalcular(false); otro(); duracion(); });
  recalcular(!id); otro(); duracion();
}

/** Envía el permiso al servidor. Las horas por recuperar se escriben en horas y viajan en minutos. */
async function guardarPermiso() {
  const form = $('#f-permiso');
  if (!form.reportValidity()) return;
  const datos = datosFormulario(form);
  if (!datos.Duracion) datos.Duracion = DURACION_COMPLETA;
  if (datos.Duracion !== DURACION_COMPLETA) { datos.FechaFin = datos.FechaInicio; datos.Dias = ''; }
  if (datos.Duracion !== 'Por horas') { datos.HoraDesde = ''; datos.HoraHasta = ''; }
  if (datos.Duracion === 'Por horas' && datos.HoraHasta <= datos.HoraDesde) return toast('La hora "hasta" debe ser posterior a la hora "desde".', 'aviso');
  datos.MinRecuperar = datos.HorasRecuperar === '' || datos.HorasRecuperar === undefined ? '' : Math.round(num(datos.HorasRecuperar) * 60);
  delete datos.HorasRecuperar;
  try {
    await api('guardarPermiso', { permiso: datos }, { texto: 'Guardando permiso…' });
    toast('Permiso guardado.', 'ok');
    await asegurarCatalogo(true); invalidarCache();
    if (S.modalVolver) verExpediente(S.exp ? S.exp.empleado.ID : datos.EmpleadoID, 'permisos');
    else cerrarModal();
    if (S.seccion === 'permisos') pintarPermisos();
  } catch (e) { toast(e.message, 'error', 6000); }
}

async function cambiarEstadoPermiso(id, estado) {
  const p = S.permisos.find(x => x.ID === id);
  if (!p) return;
  const quien = nombreCompleto(empPorId(p.EmpleadoID));
  let comentario = '';
  if (estado === 'Aprobado') {
    const cuando = esParcial(p) ? `el ${fmtFecha(p.FechaInicio)} · ${textoDuracion(p)}` : `del ${fmtFecha(p.FechaInicio)} al ${fmtFecha(p.FechaFin)} (${p.Dias} día(s))`;
    if (!await dialogo({ titulo: `¿Aprobar ${p.Tipo.toLowerCase()}?`, mensaje: `${quien} · ${cuando}. Se le avisará por correo. Si es remunerado, indícalo después con el lápiz (Editar).`, boton: 'Aprobar' })) return;
  } else {
    comentario = await dialogo({ titulo: 'Rechazar solicitud', mensaje: `${quien} verá este motivo en su celular y en su correo.`, boton: 'Rechazar', peligro: true, conTexto: true, placeholder: 'Ej.: Esa semana hay entrega importante; propón otra fecha.' });
    if (!comentario) return;
  }
  try {
    await api('resolverPermiso', { id, decision: estado, comentario }, { texto: estado === 'Aprobado' ? 'Aprobando…' : 'Rechazando…' });
    toast(`Permiso ${estado.toLowerCase()}.`, 'ok');
    await asegurarStore(null, null, { forzar: true }); pintarPermisos();
  } catch (e) { toast(e.message, 'error', 6000); }
}

async function borrarPermiso(id) {
  const empExp = S.exp?.empleado.ID;
  if (!await confirmar('Se eliminará este registro de permiso. Si eran vacaciones, el saldo se recalculará.', { titulo: '¿Eliminar permiso?' })) return;
  try {
    await api('eliminarPermiso', { id }, { texto: 'Eliminando…' });
    toast('Permiso eliminado.', 'ok');
    await asegurarCatalogo(true); invalidarCache();
    if (empExp) verExpediente(empExp, 'permisos');
    if (S.seccion === 'permisos') pintarPermisos();
  } catch (e) { toast(e.message, 'error'); }
}

/* ======================= 17. EVALUACIONES ======================= */
async function cargarEvaluaciones(forzar = false) {
  try { await asegurarCatalogo(forzar); } catch (e) { return toast(e.message, 'error'); }
  pintarEvaluaciones();
}

function pintarEvaluaciones() {
  const q = $('#ev-buscar').value.trim(), dep = $('#ev-depto').value, per = $('#ev-periodo').value;
  const lista = S.evaluaciones.map(v => Object.assign({ _e: empPorId(v.EmpleadoID) || {} }, v))
    .filter(v => coincide(v._e, q) && (!dep || v._e.Departamento === dep) && (!per || v.Periodo === per))
    .sort((a, b) => a.Periodo === b.Periodo ? num(b.Promedio) - num(a.Promedio) : (a.Periodo < b.Periodo ? 1 : -1));
  $('#print-detalle').textContent = `Evaluación de desempeño${per ? ' · ' + fmtPeriodo(per) : ''} · Impreso: ${new Date().toLocaleString('es-VE')}`;

  const grupos = {};
  lista.forEach(v => { const d = v._e.Departamento || 'Sin departamento'; (grupos[d] = grupos[d] || []).push(num(v.Promedio)); });
  const dl = Object.keys(grupos).sort((a, b) => a.localeCompare(b, 'es'));
  const prom = arr => arr.length ? arr.reduce((s, x) => s + x, 0) / arr.length : 0;
  grafico('ch-eval-deptos', {
    type: 'bar',
    data: { labels: dl, datasets: [{ label: 'Promedio', data: dl.map(d => +prom(grupos[d]).toFixed(1)), backgroundColor: dl.map((_, i) => colorSerie(i)), borderRadius: 8, borderSkipped: false }] },
    options: baseOpciones({ plugins: { legend: { display: false } }, scales: { y: { min: 0, max: 100 }, x: { grid: { display: false }, ticks: { font: { size: 10 } } } } })
  });
  grafico('ch-eval-criterios', {
    type: 'radar',
    data: { labels: CRITERIOS.map(c => c.t), datasets: [{ label: 'Promedio', data: CRITERIOS.map(c => { const xs = lista.filter(v => String(v[c.k] ?? '') !== '').map(v => num(v[c.k])); return xs.length ? +prom(xs).toFixed(1) : null; }), borderColor: PALETA.magenta, backgroundColor: conAlfa(PALETA.magenta, 0.16), borderWidth: 2, pointBackgroundColor: CRITERIOS.map((_, i) => colorSerie(i + 1)), pointBorderColor: '#fff', pointRadius: 6 }] },
    options: baseOpciones({ plugins: { legend: { display: false } }, scales: { r: { min: 0, max: 100, ticks: { stepSize: 25, display: false }, pointLabels: { font: { size: 10 } } } } })
  });

  renderTabla('ev-tabla', 't-evaluaciones', [
    { t: 'Empleado', v: v => `<button data-acc="ver-eval" data-id="${esc(v.ID)}" class="font-semibold text-slate-800 hover:text-marca-700 text-left">${esc(nombreCompleto(v._e))}</button><div class="text-xs text-slate-400">${esc(v._e.Departamento || '')}</div>`, s: v => nombreCompleto(v._e), c: v => nombreCompleto(v._e) },
    { t: 'Departamento', v: v => esc(v._e.Departamento), c: v => v._e.Departamento, cls: 'hidden' },
    { t: 'Período', v: v => `<span class="cap1">${esc(fmtPeriodo(v.Periodo))}</span>`, s: v => v.Periodo, c: v => v.Periodo },
    ...GRUPOS_EVAL().map(g => ({ t: g, v: v => { const x = promGrupo(v, g); return `<span class="${colorPuntaje(x)}">${x === null ? '—' : fmtNum(x)}</span>`; }, s: v => promGrupo(v, g) ?? -1, cls: 'text-right' })),
    ...CRITERIOS.map(c => ({ t: c.t, v: v => esc(v[c.k]), c: v => v[c.k] ?? '', cls: 'hidden' })),
    { t: 'Promedio', v: v => `<b class="text-base ${colorPuntaje(num(v.Promedio))}">${esc(v.Promedio)}</b>`, s: v => num(v.Promedio), c: v => String(v.Promedio).replace('.', ','), cls: 'text-right' },
    { t: 'Comentarios', v: v => `<span class="text-xs text-slate-500">${esc(v.Comentarios)}</span>`, c: v => v.Comentarios, cls: 'envolver' },
    { t: 'Evaluador', v: v => `<span class="text-xs text-slate-400">${esc(v.Evaluador)}</span>`, c: v => v.Evaluador, cls: 'hidden' },
    { t: '', v: v => v.Cerrada ? '<span class="text-xs text-slate-500">Mes cerrado</span>' : `<button data-acc="borrar-eval" data-id="${esc(v.ID)}" class="btn-fantasma btn-sm text-rose-600 no-print solo-rrhh" title="Eliminar"><i data-lucide="trash-2" class="w-4 h-4"></i></button>`, cls: 'text-right' }
  ], lista, { vacio: 'No hay evaluaciones con estos filtros.' });
}

async function formEvaluacion(emp = null) {
  try { await asegurarCatalogo(); } catch (e) { return toast(e.message, 'error'); }
  const activos = S.empleados.filter(e => e.Estado !== 'Inactivo').sort(ordenarNombre);
  const empExp = S.exp?.empleado.ID;
  const mesAnt = rangoPreset('mes_ant')[0].slice(0, 7);
  const periodo = S.cierresDesempeno?.includes(mesAnt) ? (S.sesion.hoy || hoyStr()).slice(0, 7) : mesAnt;
  abrirModal({
    titulo: 'Nueva evaluación de desempeño',
    volver: empExp ? (() => verExpediente(empExp, 'evaluaciones')) : null,
    cuerpo: `<form id="f-eval" class="space-y-4">
      <div class="grid sm:grid-cols-2 gap-4">
        <div><label class="etiqueta">Empleado *</label><select name="EmpleadoID" class="campo" required>${opciones(activos.map(e => ({ v: e.ID, t: `${nombreCompleto(e)} · ${e.Departamento}` })), emp || '', 'Selecciona…')}</select></div>
        <div><label class="etiqueta">Período evaluado *</label>${selectorMesHTML('ev-form-periodo', periodo, { name: 'Periodo' })}<p id="ev-mes-cerrado" class="hidden text-xs text-amber-700 mt-1">El desempeño de este mes ya está cerrado.</p></div>
      </div>
      <p class="text-xs text-slate-500">Califica cada criterio de 0 a 100. Si alguno no corresponde a su cargo (por ejemplo, atención al cliente), marca <b>No aplica</b> y no contará en el promedio.</p>
      ${GRUPOS_EVAL().map(g => `<div class="tarjeta p-4 space-y-4"><p class="text-xs font-bold uppercase tracking-wide text-marca-700">${g}</p>
        ${CRITERIOS.filter(c => c.g === g).map(c => `<div data-fila="${c.k}">
          <div class="flex justify-between items-center gap-2 mb-1"><label class="etiqueta mb-0">${c.t}</label>
            <div class="flex items-center gap-2">${c.k === 'Puntualidad' ? '<button type="button" data-acc="calc-puntualidad" class="text-xs font-semibold text-marca-700 hover:underline">Calcular desde asistencia</button>' : ''}${c.k === 'Responsabilidad' ? '<button type="button" data-acc="calc-responsabilidad" class="text-xs font-semibold text-marca-700 hover:underline">Calcular desde asistencia y tareas</button>' : ''}
            <label class="flex items-center gap-1 text-[11px] text-slate-500 whitespace-nowrap"><input type="checkbox" data-na="${c.k}" class="h-3.5 w-3.5"> No aplica</label>
            <input name="${c.k}" type="number" min="0" max="100" required class="campo w-20 py-1.5 text-right font-bold" value="80" data-criterio></div></div>
          <input type="range" min="0" max="100" value="80" class="w-full accent-[#C10866]" data-rango="${c.k}"></div>`).join('')}</div>`).join('')}
      <div class="tarjeta p-4 flex justify-between items-center"><span class="text-sm font-semibold">Promedio <span id="ev-n" class="text-xs text-slate-400"></span></span><span id="ev-prom" class="text-2xl font-extrabold text-marca-700">80</span></div>
      <div><label class="etiqueta">Comentarios y plan de mejora</label><textarea name="Comentarios" rows="3" class="campo" placeholder="Fortalezas, oportunidades de mejora, compromisos…"></textarea></div>
    </form>`,
    pie: `<button data-acc="cancelar-modal" class="btn-sec">Cancelar</button><button data-acc="guardar-eval" class="btn-primario"><i data-lucide="check" class="w-4 h-4"></i>Guardar evaluación</button>`
  });
  const form = $('#f-eval'), mes = $('#ev-form-periodo');
  const revisarPeriodo = () => {
    const cerrado = !!S.cierresDesempeno?.includes(mes.value);
    $('#ev-mes-cerrado').classList.toggle('hidden', !cerrado);
    $('[data-acc="guardar-eval"]').disabled = cerrado;
  };
  mes.addEventListener('change', revisarPeriodo);
  revisarPeriodo();
  const promedio = () => {
    const vals = CRITERIOS.filter(c => !form[c.k].disabled).map(c => num(form[c.k].value));
    const p = vals.length ? vals.reduce((s, x) => s + x, 0) / vals.length : 0;
    $('#ev-prom').textContent = fmtNum(p);
    $('#ev-prom').className = `text-2xl font-extrabold ${colorPuntaje(p)}`;
    $('#ev-n').textContent = `(${vals.length} de ${CRITERIOS.length} criterios)`;
  };
  $$('[data-na]', form).forEach(ch => ch.addEventListener('change', () => {
    const k = ch.dataset.na, inp = form[k], rg = $(`[data-rango="${k}"]`, form);
    inp.disabled = rg.disabled = ch.checked; inp.required = !ch.checked;
    $(`[data-fila="${k}"]`, form).classList.toggle('opacity-40', ch.checked);
    promedio();
  }));
  promedio();
  $$('[data-rango]', form).forEach(r => r.addEventListener('input', () => { form[r.dataset.rango].value = r.value; promedio(); }));
  $$('[data-criterio]', form).forEach(i => i.addEventListener('input', () => { const r = $(`[data-rango="${i.name}"]`, form); r.value = i.value; promedio(); }));
}

async function calcularPuntualidad() {
  const form = $('#f-eval');
  const id = form.EmpleadoID.value, per = form.Periodo.value;
  if (!id || !per) return toast('Selecciona el empleado y el período primero.', 'aviso');
  const [y, m] = per.split('-').map(Number);
  const desde = `${per}-01`, hasta = fechaStr(new Date(y, m, 0));
  try {
    const d = await api('datosPeriodo', { desde, hasta }, { texto: 'Calculando puntualidad…' });
    const e = d.empleados.find(x => x.ID === id);
    const r = calcularKPIs([e], d.asistencia, d.permisos, [], desde, hasta).filas[0];
    if (!r.asistidos) return toast('No hay marcajes de este empleado en ese período.', 'aviso');
    const valor = Math.round(r.pctPuntualidad * 0.7 + (r.pctAsistencia ?? 100) * 0.3);
    form.Puntualidad.value = valor;
    $('[data-rango="Puntualidad"]', form).value = valor;
    form.Puntualidad.dispatchEvent(new Event('input'));
    toast(`Puntualidad ${fmtPct(r.pctPuntualidad)} · Asistencia ${fmtPct(r.pctAsistencia)} → puntaje ${valor} (70% puntualidad + 30% asistencia).`, 'info', 7000);
  } catch (e) { toast(e.message, 'error'); }
}

/** Cuántas veces y cuántos puntos: "2 faltas (−20)". Vacío si no hubo ninguna. */
function textoDescuento(n, pts, uno, varios) {
  return n ? `${n} ${n === 1 ? uno : varios} (−${fmtNum(n * pts)})` : '';
}

/**
 * v4.3: "Responsabilidad y compromiso" sugerida por el servidor: 100 menos los puntos de Ajustes por cada
 * falta injustificada, olvido de marcaje y tarea tarde del mes. RRHH puede moverla a mano después.
 */
async function calcularResponsabilidad() {
  const form = $('#f-eval');
  const id = form.EmpleadoID.value, per = form.Periodo.value;
  if (!id || !per) return toast('Selecciona el empleado y el período primero.', 'aviso');
  if (form.Responsabilidad.disabled) return toast('Quita "No aplica" de Responsabilidad y compromiso para calcularla.', 'aviso');
  try {
    const r = await api('calcularResponsabilidad', { empleadoId: id, periodo: per }, { texto: 'Calculando responsabilidad…' });
    form.Responsabilidad.value = r.puntaje;
    $('[data-rango="Responsabilidad"]', form).value = r.puntaje;
    form.Responsabilidad.dispatchEvent(new Event('input'));
    const partes = [textoDescuento(r.faltas.length, r.puntos.falta, 'falta', 'faltas'), textoDescuento(r.olvidos.length, r.puntos.olvido, 'olvido de marcaje', 'olvidos de marcaje'),
      textoDescuento(r.tareas.length, r.puntos.tarea, 'tarea tarde', 'tareas tarde')].filter(Boolean);
    toast(partes.length ? `${partes.join(' · ')} → ${r.puntaje}` : 'Sin faltas, olvidos de marcaje ni tareas tarde en el mes → 100', 'info', 8000);
  } catch (e) { toast(e.message, 'error'); }
}

async function guardarEvaluacion() {
  const form = $('#f-eval');
  if (!form.reportValidity()) return;
  const datos = datosFormulario(form);
  CRITERIOS.forEach(c => { if (form[c.k].disabled) datos[c.k] = ''; });
  if (CRITERIOS.filter(c => datos[c.k] !== '').length < 3) return toast('Califica al menos 3 criterios.', 'aviso');
  if (!datos.Periodo) return toast('Selecciona el período evaluado.', 'aviso');
  if (S.cierresDesempeno?.includes(datos.Periodo)) return toast('El desempeño de este mes ya está cerrado.', 'aviso');
  try {
    await api('guardarEvaluacion', { evaluacion: datos }, { texto: 'Guardando evaluación…' });
    toast('Evaluación guardada.', 'ok');
    await asegurarCatalogo(true); invalidarCache();
    if (S.modalVolver) verExpediente(S.exp ? S.exp.empleado.ID : datos.EmpleadoID, 'evaluaciones');
    else cerrarModal();
    if (S.seccion === 'evaluaciones') pintarEvaluaciones();
  } catch (e) { toast(e.message, 'error', 6000); }
}

async function borrarEvaluacion(id) {
  const empExp = S.exp?.empleado.ID;
  if (!await confirmar('Se eliminará esta evaluación de forma permanente.', { titulo: '¿Eliminar evaluación?' })) return;
  try {
    await api('eliminarEvaluacion', { id }, { texto: 'Eliminando…' });
    toast('Evaluación eliminada.', 'ok');
    await asegurarCatalogo(true); invalidarCache();
    if (empExp) verExpediente(empExp, 'evaluaciones');
    if (S.seccion === 'evaluaciones') pintarEvaluaciones();
  } catch (e) { toast(e.message, 'error'); }
}

/* ======================= 17b. FOTO DE PERFIL (con recorte) ======================= */
function cambiarFoto(empleadoId = null) {
  if (!empleadoId && !S.sesion?.empleadoId) return toast('Tu correo no tiene expediente de empleado, así que no puedes tener foto de perfil.', 'aviso');
  S.fotoDestino = empleadoId;
  const inp = $('#foto-input');
  inp.value = '';
  inp.click();
}

/** Abre la foto elegida para que la persona la encuadre a su gusto (mover, acercar y girar). */
async function abrirRecorte(file) {
  if (!file) return;
  if (!/^image\//.test(file.type)) return toast('Elige una imagen (JPG o PNG).', 'aviso');
  const url = URL.createObjectURL(file);
  let img;
  try {
    img = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error('No se pudo leer la imagen. Prueba con una foto JPG o PNG.'));
      i.src = url;
    });
  } catch (e) { URL.revokeObjectURL(url); return toast(e.message, 'error'); }
  // Las fotos de cámara (12 MP o más) se reducen para que mover y acercar sea fluido.
  const k0 = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
  const base = document.createElement('canvas');
  base.width = Math.max(1, Math.round(img.naturalWidth * k0));
  base.height = Math.max(1, Math.round(img.naturalHeight * k0));
  base.getContext('2d').drawImage(img, 0, 0, base.width, base.height);
  URL.revokeObjectURL(url);
  const destino = S.fotoDestino || null;
  const empExp = S.exp?.empleado.ID, tabExp = S.expTab;
  abrirModal({
    titulo: destino && destino !== S.sesion.empleadoId ? `Foto de ${nombreCompleto(empPorId(destino))}` : 'Ajusta tu foto',
    ancho: 'sm:max-w-md',
    volver: empExp ? (() => verExpediente(empExp, tabExp)) : null,
    cuerpo: `<div class="space-y-4">
      <div id="rec-marco" class="relative mx-auto w-full max-w-[320px] aspect-square rounded-2xl overflow-hidden bg-navy-950 cursor-grab">
        <canvas id="rec-canvas" width="640" height="640" class="absolute inset-0 h-full w-full"></canvas>
        <div id="rec-mascara" class="pointer-events-none absolute inset-0"></div>
        <div class="pointer-events-none absolute inset-[1px] rounded-full ring-2 ring-white/80"></div>
      </div>
      <div class="flex items-center gap-3 px-2">
        <button type="button" data-acc="rec-zoom" data-paso="-0.25" class="btn-fantasma btn-sm" title="Alejar"><i data-lucide="zoom-out" class="w-4 h-4"></i></button>
        <input id="rec-zoom" type="range" min="1" max="4" step="0.01" value="1" class="flex-1" aria-label="Acercar o alejar">
        <button type="button" data-acc="rec-zoom" data-paso="0.25" class="btn-fantasma btn-sm" title="Acercar"><i data-lucide="zoom-in" class="w-4 h-4"></i></button>
      </div>
      <div class="flex justify-center gap-2">
        <button type="button" data-acc="rec-girar" class="btn-sec btn-sm"><i data-lucide="rotate-cw" class="w-4 h-4"></i>Girar</button>
        <button type="button" data-acc="rec-centrar" class="btn-sec btn-sm"><i data-lucide="scan" class="w-4 h-4"></i>Centrar</button>
      </div>
      <p class="text-xs text-slate-500 text-center">Arrastra la foto para moverla y usa la barra (o pellizca con dos dedos) para acercarla.<br>Lo que queda dentro del círculo será la foto de perfil.</p>
    </div>`,
    pie: `<button data-acc="cancelar-modal" class="btn-sec">Cancelar</button><button data-acc="rec-guardar" class="btn-primario"><i data-lucide="check" class="w-4 h-4"></i>Usar esta foto</button>`
  });
  iniciarRecorte(base, destino);
}

function iniciarRecorte(original, destino) {
  const cv = $('#rec-canvas'), ctx = cv.getContext('2d'), L = cv.width, marco = $('#rec-marco');
  const R = S.recorte = { src: original, zoom: 1, x: 0, y: 0, destino };
  const medidas = () => { const k = Math.max(L / R.src.width, L / R.src.height) * R.zoom; return { w: R.src.width * k, h: R.src.height * k }; };
  const dibujar = () => {
    const m = medidas();
    R.x = Math.min(0, Math.max(L - m.w, R.x));
    R.y = Math.min(0, Math.max(L - m.h, R.y));
    ctx.fillStyle = '#020b3f'; ctx.fillRect(0, 0, L, L);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(R.src, R.x, R.y, m.w, m.h);
  };
  R.zoomA = (z, ax = L / 2, ay = L / 2) => {
    z = Math.min(4, Math.max(1, z));
    const f = z / R.zoom;
    R.x = ax - (ax - R.x) * f; R.y = ay - (ay - R.y) * f; R.zoom = z;
    $('#rec-zoom').value = z;
    dibujar();
  };
  R.centrar = () => { R.zoom = 1; $('#rec-zoom').value = 1; const m = medidas(); R.x = (L - m.w) / 2; R.y = (L - m.h) / 2; dibujar(); };
  R.girar = () => {
    const c = document.createElement('canvas');
    c.width = R.src.height; c.height = R.src.width;
    const x = c.getContext('2d');
    x.translate(c.width, 0); x.rotate(Math.PI / 2); x.drawImage(R.src, 0, 0);
    R.src = c; R.centrar();
  };
  R.exportar = (px, calidad) => {
    const c = document.createElement('canvas');
    c.width = c.height = px;
    const x = c.getContext('2d'), f = px / L, m = medidas();
    x.imageSmoothingQuality = 'high';
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, px, px);
    x.drawImage(R.src, R.x * f, R.y * f, m.w * f, m.h * f);
    return c.toDataURL('image/jpeg', calidad).split(',')[1];
  };
  // Arrastrar con el dedo o el ratón, y pellizcar con dos dedos
  const punteros = new Map();
  let ultimo = null, dist0 = 0, zoom0 = 1;
  const pos = ev => { const r = cv.getBoundingClientRect(); return { x: (ev.clientX - r.left) * L / r.width, y: (ev.clientY - r.top) * L / r.height }; };
  marco.addEventListener('pointerdown', ev => {
    try { marco.setPointerCapture(ev.pointerId); } catch (e) { /* nada */ }
    punteros.set(ev.pointerId, pos(ev)); ultimo = pos(ev);
    if (punteros.size === 2) { const [a, b] = [...punteros.values()]; dist0 = Math.hypot(a.x - b.x, a.y - b.y); zoom0 = R.zoom; }
    marco.classList.replace('cursor-grab', 'cursor-grabbing');
  });
  marco.addEventListener('pointermove', ev => {
    if (!punteros.has(ev.pointerId)) return;
    const p = pos(ev);
    punteros.set(ev.pointerId, p);
    if (punteros.size >= 2) {
      const [a, b] = [...punteros.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (dist0) R.zoomA(zoom0 * d / dist0, (a.x + b.x) / 2, (a.y + b.y) / 2);
      return;
    }
    R.x += p.x - ultimo.x; R.y += p.y - ultimo.y; ultimo = p;
    dibujar();
  });
  const soltar = ev => {
    punteros.delete(ev.pointerId);
    if (punteros.size === 1) ultimo = [...punteros.values()][0];
    if (!punteros.size) marco.classList.replace('cursor-grabbing', 'cursor-grab');
  };
  marco.addEventListener('pointerup', soltar);
  marco.addEventListener('pointercancel', soltar);
  marco.addEventListener('wheel', ev => { ev.preventDefault(); const p = pos(ev); R.zoomA(R.zoom * Math.exp(-ev.deltaY * 0.0015), p.x, p.y); }, { passive: false });
  $('#rec-zoom').addEventListener('input', ev => R.zoomA(Number(ev.target.value)));
  R.centrar();
}

async function guardarRecorte() {
  const R = S.recorte;
  if (!R) return;
  const mini = R.exportar(128, 0.82), grande = R.exportar(512, 0.86);
  try {
    const r = await api('subirFoto', { empleadoId: R.destino || undefined, mini, grande }, { texto: 'Subiendo foto…' });
    S.recorte = null;
    const emp = empPorId(r.empleadoId);
    if (emp) emp.FotoMini = r.FotoMini;
    if (r.empleadoId === S.sesion.empleadoId) { S.sesion.fotoMini = r.FotoMini; pintarAvatarPropio(); }
    toast('¡Foto actualizada!', 'ok');
    if (S.exp && S.exp.empleado.ID === r.empleadoId) verExpediente(r.empleadoId, S.expTab);
    else cerrarModal();
    if (S.seccion === 'empleados' && !$('#v-admin').classList.contains('hidden')) pintarEmpleados();
  } catch (e) { toast(e.message, 'error', 6000); }
}

/* ======================= 17d. MODO OSCURO ======================= */
const temaOscuro = () => document.documentElement.classList.contains('dark');
function aplicarTema(oscuro) {
  document.documentElement.classList.toggle('dark', oscuro);
  try { localStorage.setItem('aa_tema', oscuro ? 'oscuro' : 'claro'); } catch (e) { /* nada */ }
  $('meta[name="theme-color"]')?.setAttribute('content', oscuro ? '#0b1120' : '#031263');
  $$('.icono-tema').forEach(el => {
    const i = document.createElement('i');
    i.setAttribute('data-lucide', oscuro ? 'sun' : 'moon');
    i.className = (el.getAttribute('class') || '').split(/\s+/).filter(c => /^(w|h)-/.test(c)).join(' ') + ' icono-tema';
    el.replaceWith(i);
  });
  if (window.Chart) { Chart.defaults.color = oscuro ? '#9aa8bd' : '#64748b'; Chart.defaults.borderColor = oscuro ? '#26324f' : '#e2e8f0'; }
  iconos();
}
function alternarTema(oscuro = !temaOscuro()) {
  aplicarTema(oscuro);
  if (S.sesion && !$('#v-admin').classList.contains('hidden')) {
    if (S.seccion === 'ajustes' && S.ajustes) pintarAjustes(); else redibujar();
  }
}

/* ======================= 17e. EMPLEADO: PERMISOS Y EMPLEADO DEL MES ======================= */
/** Muestra el podio publicado con los cargos y puntajes del cierre. */
function pintarEmpleadoMes() {
  const a = S.sesion?.reconocimientoPublicado, el = $('#mc-mes');
  if (!a?.podio?.length) { el.className = 'hidden'; el.innerHTML = ''; return; }
  el.className = 'tarjeta p-4 border-oro-300 bg-gradient-to-br from-oro-50 via-white to-marca-50';
  el.innerHTML = `<p class="mb-2 text-xs font-bold uppercase tracking-wide text-oro-700">🏆 ${a.podio.length === 1 ? 'Reconocimiento del mes' : 'Top 3 del mes'} · ${esc(fmtPeriodo(a.periodo))}</p>
    <ol class="grid gap-2 sm:grid-cols-3">${a.podio.map((m, i) => `<li class="min-w-0">
      <p class="break-words font-extrabold text-navy-900">${['🥇', '🥈', '🥉'][i]} ${esc(m.nombre)}${puntajeReconocimiento(m.puntaje)}</p>
      ${m.cargo ? `<p class="break-words text-xs text-slate-500">${esc(m.cargo)}</p>` : ''}</li>`).join('')}</ol>`;
}

async function cargarMisPermisos() {
  if (!S.sesion?.empleadoId) return;
  const vigente = iniciarCargaEmp('misPermisos');
  try {
    const d = await api('misPermisos', {}, { silencioso: true });
    if (!vigente()) return;
    S.misPermisos = d;
    const v = d.saldo;
    $('#mc-saldo').innerHTML = v ? `Vacaciones disponibles: <b class="text-marca-700">${v.pendientes} día${v.pendientes === 1 ? '' : 's'}</b>${v.enSolicitud ? ` · ${v.enSolicitud} en solicitud` : ''}` : 'Vacaciones, reposos y permisos';
    const lista = d.permisos.slice(0, 6);
    $('#mc-permisos-lista').innerHTML = lista.length ? lista.map(x => `
      <div class="px-5 py-3">
        <div class="flex items-center justify-between gap-3">
          <div class="min-w-0">
            <p class="text-sm font-semibold text-slate-800">${esc(x.Tipo)}</p>
            <p class="text-xs text-slate-500">${esc(fmtFecha(x.FechaInicio))}${x.FechaFin !== x.FechaInicio ? ' → ' + esc(fmtFecha(x.FechaFin)) : ''} · ${esParcial(x) ? esc(textoDuracion(x)) : esc(x.Dias) + ' día(s)'}${x.TieneSoporte ? ' · 📎' : ''}</p>
          </div>
          <div class="flex items-center gap-1 shrink-0">${insigniaEstado(x.Estado)}${x.Estado === 'Pendiente' ? `<button data-acc="anular-permiso" data-id="${esc(x.ID)}" class="btn-fantasma btn-sm text-rose-600" title="Anular solicitud"><i data-lucide="x" class="w-4 h-4"></i></button>` : ''}</div>
        </div>
        ${x.ComentarioRevision ? `<p class="text-xs mt-1.5 rounded-lg px-2.5 py-1.5 ${x.Estado === 'Rechazado' ? 'bg-rose-50 text-rose-700' : 'bg-slate-50 text-slate-600'}">RRHH: ${esc(x.ComentarioRevision)}</p>` : ''}
      </div>`).join('') : '<p class="px-5 py-4 text-xs text-slate-400 text-center">Aún no tienes solicitudes. Toca <b>Solicitar</b> para pedir vacaciones o un permiso.</p>';
    finalizarCargaEmp('misPermisos');
    iconos();
  } catch (e) { if (vigente()) finalizarCargaEmp('misPermisos', e); }
}

function formSolicitarPermiso() {
  const s = S.sesion, hoy = hoyStr(), v = S.misPermisos?.saldo;
  const min = sumarDias(hoy, -30), max = sumarDias(hoy, 366), ini = sumarDias(hoy, 7);
  abrirModal({
    titulo: 'Solicitar vacaciones o permiso',
    ancho: 'sm:max-w-lg',
    cuerpo: `<form id="f-mi-permiso" class="space-y-4">
      <div><label class="etiqueta">Tipo *</label><select name="tipo" class="campo" required>${opciones(s.tiposPermiso || [], 'Vacaciones')}</select></div>
      <div><label class="etiqueta">Duración *</label><select name="duracion" class="campo">${opciones(s.duracionesPermiso || DURACIONES_PERMISO, DURACION_COMPLETA)}</select>
        <p id="mp-dur-ayuda" class="text-xs text-slate-400 mt-1"></p></div>
      <div class="grid grid-cols-2 gap-3">
        <div><label id="mp-desde-etq" class="etiqueta">Desde *</label><input name="desde" type="date" class="campo" required min="${min}" max="${max}" value="${ini}"></div>
        <div id="mp-hasta-caja"><label class="etiqueta">Hasta *</label><input name="hasta" type="date" class="campo" required min="${min}" max="${max}" value="${ini}"></div>
      </div>
      <div id="mp-horas" class="grid grid-cols-2 gap-3 hidden">
        <div><label class="etiqueta">Desde la hora *</label><input name="horaDesde" type="time" class="campo" value="08:00"></div>
        <div><label class="etiqueta">Hasta la hora *</label><input name="horaHasta" type="time" class="campo" value="10:00"></div>
      </div>
      <div id="mp-resumen" class="rounded-xl bg-navy-50 text-navy-900 px-4 py-3 text-sm"></div>
      <div><label id="mp-obs-etq" class="etiqueta">Observación</label><textarea name="observacion" rows="2" maxlength="500" class="campo" placeholder="Ej.: Viaje familiar / Cita médica en el ambulatorio…"></textarea></div>
      <div><label class="etiqueta">Soporte (opcional): foto o PDF</label>
        <input name="archivo" type="file" accept="image/*,application/pdf" class="campo file:mr-3 file:rounded-lg file:border-0 file:bg-marca-50 file:px-3 file:py-1 file:text-marca-700 file:font-semibold">
        <p class="text-xs text-slate-400 mt-1">Para un reposo, toma una foto del certificado médico.</p></div>
      <p class="text-xs text-slate-500 bg-slate-50 rounded-xl p-3">Tu solicitud quedará <b>pendiente</b> hasta que Recursos Humanos la apruebe. Verás la respuesta aquí y también te llegará por correo.</p>
    </form>`,
    pie: `<button data-acc="cancelar-modal" class="btn-sec">Cancelar</button><button data-acc="enviar-permiso" class="btn-primario min-h-[44px]"><i data-lucide="send" class="w-4 h-4"></i>Enviar solicitud</button>`
  });
  const f = $('#f-mi-permiso');
  const resumen = () => {
    // v4.3: las vacaciones son por días completos; medio día o por horas es de un solo día
    const vac = f.tipo.value === 'Vacaciones';
    if (vac) f.duracion.value = DURACION_COMPLETA;
    [...f.duracion.options].forEach(o => { o.disabled = vac && o.value !== DURACION_COMPLETA; });
    const d = f.duracion.value, parcial = d !== DURACION_COMPLETA, h = horasPermiso();
    if (parcial) f.hasta.value = f.desde.value;
    $('#mp-hasta-caja').classList.toggle('hidden', parcial);
    $('#mp-horas').classList.toggle('hidden', d !== 'Por horas');
    f.horaDesde.required = f.horaHasta.required = d === 'Por horas';
    $('#mp-desde-etq').textContent = parcial ? 'Fecha *' : 'Desde *';
    $('#mp-dur-ayuda').textContent = vac ? 'Las vacaciones son siempre por días completos.'
      : d === 'Mañana' ? `De ${h.manana.desde} a ${h.manana.hasta}.` : d === 'Tarde' ? `De ${h.tarde.desde} a ${h.tarde.hasta}.` : '';
    if (f.hasta.value && f.desde.value && f.hasta.value < f.desde.value) f.hasta.value = f.desde.value;
    if (parcial) {
      const porHoras = d === 'Por horas';   // Mañana y Tarde usan las horas de Ajustes, no las del campo oculto
      const borr = { FechaInicio: f.desde.value, FechaFin: f.desde.value, Duracion: d, HoraDesde: porHoras ? f.horaDesde.value : '', HoraHasta: porHoras ? f.horaHasta.value : '' };
      const lab = f.desde.value && s.diasLaborables.includes(diaSemana(f.desde.value));
      $('#mp-resumen').innerHTML = !lab ? '<span class="text-rose-600">Ese día no es laborable.</span>'
        : d === 'Por horas' && !(f.horaHasta.value > f.horaDesde.value) ? '<span class="text-rose-600">La hora "hasta" debe ser posterior a la hora "desde".</span>'
          : `<b>${esc(textoMin(minutosPermiso(borr)))}</b> de permiso${d === 'Por horas' ? ' (sin contar el almuerzo de 12:00 a 13:00)' : ''}.`;
      const otro = f.tipo.value === TIPO_OTRO;
      f.observacion.required = otro;
      $('#mp-obs-etq').textContent = otro ? 'Motivo *' : 'Observación';
      return;
    }
    const dias = f.desde.value && f.hasta.value ? rangoFechas(f.desde.value, f.hasta.value).filter(x => s.diasLaborables.includes(diaSemana(x))).length : 0;
    let txt = `<b>${dias}</b> día${dias === 1 ? '' : 's'} hábil${dias === 1 ? '' : 'es'}`;
    if (f.tipo.value === 'Vacaciones' && v) {
      const quedan = v.pendientes - v.enSolicitud - dias;
      txt += ` · Te quedarían <b class="${quedan < 0 ? 'text-rose-600' : ''}">${quedan}</b> de ${v.pendientes} días de vacaciones${quedan < 0 ? ' (RRHH decidirá si puede adelantarlas)' : ''}.`;
    }
    $('#mp-resumen').innerHTML = txt;
    const otro = f.tipo.value === TIPO_OTRO;
    f.observacion.required = otro;
    $('#mp-obs-etq').textContent = otro ? 'Motivo *' : 'Observación';
  };
  ['tipo', 'duracion', 'desde', 'hasta', 'horaDesde', 'horaHasta'].forEach(n => f[n].addEventListener('change', resumen));
  resumen();
}

async function enviarSolicitudPermiso() {
  const f = $('#f-mi-permiso');
  if (!f.reportValidity()) return;
  const d = { tipo: f.tipo.value, desde: f.desde.value, hasta: f.hasta.value, observacion: f.observacion.value.trim(), duracion: f.duracion.value || DURACION_COMPLETA };
  if (d.duracion !== DURACION_COMPLETA) d.hasta = d.desde;
  if (d.duracion === 'Por horas') {
    d.horaDesde = f.horaDesde.value; d.horaHasta = f.horaHasta.value;
    if (!(d.horaHasta > d.horaDesde)) return toast('La hora "hasta" debe ser posterior a la hora "desde".', 'aviso');
  }
  try {
    cargando(true, 'Preparando soporte…');
    try { d.archivo = await archivoParaEnviar(f.archivo.files[0]); } finally { cargando(false); }
    await api('solicitarPermiso', d, { texto: 'Enviando solicitud…' });
    toast('Solicitud enviada. RRHH te responderá pronto.', 'ok', 6000);
    cerrarModal(); invalidarCache();
    cargarMisPermisos();
  } catch (e) { toast(e.message, 'error', 7000); }
}

async function anularMiPermiso(id) {
  if (!await confirmar('Tu solicitud pendiente se anulará y RRHH ya no la verá.', { titulo: '¿Anular solicitud?', boton: 'Anular' })) return;
  try {
    await api('cancelarMiPermiso', { id }, { texto: 'Anulando…' });
    toast('Solicitud anulada.', 'ok'); invalidarCache();
    cargarMisPermisos();
  } catch (e) { toast(e.message, 'error'); }
}

/* ======================= 17f. EMPLEADO DEL MES (DASHBOARD) ======================= */
/** Carga el mes desde el servidor y conserva la vista elegida al actualizarlo. */
async function pintarEmpleadoMesDash() {
  const sel = $('#dash-mes-periodo'), cont = $('#dash-mes-cuerpo');
  if (!sel?.value || !cont) return;
  const periodo = sel.value;
  if (!S.mesAjustado && S.sesion.inicioSistema && `${periodo}-31` < S.sesion.inicioSistema) {
    S.mesAjustado = true;
    elegirMes('dash-mes-periodo', (S.sesion.hoy || hoyStr()).slice(0, 7));
    return;
  }
  if (S.desempenoMes?.periodo !== periodo) {
    S.desempenoMes = null;
    $('#dash-mes-formula').textContent = '';
    $('#dash-dmes-cuerpo').innerHTML = '';
    $('#dash-mes-cierre').innerHTML = '';
    cont.innerHTML = '<p class="col-span-full text-sm text-slate-500 pulso">Cargando desempeño del mes…</p>';
  }
  const consulta = {};
  S.consultaDesempeno = consulta;
  try {
    const d = await api('desempenoMes', { periodo }, { silencioso: true });
    if (S.consultaDesempeno !== consulta || sel.value !== periodo) return;
    S.desempenoMes = d;
    pintarDesempenoMes(d);
  } catch (e) {
    if (S.consultaDesempeno !== consulta || sel.value !== periodo) return;
    S.desempenoMes = null;
    $('#dash-dmes-cuerpo').innerHTML = '';
    $('#dash-mes-cierre').innerHTML = '';
    cont.innerHTML = `<p class="col-span-full text-sm text-rose-600">${esc(e.message)}</p>`;
  }
}

const NOMBRES_PODIO = ['Primer lugar', 'Segundo lugar', 'Tercer lugar'];

/** Muestra un puntaje guardado, incluso cuando es cero. */
function puntajeReconocimiento(puntaje) {
  return puntaje == null ? '' : ` · ${fmtNum(puntaje)} pts`;
}

/** Resume los puestos elegidos, con opción de liberar los que siguen en borrador. */
function puestosDesempenoHTML(d) {
  const puestos = d.legado ? NOMBRES_PODIO.slice(0, d.publicacion.podio.length) : NOMBRES_PODIO;
  return puestos.map((nombre, i) => {
    const persona = d.publicacion.podio[i], puesto = String(i + 1);
    return `<div class="flex items-center justify-between gap-2 rounded-xl bg-oro-50 p-3">
      <div class="min-w-0"><p class="text-xs font-bold text-oro-700">${nombre}</p>
        <p class="break-words text-sm font-semibold text-slate-800">${persona ? esc(persona.nombre) + puntajeReconocimiento(persona.puntaje) : d.seleccion[puesto] ? 'Selección por revisar' : 'Por elegir'}</p>
      </div>${quitarPuestoHTML(d, puesto)}</div>`;
  }).join('');
}

/** Permite quitar un borrador incluso si dejó de ser elegible. */
function quitarPuestoHTML(d, puesto) {
  if (d.legado || d.cerrado || !esRRHH() || !d.seleccion[puesto]) return '';
  return `<button type="button" data-acc="quitar-reconocimiento" data-puesto="${puesto}" class="btn-fantasma btn-sm no-print">Quitar</button>`;
}

/** Separa el podio vigente de la lista de candidatos que RRHH puede elegir. */
function pintarDesempenoMes(d) {
  const editable = esRRHH() && !d.cerrado && !d.legado && !d.faltan.length;
  const verMas = S.desempenoAmpliado === d.periodo;
  const candidatos = d.candidatos || [];
  const lista = (verMas ? candidatos : candidatos.slice(0, 5)).map(r => `
    <div class="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl p-2.5 hover:bg-slate-50">
      <div class="flex-1 basis-32 min-w-0">
        <button data-acc="ver-expediente" data-id="${esc(r.id)}" class="block font-semibold text-slate-800 text-left break-words">${esc(r.nombre)}</button>
        <p class="text-xs text-slate-500">${esc(r.departamento)} · ${r.dias} días · puntualidad ${fmtPct(r.puntualidad)} · asistencia ${fmtPct(r.asistencia)} · desempeño ${fmtNum(r.evaluacion)}
          ${r.produccion == null ? '' : ` · producción ${fmtNum(r.produccion)}${textoClientes(r)}`}</p>
      </div>
      <span class="font-bold tabular-nums ${colorPuntaje(r.puntaje)}">${fmtNum(r.puntaje)}</span>
      ${editable ? `<button data-acc="reconocer" data-id="${esc(r.id)}" class="btn-sec btn-sm no-print">Reconocer</button>` : ''}
    </div>`).join('');
  $('#dash-mes-formula').textContent = d.legado ? 'Reconocimiento histórico' : textoFormulaMes(d.pesos);
  $('#dash-mes-cuerpo').innerHTML = `<div class="lg:col-span-2 space-y-2">${puestosDesempenoHTML(d)}</div>
    <div class="lg:col-span-3">${d.legado ? '' : lista || '<p class="text-sm text-slate-500">Aún no hay candidatos con 12 días de asistencia y evaluación.</p>'}
      ${candidatos.length > 5 ? `<button data-acc="ver-mas-desempeno" class="btn-sec btn-sm mt-2 no-print" aria-expanded="${verMas}">${verMas ? 'Ver menos' : 'Ver más'}</button>` : ''}
      ${faltaEvaluarHTML(d.faltan || [])}</div>`;
  pintarDeptoMesDash(d, editable);
  pintarCierreDesempeno(d);
  iconos();
}

/** Indica el estado del cierre y habilita el anuncio cuando esté completo. */
function pintarCierreDesempeno(d) {
  const cont = $('#dash-mes-cierre');
  if (d.cerrado) { cont.textContent = `Mes cerrado · ${fmtFecha(d.cerrado.slice(0, 10))}`; return; }
  if (!esRRHH()) { cont.textContent = 'Mes abierto'; return; }
  const completo = d.legado || (!d.faltan.length && d.publicacion.podio.every(Boolean) && !!d.publicacion.departamento);
  const ayuda = completo ? '' : (d.faltan.length ? 'Completa las evaluaciones pendientes para reconocer y cerrar el mes.' :
    'Selecciona el primer, segundo y tercer lugar, y el departamento, para cerrar el mes.');
  cont.innerHTML = `<div class="flex flex-wrap items-center gap-3">${ayuda ? `<p class="text-sm text-slate-500">${ayuda}</p>` : ''}
    <button type="button" data-acc="cerrar-desempeno" class="btn-primario no-print disabled:opacity-50" ${completo ? '' : 'disabled'}>${d.legado ? 'Cerrar mes' : 'Cerrar mes y anunciar'}</button></div>`;
}

/** Alterna entre los primeros cinco candidatos y la clasificación completa. */
function alternarCandidatosDesempeno() {
  const d = S.desempenoMes;
  if (!d) return;
  S.desempenoAmpliado = S.desempenoAmpliado === d.periodo ? null : d.periodo;
  pintarDesempenoMes(d);
  $('[data-acc="ver-mas-desempeno"]', $('#dash-mes-cuerpo'))?.focus();
}

/** Pide a RRHH que elija un lugar específico para la persona. */
function reconocerEmpleado(id) {
  const d = S.desempenoMes, persona = d?.candidatos?.find(x => x.id === id);
  if (!persona) return;
  const opcionesPuesto = NOMBRES_PODIO.map((nombre, i) => {
    const puesto = String(i + 1), actual = d.publicacion.podio[i];
    return { v: puesto, t: actual && d.seleccion[puesto] !== id ? `${nombre} · reemplazar a ${actual.nombre}` : nombre };
  });
  const actual = Object.keys(d.seleccion).find(puesto => d.seleccion[puesto] === id);
  abrirModal({
    titulo: `Reconocer a ${persona.nombre}`,
    ancho: 'sm:max-w-md',
    cuerpo: `<label for="puesto-desempeno" class="etiqueta">Lugar en el podio</label>
      <select id="puesto-desempeno" class="campo">${opciones(opcionesPuesto, actual, 'Selecciona…')}</select>`,
    pie: `<button data-acc="cancelar-modal" class="btn-sec">Cancelar</button>
      <button data-acc="guardar-reconocimiento" data-id="${esc(id)}" data-periodo="${esc(d.periodo)}" class="btn-primario">Guardar selección</button>`
  });
}

/** Guarda el puesto indicado y vuelve a leer el resultado canónico. */
async function guardarReconocimiento(id, periodo) {
  const puesto = $('#puesto-desempeno').value;
  if (!puesto) return toast('Selecciona un lugar en el podio.', 'error');
  try {
    await api('reconocer', { periodo, empleadoId: id, puesto }, { texto: 'Guardando…' });
    cerrarModal();
    toast('Selección guardada.', 'ok');
    pintarEmpleadoMesDash();
  } catch (e) { toast(e.message, 'error'); }
}

/** Libera un puesto o el departamento mientras el mes siga abierto. */
async function quitarReconocimiento(puesto) {
  const periodo = S.desempenoMes?.periodo;
  if (!periodo || !await confirmar('Se quitará esta selección del mes.', { titulo: '¿Quitar la selección?', boton: 'Quitar' })) return;
  try {
    await api('quitarReconocimiento', { periodo, puesto }, { texto: 'Quitando…' });
    pintarEmpleadoMesDash();
  } catch (e) { toast(e.message, 'error'); }
}

/** Confirma los nombres y puntajes exactos que se publicarán. */
async function cerrarDesempeno() {
  const d = S.desempenoMes;
  if (!d || d.cerrado) return;
  const a = d.publicacion;
  const resultado = a.podio.map((p, i) => `${NOMBRES_PODIO[i]}. ${p.nombre}${p.cargo ? ' · ' + p.cargo : ''}${puntajeReconocimiento(p.puntaje)}`);
  if (a.departamento) resultado.push(`Departamento. ${a.departamento.nombre}${puntajeReconocimiento(a.departamento.puntaje)}`);
  const mensaje = d.legado ? 'Se conservará el reconocimiento ya publicado. ' : 'Se publicarán estos resultados para todo el personal. ';
  if (!await dialogo({ titulo: `¿Cerrar ${fmtPeriodo(d.periodo)}?`, boton: d.legado ? 'Cerrar mes' : 'Cerrar y anunciar', peligro: true,
    mensaje: `${mensaje}${resultado.join(' • ')}. El cierre es definitivo y bloquea los cambios en evaluaciones y reconocimientos de este mes.` })) return;
  try {
    await api('cerrarDesempeno', { periodo: d.periodo, publicacion: a }, { texto: 'Cerrando mes…' });
    toast(d.legado ? 'Mes cerrado.' : 'Mes cerrado y resultados publicados.', 'ok');
    S.cierresDesempeno = [...new Set([...(S.cierresDesempeno || []), d.periodo])];
    S.evaluaciones.forEach(v => { if (v.Periodo === d.periodo) v.Cerrada = true; });
    invalidarCache();
  } catch (e) { toast(e.message, 'error'); }
  pintarEmpleadoMesDash();
}

/* ======================= 17g. REPORTE MENSUAL (IMPRIMIR / PDF) ======================= */
async function formReporte(empId = null) {
  try { await asegurarCatalogo(); } catch (e) { return toast(e.message, 'error'); }
  const empExp = S.exp?.empleado.ID, tabExp = S.expTab;
  const lista = S.empleados.slice().sort(ordenarNombre);
  abrirModal({
    titulo: 'Reporte mensual de asistencia',
    ancho: 'sm:max-w-5xl',
    volver: empExp ? (() => verExpediente(empExp, tabExp)) : null,
    cuerpo: `<div class="no-print grid sm:grid-cols-3 gap-3 mb-5">
        <div><label class="etiqueta">Mes</label>${selectorMesHTML('rep-mes', hoyStr().slice(0, 7))}</div>
        <div><label class="etiqueta">Departamento</label><select id="rep-depto" class="campo">${opciones(S.sesion.departamentos || [], '', 'Todos los departamentos')}</select></div>
        <div><label class="etiqueta">Empleado</label><select id="rep-emp" class="campo">${opciones(lista.map(e => ({ v: e.ID, t: nombreCompleto(e) })), empId || '', 'Reporte general (todos)')}</select></div>
      </div>
      <p class="no-print text-xs text-slate-500 mb-3">Para guardarlo como PDF: pulsa <b>Imprimir / Guardar PDF</b> y en "Destino" elige <b>Guardar como PDF</b>.</p>
      <div id="rep-hoja" class="rounded-xl border border-slate-200 p-5 sm:p-7"></div>`,
    pie: `<button data-acc="cancelar-modal" class="btn-sec">Cerrar</button><button data-acc="imprimir-modal" class="btn-primario"><i data-lucide="printer" class="w-4 h-4"></i>Imprimir / Guardar PDF</button>`
  });
  ['#rep-mes', '#rep-depto', '#rep-emp'].forEach(id => $(id).addEventListener('change', generarReporte));
  generarReporte();
}

async function generarReporte() {
  const per = $('#rep-mes')?.value, depto = $('#rep-depto').value, empId = $('#rep-emp').value, cont = $('#rep-hoja');
  if (!per || !cont) return;
  const hoy = hoyStr(), [y, m] = per.split('-').map(Number);
  const desde = `${per}-01`, fin = fechaStr(new Date(y, m, 0)), hasta = fin > hoy ? hoy : fin;
  if (desde > hoy) { cont.innerHTML = '<p class="text-center text-sm text-slate-400 py-10">Ese mes todavía no comienza.</p>'; return; }
  cont.innerHTML = '<p class="text-center text-sm text-slate-400 py-10 pulso">Preparando el reporte…</p>';
  try { await asegurarStore(desde, hasta); } catch (e) { cont.innerHTML = `<p class="text-center text-sm text-rose-600 py-10">${esc(e.message)}</p>`; return; }
  const asis = S.store.asistencia.filter(a => a.Fecha >= desde && a.Fecha <= hasta);
  const mesTxt = fmtPeriodo(per);
  $('#print-detalle').textContent = '';
  const encabezado = (titulo, sub) => `<div class="flex flex-wrap items-start justify-between gap-4 pb-4 mb-5 border-b-2 border-navy-900">
      <div class="flex items-center gap-3"><img src="logo.png" alt="" class="h-14 w-14 object-contain">
        <div><p class="text-lg font-extrabold text-navy-900 leading-tight">Sumanpek, C.A.</p><p class="text-xs text-slate-500">Recursos Humanos · Control de asistencia</p></div></div>
      <div class="text-right"><p class="font-extrabold text-slate-900">${esc(titulo)}</p><p class="text-sm text-slate-600 cap1">${esc(sub)}</p>
        <p class="text-[11px] text-slate-400">Generado el ${esc(new Date().toLocaleString('es-VE'))}</p></div></div>`;
  const chip = (t, v, c = 'text-slate-900') => `<div class="rounded-xl border border-slate-200 px-3 py-2"><p class="text-[10px] font-semibold uppercase tracking-wide text-slate-500">${t}</p><p class="text-lg font-extrabold ${c} tabular-nums">${v}</p></div>`;
  const pie = firmas => `<div class="rep-firma grid gap-10 mt-14" style="grid-template-columns:repeat(${firmas.length},minmax(0,1fr))">${firmas.map(f => `<div class="text-center"><div class="border-t border-slate-400 pt-1 text-xs text-slate-600">${esc(f)}</div></div>`).join('')}</div>
      <p class="text-[10px] text-slate-400 mt-6 text-center">Sumanpek App · © Anabel Martínez RRHH · ${hasta < fin ? `Datos hasta el ${esc(fmtFecha(hasta))} (mes en curso).` : 'Mes completo.'}</p>`;

  if (empId) {
    const e = empPorId(empId);
    const r = calcularKPIs([e], asis, S.permisos, S.evaluaciones, desde, hasta).filas[0];
    const idx = new Map(asis.filter(a => a.EmpleadoID === e.ID).map(a => [a.Fecha, a]));
    const lab = S.sesion.diasLaborables;
    const perms = S.permisos.filter(p => p.EmpleadoID === e.ID && p.Estado === 'Aprobado');
    const parcialDe = f => perms.find(p => esParcial(p) && p.FechaInicio <= f && p.FechaFin >= f);   // v4.3
    const filas = rangoFechas(desde, hasta).map(f => {
      const a = idx.get(f), laborable = lab.includes(diaSemana(f));
      const pe = perms.find(p => !esParcial(p) && p.FechaInicio <= f && p.FechaFin >= f);
      const pp = parcialDe(f);
      let obs = '', cls = '';
      if (a) {
        obs = esManual(a) ? 'Manual · ' + (a.Justificativo || 'registro de RRHH') : (!a.Salida && f < hoy ? 'Sin salida' : '');
        if (pp) obs = [obs, `${pp.Tipo} (${duracionDe(pp).toLowerCase()})`].filter(Boolean).join(' · ');
      } else if (pe) obs = pe.Tipo;
      else if (!laborable) { obs = 'No laborable'; cls = 'text-slate-400'; }
      else if ((e.FechaIngreso && f < e.FechaIngreso) || (e.FechaEgreso && f > e.FechaEgreso)) { obs = 'Fuera de contrato'; cls = 'text-slate-400'; }
      else if (r.fechasAusente.includes(f)) obs = 'AUSENTE';
      if (!a && pp && obs === 'AUSENTE') obs = `AUSENTE (tenía ${pp.Tipo.toLowerCase()} solo de ${duracionDe(pp).toLowerCase()})`;
      else if (f === hoy) obs = 'Jornada en curso';
      return `<tr class="${cls}"><td class="cap1">${esc(fmtFechaCorta(f))}</td><td>${a ? fmtHora(a.Entrada) : '—'}</td><td>${a ? esc(fmtSalida(a)) : '—'}</td>
        <td class="text-right">${a && a.MinTrabajados ? fmtMin(a.MinTrabajados) : '—'}</td><td class="text-right">${a && num(a.MinRetraso) > 0 ? fmtMin(a.MinRetraso) : '—'}</td>
        <td class="text-right">${a && num(a.MinExtra) > 0 ? fmtMin(a.MinExtra) : '—'}</td><td class="${obs.startsWith('AUSENTE') ? 'text-rose-600 font-bold' : ''}">${esc(obs)}</td></tr>`;
    }).join('');
    cont.innerHTML = `${encabezado('Reporte individual de asistencia', mesTxt)}
      <div class="grid sm:grid-cols-4 gap-x-6 gap-y-1 text-sm mb-5">
        <p><span class="text-slate-500">Empleado:</span> <b>${esc(nombreCompleto(e))}</b></p><p><span class="text-slate-500">Cédula:</span> ${esc(e.Cedula)}</p>
        <p><span class="text-slate-500">Departamento:</span> ${esc(e.Departamento)}</p><p><span class="text-slate-500">Cargo:</span> ${esc(e.Cargo || '—')}</p></div>
      <div class="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-5">
        ${chip('Asistidas', `${r.asistidosLab}<span class="text-xs text-slate-400"> / ${r.laborables}</span>`)}${chip('Ausencias', r.ausencias, r.ausencias ? 'text-rose-600' : 'text-slate-900')}
        ${chip('Justificadas', r.justificados)}${chip('Retrasos', `${r.tardes} <span class="text-xs text-slate-400">(${fmtMin(r.minRetraso)})</span>`)}
        ${chip('Horas trabajadas', fmtHoras(r.minTrabajados))}${chip('Horas extra', fmtHoras(r.minExtra))}</div>
      <table class="rep-tabla"><thead><tr><th>Fecha</th><th>Entrada</th><th>Salida</th><th class="text-right">Trabajado</th><th class="text-right">Retraso</th><th class="text-right">Extra</th><th>Observación</th></tr></thead><tbody>${filas}</tbody>
        <tfoot><tr><td colspan="3">Totales del mes · Puntualidad ${fmtPct(r.pctPuntualidad)} · Asistencia ${fmtPct(r.pctAsistencia)}</td><td class="text-right">${fmtMin(r.minTrabajados)}</td><td class="text-right">${fmtMin(r.minRetraso)}</td><td class="text-right">${fmtMin(r.minExtra)}</td><td></td></tr></tfoot></table>
      ${pie(['Firma del trabajador', 'Recursos Humanos'])}`;
  } else {
    const emps = empleadosDelPeriodo(desde, hasta, depto, '').sort((a, b) => (a.Departamento || '').localeCompare(b.Departamento || '', 'es') || ordenarNombre(a, b));
    const k = calcularKPIs(emps, asis, S.permisos, S.evaluaciones, desde, hasta), t = k.tot;
    const filas = k.filas.map(r => `<tr><td><b>${esc(nombreCompleto(r.e))}</b><span class="block text-[10px] text-slate-400">C.I. ${esc(r.e.Cedula)}</span></td><td>${esc(r.e.Departamento)}</td>
      <td class="text-right">${r.asistidosLab}/${r.laborables}</td><td class="text-right ${r.ausencias ? 'text-rose-600 font-bold' : ''}">${r.ausencias}</td><td class="text-right">${r.justificados}</td>
      <td class="text-right">${r.tardes}</td><td class="text-right">${fmtHoras(r.minRetraso)}</td><td class="text-right">${fmtHoras(r.minTrabajados)}</td><td class="text-right">${fmtHoras(r.minExtra)}</td>
      <td class="text-right">${fmtPct(r.pctPuntualidad)}</td><td class="text-right">${fmtPct(r.pctAsistencia)}</td></tr>`).join('');
    cont.innerHTML = `${encabezado('Reporte general de asistencia', mesTxt + (depto ? ' · ' + depto : ''))}
      <div class="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-5">
        ${chip('Empleados', emps.length)}${chip('Asistencia', fmtPct(t.pctAsistencia))}${chip('Puntualidad', fmtPct(t.pctPuntualidad))}
        ${chip('Ausencias', t.ausencias, t.ausencias ? 'text-rose-600' : 'text-slate-900')}${chip('Horas trabajadas', fmtHoras(t.minTrabajados))}${chip('Horas extra', fmtHoras(t.minExtra))}</div>
      <table class="rep-tabla"><thead><tr><th>Empleado</th><th>Departamento</th><th class="text-right">Asistidas</th><th class="text-right">Ausencias</th><th class="text-right">Justif.</th>
        <th class="text-right">Retrasos</th><th class="text-right">H. retraso</th><th class="text-right">H. trabajadas</th><th class="text-right">H. extra</th><th class="text-right">Puntualidad</th><th class="text-right">Asistencia</th></tr></thead>
        <tbody>${filas || '<tr><td colspan="11" class="text-center text-slate-400">Sin empleados.</td></tr>'}</tbody>
        <tfoot><tr><td colspan="2">Totales</td><td class="text-right">${t.asistidosLab}/${t.laborables}</td><td class="text-right">${t.ausencias}</td><td class="text-right">${t.justificados}</td><td class="text-right">${t.tardes}</td>
          <td class="text-right">${fmtHoras(t.minRetraso)}</td><td class="text-right">${fmtHoras(t.minTrabajados)}</td><td class="text-right">${fmtHoras(t.minExtra)}</td><td class="text-right">${fmtPct(t.pctPuntualidad)}</td><td class="text-right">${fmtPct(t.pctAsistencia)}</td></tr></tfoot></table>
      ${pie(['Recursos Humanos', 'Dirección'])}`;
  }
}

/* ======================= 17h. IMPORTAR EMPLEADOS DESDE EXCEL ======================= */
const COLS_IMPORT = [['Nombres', 'Nombres *'], ['Apellidos', 'Apellidos *'], ['Cedula', 'Cédula *'], ['Email', 'Correo (Gmail)'], ['Telefono', 'Teléfono'],
  ['FechaNacimiento', 'Fecha de nacimiento'], ['FechaIngreso', 'Fecha de ingreso *'], ['Departamento', 'Departamento *'], ['Cargo', 'Cargo'],
  ['SalarioSemanal', 'Salario semanal'], ['TipoContrato', 'Tipo de contrato'], ['FinContrato', 'Fin de contrato'], ['Estado', 'Estado'], ['Direccion', 'Dirección'],
  ['TipoSangre', 'Tipo de sangre'], ['Alergias', 'Alergias'], ['EstadoCivil', 'Estado civil'], ['NumeroHijos', 'Número de hijos'],
  ['NivelInstruccion', 'Nivel de instrucción'], ['EmergenciaNombre', 'Contacto de emergencia'], ['EmergenciaTelefono', 'Teléfono de emergencia'],
  ['EmergenciaParentesco', 'Parentesco de emergencia'], ['Notas', 'Notas']];
const claveCol = s => normalizar(s).replace(/[^a-z0-9]/g, '');
const MAPA_IMPORT = (() => {
  const m = {};
  COLS_IMPORT.forEach(([k, t]) => { m[claveCol(t)] = k; m[claveCol(k)] = k; });
  Object.assign(m, { nombre: 'Nombres', apellido: 'Apellidos', ci: 'Cedula', cedulade: 'Cedula', cedulaidentidad: 'Cedula', ceduladeidentidad: 'Cedula',
    correo: 'Email', gmail: 'Email', correoelectronico: 'Email', celular: 'Telefono', telefonocelular: 'Telefono', nacimiento: 'FechaNacimiento',
    fechanacimiento: 'FechaNacimiento', ingreso: 'FechaIngreso', fechaingreso: 'FechaIngreso', salario: 'SalarioSemanal', contrato: 'TipoContrato',
    sangre: 'TipoSangre', hijos: 'NumeroHijos', instruccion: 'NivelInstruccion', emergencia: 'EmergenciaNombre', parentesco: 'EmergenciaParentesco' });
  return m;
})();

function formImportar() {
  S.import = null;
  abrirModal({
    titulo: 'Importar empleados desde Excel',
    ancho: 'sm:max-w-4xl',
    cuerpo: `<div class="space-y-5">
      <div class="tarjeta p-5">
        <p class="font-bold text-navy-900 mb-1">1. Descarga la plantilla y llénala</p>
        <p class="text-sm text-slate-600">Una fila por empleado. Obligatorios: <b>Nombres, Apellidos, Cédula, Fecha de ingreso y Departamento</b>. Las fechas pueden ir como <b>31/12/1990</b>.
          Si ya tienes tu propio Excel, sirve igual: solo revisa que los títulos de las columnas se parezcan a los de la plantilla.</p>
        <p class="text-xs text-slate-500 mt-2">Departamentos válidos: ${(S.sesion.departamentos || []).map(esc).join(' · ')}</p>
        <button data-acc="imp-plantilla" class="btn-sec btn-sm mt-3"><i data-lucide="download" class="w-4 h-4"></i>Descargar plantilla</button>
      </div>
      <div class="tarjeta p-5">
        <p class="font-bold text-navy-900 mb-3">2. Sube el archivo (Excel .xlsx o .csv) y revísalo</p>
        <div class="grid sm:grid-cols-3 gap-3 items-end">
          <div class="sm:col-span-2"><input id="imp-archivo" type="file" accept=".xlsx,.xls,.csv,.txt" class="campo file:mr-3 file:rounded-lg file:border-0 file:bg-marca-50 file:px-3 file:py-1 file:text-marca-700 file:font-semibold"></div>
          <button data-acc="imp-revisar" class="btn-primario"><i data-lucide="scan-search" class="w-4 h-4"></i>Revisar archivo</button>
        </div>
        <label class="mt-3 flex items-center gap-2 text-sm text-slate-600"><input id="imp-crear" type="checkbox" class="h-4 w-4 accent-[#C10866]"> Crear automáticamente los departamentos que no existan</label>
        <p class="text-xs text-slate-400 mt-2">Primero se revisa todo sin guardar nada. Todos entran con rol <b>Empleado</b>; los roles se cambian después en cada expediente.</p>
      </div>
      <div id="imp-resultado"></div>
    </div>`,
    pie: `<button data-acc="cancelar-modal" class="btn-sec">Cancelar</button><button id="imp-btn" data-acc="imp-confirmar" class="btn-primario" disabled><i data-lucide="upload" class="w-4 h-4"></i>Importar</button>`
  });
}

function descargarPlantilla() {
  const celda = v => /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  const d0 = (S.sesion.departamentos || ['Ventas'])[0];
  const ejemplo = { Nombres: 'María José', Apellidos: 'Pérez Gómez', Cedula: '12345678', Email: 'mariajose@gmail.com', Telefono: '0412-1234567',
    FechaNacimiento: '31/12/1990', FechaIngreso: '15/01/2024', Departamento: d0, Cargo: 'Vendedora', SalarioSemanal: '120', TipoContrato: 'Tiempo indeterminado',
    Estado: 'Activo', TipoSangre: 'O+', EstadoCivil: 'Soltero(a)', NumeroHijos: '0', NivelInstruccion: 'Universitario', EmergenciaNombre: 'José Pérez',
    EmergenciaTelefono: '0414-7654321', EmergenciaParentesco: 'Padre' };
  const lineas = [COLS_IMPORT.map(([, t]) => celda(t.replace(' *', ''))).join(';'), COLS_IMPORT.map(([k]) => celda(ejemplo[k] || '')).join(';')];
  descargarBlob(new Blob(['﻿' + lineas.join('\r\n')], { type: 'text/csv;charset=utf-8' }), 'plantilla_empleados_sumanpek.csv');
  toast('Plantilla descargada. Ábrela con Excel, borra la fila de ejemplo y escribe tus empleados.', 'ok', 7000);
}

function parsearCSV(t) {
  const prim = t.split(/\r?\n/)[0] || '';
  const sep = [';', '\t', ','].map(c => [c, prim.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
  const out = [];
  let fila = [], campo = '', comillas = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (comillas) {
      if (c === '"') { if (t[i + 1] === '"') { campo += '"'; i++; } else comillas = false; } else campo += c;
      continue;
    }
    if (c === '"') comillas = true;
    else if (c === sep) { fila.push(campo); campo = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; fila.push(campo); out.push(fila); fila = []; campo = ''; }
    else campo += c;
  }
  if (campo || fila.length) { fila.push(campo); out.push(fila); }
  return out;
}

function cargarLectorExcel() {
  if (window.XLSX) return Promise.resolve();
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
    s.onload = () => res();
    s.onerror = () => rej(new Error('No se pudo cargar el lector de Excel. Revisa tu conexión, o guarda el archivo como CSV y súbelo de nuevo.'));
    document.head.appendChild(s);
  });
}

async function leerTablaArchivo(file) {
  if (/\.(csv|txt)$/i.test(file.name)) return parsearCSV((await file.text()).replace(/^﻿/, ''));
  await cargarLectorExcel();
  const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
  return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' });
}

function filasAObjetos(tabla) {
  const h = tabla.findIndex(f => (f || []).filter(c => MAPA_IMPORT[claveCol(c)]).length >= 3);
  if (h === -1) throw new Error('No encontré los títulos de las columnas (Nombres, Apellidos, Cédula…). Usa la plantilla como guía.');
  const cab = tabla[h].map(c => MAPA_IMPORT[claveCol(c)] || null);
  const ignoradas = tabla[h].filter((c, i) => String(c).trim() && !cab[i]).map(String);
  const objs = [];
  for (let i = h + 1; i < tabla.length; i++) {
    const f = tabla[i] || [];
    if (f.every(c => String(c ?? '').trim() === '')) continue;
    const o = { _fila: i + 1 };
    cab.forEach((k, j) => { if (k && o[k] === undefined) o[k] = String(f[j] ?? '').trim(); });
    objs.push(o);
  }
  if (!objs.length) throw new Error('El archivo no tiene filas con empleados debajo de los títulos.');
  return { objs, ignoradas };
}

async function revisarImport() {
  const file = $('#imp-archivo').files[0];
  if (!file) return toast('Elige el archivo primero.', 'aviso');
  const crear = $('#imp-crear').checked;
  $('#imp-btn').disabled = true;
  try {
    cargando(true, 'Leyendo el archivo…');
    let datos;
    try { datos = filasAObjetos(await leerTablaArchivo(file)); } finally { cargando(false); }
    const r = await api('importarEmpleados', { filas: datos.objs, simular: true, crearDeptos: crear }, { texto: `Revisando ${datos.objs.length} fila(s)…` });
    S.import = { objs: datos.objs, crear };
    pintarResultadoImport(r, datos.ignoradas);
  } catch (e) { $('#imp-resultado').innerHTML = `<div class="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">${esc(e.message)}</div>`; }
}

function pintarResultadoImport(r, ignoradas = []) {
  const btn = $('#imp-btn');
  btn.disabled = r.simular ? !r.validos : true;
  btn.innerHTML = `<i data-lucide="upload" class="w-4 h-4"></i>Importar ${r.validos} empleado${r.validos === 1 ? '' : 's'}`;
  $('#imp-resultado').innerHTML = `
    <div class="flex flex-wrap gap-2 mb-3">
      <span class="insignia bg-emerald-100 text-emerald-700">${r.validos} ${r.simular ? 'listos para importar' : 'importados'}</span>
      ${r.errores ? `<span class="insignia bg-rose-100 text-rose-700">${r.errores} con errores (no se importan)</span>` : ''}
      ${r.departamentosNuevos.length ? `<span class="insignia bg-oro-100 text-oro-700">Departamentos nuevos: ${esc(r.departamentosNuevos.join(', '))}</span>` : ''}
      ${ignoradas.length ? `<span class="insignia bg-slate-100 text-slate-600" title="${esc(ignoradas.join(', '))}">${ignoradas.length} columna(s) no reconocidas</span>` : ''}
    </div>
    <div class="tarjeta overflow-x-auto max-h-80 overflow-y-auto scroll-fino"><table class="tabla"><thead><tr><th>Fila</th><th>Empleado</th><th>Resultado</th></tr></thead><tbody>
      ${r.resultados.map(x => `<tr><td class="text-xs text-slate-500">${x.fila}</td><td class="font-medium">${esc(x.nombre)}${x.ok ? `<span class="block text-xs text-slate-400">${esc(x.departamento)}${x.nuevoDepto ? ' (nuevo)' : ''}</span>` : ''}</td>
        <td class="envolver">${x.ok ? `<span class="insignia bg-emerald-100 text-emerald-700">✓ ${r.simular ? 'Correcto' : 'Creado ' + esc(x.id)}</span>` : `<span class="text-sm text-rose-600">${esc(x.error)}</span>`}</td></tr>`).join('')}
    </tbody></table></div>
    ${r.simular && r.errores ? '<p class="text-xs text-slate-500 mt-2">Puedes corregir el Excel y volver a revisarlo, o importar ahora solo las filas correctas.</p>' : ''}`;
  iconos();
}

async function confirmarImport() {
  if (!S.import) return;
  try {
    const r = await api('importarEmpleados', { filas: S.import.objs, simular: false, crearDeptos: S.import.crear }, { texto: 'Importando empleados…' });
    pintarResultadoImport(r);
    toast(`${r.validos} empleado(s) importados.`, 'ok', 6000);
    S.import = null;
    if (r.departamentosNuevos.length) { S.sesion = await api('sesion', {}, { silencioso: true }); S.sesionT = Date.now(); pintarSelectoresDepto(); }
    await asegurarStore(null, null, { forzar: true });
    if (S.seccion === 'empleados') pintarEmpleados();
  } catch (e) { toast(e.message, 'error', 7000); }
}

/* ======================= 17i. AJUSTES Y DEPARTAMENTOS ======================= */
async function cargarAjustes() {
  if (!S.ajustes) $('#aj-contenido').innerHTML = '<p class="text-center text-sm text-slate-400 py-16 pulso">Cargando ajustes…</p>';
  else pintarAjustes();
  try {
    S.ajustes = await api('ajustes', {}, { silencioso: true });
    if (S.seccion === 'ajustes') pintarAjustes();
  } catch (e) { toast(e.message, 'error'); }
}

function pintarAjustes() {
  const { departamentos, config: c, info } = S.ajustes;
  const rr = esRRHH(), dis = rr ? '' : 'disabled';
  // v4.3: si "Instalar / reparar" aún no creó las horas de permiso, se muestran las de fábrica
  [['PERMISO_MANANA_DESDE', '07:30'], ['PERMISO_MANANA_HASTA', '12:00'], ['PERMISO_TARDE_DESDE', '13:00'], ['PERMISO_TARDE_HASTA', '17:30'],
    ['ALMUERZO_DESDE', '12:00'], ['ALMUERZO_HASTA', '13:00'], ['AVISO_ALMUERZO_HORA', '11:55'], ['AVISO_REGRESO_HORA', '12:55']]
    .forEach(([k, v]) => { if (k in c && !c[k]) c[k] = v; });
  const campo = (k, etq, tipo = 'number', extra = '', ayuda = '') => `<div><label class="etiqueta">${etq}</label>
    <input name="${k}" type="${tipo}" class="campo" value="${esc(c[k])}" ${extra} ${dis}>${ayuda ? `<p class="text-[11px] text-slate-400 mt-1">${ayuda}</p>` : ''}</div>`;
  const interruptor = (k, etq, ayuda) => `<label class="flex items-start gap-3 rounded-xl border border-slate-200 p-3 ${rr ? 'cursor-pointer' : ''}">
    <input type="checkbox" name="${k}" class="mt-0.5 h-5 w-5 shrink-0 accent-[#C10866]" ${String(c[k]).toUpperCase() !== 'NO' ? 'checked' : ''} ${dis}>
    <span><span class="block text-sm font-semibold text-slate-800">${etq}</span><span class="block text-xs text-slate-500">${ayuda}</span></span></label>`;
  const dias = String(c.DIAS_LABORABLES).split(',').map(Number);
  const chips = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'].map((d, i) => `<label class="cursor-pointer"><input type="checkbox" name="dia" value="${i + 1}" class="peer sr-only" ${dias.includes(i + 1) ? 'checked' : ''} ${dis}>
    <span class="block rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 peer-checked:bg-navy-900 peer-checked:text-white peer-checked:border-navy-900">${d}</span></label>`).join('');
  const deptos = departamentos.slice().sort((a, b) => (b.Activo - a.Activo) || a.Nombre.localeCompare(b.Nombre, 'es'));
  const filaDepto = d => `<div class="flex items-center gap-2 px-5 py-3">
      <div class="flex-1 min-w-0"><p class="font-semibold truncate ${d.Activo ? 'text-slate-800' : 'text-slate-400 line-through'}">${esc(d.Nombre)}</p>
        <p class="text-xs text-slate-500">${d.activos} activo${d.activos === 1 ? '' : 's'}${d.total > d.activos ? ` · ${d.total} expedientes` : ''}${d.Activo ? '' : ' · <b>oculto</b>'}</p></div>
      <div class="flex gap-0.5 solo-rrhh">
        <button data-acc="depto-renombrar" data-nombre="${esc(d.Nombre)}" class="btn-fantasma btn-sm" title="Cambiar nombre"><i data-lucide="pencil" class="w-4 h-4"></i></button>
        <button data-acc="depto-activo" data-nombre="${esc(d.Nombre)}" data-activo="${d.Activo ? '0' : '1'}" class="btn-fantasma btn-sm" title="${d.Activo ? 'Ocultar de las listas' : 'Volver a mostrar'}"><i data-lucide="${d.Activo ? 'eye-off' : 'eye'}" class="w-4 h-4"></i></button>
        ${d.total ? '' : `<button data-acc="depto-eliminar" data-nombre="${esc(d.Nombre)}" class="btn-fantasma btn-sm text-rose-600" title="Eliminar"><i data-lucide="trash-2" class="w-4 h-4"></i></button>`}
      </div></div>`;
  const lc = info.ultimoCierre;
  const auto = ['cierreDiario', 'respaldoSemanal'].every(n => (info.disparadores || []).includes(n));
  const nombreDia = n => { const t = DIAS_SEMANA[n].replace(/s$/, ''); return t.charAt(0).toUpperCase() + t.slice(1); };
  $('#aj-contenido').innerHTML = `
  <div class="grid xl:grid-cols-3 gap-5 items-start">
    <div class="tarjeta">
      <div class="px-5 py-4 border-b border-slate-100"><h3 class="titulo-tarjeta">Departamentos</h3>
        <p class="text-xs text-slate-400">${deptos.filter(d => d.Activo).length} activos. Ocultar uno lo quita de las listas sin tocar los expedientes; cambiar el nombre actualiza a todos sus empleados.</p></div>
      <form id="f-depto" class="solo-rrhh px-5 py-4 border-b border-slate-100 flex gap-2" onsubmit="event.preventDefault(); deptoAgregar();">
        <input name="nombre" class="campo" maxlength="60" placeholder="Nuevo departamento…" required>
        <button data-acc="depto-agregar" class="btn-primario shrink-0"><i data-lucide="plus" class="w-4 h-4"></i>Agregar</button></form>
      <div class="divide-y divide-slate-100">${deptos.map(filaDepto).join('')}</div>
    </div>
    <form id="f-ajustes" class="xl:col-span-2 space-y-5" onsubmit="return false">
      ${rr ? '' : '<div class="rounded-xl bg-navy-50 text-navy-900 px-4 py-3 text-sm">Vista de solo lectura: solo Recursos Humanos puede cambiar los ajustes.</div>'}
      <div class="tarjeta p-5">
        <h3 class="titulo-tarjeta">Horario y reglas de asistencia</h3>
        <p class="text-xs text-slate-400 mb-4">Se aplican a los marcajes nuevos. Para aplicarlas a los anteriores usa "Recalcular asistencia" (abajo).</p>
        <div class="grid sm:grid-cols-3 gap-4">
          ${campo('HORA_ENTRADA', 'Hora de entrada', 'time', 'required')}${campo('HORA_SALIDA', 'Salida (lunes a viernes)', 'time', 'required')}${campo('HORA_SALIDA_SABADO', 'Salida (sábado)', 'time', 'required')}
          ${campo('TOLERANCIA_MIN', 'Tolerancia (minutos)', 'number', 'min="0" max="120" required', 'Minutos de gracia antes de contar retraso.')}
          ${campo('UMBRAL_EXTRA_MIN', 'Mínimo para horas extra (min)', 'number', 'min="0" max="240" required', 'Minutos después de la salida a partir de los cuales cuentan.')}
          ${campo('DIAS_MAX_MARCAJE_MANUAL', 'Días para pedir marcaje manual', 'number', 'min="1" max="60" required', 'Hacia atrás, desde el celular del empleado.')}
          ${'PERMISO_MANANA_DESDE' in c ? `<div class="sm:col-span-3"><label class="etiqueta">Horas de los permisos de medio día (iguales para todo el personal, también los sábados)</label>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">${campo('PERMISO_MANANA_DESDE', 'Mañana: desde', 'time', 'required')}${campo('PERMISO_MANANA_HASTA', 'Mañana: hasta', 'time', 'required')}${campo('PERMISO_TARDE_DESDE', 'Tarde: desde', 'time', 'required')}${campo('PERMISO_TARDE_HASTA', 'Tarde: hasta', 'time', 'required')}</div></div>` : ''}
          ${'PERMISO_TOLERANCIA_ACTIVA' in c ? `<div class="sm:col-span-3">${interruptor('PERMISO_TOLERANCIA_ACTIVA', 'Tolerancia al volver de un permiso por horas', 'Ejemplo: permiso hasta las 10:30 y llega a las 10:38 → a tiempo (con la tolerancia de arriba). Apagado: 8 min de retraso.')}</div>` : ''}
          ${'ALMUERZO_DESDE' in c ? `<div class="sm:col-span-3"><label class="etiqueta">Hora de almuerzo (no laborable: se descuenta sola de las horas trabajadas)</label>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">${campo('ALMUERZO_DESDE', 'Almuerzo: desde', 'time', 'required')}${campo('ALMUERZO_HASTA', 'Almuerzo: hasta', 'time', 'required')}${campo('AVISO_ALMUERZO_HORA', 'Aviso de almuerzo', 'time', 'required')}${campo('AVISO_REGRESO_HORA', 'Aviso de regreso', 'time', 'required')}</div>
            <p class="text-[11px] text-slate-400 mt-1">${c.ALMUERZO_DESDE_FECHA ? `Se descuenta desde el ${esc(fmtFecha(c.ALMUERZO_DESDE_FECHA))}; los días anteriores no cambian.` : 'Se empieza a descontar al ejecutar "Instalar / reparar".'}</p></div>
          <div class="sm:col-span-3">${interruptor('AVISO_ALMUERZO_ACTIVO', 'Avisos de la hora de almuerzo en la app', 'Solo a quien marcó entrada y no ha marcado salida. Nunca los domingos ni a quien tiene permiso. Sin correo; Google puede enviarlos con 1 a 5 minutos de diferencia.')}</div>` : ''}
          <div class="sm:col-span-3"><label class="etiqueta">Días laborables</label><div class="flex flex-wrap items-center gap-2">${chips}<span class="rounded-lg border border-dashed border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-400" title="El domingo nunca cuenta como día de asistencia">Dom · no laborable</span></div></div>
          <div class="sm:col-span-3">${interruptor('COMPENSAR_RETRASO', 'Descontar el retraso de las horas extra del mismo día', 'Ejemplo: llegó 20 min tarde y se quedó 60 min más → cuenta 40 min de extra.')}</div>
          ${campo('MONEDA', 'Moneda', 'text', 'maxlength="10" required')}
          <div><label class="etiqueta">Día de pago semanal</label><select name="DIA_PAGO" class="campo" ${dis}>${opciones([1, 2, 3, 4, 5, 6, 7].map(n => ({ v: n, t: nombreDia(n) })), c.DIA_PAGO)}</select></div>
          ${campo('TAMANO_MAX_MB', 'Máximo por archivo (MB)', 'number', 'min="1" max="25" required')}
        </div>
      </div>
      <div class="tarjeta p-5">
        <h3 class="titulo-tarjeta">Ubicación de la empresa</h3>
        <p class="text-xs text-slate-400 mb-4">Solo se puede marcar dentro de este círculo.</p>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
          ${campo('OFICINA_LAT', 'Latitud', 'number', 'step="any" required')}${campo('OFICINA_LNG', 'Longitud', 'number', 'step="any" required')}
          ${campo('RADIO_METROS', 'Radio permitido (m)', 'number', 'min="20" max="5000" required')}${campo('PRECISION_MAX_METROS', 'Precisión GPS mínima (m)', 'number', 'min="10" max="500" required')}
        </div>
        <div class="flex flex-wrap gap-2 mt-4">
          <button type="button" data-acc="aj-mi-ubicacion" class="btn-sec btn-sm solo-rrhh"><i data-lucide="locate-fixed" class="w-4 h-4"></i>Usar mi ubicación actual</button>
          <a href="https://www.google.com/maps?q=${encodeURIComponent(c.OFICINA_LAT + ',' + c.OFICINA_LNG)}" target="_blank" rel="noopener" class="btn-sec btn-sm"><i data-lucide="map" class="w-4 h-4"></i>Ver en Google Maps</a>
        </div>
      </div>
      <div class="tarjeta p-5">
        <h3 class="titulo-tarjeta">Correos y tareas automáticas</h3>
        <p class="text-xs text-slate-400 mb-4">Los correos salen desde la cuenta de Google de RRHH (máximo 100 al día).${info.cuotaCorreos !== null && info.cuotaCorreos !== undefined ? ` Disponibles hoy: <b>${info.cuotaCorreos}</b>.` : ''}</p>
        <div class="grid sm:grid-cols-2 gap-3">
          ${interruptor('CORREOS_ACTIVOS', 'Enviar correos automáticos', 'Avisa a RRHH de cada solicitud nueva y a cada empleado de la respuesta.')}
          ${interruptor('CIERRE_AVISAR_EMPLEADOS', 'Recordar a quien no marcó salida', 'En el cierre diario, cada uno recibe un correo para pedir su marcaje.')}
          ${interruptor('DIRECCION_PUEDE_APROBAR', 'Dirección también puede aprobar', 'Podrá aprobar o rechazar marcajes manuales y permisos (además de RRHH).')}
          <div class="grid grid-cols-2 gap-3">${campo('HORA_CIERRE', 'Hora del cierre diario', 'number', 'min="0" max="23" required', '0 a 23 (20 = 8 p. m.)')}${campo('RESPALDOS_A_CONSERVAR', 'Respaldos a guardar', 'number', 'min="1" max="52" required', 'Se hace uno cada domingo.')}</div>
          <div class="sm:col-span-2">${campo('DIRECCION_EMAILS', 'Correos de Dirección (separados por coma)', 'text', 'placeholder="ejemplo@sumanpek.com"', 'Ven todo sin editar y reciben el resumen del cierre diario.')}</div>
        </div>
        <div class="mt-4 rounded-xl ${auto ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'} px-4 py-3 text-sm">
          ${auto ? `✅ Tareas automáticas activas: cierre diario a las <b>${esc(c.HORA_CIERRE)}:00</b> y respaldo cada domingo a las 3:00 a. m.`
            : '⚠️ Las tareas automáticas no están activas. En la hoja de cálculo usa <b>Sumanpek App → Instalar / reparar estructura</b>.'}
          <span class="block text-xs mt-1 opacity-80">Último cierre: ${lc ? `${esc(fmtFecha(lc.Fecha))} · ${esc(lc.Presentes)} presentes, ${esc(lc.Ausentes)} ausentes, ${esc(lc.SinSalida)} sin salida` : 'todavía ninguno'}
            · Último respaldo: ${info.ultimoRespaldo ? esc(String(info.ultimoRespaldo).slice(0, 16)) : 'todavía ninguno'}</span>
        </div>
        <div class="flex flex-wrap gap-2 mt-4 solo-rrhh">
          <button type="button" data-acc="aj-cierre" class="btn-sec btn-sm"><i data-lucide="clipboard-check" class="w-4 h-4"></i>Ver el cierre de hoy</button>
          <button type="button" data-acc="aj-respaldo" class="btn-sec btn-sm"><i data-lucide="hard-drive-download" class="w-4 h-4"></i>Hacer un respaldo ahora</button>
          <button type="button" data-acc="aj-recalcular" class="btn-sec btn-sm"><i data-lucide="calculator" class="w-4 h-4"></i>Recalcular asistencia</button>
        </div>
      </div>
      ${ajustesV42HTML(c, departamentos, campo, interruptor, dis)}
      ${ajustesV4HTML(c, departamentos, campo, interruptor, dis)}
      <div class="tarjeta p-5">
        <h3 class="titulo-tarjeta mb-3">Apariencia de este dispositivo</h3>
        <div class="flex gap-2">
          <button type="button" data-acc="tema-fijo" data-tema="claro" class="${temaOscuro() ? 'btn-sec' : 'btn-primario'}"><i data-lucide="sun" class="w-4 h-4"></i>Claro</button>
          <button type="button" data-acc="tema-fijo" data-tema="oscuro" class="${temaOscuro() ? 'btn-primario' : 'btn-sec'}"><i data-lucide="moon" class="w-4 h-4"></i>Oscuro</button>
        </div>
        <p class="text-xs text-slate-400 mt-2">Cada persona elige el suyo desde el botón 🌙 de la barra superior. El modo claro es el predeterminado.</p>
      </div>
      <div class="solo-rrhh sticky bottom-4 z-10 flex justify-end"><button type="button" data-acc="aj-guardar" class="btn-primario min-h-[44px] shadow-lg"><i data-lucide="save" class="w-4 h-4"></i>Guardar ajustes</button></div>
    </form>
  </div>`;
  iconos();
}

async function guardarAjustesForm() {
  const f = $('#f-ajustes');
  if (!f.reportValidity()) return;
  const cfg = {};
  Object.keys(S.ajustes.config).forEach(k => {
    const el = f.elements[k];
    if (el) cfg[k] = el.type === 'checkbox' ? (el.checked ? 'SI' : 'NO') : String(el.value).trim();
  });
  cfg.DIAS_LABORABLES = $$('[name=dia]:checked', f).map(i => i.value).join(',');
  if ($('[name=pedDep]', f)) cfg.PEDIDOS_DEPARTAMENTOS = $$('[name=pedDep]:checked', f).map(i => i.value).join(', ');
  if ($('[name=matDep]', f)) cfg.MATERIAL_DEPARTAMENTOS = $$('[name=matDep]:checked', f).map(i => i.value).join(', ');
  if ($('#aj-vacantes', f)) cfg.PORTAL_DEPARTAMENTOS = JSON.stringify($$('[name=vacanteDep]:checked', f).map(i => i.value));
  const pesos = ['PESO_PUNTUALIDAD', 'PESO_ASISTENCIA', 'PESO_EVALUACION', 'PESO_PRODUCCION'].map(k => num(cfg[k]));
  if (['PESO_PUNTUALIDAD', 'PESO_ASISTENCIA', 'PESO_EVALUACION', 'PESO_PRODUCCION'].every(k => cfg[k] !== undefined) && pesos.reduce((a, b) => a + b, 0) !== 100) return toast(`Los pesos del empleado del mes deben sumar 100% (ahora suman ${pesos.reduce((a, b) => a + b, 0)}%).`, 'aviso');
  if (!cfg.DIAS_LABORABLES) return toast('Elige al menos un día laborable.', 'aviso');
  try {
    const r = await api('guardarAjustes', { config: cfg }, { texto: 'Guardando ajustes…' });
    S.ajustes = r;
    pintarAjustes();
    if (!r.cambios.length) return toast('No había cambios por guardar.', 'info');
    toast(`Ajustes guardados (${r.cambios.length} cambio${r.cambios.length === 1 ? '' : 's'}).`, 'ok');
    S.sesion = await api('sesion', {}, { silencioso: true }); S.sesionT = Date.now();
    if (r.cambios.some(k => /^(HORA_ENTRADA|HORA_SALIDA|HORA_SALIDA_SABADO|TOLERANCIA_MIN|UMBRAL_EXTRA_MIN|DIAS_LABORABLES|COMPENSAR_RETRASO|PERMISO_TOLERANCIA_ACTIVA|ALMUERZO_DESDE|ALMUERZO_HASTA)$/.test(k))) {
      toast('Los marcajes nuevos ya usan estas reglas. Para aplicarlas también a los anteriores, pulsa "Recalcular asistencia".', 'info', 9000);
    }
  } catch (e) { toast(e.message, 'error', 7000); }
}

async function refrescarDeptos() {
  const [aj, ses] = await Promise.all([api('ajustes', {}, { silencioso: true }), api('sesion', {}, { silencioso: true })]);
  S.ajustes = aj; S.sesion = ses; S.sesionT = Date.now();
  pintarSelectoresDepto();
  invalidarCache();
  if (S.seccion === 'ajustes') pintarAjustes();
}

async function deptoAgregar() {
  const f = $('#f-depto');
  if (!f.reportValidity()) return;
  try {
    await api('guardarDepartamento', { nombre: f.nombre.value.trim() }, { texto: 'Creando departamento…' });
    toast('Departamento creado.', 'ok');
    await refrescarDeptos();
  } catch (e) { toast(e.message, 'error', 6000); }
}

async function deptoRenombrar(nombre) {
  const nuevo = await dialogo({ titulo: 'Cambiar nombre del departamento', mensaje: `Todos los expedientes de "${nombre}" se actualizarán automáticamente.`,
    boton: 'Guardar', conTexto: true, linea: true, valor: nombre });
  if (!nuevo || nuevo === nombre) return;
  try {
    const r = await api('guardarDepartamento', { original: nombre, nombre: nuevo }, { texto: 'Cambiando nombre…' });
    toast(`Nombre cambiado${r.renombrados ? ` · ${r.renombrados} expediente(s) actualizados` : ''}.`, 'ok');
    await refrescarDeptos();
  } catch (e) { toast(e.message, 'error', 6000); }
}

async function deptoActivo(nombre, activo) {
  if (!activo && !await dialogo({ titulo: '¿Ocultar departamento?', mensaje: `"${nombre}" dejará de aparecer en las listas (nuevo empleado, autoregistro y filtros). Los expedientes que ya lo tienen no cambian. Puedes volver a mostrarlo cuando quieras.`, boton: 'Ocultar' })) return;
  try {
    await api('guardarDepartamento', { original: nombre, nombre, activo }, { texto: activo ? 'Activando…' : 'Ocultando…' });
    toast(activo ? 'Departamento visible de nuevo.' : 'Departamento oculto.', 'ok');
    await refrescarDeptos();
  } catch (e) { toast(e.message, 'error'); }
}

async function deptoEliminar(nombre) {
  if (!await confirmar(`Se eliminará "${nombre}". Solo es posible porque no tiene expedientes.`, { titulo: '¿Eliminar departamento?' })) return;
  try {
    await api('eliminarDepartamento', { nombre }, { texto: 'Eliminando…' });
    toast('Departamento eliminado.', 'ok');
    await refrescarDeptos();
  } catch (e) { toast(e.message, 'error', 7000); }
}

async function ajMiUbicacion() {
  try {
    cargando(true, 'Buscando tu ubicación GPS…');
    let p;
    try { p = await obtenerPosicion(25, 15000); } finally { cargando(false); }
    const f = $('#f-ajustes');
    f.elements.OFICINA_LAT.value = p.coords.latitude.toFixed(7);
    f.elements.OFICINA_LNG.value = p.coords.longitude.toFixed(7);
    toast(`Ubicación tomada (precisión ±${Math.round(p.coords.accuracy)} m). Pulsa "Guardar ajustes" para aplicarla.`, 'info', 8000);
  } catch (e) { toast(e.message, 'error', 6000); }
}

async function ajCierre() {
  try {
    const r = await api('ejecutarCierre', { correos: false }, { texto: 'Calculando el cierre de hoy…' });
    const lista = (arr, fn) => arr.length ? `<ul class="mt-1 space-y-1">${arr.map(x => `<li class="text-sm">• ${fn(x)}</li>`).join('')}</ul>` : '<p class="text-sm text-slate-400 mt-1">Ninguno.</p>';
    const bloque = (t, arr, fn, color) => `<div class="tarjeta p-4"><p class="text-xs font-bold uppercase tracking-wide ${color}">${t} (${arr.length})</p>${lista(arr, fn)}</div>`;
    abrirModal({
      titulo: `Cierre del ${fmtFecha(r.fecha)}`,
      ancho: 'sm:max-w-2xl',
      cuerpo: `<p class="text-sm text-slate-600 mb-4">${r.laborable ? `<b>${r.presentes}</b> de ${r.esperados} presentes.` : 'Día no laborable.'} Este es el mismo resumen que se envía por correo a RRHH y a Dirección a las ${esc(S.ajustes.config.HORA_CIERRE)}:00 (aquí no se envió ningún correo).</p>
        <div class="grid sm:grid-cols-2 gap-3">
          ${bloque('Ausentes sin justificar', r.ausentes, x => `${esc(x.nombre)} <span class="text-xs text-slate-400">${esc(x.departamento)}${x.sinCorreo ? ' · sin correo' : ''}</span>`, 'text-rose-600')}
          ${bloque('Sin marcar salida', r.sinSalida, x => `${esc(x.nombre)} <span class="text-xs text-slate-400">entró ${esc(x.entrada)}</span>`, 'text-amber-600')}
          ${bloque('Llegadas tarde', r.tarde, x => `${esc(x.nombre)} <span class="text-xs text-slate-400">${x.minutos} min</span>`, 'text-oro-700')}
          ${bloque('Con permiso o reposo', r.justificados, x => `${esc(x.nombre)} <span class="text-xs text-slate-400">${esc(x.motivo)}</span>`, 'text-navy-700')}
        </div>`,
      pie: `<button data-acc="cerrar-modal" class="btn-primario">Entendido</button>`
    });
    cargarAjustes();
  } catch (e) { toast(e.message, 'error'); }
}

async function ajRespaldo() {
  try {
    const r = await api('respaldoAhora', {}, { texto: 'Copiando la hoja de cálculo…' });
    abrirModal({
      titulo: 'Respaldo creado ✅',
      ancho: 'sm:max-w-md',
      cuerpo: `<p class="text-sm text-slate-700">Se guardó una copia completa de la hoja: <b>${esc(r.nombre)}</b>.</p>
        <p class="text-sm text-slate-500 mt-2">Está en Google Drive, en la carpeta <b>Asistencia Sumanpek - Respaldos</b>. Se conservan los ${esc(S.ajustes.config.RESPALDOS_A_CONSERVAR)} más recientes.</p>`,
      pie: `<a href="${esc(r.url)}" target="_blank" rel="noopener" class="btn-sec"><i data-lucide="external-link" class="w-4 h-4"></i>Abrir la copia</a><button data-acc="cerrar-modal" class="btn-primario">Listo</button>`
    });
    cargarAjustes();
  } catch (e) { toast(e.message, 'error', 7000); }
}

/**
 * v4.2.1: al cambiar el horario de una persona, RRHH decide si se recalculan sus días ya marcados
 * (retrasos y horas extra con el horario nuevo). Si no, el horario nuevo aplica solo desde hoy.
 */
async function ofrecerRecalculoEmpleado(e) {
  const ok = await dialogo({ titulo: 'Cambió el horario de ' + nombreCompleto(e),
    mensaje: '¿Quieres recalcular sus días ya marcados (retrasos, horas trabajadas y horas extra) con el horario nuevo? Si eliges "Ahora no", el horario nuevo se aplica solo desde hoy.',
    boton: 'Recalcular sus días', cancelar: 'Ahora no' });
  if (!ok) return;
  try {
    const r = await api('recalcularEmpleado', { empleadoId: e.ID }, { texto: 'Recalculando…' });
    toast(`Listo: ${r.cambios} valor(es) actualizados en la asistencia de ${nombreCompleto(e)}.`, 'ok', 6000);
    invalidarCache();
  } catch (err) { toast(err.message, 'error'); }
}

async function ajRecalcular() {
  if (!await dialogo({ titulo: '¿Recalcular toda la asistencia?', mensaje: 'Se recalcularán retrasos, horas trabajadas y horas extra de TODOS los marcajes con el horario y las reglas actuales. Úsalo después de cambiar el horario o la tolerancia.', boton: 'Recalcular' })) return;
  try {
    const r = await api('recalcular', {}, { texto: 'Recalculando…' });
    toast(`Listo: ${r.cambios} valor(es) actualizados.`, 'ok', 6000);
    invalidarCache();
  } catch (e) { toast(e.message, 'error'); }
}

/* ======================= 17j. v3.2 · SEXO, DEPARTAMENTO DEL MES, DETALLE DE EVALUACIÓN ======================= */
/** 'F' o 'M'. Si el expediente no lo indica, se deduce del primer nombre (igual que en el servidor). */
function sexoDe(e) {
  const s = String(e?.Sexo || '').toUpperCase();
  if (s === 'F' || s === 'M') return s;
  const n = normalizar(String(e?.Nombres || '').split(' ')[0]);
  if (!n) return '';
  const fem = ['isabel', 'raquel', 'carmen', 'mercedes', 'beatriz', 'luz', 'ines', 'pilar', 'rosario', 'consuelo', 'dolores', 'maribel', 'marisol',
    'yamilet', 'lisbeth', 'lizbeth', 'nathaly', 'nataly', 'mary', 'ruth', 'esther', 'abigail', 'yanet', 'janet', 'jenny', 'yenny', 'karen', 'evelyn',
    'ingrid', 'liz', 'nancy', 'gladys', 'doris', 'belkis', 'yuli', 'leidy', 'sol', 'noemi', 'milagros', 'dulce', 'flor', 'miriam', 'elizabeth',
    'lourdes', 'socorro', 'nieves', 'jazmin', 'rubi', 'yasmin', 'marian', 'carol', 'yusmary', 'yuleisy', 'deisy', 'daisy', 'nelly', 'ely', 'arelis',
    'maryuri', 'yorgelis', 'mileidy', 'yeliz', 'nairobi', 'ivonne', 'yvonne', 'lilibeth', 'maribeth', 'astrid', 'judith', 'edith', 'raiza', 'isis',
    'sarai', 'jasmin', 'alison', 'allison', 'genesis', 'nicole', 'michelle', 'katherine', 'kathy'];
  const masc = ['joshua', 'luca', 'nikita', 'borja', 'elias', 'jesus', 'matias', 'tobias', 'josue', 'garcia'];
  if (fem.includes(n)) return 'F';
  if (masc.includes(n)) return 'M';
  return /a$/.test(n) ? 'F' : 'M';
}

/** Muestra el departamento del último resultado publicado en la vista del personal. */
function pintarDeptoMes() {
  const a = S.sesion?.reconocimientoPublicado, el = $('#mc-dmes');
  const d = a?.departamento;
  if (!d) { el.className = 'hidden'; el.innerHTML = ''; return; }
  el.className = 'tarjeta p-4 border-navy-200 bg-gradient-to-br from-navy-50 via-white to-oro-50';
  el.innerHTML = `<p class="text-xs font-bold uppercase tracking-wide text-navy-700">🏅 Departamento del mes · ${esc(fmtPeriodo(a.periodo))}</p>
    <p class="break-words font-extrabold text-navy-900">${esc(d.nombre)}${puntajeReconocimiento(d.puntaje)}</p>`;
}

/** Muestra el promedio elegible de cada equipo y la selección del mes. */
function pintarDeptoMesDash(d, editable) {
  const equipo = d.publicacion.departamento;
  const lista = (d.departamentos || []).map(r => `
    <div class="flex flex-wrap items-center gap-2 rounded-xl p-2.5 hover:bg-slate-50">
      <div class="flex-1 basis-32 min-w-0">
        <p class="break-words font-semibold text-slate-800">${esc(r.departamento)}</p>
        <p class="text-xs text-slate-500">${r.personas} ${r.personas === 1 ? 'persona elegible' : 'personas elegibles'}
          ${r.produccion == null ? '' : ` · producción ${fmtNum(r.produccion)}${textoClientes(r)}`}</p>
      </div>
      <span class="font-bold tabular-nums ${colorPuntaje(r.puntaje)}">${fmtNum(r.puntaje)}</span>
      ${editable ? `<button data-acc="reconocer-depto" data-depto="${esc(r.departamento)}" class="btn-sec btn-sm no-print">Reconocer</button>` : ''}
    </div>`).join('');
  $('#dash-dmes-cuerpo').innerHTML = `<div class="lg:col-span-2 rounded-xl bg-navy-50 p-3">
    <div class="flex items-center justify-between gap-2">
      <p class="min-w-0 break-words font-semibold text-navy-900">${equipo ? esc(equipo.nombre) + puntajeReconocimiento(equipo.puntaje) :
        d.legado ? 'Sin departamento reconocido' : d.seleccion.departamento ? 'Selección por revisar' : 'Por elegir'}</p>
      ${quitarPuestoHTML(d, 'departamento')}
    </div></div><div class="lg:col-span-3">${d.legado ? '' : lista || '<p class="text-sm text-slate-500">Aún no hay departamentos con personas elegibles.</p>'}</div>`;
}

/** Confirma el departamento seleccionado y guarda su borrador. */
async function reconocerDepto(depto) {
  const d = S.desempenoMes;
  if (!d || !await dialogo({ titulo: 'Departamento del mes', mensaje: `¿Guardar a ${depto} como el departamento elegido para ${fmtPeriodo(d.periodo)}?`,
    boton: 'Guardar selección' })) return;
  try {
    await api('reconocer', { tipo: 'DEPARTAMENTO', periodo: d.periodo, departamento: depto }, { texto: 'Guardando…' });
    toast('Departamento seleccionado.', 'ok');
    pintarEmpleadoMesDash();
  } catch (e) { toast(e.message, 'error'); }
}

function verEvaluacion(id) {
  const v = (S.evaluaciones || []).find(x => x.ID === id) || (S.exp?.evaluaciones || []).find(x => x.ID === id);
  if (!v) return toast('Evaluación no encontrada.', 'error');
  const e = empPorId(v.EmpleadoID) || S.exp?.empleado || {};
  const empExp = S.exp?.empleado.ID;
  const barra = (t, x) => `<div class="flex items-center gap-3 py-1.5"><span class="w-52 shrink-0 text-sm text-slate-600">${esc(t)}</span>
    ${x === null ? '<span class="text-xs text-slate-400">No aplica</span>' : `<div class="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden"><div class="h-full rounded-full" style="width:${x}%;background:${x >= 85 ? '#10b981' : x >= 70 ? '#031263' : x >= 55 ? '#f59e0b' : '#e11d48'}"></div></div>
    <span class="w-10 text-right font-bold tabular-nums ${colorPuntaje(x)}">${fmtNum(x)}</span>`}</div>`;
  abrirModal({
    titulo: `Evaluación · ${nombreCompleto(e)}`,
    ancho: 'sm:max-w-2xl',
    volver: empExp ? (() => verExpediente(empExp, 'evaluaciones')) : null,
    cuerpo: `<div class="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div><p class="text-sm text-slate-500 cap1">${esc(fmtPeriodo(v.Periodo))} · ${esc(e.Departamento || '')}</p><p class="text-xs text-slate-400">Evaluó: ${esc(v.Evaluador || '—')}</p></div>
        <div class="text-right"><p class="text-xs text-slate-500">Promedio</p><p class="text-3xl font-extrabold ${colorPuntaje(num(v.Promedio))}">${esc(v.Promedio)}</p></div></div>
      ${GRUPOS_EVAL().map(g => `<div class="mb-4"><p class="text-xs font-bold uppercase tracking-wide text-marca-700 mb-1">${g}</p>
        ${CRITERIOS.filter(c => c.g === g).map(c => barra(c.t, String(v[c.k] ?? '') === '' ? null : num(v[c.k]))).join('')}</div>`).join('')}
      ${v.Comentarios ? `<div class="rounded-xl bg-slate-50 p-4 text-sm text-slate-700"><p class="text-xs font-bold text-slate-500 mb-1">Comentarios y plan de mejora</p>${esc(v.Comentarios)}</div>` : ''}`,
    pie: `<button data-acc="imprimir-modal" class="btn-sec"><i data-lucide="printer" class="w-4 h-4"></i>Imprimir</button><button data-acc="cancelar-modal" class="btn-primario">Cerrar</button>`
  });
}

/* ======================= 17k. TAREAS (KANBAN) ======================= */
// Los valores internos no cambian (compatibles con lo ya guardado); en pantalla se usan nombres más claros.
const COLS_TAREA = [
  { e: 'Pendiente', t: 'Pendiente', c: '#94a3b8', i: 'circle-dashed' }, { e: 'En progreso', t: 'En curso', c: '#0ea5e9', i: 'loader' },
  { e: 'En revisión', t: 'Esperando aprobación', c: '#f59e0b', i: 'hourglass' }, { e: 'Hecho', t: 'Terminada', c: '#10b981', i: 'circle-check' }
];
const ETQ_TAREA = { 'Pendiente': 'Pendiente', 'En progreso': 'En curso', 'En revisión': 'Esperando aprobación', 'Hecho': 'Terminada',
  'Por aprobar': 'Por aprobar', 'Rechazada': 'No aprobada' };
const etqTarea = e => ETQ_TAREA[e] || e;
const ESTILO_PRIO = { Urgente: 'bg-rose-100 text-rose-700', Alta: 'bg-amber-100 text-amber-700', Media: 'bg-sky-100 text-sky-700', Baja: 'bg-slate-100 text-slate-600' };
const enTablero = t => COLS_TAREA.some(c => c.e === t.Estado);
const deGrupo = g => (S.plan?.tareas || []).filter(t => t.Grupo === g);
const nombreGrupo = t => String(t.Grupo).startsWith('GD-') ? `Equipo de ${t.Departamento}` : 'Todo el personal';

async function cargarPlan(forzar = false) {
  if (S.plan && !forzar && Date.now() - S.plan.t < 60000) return S.plan;
  const d = await api('planificacion', {}, { silencioso: !!S.plan, texto: 'Cargando tablero…' });
  S.plan = Object.assign(d, { t: Date.now() });
  return S.plan;
}

async function cargarTareas(forzar = false) {
  try { await asegurarCatalogo(); await cargarPlan(forzar); } catch (e) { return toast(e.message, 'error'); }
  const sel = $('#ta-resp'), v = sel.value;
  sel.innerHTML = `<option value="">Todos los responsables</option><option value="__sin">Sin asignar</option>` +
    opciones(S.empleados.filter(e => e.Estado !== 'Inactivo').sort(ordenarNombre).map(e => ({ v: e.ID, t: nombreCompleto(e) })));
  sel.value = v;
  const dep = $('#ta-depto'), vd = dep.value;
  dep.innerHTML = opciones(S.sesion.departamentos || [], '', 'Todos los departamentos');
  dep.value = vd;
  actualizarInsignia((S.plan.tareas || []).filter(t => t.Estado === 'Por aprobar').length, 'tareas');
  pintarTareas();
}

function estadoVencimiento(t) {
  if (!t.FechaLimite || t.Estado === 'Hecho' || t.Estado === 'Rechazada') return '';
  const hoy = hoyStr();
  if (t.FechaLimite < hoy) return 'vencida';
  if (t.FechaLimite <= sumarDias(hoy, 2)) return 'pronto';
  return '';
}

function chipFecha(t) {
  if (!t.FechaLimite) return '';
  const v = estadoVencimiento(t);
  const cls = v === 'vencida' ? 'bg-rose-100 text-rose-700' : v === 'pronto' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600';
  return `<span class="insignia ${cls}" title="Fecha límite"><i data-lucide="calendar" class="w-3 h-3"></i>${esc(aFecha(t.FechaLimite).toLocaleDateString('es-VE', { day: 'numeric', month: 'short' }))}${v === 'vencida' ? ' · vencida' : ''}</span>`;
}

function filtrarTareas() {
  const q = normalizar($('#ta-buscar').value.trim()), resp = $('#ta-resp').value, prio = $('#ta-prio').value, venc = $('#ta-vencidas').checked;
  const dep = $('#ta-depto').value, origen = $('#ta-origen').value;
  const finSemana = sumarDias(hoyStr(), 7 - diaSemana(hoyStr()));
  return (S.plan?.tareas || []).filter(t => {
    if (resp === '__sin' ? t.ResponsableID : resp && t.ResponsableID !== resp) return false;
    if (prio && t.Prioridad !== prio) return false;
    if (dep && t.Departamento !== dep) return false;
    if (origen === 'EMPLEADO' && t.Origen !== 'EMPLEADO') return false;
    if (origen === 'RRHH' && t.Origen === 'EMPLEADO') return false;
    if (origen === 'GRUPO' && !t.Grupo) return false;
    if (venc && !(t.FechaLimite && t.FechaLimite <= finSemana && t.Estado !== 'Hecho')) return false;
    if (q && !normalizar([t.Titulo, t.Descripcion, t.Etiquetas, nombreCompleto(empPorId(t.ResponsableID)), t.Departamento].join(' ')).includes(q)) return false;
    return true;
  });
}

function tarjetaTarea(t) {
  const e = empPorId(t.ResponsableID), rr = esRRHH();
  const i = COLS_TAREA.findIndex(c => c.e === t.Estado);
  return `<div class="kb-tarjeta tarjeta p-3 ${t.Estado === 'Hecho' ? 'opacity-75' : ''}" draggable="${rr}" data-id="${esc(t.ID)}" data-acc="ver-tarea">
    <div class="flex items-start justify-between gap-2">
      <p class="font-semibold text-sm text-slate-800 leading-snug ${t.Estado === 'Hecho' ? 'line-through' : ''}">${esc(t.Titulo)}</p>
      <span class="insignia shrink-0 ${ESTILO_PRIO[t.Prioridad] || ''}">${esc(t.Prioridad)}</span>
    </div>
    ${t.Descripcion ? `<p class="text-xs text-slate-500 mt-1 line-clamp-2">${esc(t.Descripcion)}</p>` : ''}
    <div class="flex flex-wrap gap-1 mt-2">${t.Origen === 'EMPLEADO' ? '<span class="rounded-md bg-violet-100 text-violet-700 px-1.5 py-0.5 text-[10px] font-semibold">Propuesta del empleado</span>' : ''}${t.Grupo ? `<span class="rounded-md bg-oro-100 text-oro-800 px-1.5 py-0.5 text-[10px] font-semibold">👥 ${esc(nombreGrupo(t))}</span>` : ''}${t.Etiquetas ? t.Etiquetas.split(',').map(x => `<span class="rounded-md bg-navy-50 text-navy-700 px-1.5 py-0.5 text-[10px] font-semibold">#${esc(x.trim())}</span>`).join('') : ''}</div>
    <div class="flex items-center justify-between gap-2 mt-3">
      <div class="flex items-center gap-1.5 min-w-0">${e ? `${avatarHTML(e.FotoMini, nombreCompleto(e), 'h-6 w-6 text-[9px]')}<span class="text-xs text-slate-600 truncate">${esc(String(e.Nombres).split(' ')[0])}</span>` : '<span class="text-xs text-slate-400">Sin asignar</span>'}</div>
      <div class="flex items-center gap-1">${chipFecha(t)}</div>
    </div>
    ${rr ? `<div class="flex justify-between mt-2 md:hidden">
      <button data-acc="tarea-mover" data-id="${esc(t.ID)}" data-dir="-1" class="btn-fantasma btn-sm ${i === 0 ? 'invisible' : ''}"><i data-lucide="arrow-left" class="w-4 h-4"></i>${i > 0 ? esc(COLS_TAREA[i - 1].t) : ''}</button>
      <button data-acc="tarea-mover" data-id="${esc(t.ID)}" data-dir="1" class="btn-fantasma btn-sm ${i === COLS_TAREA.length - 1 ? 'invisible' : ''}">${i < COLS_TAREA.length - 1 ? esc(COLS_TAREA[i + 1].t) : ''}<i data-lucide="arrow-right" class="w-4 h-4"></i></button></div>` : ''}
  </div>`;
}

/** Una tarjeta por grupo en cada columna: muestra cuántas personas del grupo están en ese paso. */
function tarjetaGrupo(grupo, aqui, col) {
  const todos = deGrupo(grupo), t = aqui[0];
  const hechas = todos.filter(x => x.Estado === 'Hecho').length;
  const pct = todos.length ? Math.round(hechas / todos.length * 100) : 0;
  const emps = aqui.map(x => empPorId(x.ResponsableID)).filter(Boolean);
  return `<div class="kb-tarjeta tarjeta p-3 border-l-4 cursor-pointer" style="border-left-color:${col.c}" draggable="false" data-grupo="${esc(grupo)}" data-acc="ver-grupo">
    <div class="flex items-start justify-between gap-2">
      <p class="font-semibold text-sm text-slate-800 leading-snug">${esc(t.Titulo)}</p>
      <span class="insignia shrink-0 ${ESTILO_PRIO[t.Prioridad] || ''}">${esc(t.Prioridad)}</span>
    </div>
    <p class="text-xs text-slate-500 mt-1">👥 ${esc(nombreGrupo(t))} · <b class="text-slate-700">${aqui.length} de ${todos.length}</b> ${aqui.length === 1 ? 'persona' : 'personas'} en este paso</p>
    <div class="mt-2 h-1.5 rounded-full bg-slate-100 overflow-hidden" title="${hechas} de ${todos.length} terminadas"><div class="h-full bg-emerald-500" style="width:${pct}%"></div></div>
    <div class="flex items-center justify-between gap-2 mt-2.5">
      <div class="flex -space-x-1.5">${emps.slice(0, 5).map(e => `<span class="ring-2 ring-white rounded-full">${avatarHTML(e.FotoMini, nombreCompleto(e), 'h-6 w-6 text-[9px]')}</span>`).join('')}${emps.length > 5 ? `<span class="h-6 w-6 rounded-full bg-slate-200 text-slate-600 text-[9px] font-bold flex items-center justify-center ring-2 ring-white">+${emps.length - 5}</span>` : ''}</div>
      <div class="flex items-center gap-1"><span class="text-[10px] text-slate-400">${hechas}/${todos.length} ✓</span>${chipFecha(t)}</div>
    </div>
  </div>`;
}

function tarjetasColumna(ts, col) {
  if (!$('#ta-agrupar').checked) return ts.map(tarjetaTarea).join('');
  const vistos = new Set(), out = [];
  ts.forEach(t => {
    if (!t.Grupo) return out.push(tarjetaTarea(t));
    if (vistos.has(t.Grupo)) return;
    vistos.add(t.Grupo);
    out.push(tarjetaGrupo(t.Grupo, ts.filter(x => x.Grupo === t.Grupo), col));
  });
  return out.join('');
}

/** Franja superior: actividades que los empleados registraron y esperan aprobación de RRHH. */
function pintarPropuestas(lista) {
  const cont = $('#ta-propuestas');
  if (!lista.length) { cont.classList.add('hidden'); cont.innerHTML = ''; return; }
  const rr = esRRHH();
  cont.classList.remove('hidden');
  cont.innerHTML = `<div class="tarjeta overflow-hidden border-violet-200">
    <div class="px-5 py-3 bg-violet-50 border-b border-violet-100 flex items-center justify-between gap-2">
      <p class="font-bold text-sm text-violet-800 flex items-center gap-2"><i data-lucide="inbox" class="w-4 h-4"></i>Actividades propuestas por empleados · por aprobar</p>
      <span class="insignia bg-violet-600 text-white">${lista.length}</span></div>
    <div class="divide-y divide-slate-100">${lista.sort((a, b) => String(a.Creado).localeCompare(String(b.Creado))).map(t => {
      const e = empPorId(t.ResponsableID);
      return `<div class="px-5 py-3 flex flex-wrap items-center gap-3">
        ${e ? avatarHTML(e.FotoMini, nombreCompleto(e), 'h-9 w-9 text-xs') : ''}
        <button data-acc="ver-tarea" data-id="${esc(t.ID)}" class="flex-1 min-w-[200px] text-left">
          <p class="text-sm font-semibold text-slate-800">${esc(t.Titulo)} <span class="insignia ${ESTILO_PRIO[t.Prioridad] || ''}">${esc(t.Prioridad)}</span></p>
          <p class="text-xs text-slate-500">${esc(e ? nombreCompleto(e) : '—')} · ${esc(t.Departamento || '')}${t.FechaLimite ? ' · para el ' + esc(fmtFechaCorta(t.FechaLimite)) : ''} · enviada ${esc(String(t.Creado).slice(0, 16))}</p>
          ${t.Descripcion ? `<p class="text-xs text-slate-500 mt-0.5 line-clamp-2">${esc(t.Descripcion)}</p>` : ''}</button>
        ${rr ? `<div class="flex gap-2 shrink-0"><button data-acc="no-aprobar-tarea" data-id="${esc(t.ID)}" class="btn-sec btn-sm text-rose-600"><i data-lucide="x" class="w-4 h-4"></i>No aprobar</button>
          <button data-acc="aprobar-tarea" data-id="${esc(t.ID)}" class="btn btn-sm bg-emerald-600 text-white hover:bg-emerald-700"><i data-lucide="check" class="w-4 h-4"></i>Aprobar</button></div>` : ''}
      </div>`;
    }).join('')}</div></div>`;
}

function pintarTareas() {
  if (!S.plan) return;
  const lista = filtrarTareas();
  pintarPropuestas(lista.filter(t => t.Estado === 'Por aprobar'));
  const tablero = lista.filter(enTablero);
  $('#ta-tablero').innerHTML = COLS_TAREA.map(c => {
    const ts = tablero.filter(t => t.Estado === c.e).sort((a, b) => num(a.Orden) - num(b.Orden));
    return `<div class="rounded-2xl bg-slate-100 p-3">
      <div class="flex items-center justify-between px-1 mb-3">
        <p class="flex items-center gap-2 font-bold text-sm text-slate-700"><span class="h-2.5 w-2.5 rounded-full" style="background:${c.c}"></span>${c.t}</p>
        <span class="insignia bg-white text-slate-600">${ts.length}</span>
      </div>
      <div class="kb-col space-y-2.5 rounded-xl" data-estado="${c.e}">${tarjetasColumna(ts, c) || '<p class="py-6 text-center text-xs text-slate-400">Sin tareas</p>'}</div>
      ${c.e === 'Pendiente' ? '<button data-acc="nueva-tarea" class="solo-rrhh btn-fantasma btn-sm w-full mt-2"><i data-lucide="plus" class="w-4 h-4"></i>Agregar tarea</button>' : ''}
    </div>`;
  }).join('');
  renderTabla('ta-tabla', 't-tareas', [
    { t: 'Tarea', v: t => esc(t.Titulo), c: t => t.Titulo }, { t: 'Descripción', v: t => esc(t.Descripcion), c: t => t.Descripcion },
    { t: 'Estado', v: t => esc(etqTarea(t.Estado)), c: t => etqTarea(t.Estado) }, { t: 'Prioridad', v: t => esc(t.Prioridad), c: t => t.Prioridad },
    { t: 'Responsable', v: t => esc(nombreCompleto(empPorId(t.ResponsableID))), c: t => t.ResponsableID ? nombreCompleto(empPorId(t.ResponsableID)) : '' },
    { t: 'Departamento', v: t => esc(t.Departamento), c: t => t.Departamento }, { t: 'Fecha límite', v: t => esc(t.FechaLimite), c: t => t.FechaLimite },
    { t: 'Origen', v: t => esc(t.Origen === 'EMPLEADO' ? 'Propuesta del empleado' : 'RRHH'), c: t => t.Origen === 'EMPLEADO' ? 'Propuesta del empleado' : 'RRHH' },
    { t: 'Grupo', v: t => esc(t.Grupo ? nombreGrupo(t) : ''), c: t => t.Grupo ? nombreGrupo(t) + ' (' + t.Grupo + ')' : '' },
    { t: 'Etiquetas', v: t => esc(t.Etiquetas), c: t => t.Etiquetas }, { t: 'Creada', v: t => esc(t.Creado), c: t => t.Creado },
    { t: 'Completada', v: t => esc(t.Completado), c: t => t.Completado }, { t: 'Motivo (no aprobada)', v: t => esc(t.MotivoRechazo), c: t => t.MotivoRechazo || '' },
    { t: 'Historial', v: () => '', c: t => leerHistorial(t).map(h => `${h[0]} ${etqTarea(h[1])} (${h[2]})${h[3] ? ' ' + h[3] : ''}`).join(' | ') }
  ], lista);
  iconos();
}

/** Arrastrar y soltar (computadora). En el celular se usan las flechas de cada tarjeta. */
function prepararTablero() {
  const tab = $('#ta-tablero');
  let arrastrada = null;
  tab.addEventListener('dragstart', ev => {
    const c = ev.target.closest('.kb-tarjeta');
    if (!c || !c.dataset.id || !esRRHH()) return ev.preventDefault();
    arrastrada = c.dataset.id;
    c.classList.add('arrastrando');
    ev.dataTransfer.effectAllowed = 'move';
    try { ev.dataTransfer.setData('text/plain', arrastrada); } catch (e) { /* nada */ }
  });
  tab.addEventListener('dragend', ev => { ev.target.closest?.('.kb-tarjeta')?.classList.remove('arrastrando'); $$('.kb-col.sobre').forEach(x => x.classList.remove('sobre')); arrastrada = null; });
  tab.addEventListener('dragover', ev => {
    const col = ev.target.closest('.kb-col');
    if (!col || !arrastrada) return;
    ev.preventDefault();
    $$('.kb-col.sobre').forEach(x => x !== col && x.classList.remove('sobre'));
    col.classList.add('sobre');
  });
  tab.addEventListener('drop', ev => {
    const col = ev.target.closest('.kb-col');
    if (!col || !arrastrada) return;
    ev.preventDefault();
    col.classList.remove('sobre');
    const estado = col.dataset.estado;
    const otras = $$('.kb-tarjeta[data-id]', col).filter(c => c.dataset.id !== arrastrada);
    const desp = otras.findIndex(c => { const r = c.getBoundingClientRect(); return ev.clientY < r.top + r.height / 2; });
    const ord = id => num((S.plan.tareas.find(t => t.ID === id) || {}).Orden);
    let orden;
    if (!otras.length) orden = 1;
    else if (desp === -1) orden = ord(otras[otras.length - 1].dataset.id) + 1;
    else if (desp === 0) orden = ord(otras[0].dataset.id) - 1;
    else orden = (ord(otras[desp - 1].dataset.id) + ord(otras[desp].dataset.id)) / 2;
    moverTareaA(arrastrada, estado, orden);
  });
}

async function moverTareaA(id, estado, orden) {
  const t = S.plan.tareas.find(x => x.ID === id);
  if (!t) return;
  const antes = { Estado: t.Estado, Orden: t.Orden };
  if (orden === undefined) orden = S.plan.tareas.filter(x => x.Estado === estado && x.ID !== id).reduce((m, x) => Math.max(m, num(x.Orden)), 0) + 1;
  Object.assign(t, { Estado: estado, Orden: String(orden) });
  pintarTareas();
  try {
    const r = await api('moverTarea', { id, estado, orden }, { silencioso: true });
    Object.assign(t, r);
    if (estado === 'Hecho' && antes.Estado !== 'Hecho') toast('¡Tarea terminada! ✅', 'ok');
    pintarTareas();
    if (S.grupoAbierto) verGrupo(S.grupoAbierto);
  } catch (e) { Object.assign(t, antes); pintarTareas(); toast(e.message, 'error'); }
}

function moverTareaPaso(id, dir) {
  const t = S.plan.tareas.find(x => x.ID === id);
  const i = COLS_TAREA.findIndex(c => c.e === t.Estado) + Number(dir);
  if (i >= 0 && i < COLS_TAREA.length) moverTareaA(id, COLS_TAREA[i].e);
}

function leerHistorial(t) {
  try { const h = JSON.parse(t.Historial || '[]'); return Array.isArray(h) ? h : []; } catch (e) { return []; }
}

/** Línea de tiempo de la tarea: cada cambio de estado con fecha y quién lo hizo. */
function historialHTML(t) {
  const h = leerHistorial(t);
  if (!h.length) return '';
  const quien = email => { const e = S.empleados.find(x => String(x.Email).toLowerCase() === String(email).toLowerCase()); return e ? nombreCompleto(e) : email; };
  const color = e => (COLS_TAREA.find(c => c.e === e) || { c: e === 'Rechazada' ? '#e11d48' : '#7c3aed' }).c;
  return `<details class="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3" ${h.length <= 4 ? 'open' : ''}>
    <summary class="cursor-pointer text-sm font-semibold text-slate-700">Historial de movimientos (${h.length})</summary>
    <ol class="mt-3 space-y-2">${h.slice().reverse().map(x => `<li class="flex gap-2.5 text-xs">
      <span class="mt-1 h-2.5 w-2.5 rounded-full shrink-0" style="background:${color(x[1])}"></span>
      <span><b class="text-slate-700">${esc(etqTarea(x[1]))}</b> · ${esc(quien(x[2]))}<br><span class="text-slate-400">${esc(String(x[0]).slice(0, 16))}${x[3] ? ' · ' + esc(x[3]) : ''}</span></span></li>`).join('')}</ol>
  </details>`;
}

function formTarea(id = null, { estado = 'Pendiente', fecha = '', grupo = false } = {}) {
  const t = id ? S.plan.tareas.find(x => x.ID === id) : { Estado: estado, Prioridad: 'Media', FechaLimite: fecha };
  if (!t) return toast('Tarea no encontrada.', 'error');
  const rr = esRRHH(), propuesta = ['Por aprobar', 'Rechazada'].includes(t.Estado);
  const dis = rr && !propuesta ? '' : 'disabled';
  const activos = S.empleados.filter(e => e.Estado !== 'Inactivo' || e.ID === t.ResponsableID).sort(ordenarNombre);
  const deps = S.sesion.departamentos || [];
  const tamGrupo = t.Grupo ? deGrupo(t.Grupo).length : 0;
  const nuevo = !t.ID;
  const asignacion = nuevo ? `<div><label class="etiqueta">Asignar a</label>
      <div class="grid grid-cols-3 gap-2" id="ft-modo">
        ${[['PERSONA', 'user', 'Una persona'], ['DEPARTAMENTO', 'users', 'Un departamento'], ['TODOS', 'building-2', 'Todo el personal']].map(([v, i, txt], k) => `
        <label class="flex flex-col items-center gap-1 rounded-xl border-2 border-slate-200 px-2 py-2.5 text-xs font-semibold text-slate-600 cursor-pointer opcion-radio">
          <input type="radio" name="asignarA" value="${v}" class="sr-only" ${k === 0 ? 'checked' : ''}><i data-lucide="${i}" class="w-5 h-5"></i>${txt}</label>`).join('')}
      </div></div>` : '';
  abrirModal({
    titulo: nuevo ? 'Nueva tarea' : propuesta ? 'Actividad propuesta por el empleado' : rr ? 'Editar tarea' : 'Tarea',
    ancho: 'sm:max-w-xl',
    volver: grupo && t.Grupo ? () => verGrupo(t.Grupo) : null,
    cuerpo: `<form id="f-tarea" class="space-y-4" onsubmit="return false">
      <input type="hidden" name="ID" value="${esc(t.ID || '')}">
      ${propuesta ? `<div class="rounded-xl ${t.Estado === 'Rechazada' ? 'bg-rose-50 text-rose-700' : 'bg-violet-50 text-violet-800'} px-4 py-3 text-sm">
        ${t.Estado === 'Rechazada' ? `<b>No aprobada.</b> ${esc(t.MotivoRechazo || '')}` : `<b>${esc(nombreCompleto(empPorId(t.ResponsableID)))}</b> registró esta actividad y espera tu aprobación. Al aprobarla, entra al tablero en "Pendiente" y se le avisa por correo y notificación.`}</div>` : ''}
      ${t.Grupo ? `<div class="rounded-xl bg-oro-50 border border-oro-200 px-4 py-3 text-sm text-slate-700">👥 Esta tarea se asignó a <b>${esc(nombreGrupo(t))}</b> (${tamGrupo} ${tamGrupo === 1 ? 'persona' : 'personas'}). Cada quien tiene su propia copia.
        ${rr ? `<label class="mt-2 flex items-center gap-2 font-semibold"><input type="checkbox" name="aplicarGrupo" class="h-4 w-4 accent-[#C10866]" ${grupo ? 'checked' : ''}> Aplicar título, descripción, prioridad, fecha y etiquetas a todo el grupo</label>` : ''}</div>` : ''}
      ${asignacion}
      <div><label class="etiqueta">Título *</label><input name="Titulo" class="campo" required maxlength="120" value="${esc(t.Titulo || '')}" placeholder="Ej.: Inventario de tintas del mes" ${dis}></div>
      <div><label class="etiqueta">Descripción</label><textarea name="Descripcion" rows="3" class="campo" maxlength="2000" placeholder="Detalles, pasos, materiales…" ${dis}>${esc(t.Descripcion || '')}</textarea></div>
      <div class="grid grid-cols-2 gap-3">
        ${propuesta ? '' : `<div><label class="etiqueta">Estado</label><select name="Estado" class="campo" ${dis}>${opciones(COLS_TAREA.map(c => ({ v: c.e, t: c.t })), t.Estado)}</select></div>`}
        <div><label class="etiqueta">Prioridad</label><select name="Prioridad" class="campo" ${rr && t.Estado === 'Por aprobar' ? '' : dis}>${opciones(['Baja', 'Media', 'Alta', 'Urgente'], t.Prioridad)}</select></div>
        <div id="ft-resp" class="${propuesta ? 'col-span-2' : ''}"><label class="etiqueta">Responsable</label><select name="ResponsableID" class="campo" ${dis}>${opciones(activos.map(e => ({ v: e.ID, t: nombreCompleto(e) })), t.ResponsableID || '', 'Sin asignar')}</select></div>
        <div><label class="etiqueta">Fecha límite</label><input name="FechaLimite" type="date" class="campo" value="${esc(t.FechaLimite || '')}" ${rr && t.Estado === 'Por aprobar' ? '' : dis}></div>
        <div id="ft-depto"><label id="ft-depto-etq" class="etiqueta">Departamento</label><select name="Departamento" class="campo" ${dis}>${opciones(t.Departamento && !deps.includes(t.Departamento) ? deps.concat([t.Departamento]) : deps, t.Departamento || '', 'Ninguno en particular')}</select></div>
        <div><label class="etiqueta">Etiquetas</label><input name="Etiquetas" class="campo" maxlength="120" value="${esc(t.Etiquetas || '')}" placeholder="almacén, cliente X" ${dis}></div>
      </div>
      ${rr && nuevo ? '<p id="ft-ayuda" class="text-xs text-slate-500">La persona recibirá un correo y una notificación en su teléfono, y verá la tarea en su lista de actividades.</p>' : ''}
      ${t.ID ? historialHTML(t) : ''}
      ${t.ID ? `<p class="text-xs text-slate-400">Creada por ${esc(t.CreadoPor || '—')} el ${esc(String(t.Creado || '').slice(0, 16))}${t.Completado ? ` · terminada el ${esc(String(t.Completado).slice(0, 16))}` : ''}</p>` : ''}
    </form>`,
    pie: !rr ? `<button data-acc="cancelar-modal" class="btn-primario">Cerrar</button>`
      : t.Estado === 'Por aprobar' ? `<button data-acc="borrar-tarea" data-id="${esc(t.ID)}" class="btn-fantasma text-rose-600 mr-auto"><i data-lucide="trash-2" class="w-4 h-4"></i>Eliminar</button>
        <button data-acc="no-aprobar-tarea" data-id="${esc(t.ID)}" class="btn-sec text-rose-600"><i data-lucide="x" class="w-4 h-4"></i>No aprobar</button>
        <button data-acc="aprobar-tarea" data-id="${esc(t.ID)}" data-form="1" class="btn btn-sm bg-emerald-600 text-white hover:bg-emerald-700 px-4 py-2.5"><i data-lucide="check" class="w-4 h-4"></i>Aprobar</button>`
      : t.Estado === 'Rechazada' ? `<button data-acc="borrar-tarea" data-id="${esc(t.ID)}" class="btn-fantasma text-rose-600 mr-auto"><i data-lucide="trash-2" class="w-4 h-4"></i>Eliminar</button><button data-acc="cancelar-modal" class="btn-primario">Cerrar</button>`
      : `${t.ID ? `<button data-acc="borrar-tarea" data-id="${esc(t.ID)}" class="btn-fantasma text-rose-600 mr-auto"><i data-lucide="trash-2" class="w-4 h-4"></i>Eliminar</button>` : ''}
      <button data-acc="cancelar-modal" class="btn-sec">Cancelar</button><button data-acc="guardar-tarea" class="btn-primario"><i data-lucide="check" class="w-4 h-4"></i>Guardar</button>`
  });
  if (nuevo) {
    const f = $('#f-tarea');
    const modo = () => (f.querySelector('[name="asignarA"]:checked') || {}).value || 'PERSONA';
    const ajustar = () => {
      const m = modo();
      $('#ft-resp').classList.toggle('hidden', m !== 'PERSONA');
      $('#ft-depto').classList.toggle('hidden', m === 'TODOS');
      $('#ft-depto-etq').textContent = m === 'DEPARTAMENTO' ? 'Departamento que recibe la tarea *' : 'Departamento';
      f.Departamento.required = m === 'DEPARTAMENTO';
      const n = m === 'TODOS' ? S.empleados.filter(e => e.Estado !== 'Inactivo').length
        : m === 'DEPARTAMENTO' ? S.empleados.filter(e => e.Estado !== 'Inactivo' && e.Departamento === f.Departamento.value).length : 1;
      const ay = $('#ft-ayuda');
      if (ay) ay.textContent = m === 'PERSONA' ? 'La persona recibirá un correo y una notificación en su teléfono, y verá la tarea en su lista de actividades.'
        : `Cada persona (${n}) recibe su propia copia para marcar su avance, un correo y una notificación. En el tablero se ven agrupadas.`;
    };
    f.addEventListener('change', ajustar);
    ajustar();
  }
}

async function guardarTareaForm() {
  const f = $('#f-tarea');
  if (!f.reportValidity()) return;
  const datos = datosFormulario(f);
  const asignarA = datos.asignarA || 'PERSONA', aplicarGrupo = !!f.aplicarGrupo?.checked;
  delete datos.asignarA; delete datos.aplicarGrupo;
  if (asignarA !== 'PERSONA') datos.ResponsableID = '';
  if (asignarA === 'TODOS') datos.Departamento = '';
  if (asignarA !== 'PERSONA') {
    const n = asignarA === 'TODOS' ? S.empleados.filter(e => e.Estado !== 'Inactivo').length : S.empleados.filter(e => e.Estado !== 'Inactivo' && e.Departamento === datos.Departamento).length;
    if (!await dialogo({ titulo: 'Asignar a varias personas', mensaje: `Se creará una copia de la tarea para cada una de las ${n} personas de ${asignarA === 'TODOS' ? 'todo el personal' : datos.Departamento}, y se les avisará por correo y notificación.`, boton: 'Asignar' })) return;
  }
  try {
    const r = await api('guardarTarea', { tarea: datos, asignarA, departamento: datos.Departamento, aplicarGrupo }, { texto: 'Guardando tarea…' });
    r.tareas.forEach(nt => {
      const i = S.plan.tareas.findIndex(t => t.ID === nt.ID);
      if (i >= 0) S.plan.tareas[i] = nt; else S.plan.tareas.push(nt);
    });
    const grupo = datos.ID && r.tareas[0]?.Grupo && S.modalVolver ? r.tareas[0].Grupo : null;
    const base = datos.ID ? (r.tareas.length > 1 ? `Tarea actualizada (${r.tareas.length} copias del grupo).` : 'Tarea actualizada.') : r.tareas.length > 1 ? '' : 'Tarea creada.';
    toast([base, r._aviso || (r.tareas.length > 1 && !datos.ID ? `Tarea asignada a ${r.tareas.length} personas.` : '')].filter(Boolean).join(' '), 'ok', r._aviso ? 9000 : 4500);
    cerrarModal();
    if (grupo) verGrupo(grupo);
    if (S.seccion === 'tareas') pintarTareas();
    if (S.seccion === 'agenda') pintarAgenda();
  } catch (e) { toast(e.message, 'error', 6000); }
}

/** Elegir entre varias opciones (por ejemplo, borrar una copia o todo el grupo). */
function elegir({ titulo, mensaje, opciones: ops }) {
  return new Promise(resolve => {
    const capa = document.createElement('div');
    capa.className = 'confirmacion fixed inset-0 z-[95] flex items-center justify-center p-4 bg-slate-900/50';
    capa.innerHTML = `<div class="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
      <h4 class="font-bold text-lg mb-2">${esc(titulo)}</h4><p class="text-sm text-slate-600 mb-5">${esc(mensaje)}</p>
      <div class="flex flex-col gap-2">${ops.map(o => `<button data-v="${esc(o.v)}" class="${o.peligro ? 'btn-peligro' : 'btn-sec'} w-full justify-center">${esc(o.t)}</button>`).join('')}
        <button data-v="" class="btn-fantasma w-full justify-center">Cancelar</button></div></div>`;
    capa.addEventListener('click', ev => {
      const b = ev.target.closest('[data-v]');
      if (!b) return;
      ev.stopPropagation(); capa.remove(); resolve(b.dataset.v || null);
    });
    document.body.appendChild(capa);
  });
}

async function borrarTarea(id) {
  const t = S.plan.tareas.find(x => x.ID === id);
  if (!t) return;
  let grupo = false;
  if (t.Grupo && deGrupo(t.Grupo).length > 1) {
    const n = deGrupo(t.Grupo).length;
    const v = await elegir({ titulo: '¿Qué quieres eliminar?', mensaje: `Esta tarea forma parte de un grupo de ${n} personas (${nombreGrupo(t)}).`,
      opciones: [{ v: 'una', t: `Solo la copia de ${String(empPorId(t.ResponsableID)?.Nombres || 'esta persona').split(' ')[0]}` }, { v: 'grupo', t: `Todo el grupo (${n} copias)`, peligro: true }] });
    if (!v) return;
    grupo = v === 'grupo';
  } else if (!await confirmar('La tarea se eliminará de forma permanente.', { titulo: '¿Eliminar tarea?' })) return;
  try {
    const r = await api('eliminarTarea', { id, grupo }, { texto: 'Eliminando…' });
    const ids = new Set(r.ids || [id]);
    S.plan.tareas = S.plan.tareas.filter(x => !ids.has(x.ID));
    toast(ids.size > 1 ? `Se eliminaron ${ids.size} copias.` : 'Tarea eliminada.', 'ok'); cerrarModal();
    if (!grupo && t.Grupo && deGrupo(t.Grupo).length) verGrupo(t.Grupo);
    if (S.seccion === 'tareas') pintarTareas();
    if (S.seccion === 'agenda') pintarAgenda();
  } catch (e) { toast(e.message, 'error'); }
}

/** Detalle de una tarea de grupo: avance de cada persona. */
function verGrupo(grupo) {
  const todos = deGrupo(grupo).sort((a, b) => ordenarNombre(empPorId(a.ResponsableID) || {}, empPorId(b.ResponsableID) || {}));
  if (!todos.length) { S.grupoAbierto = null; return cerrarModal(); }
  S.grupoAbierto = grupo;
  const t = todos[0], rr = esRRHH();
  const hechas = todos.filter(x => x.Estado === 'Hecho').length;
  abrirModal({
    titulo: t.Titulo,
    ancho: 'sm:max-w-2xl',
    cuerpo: `<div class="space-y-4">
      <div class="flex flex-wrap items-center gap-2 text-sm"><span class="insignia ${ESTILO_PRIO[t.Prioridad] || ''}">${esc(t.Prioridad)}</span>
        <span class="insignia bg-oro-100 text-oro-800">👥 ${esc(nombreGrupo(t))}</span>${chipFecha(t)}
        <span class="text-xs text-slate-400">Asignada por ${esc(t.CreadoPor)} el ${esc(String(t.Creado).slice(0, 16))}</span></div>
      ${t.Descripcion ? `<p class="text-sm text-slate-600 whitespace-pre-line">${esc(t.Descripcion)}</p>` : ''}
      <div><div class="flex justify-between text-xs font-semibold text-slate-600 mb-1"><span>Avance del grupo</span><span>${hechas} de ${todos.length} terminadas</span></div>
        <div class="h-2.5 rounded-full bg-slate-100 overflow-hidden flex">${COLS_TAREA.map(c => { const n = todos.filter(x => x.Estado === c.e).length; return n ? `<div style="width:${n / todos.length * 100}%;background:${c.c}" title="${c.t}: ${n}"></div>` : ''; }).join('')}</div>
        <div class="flex flex-wrap gap-3 mt-2 text-xs text-slate-500">${COLS_TAREA.map(c => `<span class="flex items-center gap-1"><span class="h-2 w-2 rounded-full" style="background:${c.c}"></span>${c.t}: <b>${todos.filter(x => x.Estado === c.e).length}</b></span>`).join('')}</div></div>
      <div class="rounded-xl border border-slate-200 divide-y divide-slate-100">${todos.map(x => {
        const e = empPorId(x.ResponsableID);
        return `<div class="px-4 py-2.5 flex items-center gap-3">
          ${e ? avatarHTML(e.FotoMini, nombreCompleto(e), 'h-8 w-8 text-[10px]') : ''}
          <div class="flex-1 min-w-0"><p class="text-sm font-semibold text-slate-800 truncate">${esc(e ? nombreCompleto(e) : 'Sin asignar')}</p>
            <p class="text-xs text-slate-400 truncate">${esc(e?.Departamento || '')} · actualizado ${esc(String(x.Actualizado).slice(0, 16))}</p></div>
          ${rr ? `<select data-cambio="estado-tarea" data-id="${esc(x.ID)}" class="campo !w-auto !py-1.5 text-xs">${opciones(COLS_TAREA.map(c => ({ v: c.e, t: c.t })), x.Estado)}</select>`
            : `<span class="insignia" style="background:${conAlfa((COLS_TAREA.find(c => c.e === x.Estado) || { c: '#94a3b8' }).c, 0.15)}">${esc(etqTarea(x.Estado))}</span>`}
          <button data-acc="ver-tarea" data-id="${esc(x.ID)}" data-grupo="1" class="btn-fantasma btn-sm" title="Ver detalle e historial"><i data-lucide="history" class="w-4 h-4"></i></button>
        </div>`;
      }).join('')}</div></div>`,
    pie: rr ? `<button data-acc="borrar-tarea" data-id="${esc(t.ID)}" class="btn-fantasma text-rose-600 mr-auto"><i data-lucide="trash-2" class="w-4 h-4"></i>Eliminar</button>
      <button data-acc="editar-grupo" data-id="${esc(t.ID)}" class="btn-sec"><i data-lucide="pencil" class="w-4 h-4"></i>Editar para todos</button>
      <button data-acc="cancelar-modal" class="btn-primario">Listo</button>` : '<button data-acc="cancelar-modal" class="btn-primario">Cerrar</button>'
  });
}

function cambioEstadoGrupo(ev) {
  const s = ev.target.closest('[data-cambio="estado-tarea"]');
  if (!s) return;
  moverTareaA(s.dataset.id, s.value);
}

async function decidirPropuesta(id, aprobar) {
  const t = S.plan?.tareas.find(x => x.ID === id);
  if (!t) return;
  let motivo = '', extra = {};
  if (!aprobar) {
    motivo = await dialogo({ titulo: 'No aprobar actividad', mensaje: `Escribe el motivo. ${String(empPorId(t.ResponsableID)?.Nombres || 'El empleado').split(' ')[0]} lo verá en su lista y le llegará por correo.`,
      conTexto: true, placeholder: 'Ej.: Ya está incluida en otra tarea del equipo.', boton: 'No aprobar', peligro: true });
    if (!motivo) return;
  } else if ($('#f-tarea') && $('#f-tarea').ID.value === id) {
    extra = { prioridad: $('#f-tarea').Prioridad.value, fechaLimite: $('#f-tarea').FechaLimite.value };
  }
  try {
    const r = await api('decidirTarea', Object.assign({ id, aprobar, motivo }, extra), { texto: aprobar ? 'Aprobando…' : 'Guardando…' });
    Object.keys(t).forEach(k => delete t[k]); Object.assign(t, r);
    toast(aprobar ? 'Actividad aprobada: ya está en "Pendiente". Se avisó al empleado.' : 'Listo. Se avisó al empleado con el motivo.', 'ok', 6000);
    if ($('#f-tarea')) cerrarModal();
    actualizarInsignia(S.plan.tareas.filter(x => x.Estado === 'Por aprobar').length, 'tareas');
    if (S.seccion === 'tareas') pintarTareas();
  } catch (e) { toast(e.message, 'error'); }
}

/* ======================= 17l. AGENDA ======================= */
const COLOR_EVENTO = { 'Reunión': '#2747c9', 'Actividad': '#C10866', 'Capacitación': '#7c3aed', 'Entrevista': '#0284c7', 'Entrega': '#d97706',
  'Celebración': '#ca8a04', 'Recordatorio': '#64748b', 'Otro': '#64748b' };
const FILTROS_AGENDA = [{ k: 'eventos', t: 'Actividades', c: '#C10866' }, { k: 'tareas', t: 'Tareas', c: '#0ea5e9' },
  { k: 'permisos', t: 'Vacaciones y permisos', c: '#10b981' }, { k: 'cumple', t: 'Cumpleaños', c: '#EECF15' }];

async function cargarAgenda() {
  S.agMes = S.agMes || hoyStr().slice(0, 7);
  S.agDia = S.agDia || hoyStr();
  S.agFiltros = S.agFiltros || new Set(FILTROS_AGENDA.map(f => f.k));
  try { await asegurarCatalogo(); await cargarPlan(); } catch (e) { return toast(e.message, 'error'); }
  pintarAgenda();
}

/** Todo lo que pasa en una fecha: actividades, tareas que vencen, vacaciones/permisos y cumpleaños. */
function itemsDelDia(f) {
  const out = [], fl = S.agFiltros || new Set(FILTROS_AGENDA.map(x => x.k));
  if (fl.has('eventos')) (S.plan?.eventos || []).filter(e => e.Fecha === f).sort((a, b) => (a.HoraInicio || '99') < (b.HoraInicio || '99') ? -1 : 1)
    .forEach(e => out.push({ tipo: 'evento', id: e.ID, color: COLOR_EVENTO[e.Tipo] || '#64748b', hora: e.HoraInicio, titulo: e.Titulo, sub: [e.Tipo, e.HoraInicio ? e.HoraInicio + (e.HoraFin ? '–' + e.HoraFin : '') : 'Todo el día', e.Lugar].filter(Boolean).join(' · '), obj: e }));
  if (fl.has('tareas')) {
    const grupos = new Set();
    (S.plan?.tareas || []).filter(t => t.FechaLimite === f && enTablero(t)).forEach(t => {
      if (t.Grupo) {
        if (grupos.has(t.Grupo)) return;
        grupos.add(t.Grupo);
        const g = deGrupo(t.Grupo), hechas = g.filter(x => x.Estado === 'Hecho').length;
        return out.push({ tipo: 'grupo', id: t.Grupo, color: hechas === g.length ? '#10b981' : t.Prioridad === 'Urgente' ? '#e11d48' : '#0ea5e9', titulo: (hechas === g.length ? '✓ ' : '👥 ') + t.Titulo,
          sub: `Tarea de grupo · ${nombreGrupo(t)} · ${hechas} de ${g.length} terminadas`, hecha: hechas === g.length, obj: t });
      }
      out.push({ tipo: 'tarea', id: t.ID, color: t.Estado === 'Hecho' ? '#10b981' : t.Prioridad === 'Urgente' ? '#e11d48' : '#0ea5e9', titulo: (t.Estado === 'Hecho' ? '✓ ' : '☐ ') + t.Titulo, sub: `Tarea · ${etqTarea(t.Estado)} · ${t.ResponsableID ? nombreCompleto(empPorId(t.ResponsableID)) : 'sin asignar'}`, hecha: t.Estado === 'Hecho', obj: t });
    });
  }
  if (fl.has('permisos') && diaSemana(f) !== 7) (S.permisos || []).filter(p => (p.Estado === 'Aprobado' || p.Estado === 'Pendiente') && p.FechaInicio <= f && p.FechaFin >= f)
    .forEach(p => { const e = empPorId(p.EmpleadoID); out.push({ tipo: 'permiso', id: p.ID, color: p.Estado === 'Pendiente' ? '#94a3b8' : '#10b981', titulo: `${p.Tipo === 'Vacaciones' ? '🌴' : '📄'} ${e ? String(e.Nombres).split(' ')[0] + ' ' + String(e.Apellidos).split(' ')[0] : p.EmpleadoID}`, sub: `${p.Tipo}${p.Estado === 'Pendiente' ? ' (por aprobar)' : ''}`, obj: p }); });
  if (fl.has('cumple')) S.empleados.filter(e => e.Estado !== 'Inactivo' && /^\d{4}-\d{2}-\d{2}/.test(e.FechaNacimiento || '') && e.FechaNacimiento.slice(5, 10) === f.slice(5, 10))
    .forEach(e => out.push({ tipo: 'cumple', id: e.ID, color: '#ca8a04', titulo: `🎂 ${String(e.Nombres).split(' ')[0]} ${String(e.Apellidos).split(' ')[0]}`, sub: `Cumple ${Number(f.slice(0, 4)) - Number(e.FechaNacimiento.slice(0, 4))} años · ${e.Departamento}`, obj: e }));
  return out;
}

function pintarAgenda() {
  if (!S.plan || !S.agMes) return;
  const [y, m] = S.agMes.split('-').map(Number);
  const primero = `${S.agMes}-01`, hoy = hoyStr();
  $('#ag-titulo').textContent = fmtPeriodo(S.agMes);
  $('#ag-filtros').innerHTML = FILTROS_AGENDA.map(f => `<button data-acc="ag-filtro" data-k="${f.k}" class="insignia border ${S.agFiltros.has(f.k) ? 'bg-white text-slate-700 border-slate-300' : 'bg-transparent text-slate-400 border-dashed border-slate-300 line-through'}">
    <span class="h-2 w-2 rounded-full" style="background:${f.c}"></span>${f.t}</button>`).join('');
  const inicio = sumarDias(primero, -(diaSemana(primero) - 1));
  const ultimo = fechaStr(new Date(y, m, 0));
  const fin = sumarDias(ultimo, 7 - diaSemana(ultimo));
  $('#ag-calendario').innerHTML = rangoFechas(inicio, fin).map(f => {
    const items = itemsDelDia(f), fuera = f.slice(0, 7) !== S.agMes, dom = diaSemana(f) === 7;
    return `<div data-acc="ag-dia" data-f="${f}" class="cal-dia border-b border-r border-slate-100 p-1.5 cursor-pointer hover:bg-slate-50 ${fuera ? 'bg-slate-50/70' : ''} ${f === S.agDia ? 'ring-2 ring-inset ring-marca-600' : ''}">
      <div class="flex justify-between items-center mb-1"><span class="text-xs font-bold h-6 min-w-6 px-1.5 rounded-full flex items-center justify-center ${f === hoy ? 'bg-marca-700 text-white' : fuera || dom ? 'text-slate-400' : 'text-slate-700'}">${Number(f.slice(8))}</span>
        ${items.length ? `<span class="sm:hidden h-1.5 w-1.5 rounded-full bg-marca-600"></span>` : ''}</div>
      <div class="space-y-0.5 hidden sm:block">${items.slice(0, 3).map(x => `<div class="cal-chip ${x.hecha ? 'line-through opacity-60' : ''}" style="background:${x.color}1f;color:${x.color}" title="${esc(x.titulo + ' · ' + x.sub)}"><span class="h-1.5 w-1.5 rounded-full shrink-0" style="background:${x.color}"></span><span class="cal-chip-txt truncate">${x.hora ? esc(x.hora) + ' ' : ''}${esc(x.titulo)}</span></div>`).join('')}
        ${items.length > 3 ? `<p class="text-[10px] font-semibold text-slate-500 pl-1">+${items.length - 3} más</p>` : ''}</div>
    </div>`;
  }).join('');
  pintarDiaAgenda();
  iconos();
}

function pintarDiaAgenda() {
  const f = S.agDia, items = itemsDelDia(f);
  $('#ag-dia-titulo').textContent = aFecha(f).toLocaleDateString('es-VE', { weekday: 'long', day: 'numeric', month: 'long' });
  const acc = { evento: 'ver-evento', tarea: 'ver-tarea', grupo: 'ver-grupo', permiso: 'nav', cumple: 'ver-expediente' };
  $('#ag-dia').innerHTML = (items.length ? items.map(x => `
    <button data-acc="${acc[x.tipo]}" data-id="${esc(x.id)}" ${x.tipo === 'permiso' ? 'data-sec="permisos"' : ''} class="w-full text-left px-5 py-3 flex gap-3 hover:bg-slate-50">
      <span class="mt-1 h-3 w-3 rounded-full shrink-0" style="background:${x.color}"></span>
      <span class="min-w-0"><span class="block text-sm font-semibold text-slate-800 ${x.hecha ? 'line-through' : ''}">${esc(x.titulo)}</span>
        <span class="block text-xs text-slate-500">${esc(x.sub)}</span>
        ${x.tipo === 'evento' && x.obj.Descripcion ? `<span class="block text-xs text-slate-400 mt-0.5 line-clamp-2">${esc(x.obj.Descripcion)}</span>` : ''}</span>
    </button>`).join('') : '<p class="px-5 py-8 text-center text-sm text-slate-400">Nada programado este día.</p>') +
    `<div class="px-5 py-3 solo-rrhh flex flex-wrap gap-2"><button data-acc="nuevo-evento" data-f="${f}" class="btn-sec btn-sm"><i data-lucide="calendar-plus" class="w-4 h-4"></i>Actividad este día</button>
      <button data-acc="nueva-tarea" data-f="${f}" class="btn-sec btn-sm"><i data-lucide="plus" class="w-4 h-4"></i>Tarea que vence este día</button></div>`;
  iconos();
}

function formEvento(id = null, { fecha = '' } = {}) {
  const ev = id ? S.plan.eventos.find(x => x.ID === id) : { Fecha: fecha || S.agDia || hoyStr(), Tipo: 'Reunión', Visibilidad: 'TODOS' };
  if (!ev) return toast('Actividad no encontrada.', 'error');
  const rr = esRRHH(), dis = rr ? '' : 'disabled';
  abrirModal({
    titulo: id ? (rr ? 'Editar actividad' : ev.Titulo) : 'Nueva actividad',
    ancho: 'sm:max-w-xl',
    cuerpo: `<form id="f-evento" class="space-y-4" onsubmit="return false">
      <input type="hidden" name="ID" value="${esc(ev.ID || '')}">
      <div><label class="etiqueta">Título *</label><input name="Titulo" class="campo" required maxlength="120" value="${esc(ev.Titulo || '')}" placeholder="Ej.: Reunión de planificación" ${dis}></div>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div class="col-span-2"><label class="etiqueta">Tipo</label><select name="Tipo" class="campo" ${dis}>${opciones(S.plan.tiposEvento || Object.keys(COLOR_EVENTO), ev.Tipo)}</select></div>
        <div class="col-span-2"><label class="etiqueta">Fecha *</label><input name="Fecha" type="date" class="campo" required value="${esc(ev.Fecha)}" ${dis}></div>
        <div class="col-span-1"><label class="etiqueta">Desde</label><input name="HoraInicio" type="time" class="campo" value="${esc(ev.HoraInicio || '')}" ${dis}></div>
        <div class="col-span-1"><label class="etiqueta">Hasta</label><input name="HoraFin" type="time" class="campo" value="${esc(ev.HoraFin || '')}" ${dis}></div>
        <div class="col-span-2"><label class="etiqueta">Lugar</label><input name="Lugar" class="campo" maxlength="120" value="${esc(ev.Lugar || '')}" placeholder="Sala de reuniones, taller…" ${dis}></div>
      </div>
      <p class="text-xs text-slate-400 -mt-2">Sin horas = todo el día.</p>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="etiqueta">¿Quién la ve?</label><select name="Visibilidad" class="campo" ${dis}>${opciones([{ v: 'TODOS', t: 'Todo el personal' }, { v: 'DEPARTAMENTO', t: 'Un departamento' }, { v: 'GESTION', t: 'Solo RRHH y Dirección' }], ev.Visibilidad)}</select></div>
        <div data-si="depto"><label class="etiqueta">Departamento</label><select name="Departamento" class="campo" ${dis}>${opciones(S.sesion.departamentos || [], ev.Departamento || '', 'Selecciona…')}</select></div>
      </div>
      <div><label class="etiqueta">Descripción</label><textarea name="Descripcion" rows="3" class="campo" maxlength="2000" ${dis}>${esc(ev.Descripcion || '')}</textarea></div>
      ${rr ? '<p class="text-xs text-slate-500">Las actividades para "todo el personal" o un departamento aparecen en el celular de cada empleado, en "Mis tareas y actividades".</p>' : ''}
    </form>`,
    pie: rr ? `${ev.ID ? `<button data-acc="borrar-evento" data-id="${esc(ev.ID)}" class="btn-fantasma text-rose-600 mr-auto"><i data-lucide="trash-2" class="w-4 h-4"></i>Eliminar</button>` : ''}
      <button data-acc="cancelar-modal" class="btn-sec">Cancelar</button><button data-acc="guardar-evento" class="btn-primario"><i data-lucide="check" class="w-4 h-4"></i>Guardar</button>`
      : `<button data-acc="cancelar-modal" class="btn-primario">Cerrar</button>`
  });
  const f = $('#f-evento');
  const cond = () => { $('[data-si="depto"]', f).classList.toggle('invisible', f.Visibilidad.value !== 'DEPARTAMENTO'); f.Departamento.required = f.Visibilidad.value === 'DEPARTAMENTO'; };
  f.Visibilidad.addEventListener('change', cond); cond();
}

async function guardarEventoForm() {
  const f = $('#f-evento');
  if (!f.reportValidity()) return;
  const datos = datosFormulario(f);
  try {
    const r = await api('guardarEvento', { evento: datos }, { texto: 'Guardando actividad…' });
    const i = S.plan.eventos.findIndex(e => e.ID === r.ID);
    if (i >= 0) S.plan.eventos[i] = r; else S.plan.eventos.push(r);
    toast(datos.ID ? 'Actividad actualizada.' : 'Actividad creada.', 'ok');
    cerrarModal();
    S.agDia = r.Fecha; S.agMes = r.Fecha.slice(0, 7);
    if (S.seccion === 'agenda') pintarAgenda();
  } catch (e) { toast(e.message, 'error', 6000); }
}

async function borrarEvento(id) {
  if (!await confirmar('La actividad se eliminará de la agenda.', { titulo: '¿Eliminar actividad?' })) return;
  try {
    await api('eliminarEvento', { id }, { texto: 'Eliminando…' });
    S.plan.eventos = S.plan.eventos.filter(e => e.ID !== id);
    toast('Actividad eliminada.', 'ok'); cerrarModal();
    if (S.seccion === 'agenda') pintarAgenda();
  } catch (e) { toast(e.message, 'error'); }
}

/* ---------- En el celular del empleado: su lista de actividades (sin tablero) ---------- */
const PASOS_EMPLEADO = [
  { e: 'Pendiente', t: 'Pendiente', i: 'circle-dashed', c: 'bg-slate-600' }, { e: 'En progreso', t: 'En curso', i: 'loader', c: 'bg-sky-600' },
  { e: 'En revisión', t: 'Esperando aprobación', i: 'hourglass', c: 'bg-amber-500' }, { e: 'Hecho', t: 'Terminada', i: 'circle-check', c: 'bg-emerald-600' }
];

async function cargarMiAgenda() {
  if (!S.sesion?.empleadoId) return;
  const vigente = iniciarCargaEmp('miAgenda');
  try {
    const d = await api('miAgenda', {}, { silencioso: true });
    if (!vigente()) return;
    S.miAgenda = d;
    pintarMiAgenda();
    finalizarCargaEmp('miAgenda');
  } catch (e) { if (vigente()) finalizarCargaEmp('miAgenda', e); }
}

function pintarMiAgenda() {
  const d = S.miAgenda;
  if (!d) return;
  const orden = { 'Rechazada': 0, 'Por aprobar': 1, 'En progreso': 2, 'Pendiente': 3, 'En revisión': 4 };
  const tareas = d.tareas.slice().sort((a, b) => (orden[a.Estado] ?? 9) - (orden[b.Estado] ?? 9) || String(a.FechaLimite || '9').localeCompare(String(b.FechaLimite || '9')));
  const activas = tareas.filter(t => PASOS_EMPLEADO.some(p => p.e === t.Estado)).length;
  $('#mc-agenda-cuenta').textContent = activas ? `${activas} en curso o pendiente${activas === 1 ? '' : 's'}` : '';
  const filaTarea = t => {
    const v = estadoVencimiento(t);
    const meta = [t.Prioridad, t.FechaLimite ? 'vence ' + fmtFechaCorta(t.FechaLimite) + (v === 'vencida' ? ' (vencida)' : '') : '', t.Origen === 'EMPLEADO' ? 'propuesta por ti' : 'asignada por RRHH'].filter(Boolean).join(' · ');
    let estado;
    if (t.Estado === 'Por aprobar') {
      estado = `<div class="mt-2 flex flex-wrap items-center gap-2"><span class="insignia bg-violet-100 text-violet-700"><i data-lucide="hourglass" class="w-3 h-3"></i>Esperando aprobación de RRHH</span>
        <button data-acc="retirar-mi-tarea" data-id="${esc(t.ID)}" class="text-xs font-semibold text-slate-500 hover:text-rose-600">Retirar</button></div>`;
    } else if (t.Estado === 'Rechazada') {
      estado = `<div class="mt-2 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700"><b>No aprobada.</b> ${esc(t.MotivoRechazo || '')}</div>`;
    } else {
      estado = `<div class="mt-2 grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Estado de la actividad">${PASOS_EMPLEADO.map(p => {
        const sel = p.e === t.Estado;
        return `<button data-acc="mi-tarea" data-id="${esc(t.ID)}" data-estado="${p.e}" role="radio" aria-checked="${sel}"
          class="paso-tarea flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold border ${sel ? p.c + ' text-white border-transparent shadow-sm' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'}">
          <i data-lucide="${p.i}" class="w-3.5 h-3.5"></i>${p.t}</button>`;
      }).join('')}</div>`;
    }
    return `<div class="px-5 py-3.5">
      <div class="flex items-start gap-3">
        <span class="h-9 w-9 shrink-0 rounded-xl flex items-center justify-center ${t.Estado === 'Rechazada' ? 'bg-rose-50 text-rose-600' : t.Estado === 'Por aprobar' ? 'bg-violet-50 text-violet-700' : 'bg-sky-50 text-sky-700'}"><i data-lucide="${t.Origen === 'EMPLEADO' ? 'clipboard-pen' : 'square-kanban'}" class="w-5 h-5"></i></span>
        <div class="flex-1 min-w-0"><p class="text-sm font-semibold text-slate-800">${esc(t.Titulo)}</p>
          <p class="text-xs ${v === 'vencida' ? 'text-rose-600 font-semibold' : v === 'pronto' ? 'text-amber-600' : 'text-slate-500'}">${esc(meta)}</p>
          ${t.Descripcion ? `<p class="text-xs text-slate-500 mt-0.5 line-clamp-2">${esc(t.Descripcion)}</p>` : ''}</div>
      </div>${estado}</div>`;
  };
  const eventos = d.eventos.map(e => `<div class="px-5 py-3 flex items-center gap-3">
      <span class="h-9 w-9 shrink-0 rounded-xl flex flex-col items-center justify-center text-white leading-none" style="background:${COLOR_EVENTO[e.Tipo] || '#64748b'}"><span class="text-sm font-extrabold">${Number(e.Fecha.slice(8))}</span><span class="text-[9px] uppercase">${esc(MESES[Number(e.Fecha.slice(5, 7)) - 1])}</span></span>
      <div class="min-w-0"><p class="text-sm font-semibold text-slate-800">${esc(e.Titulo)}</p>
        <p class="text-xs text-slate-500">${esc([fmtFechaCorta(e.Fecha), e.HoraInicio ? e.HoraInicio + (e.HoraFin ? '–' + e.HoraFin : '') : 'Todo el día', e.Lugar].filter(Boolean).join(' · '))}</p></div>
    </div>`).join('');
  $('#mc-agenda-lista').innerHTML = (tareas.length ? tareas.map(filaTarea).join('')
    : '<div class="px-5 py-5 text-center"><p class="text-sm text-slate-500">No tienes actividades pendientes. 🎉</p><p class="text-xs text-slate-400 mt-1">Si tienes algo por hacer, regístralo con <b>Agregar</b> y RRHH lo aprobará.</p></div>') +
    (eventos ? `<p class="px-5 pt-3 pb-1 text-[11px] font-bold uppercase tracking-wide text-slate-400">Próximas actividades de la empresa</p>${eventos}` : '');
  iconos();
}

async function cambiarMiTarea(id, estado) {
  const t = S.miAgenda?.tareas.find(x => x.ID === id);
  if (!t || t.Estado === estado) return;
  if (estado === 'Hecho' && !await dialogo({ titulo: '¿Actividad terminada?', mensaje: `"${t.Titulo}" se marcará como terminada y ya no aparecerá en tu lista. RRHH será avisado.`, boton: 'Sí, terminada' })) return;
  const antes = t.Estado;
  t.Estado = estado; pintarMiAgenda();
  try {
    await api('moverTarea', { id, estado }, { silencioso: true });
    const msg = { 'Hecho': '¡Actividad terminada! ✅ RRHH ya fue avisado.', 'En revisión': 'Listo: RRHH fue avisado para revisarla.', 'En progreso': 'Actividad en curso.', 'Pendiente': 'Actividad marcada como pendiente.' }[estado];
    toast(msg, 'ok', 5000);
    if (estado === 'Hecho') { lanzarConfeti(1800); S.miAgenda.tareas = S.miAgenda.tareas.filter(x => x.ID !== id); pintarMiAgenda(); }
  } catch (e) { t.Estado = antes; pintarMiAgenda(); toast(e.message, 'error'); }
}

function formProponerTarea() {
  abrirModal({
    titulo: 'Agregar una actividad pendiente',
    ancho: 'sm:max-w-md',
    cuerpo: `<form id="f-proponer" class="space-y-4" onsubmit="return false">
      <p class="text-sm text-slate-600">Registra algo que tengas por hacer. <b>Recursos Humanos</b> lo revisará y, al aprobarlo, aparecerá en tu lista para que vayas marcando su avance.</p>
      <div><label class="etiqueta">¿Qué tienes que hacer? *</label><input name="Titulo" class="campo" required maxlength="120" placeholder="Ej.: Limpiar los cabezales del plotter"></div>
      <div><label class="etiqueta">Detalles (opcional)</label><textarea name="Descripcion" rows="3" class="campo" maxlength="2000" placeholder="Materiales, cliente, pasos…"></textarea></div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="etiqueta">Prioridad</label><select name="Prioridad" class="campo">${opciones(['Baja', 'Media', 'Alta', 'Urgente'], 'Media')}</select></div>
        <div><label class="etiqueta">¿Para cuándo?</label><input name="FechaLimite" type="date" class="campo" min="${hoyStr()}"></div>
      </div>
    </form>`,
    pie: `<button data-acc="cancelar-modal" class="btn-sec">Cancelar</button><button data-acc="enviar-propuesta" class="btn-primario"><i data-lucide="send" class="w-4 h-4"></i>Enviar a RRHH</button>`
  });
  setTimeout(() => $('#f-proponer')?.Titulo.focus(), 80);
}

async function enviarPropuesta() {
  const f = $('#f-proponer');
  if (!f.reportValidity()) return;
  try {
    const t = await api('proponerTarea', { tarea: datosFormulario(f) }, { texto: 'Enviando…' });
    cerrarModal();
    toast('¡Enviada! RRHH la revisará y te avisaremos cuando la apruebe.', 'ok', 6000);
    if (S.miAgenda) { S.miAgenda.tareas.push(t); pintarMiAgenda(); } else cargarMiAgenda();
  } catch (e) { toast(e.message, 'error', 6000); }
}

async function retirarMiTarea(id) {
  if (!await confirmar('La actividad se quitará y RRHH ya no la verá por aprobar.', { titulo: '¿Retirar esta actividad?', boton: 'Retirar' })) return;
  try {
    await api('retirarTarea', { id }, { texto: 'Retirando…' });
    S.miAgenda.tareas = S.miAgenda.tareas.filter(t => t.ID !== id);
    pintarMiAgenda();
    toast('Actividad retirada.', 'ok');
  } catch (e) { toast(e.message, 'error'); }
}

/* ======================= 17m. CURRÍCULUMS ======================= */
const ESTILO_CV = { 'Nuevo': 'bg-sky-100 text-sky-700', 'En revisión': 'bg-amber-100 text-amber-700', 'Preseleccionado': 'bg-violet-100 text-violet-700',
  'Entrevistado': 'bg-navy-100 text-navy-700', 'Contratado': 'bg-emerald-100 text-emerald-700', 'Descartado': 'bg-slate-200 text-slate-600' };

function estrellasHTML(id, n, editable) {
  n = Number(n) || 0;
  return `<span class="estrellas inline-flex whitespace-nowrap" title="${n ? n + ' de 5 estrellas' : 'Sin calificar'}">${[1, 2, 3, 4, 5].map(i => editable
    ? `<button type="button" data-acc="cv-estrella" data-id="${esc(id)}" data-n="${i}" class="${i <= n ? 'on' : ''}" aria-label="${i} estrellas">★</button>`
    : `<button type="button" tabindex="-1" class="${i <= n ? 'on' : ''} cursor-default">★</button>`).join('')}</span>`;
}

async function cargarCurriculums() {
  if (!S.cv) $('#cv-tabla').innerHTML = '<p class="text-center text-sm text-slate-400 py-16 pulso">Cargando currículums…</p>';
  try {
    await asegurarCatalogo();
    if (!esRRHH()) return;
    const d = await api('curriculums', {}, { silencioso: !!S.cv });
    S.cv = d;
  } catch (e) { return toast(e.message, 'error'); }
  const est = $('#cv-estado'), dep = $('#cv-depto'), ve = est.value, vd = dep.value;
  est.innerHTML = opciones(S.cv.estados, '', 'Todos los estados');
  dep.innerHTML = opciones(S.sesion.departamentos || [], '', 'Todos los departamentos');
  est.value = ve; dep.value = vd;
  pintarCurriculums();
}

function pintarCurriculums() {
  if (!S.cv) return;
  const q = normalizar($('#cv-buscar').value.trim()), est = $('#cv-estado').value, dep = $('#cv-depto').value, es = $('#cv-estrellas').value;
  const todos = S.cv.curriculums;
  const lista = todos.filter(c => {
    if (est && c.Estado !== est) return false;
    if (dep && c.Departamento !== dep) return false;
    const n = num(c.Estrellas);
    if (es === '0' ? n > 0 : es === '5' ? n !== 5 : es ? n < Number(es) : false) return false;
    return !q || normalizar([c.Nombres, c.Apellidos, c.Cargo, c.Email, c.Telefono, c.Notas, c.Cedula, c.Fuente].join(' ')).includes(q);
  }).sort((a, b) => num(b.Estrellas) - num(a.Estrellas) || (a.Recibido < b.Recibido ? 1 : -1));
  const activos = todos.filter(c => !['Contratado', 'Descartado'].includes(c.Estado));
  $('#cv-resumen').innerHTML = [
    tarjetaKPI('inbox', 'Currículums', todos.length, `${activos.length} en proceso`, 'marca'),
    tarjetaKPI('sparkles', 'Nuevos sin revisar', todos.filter(c => c.Estado === 'Nuevo').length, `${todos.filter(c => c.Estado === 'Nuevo' && c.Fuente === 'Portal web').length} desde el portal web`, 'azul'),
    tarjetaKPI('star', '4 o 5 estrellas', todos.filter(c => num(c.Estrellas) >= 4).length, 'Candidatos destacados', 'ambar'),
    tarjetaKPI('user-check', 'Contratados', todos.filter(c => c.Estado === 'Contratado').length, 'Desde el banco de currículums', 'verde')
  ].join('');
  const rr = esRRHH();
  renderTabla('cv-tabla', 't-cv', [
    { t: 'Candidato', v: c => `<button data-acc="editar-cv" data-id="${esc(c.ID)}" class="font-semibold text-slate-800 hover:text-marca-700 text-left">${c.Nombres ? esc(c.Nombres + ' ' + (c.Apellidos || '')) : '<span class="text-amber-700">Por identificar</span>'}</button>
        ${c.Fuente === 'Portal web' && c.LecturaDocs && !/^Datos leídos/.test(c.LecturaDocs) ? `<div class="text-[11px] text-amber-700 max-w-xs whitespace-normal">${esc(c.LecturaDocs)}</div>` : ''}
        <div class="text-xs text-slate-500">${esc(c.Cargo || 'Cargo no indicado')}</div>
        <div class="text-xs text-slate-400">${esc([c.Telefono, c.Email].filter(Boolean).join(' · '))}</div>`, s: c => c.Nombres + ' ' + c.Apellidos, c: c => (c.Nombres + ' ' + (c.Apellidos || '')).trim() },
    { t: 'Cargo', v: c => esc(c.Cargo), c: c => c.Cargo, cls: 'hidden' },
    { t: 'Correo', v: c => esc(c.Email), c: c => c.Email, cls: 'hidden' },
    { t: 'Teléfono', v: c => esc(c.Telefono), c: c => c.Telefono, cls: 'hidden' },
    { t: 'Cédula', v: c => esc(c.Cedula), c: c => c.Cedula, cls: 'hidden' },
    { t: 'Recibido', v: c => esc(fmtFecha(c.Recibido)), s: c => c.Recibido, c: c => c.Recibido },
    { t: 'Departamento', v: c => esc(c.Departamento || (c.Fuente === 'Portal web' ? 'Postulación general' : '—')), s: c => c.Departamento, c: c => c.Departamento },
    { t: 'Fuente', v: c => c.Fuente === 'Portal web' ? '<span class="insignia bg-oro-100 text-oro-700">🌐 Portal web</span>' : `<span class="text-xs text-slate-500">${esc(c.Fuente || '—')}</span>`, c: c => c.Fuente },
    { t: 'RIF', v: c => esc(c.RIF), c: c => c.RIF, cls: 'hidden' },
    { t: 'Documentos', v: c => c.Fuente === 'Portal web' ? [fechaConEstado(c.CedulaVencimiento, 'Cédula', true), fechaConEstado(c.RifVencimiento, 'RIF')].join('<br>') : '—', c: c => [c.CedulaVencimiento, c.RifVencimiento].join(' / '), cls: 'hidden' },
    { t: 'Nacimiento', v: c => c.FechaNacimiento ? `${esc(fmtFecha(c.FechaNacimiento))} <span class="text-slate-400">(${edad(c.FechaNacimiento)})</span>` : '—', s: c => c.FechaNacimiento, c: c => c.FechaNacimiento, cls: 'hidden' },
    { t: 'Experiencia', v: c => c.Experiencia !== '' ? `${esc(c.Experiencia)} año${c.Experiencia === '1' ? '' : 's'}` : '—', s: c => num(c.Experiencia), c: c => c.Experiencia, cls: 'text-right' },
    { t: 'Pre-evaluación', v: c => estrellasHTML(c.ID, c.Estrellas, rr), s: c => num(c.Estrellas), c: c => c.Estrellas },
    { t: 'Estado', v: c => `<span class="insignia ${ESTILO_CV[c.Estado] || ''}">${esc(c.Estado)}</span>${c.EmpleadoID ? `<button data-acc="ver-expediente" data-id="${esc(c.EmpleadoID)}" class="block text-xs text-navy-700 hover:text-marca-700 mt-1">Expediente ${esc(c.EmpleadoID)}</button>` : ''}`, s: c => c.Estado, c: c => c.Estado },
    { t: 'Notas', v: c => esc(c.Notas), c: c => c.Notas, cls: 'hidden' },
    { t: '', v: c => `<div class="flex justify-end gap-1 no-print whitespace-nowrap">
        ${c.FileID ? `<button data-acc="ver-cv" data-id="${esc(c.ID)}" class="btn-fantasma btn-sm" title="Ver archivo"><i data-lucide="paperclip" class="w-4 h-4"></i></button>` : ''}
        ${c.CedulaFileID ? `<button data-acc="ver-cedula-cv" data-id="${esc(c.ID)}" class="btn-fantasma btn-sm" title="Ver cédula"><i data-lucide="id-card" class="w-4 h-4"></i></button>` : ''}
        ${c.RifFileID ? `<button data-acc="ver-rif-cv" data-id="${esc(c.ID)}" class="btn-fantasma btn-sm" title="Ver RIF"><i data-lucide="receipt-text" class="w-4 h-4"></i></button>` : ''}
        ${c.Estado !== 'Contratado' ? `<button data-acc="contratar-cv" data-id="${esc(c.ID)}" class="solo-rrhh btn-fantasma btn-sm text-emerald-700" title="Contratar: crear expediente"><i data-lucide="user-plus" class="w-4 h-4"></i></button>` : ''}
        <button data-acc="editar-cv" data-id="${esc(c.ID)}" class="btn-fantasma btn-sm" title="${rr ? 'Editar' : 'Ver'}"><i data-lucide="${rr ? 'pencil' : 'eye'}" class="w-4 h-4"></i></button>
        <button data-acc="borrar-cv" data-id="${esc(c.ID)}" class="solo-rrhh btn-fantasma btn-sm text-rose-600" title="Eliminar"><i data-lucide="trash-2" class="w-4 h-4"></i></button></div>`, cls: 'text-right' }
  ], lista, { vacio: todos.length ? 'Ningún currículum coincide con los filtros.' : 'Todavía no hay currículums. Pulsa "Registrar currículum" para agregar el primero.' });
}

async function calificarCV(id, n) {
  const c = S.cv.curriculums.find(x => x.ID === id);
  if (!c) return;
  const nuevo = num(c.Estrellas) === Number(n) ? 0 : Number(n);
  const antes = c.Estrellas;
  c.Estrellas = nuevo ? String(nuevo) : '';
  pintarCurriculums();
  try { await api('calificarCurriculum', { id, estrellas: nuevo }, { silencioso: true }); }
  catch (e) { c.Estrellas = antes; pintarCurriculums(); toast(e.message, 'error'); }
}

function formCurriculum(id = null) {
  const c = id ? S.cv.curriculums.find(x => x.ID === id) : { Recibido: hoyStr(), Estado: 'Nuevo', Fuente: 'Anuncio en redes' };
  if (!c) return toast('Currículum no encontrado.', 'error');
  const rr = esRRHH(), dis = rr ? '' : 'disabled';
  const inp = (n, t, tipo = 'text', extra = '') => `<div><label class="etiqueta">${t}</label><input name="${n}" type="${tipo}" class="campo" value="${esc(c[n] || '')}" ${extra} ${dis}></div>`;
  abrirModal({
    titulo: id ? `${rr ? 'Editar' : ''} ${c.Nombres} ${c.Apellidos || ''}`.trim() : 'Registrar currículum',
    ancho: 'sm:max-w-2xl',
    cuerpo: `<form id="f-cv" class="space-y-4" onsubmit="return false">
      <input type="hidden" name="ID" value="${esc(c.ID || '')}">
      <div class="grid sm:grid-cols-2 gap-4">
        ${inp('Nombres', 'Nombres *', 'text', 'required maxlength="60" ' + ATRIB_NOMBRE)}${inp('Apellidos', 'Apellidos', 'text', 'maxlength="60" ' + ATRIB_NOMBRE)}
        ${inp('Telefono', 'Teléfono', 'tel', 'data-tel inputmode="tel" placeholder="0412-1234567"')}${inp('Email', 'Correo', 'email', 'placeholder="nombre@gmail.com"')}
        ${inp('Cedula', 'Cédula (solo números)', 'text', 'inputmode="numeric" pattern="[VEve]?-?\\d{6,8}" maxlength="10"')}${inp('Recibido', 'Fecha de recepción', 'date', `max="${hoyStr()}"`)}
        ${inp('Cargo', 'Cargo al que aspira', 'text', 'maxlength="80" placeholder="Diseñador gráfico, operador de plotter…"')}
        <div><label class="etiqueta">Departamento</label><select name="Departamento" class="campo" ${dis}>${opciones(S.sesion.departamentos || [], c.Departamento || '', 'Sin definir')}</select></div>
        <div><label class="etiqueta">¿Cómo llegó?</label><select name="Fuente" class="campo" ${dis}>${opciones(S.cv.fuentes, c.Fuente || '', 'Sin indicar')}</select></div>
        <div class="grid grid-cols-2 gap-3">${inp('Experiencia', 'Experiencia (años)', 'number', 'min="0" max="60"')}
          <div><label class="etiqueta">Instrucción</label><select name="NivelInstruccion" class="campo" ${dis}>${opciones(OPC.instruccion, c.NivelInstruccion || '')}</select></div></div>
      </div>
      <div class="grid sm:grid-cols-2 gap-4 items-end">
        <div><label class="etiqueta">Pre-evaluación</label><input type="hidden" name="Estrellas" value="${esc(c.Estrellas || '')}">
          <div id="cv-form-estrellas" class="text-2xl">${estrellasHTML('form', c.Estrellas, rr)}</div></div>
        <div><label class="etiqueta">Estado</label><select name="Estado" class="campo" ${dis}>${opciones(S.cv.estados, c.Estado)}</select></div>
      </div>
      ${c.Fuente === 'Portal web' ? `<div class="rounded-xl border border-slate-200 p-4 text-sm space-y-1">
        <p class="font-semibold text-slate-800">Datos leídos de la cédula${c.RifFileID ? ' y el RIF' : ''}</p>
        ${!c.RifFileID ? '<p class="text-xs text-slate-500">RIF sin adjuntar.</p>' : ''}
        ${c.LecturaDocs ? `<p class="text-xs ${/^Datos leídos/.test(c.LecturaDocs) ? 'text-slate-500' : 'text-amber-700'}">${esc(c.LecturaDocs)}</p>` : ''}
        <div class="grid sm:grid-cols-2 gap-x-4 gap-y-1 text-slate-600 mt-2">
          <span>Nacimiento: <b>${c.FechaNacimiento ? esc(fmtFecha(c.FechaNacimiento)) + ' (' + edad(c.FechaNacimiento) + ' años)' : '—'}</b></span><span>RIF: <b>${esc(c.RIF || '—')}</b></span>
          <span>Cédula vence: ${fechaConEstado(c.CedulaVencimiento, '', true)}</span><span>RIF vence: ${fechaConEstado(c.RifVencimiento)}</span>
          <span class="sm:col-span-2">Domicilio fiscal: <b>${esc(c.DomicilioFiscal || '—')}</b></span></div>
        <div class="flex flex-wrap gap-2 pt-2">${c.CedulaFileID ? `<button type="button" data-acc="ver-cedula-cv" data-id="${esc(c.ID)}" class="btn-sec btn-sm"><i data-lucide="id-card" class="w-4 h-4"></i>Ver cédula</button>` : ''}
          ${c.RifFileID ? `<button type="button" data-acc="ver-rif-cv" data-id="${esc(c.ID)}" class="btn-sec btn-sm"><i data-lucide="receipt-text" class="w-4 h-4"></i>Ver RIF</button>` : ''}</div>
        ${rr && !c.RifFileID && !c.EmpleadoID && c.Estado !== 'Contratado' ? `<div class="pt-2">
          <label for="cv-rif" class="etiqueta">RIF en PDF</label>
          <div class="flex flex-wrap items-center gap-2">
            <input id="cv-rif" type="file" accept="application/pdf,.pdf" class="campo min-w-0 flex-1">
            <button type="button" data-acc="adjuntar-rif-cv" data-id="${esc(c.ID)}" class="btn-sec min-h-[44px]">Anexar RIF</button>
          </div></div>` : ''}</div>` : ''}
      <div><label class="etiqueta">Notas (impresión, entrevista, referencias…)</label><textarea name="Notas" rows="3" maxlength="2000" class="campo" ${dis}>${esc(c.Notas || '')}</textarea></div>
      ${rr ? `<div><label class="etiqueta">Archivo del currículum (PDF, Word o foto)${c.FileNombre ? ` · actual: <b>${esc(c.FileNombre)}</b>` : ''}</label>
        <input name="archivo" type="file" accept=".pdf,.doc,.docx,image/*" class="campo file:mr-3 file:rounded-lg file:border-0 file:bg-marca-50 file:px-3 file:py-1 file:text-marca-700 file:font-semibold">
        ${c.FileNombre ? '<p class="text-xs text-slate-400 mt-1">Si subes otro, reemplaza al actual.</p>' : ''}</div>` : ''}
    </form>`,
    pie: rr ? `${c.FileID ? `<button data-acc="ver-cv" data-id="${esc(c.ID)}" class="btn-sec mr-auto"><i data-lucide="paperclip" class="w-4 h-4"></i>Ver archivo</button>` : ''}
      <button data-acc="cancelar-modal" class="btn-sec">Cancelar</button><button data-acc="guardar-cv" class="btn-primario"><i data-lucide="check" class="w-4 h-4"></i>Guardar</button>`
      : `${c.FileID ? `<button data-acc="ver-cv" data-id="${esc(c.ID)}" class="btn-sec mr-auto"><i data-lucide="paperclip" class="w-4 h-4"></i>Ver archivo</button>` : ''}<button data-acc="cancelar-modal" class="btn-primario">Cerrar</button>`
  });
}

function estrellaFormulario(n) {
  const f = $('#f-cv');
  const nuevo = num(f.Estrellas.value) === Number(n) ? 0 : Number(n);
  f.Estrellas.value = nuevo || '';
  $('#cv-form-estrellas').innerHTML = estrellasHTML('form', nuevo, true);
}

/** Adjunta el RIF sin guardar ni sustituir los demás datos del formulario. */
async function adjuntarRifCV(id) {
  const campo = $('#cv-rif'), archivo = campo?.files[0];
  if (!archivo) return toast('Selecciona el RIF en PDF.', 'aviso');
  try {
    const r = await api('adjuntarRifCurriculum', { id, archivo: await archivoParaEnviar(archivo) }, { texto: 'Anexando RIF…' });
    const i = S.cv.curriculums.findIndex(c => c.ID === id);
    if (i >= 0) S.cv.curriculums[i] = r;
    pintarCurriculums();
    if ($('#cv-rif') === campo) {
      campo.closest('div.flex').replaceChildren(Object.assign(document.createElement('span'), { textContent: 'RIF anexado. Ya puedes guardarlo con los datos revisados.' }));
    }
    toast('RIF anexado.', 'ok');
  } catch (e) { toast(e.message, 'error'); }
}

async function guardarCurriculumForm() {
  const f = $('#f-cv');
  if (!f.reportValidity()) return;
  const datos = datosFormulario(f);
  delete datos.archivo;
  try {
    cargando(true, 'Preparando archivo…');
    let archivo = null;
    try { archivo = await archivoParaEnviar(f.archivo?.files[0]); } finally { cargando(false); }
    const r = await api('guardarCurriculum', { curriculum: datos, archivo }, { texto: 'Guardando currículum…' });
    const i = S.cv.curriculums.findIndex(c => c.ID === r.ID);
    if (i >= 0) S.cv.curriculums[i] = r; else S.cv.curriculums.push(r);
    toast(datos.ID ? 'Currículum actualizado.' : 'Currículum registrado.', 'ok');
    if (r._aviso) toast(r._aviso, 'aviso', 9000);
    cerrarModal(); pintarCurriculums();
  } catch (e) { toast(e.message, 'error', 7000); }
}

async function borrarCurriculum(id) {
  if (!await confirmar('Se eliminará el registro y su archivo irá a la papelera de Google Drive.', { titulo: '¿Eliminar currículum?' })) return;
  try {
    await api('eliminarCurriculum', { id }, { texto: 'Eliminando…' });
    S.cv.curriculums = S.cv.curriculums.filter(c => c.ID !== id);
    toast('Currículum eliminado.', 'ok'); pintarCurriculums();
  } catch (e) { toast(e.message, 'error'); }
}

/** Contratar: abre el formulario de nuevo empleado con los datos del currículum. */
function contratarCV(id) {
  const c = S.cv.curriculums.find(x => x.ID === id);
  if (!c) return;
  formEmpleado(null, { cv: c, base: { Nombres: c.Nombres, Apellidos: c.Apellidos, Cedula: c.Cedula, Email: c.Email, Telefono: c.Telefono,
    FechaNacimiento: c.FechaNacimiento || '', RIF: c.RIF || '', DomicilioFiscal: c.DomicilioFiscal || '', Direccion: c.DomicilioFiscal || '',
    CedulaExpedicion: c.CedulaExpedicion || '', CedulaVencimiento: c.CedulaVencimiento || '', RifVencimiento: c.RifVencimiento || '',
    Departamento: (S.sesion.departamentos || []).includes(c.Departamento) ? c.Departamento : '', Cargo: c.Cargo, NivelInstruccion: c.NivelInstruccion } });
}

/* ======================= 17p. NOTIFICACIONES (campanita + push) ======================= */
const PUSH_CACHE = 'sumanpek-push';
const PUSH_CFG_URL = () => new URL('__push_cfg', location.origin + location.pathname.replace(/[^/]*$/, '')).href;
const ICONO_NOTIF = { TAREA: ['square-kanban', 'bg-sky-50 text-sky-700'], PERMISO: ['plane', 'bg-emerald-50 text-emerald-700'], MARCAJE: ['clock', 'bg-amber-50 text-amber-700'],
  AGENDA: ['calendar-days', 'bg-violet-50 text-violet-700'], RECONOCIMIENTO: ['trophy', 'bg-oro-100 text-oro-700'], ACCESO: ['user-plus', 'bg-marca-50 text-marca-700'],
  CIERRE: ['alarm-clock', 'bg-rose-50 text-rose-700'], PRUEBA: ['bell-ring', 'bg-navy-50 text-navy-700'],
  PEDIDO: ['package', 'bg-marca-50 text-marca-700'], MATERIAL: ['wrench', 'bg-amber-50 text-amber-700'], ENCUESTA: ['smile', 'bg-emerald-50 text-emerald-700'] };

const enModoApp = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
const soportaPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && location.protocol === 'https:';
const permisoPush = () => ('Notification' in window ? Notification.permission : 'unsupported');
const sonidoActivo = () => { try { return localStorage.getItem('aa_sonido') !== 'no'; } catch (e) { return true; } };

function nombreDispositivo() {
  const ua = navigator.userAgent;
  const so = /Android/i.test(ua) ? 'Android' : esIOS() ? 'iPhone/iPad' : /Windows/i.test(ua) ? 'Windows' : /Mac/i.test(ua) ? 'Mac' : /Linux/i.test(ua) ? 'Linux' : 'Dispositivo';
  const nav = /Edg\//.test(ua) ? 'Edge' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Firefox/.test(ua) ? 'Firefox' : /CriOS|Chrome/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'Navegador';
  return `${so} · ${nav}${enModoApp() ? ' (app)' : ''}`;
}

function b64aBytes(b64) {
  const s = atob(b64.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - b64.length % 4) % 4));
  return Uint8Array.from(s, c => c.charCodeAt(0));
}

/** Sonido propio de Sumanpek (dentro de la app). */
function sonarNotificacion(forzar = false) {
  if (!forzar && !sonidoActivo()) return;
  try {
    S.sonidoNotif = S.sonidoNotif || new Audio('notificacion.mp3');
    S.sonidoNotif.currentTime = 0;
    S.sonidoNotif.volume = 0.9;
    S.sonidoNotif.play().catch(() => { /* el navegador lo bloqueó: no pasa nada */ });
  } catch (e) { /* sin audio */ }
}

function actualizarCampana(n) {
  if (S.sesion) S.sesion.notifNoLeidas = n;
  $$('.campana-num').forEach(b => { b.textContent = n > 9 ? '9+' : n; b.classList.toggle('hidden', !n); });
}

/** Guarda en el teléfono lo que el service worker necesita para preguntar por las notificaciones. */
async function guardarConfigPush(cfg) {
  try { const c = await caches.open(PUSH_CACHE); await c.put(PUSH_CFG_URL(), new Response(JSON.stringify(cfg), { headers: { 'Content-Type': 'application/json' } })); } catch (e) { /* nada */ }
}

async function suscripcionActual() {
  if (!soportaPush()) return null;
  try { const reg = await navigator.serviceWorker.getRegistration(); return reg ? await reg.pushManager.getSubscription() : null; } catch (e) { return null; }
}

/** Crea (o reutiliza) la suscripción de este dispositivo y la registra en el servidor. */
async function registrarDispositivo({ silencioso = false } = {}) {
  const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(() => no(new Error('La app aún se está instalando. Intenta de nuevo en unos segundos.')), 8000))]);
  const { clavePublica } = await api('pushConfig', {}, { silencioso: true });
  const llave = b64aBytes(clavePublica);
  let sub = await reg.pushManager.getSubscription();
  if (sub) {
    const actual = sub.options?.applicationServerKey ? new Uint8Array(sub.options.applicationServerKey) : null;
    if (actual && (actual.length !== llave.length || actual.some((b, i) => b !== llave[i]))) { await sub.unsubscribe(); sub = null; }
  }
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: llave });
  const { clave } = await api('suscribirPush', { endpoint: sub.endpoint, dispositivo: nombreDispositivo() }, { silencioso: true, texto: 'Activando…' });
  await guardarConfigPush({ api: CONFIG.API_URL, clave, email: S.sesion.email });
  try { localStorage.setItem('aa_push', JSON.stringify({ ep: sub.endpoint, email: S.sesion.email, t: Date.now() })); } catch (e) { /* nada */ }
  if (!silencioso) toast('🔔 ¡Notificaciones activadas en este dispositivo!', 'ok', 5000);
  return sub;
}

/** Al iniciar sesión: si ya dio permiso antes, se mantiene la suscripción al día (sin preguntar nada). */
async function sincronizarPush() {
  pintarAvisoNotificaciones();
  if (!soportaPush() || permisoPush() !== 'granted' || !S.sesion) return;
  try {
    const sub = await suscripcionActual();
    let guardado = null;
    try { guardado = JSON.parse(localStorage.getItem('aa_push') || 'null'); } catch (e) { /* nada */ }
    if (sub && guardado && guardado.ep === sub.endpoint && guardado.email === S.sesion.email && Date.now() - guardado.t < 3 * 864e5) return;
    await registrarDispositivo({ silencioso: true });
  } catch (e) { /* se reintenta la próxima vez */ }
}

async function activarNotificaciones() {
  if (!soportaPush()) {
    return toast(esIOS() && !enModoApp() ? 'En iPhone primero instala la app: botón Compartir → "Agregar a inicio", y ábrela desde ese ícono.' : 'Este navegador no admite notificaciones. Prueba con Chrome.', 'aviso', 8000);
  }
  try {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') {
      toast(perm === 'denied' ? 'Las notificaciones están bloqueadas. Actívalas en los ajustes del navegador (ícono 🔒 junto a la dirección).' : 'No se activaron las notificaciones.', 'aviso', 8000);
      pintarAvisoNotificaciones(); return;
    }
    cargando(true, 'Activando notificaciones…');
    try { await registrarDispositivo(); } finally { cargando(false); }
    sonarNotificacion(true);
  } catch (e) { toast(e.message, 'error', 7000); }
  pintarAvisoNotificaciones();
  if (!$('#modal').classList.contains('hidden') && $('#notif-estado')) pintarEstadoPush();
}

async function desactivarNotificaciones({ silencioso = false } = {}) {
  const sub = await suscripcionActual();
  try { if (sub && S.token) await api('desuscribirPush', { endpoint: sub.endpoint }, { silencioso: true }); } catch (e) { /* nada */ }
  try { if (sub) await sub.unsubscribe(); } catch (e) { /* nada */ }
  try { await caches.delete(PUSH_CACHE); localStorage.removeItem('aa_push'); } catch (e) { /* nada */ }
  if (!silencioso) { toast('Notificaciones desactivadas en este dispositivo.', 'ok'); pintarEstadoPush(); }
}

/** Tarjeta para invitar al empleado a activar los avisos (una vez; se puede posponer). */
function pintarAvisoNotificaciones() {
  const el = $('#mc-notif');
  if (!el) return;
  let pospuesto = false;
  try { pospuesto = Date.now() - Number(localStorage.getItem('aa_notif_luego') || 0) < 14 * 864e5; } catch (e) { /* nada */ }
  const mostrar = S.sesion && soportaPush() && permisoPush() === 'default' && !pospuesto;
  const iosSinInstalar = S.sesion && esIOS() && !enModoApp() && !pospuesto;
  el.classList.toggle('hidden', !(mostrar || iosSinInstalar));
  if (!(mostrar || iosSinInstalar)) return;
  el.innerHTML = `<div class="flex items-start gap-3">
    <span class="h-11 w-11 rounded-xl bg-marca-50 text-marca-700 flex items-center justify-center shrink-0"><i data-lucide="bell-ring" class="w-5 h-5"></i></span>
    <div class="flex-1 min-w-0"><p class="font-semibold text-slate-800">Activa las notificaciones</p>
      <p class="text-xs text-slate-500">${iosSinInstalar && !mostrar ? 'En iPhone, primero instala la app (Compartir → "Agregar a inicio") y ábrela desde ese ícono.' : 'Te avisaremos al instante de tareas nuevas, permisos aprobados y novedades.'}</p>
      <div class="flex gap-2 mt-3">${mostrar ? '<button data-acc="activar-notif" class="btn-primario btn-sm"><i data-lucide="bell" class="w-4 h-4"></i>Activar</button>' : ''}
        <button data-acc="notif-luego" class="btn-fantasma btn-sm">Ahora no</button></div></div></div>`;
  iconos();
}

async function pintarEstadoPush() {
  const el = $('#notif-estado');
  if (!el) return;
  const perm = permisoPush(), sub = await suscripcionActual();
  let html;
  if (!soportaPush()) {
    html = `<p class="text-sm text-slate-600">${esIOS() && !enModoApp() ? '📱 En iPhone, las notificaciones funcionan con la app instalada: toca <b>Compartir → "Agregar a inicio"</b> y ábrela desde ese ícono.' : 'Este navegador no admite notificaciones. Usa Chrome (Android o computadora) o la app instalada.'}</p>`;
  } else if (perm === 'denied') {
    html = `<p class="text-sm text-slate-600">🔕 Las notificaciones están <b>bloqueadas</b> para esta página. Toca el ícono 🔒 junto a la dirección (o Ajustes → Apps → Sumanpek App → Notificaciones) y permítelas.</p>`;
  } else if (perm === 'granted' && sub) {
    html = `<div class="flex flex-wrap items-center gap-2"><p class="flex-1 min-w-[180px] text-sm text-emerald-700 font-semibold">✅ Activas en este dispositivo</p>
      <button data-acc="probar-notif" class="btn-sec btn-sm"><i data-lucide="send" class="w-4 h-4"></i>Enviar una prueba</button>
      <button data-acc="desactivar-notif" class="btn-fantasma btn-sm text-slate-500">Desactivar</button></div>`;
  } else {
    html = `<div class="flex flex-wrap items-center gap-2"><p class="flex-1 min-w-[180px] text-sm text-slate-600">Recibe los avisos en este teléfono aunque la app esté cerrada.</p>
      <button data-acc="activar-notif" class="btn-primario btn-sm"><i data-lucide="bell" class="w-4 h-4"></i>Activar notificaciones</button></div>`;
  }
  el.innerHTML = html + `<div class="mt-3 pt-3 border-t border-slate-200 flex flex-wrap items-center gap-2 text-sm">
      <label class="flex items-center gap-2 flex-1 min-w-[180px]"><input type="checkbox" data-cambio="sonido" class="h-4 w-4 accent-[#C10866]" ${sonidoActivo() ? 'checked' : ''}> Sonido de Sumanpek con la app abierta</label>
      <button data-acc="oir-sonido" class="btn-fantasma btn-sm"><i data-lucide="volume-2" class="w-4 h-4"></i>Escuchar</button></div>
    ${/Android/i.test(navigator.userAgent) ? '<p class="mt-2 text-[11px] text-slate-400">Con la app cerrada, Android usa el sonido de notificación del teléfono. Si quieres este mismo sonido, <a href="notificacion.mp3" download="notificacion-sumanpek.mp3" class="underline">descárgalo</a> y elígelo en Ajustes → Apps → Sumanpek App → Notificaciones → Sonido.</p>' : ''}`;
  iconos();
}

const haceCuanto = f => {
  const d = (Date.now() - new Date(String(f).replace(' ', 'T') + '-04:00').getTime()) / 60000;
  if (!isFinite(d)) return '';
  if (d < 1) return 'ahora';
  if (d < 60) return `hace ${Math.round(d)} min`;
  if (d < 1440) return `hace ${Math.round(d / 60)} h`;
  if (d < 2880) return 'ayer';
  return fmtFechaCorta(String(f).slice(0, 10));
};

async function abrirNotificaciones() {
  abrirModal({
    titulo: 'Notificaciones',
    ancho: 'sm:max-w-lg',
    cuerpo: `<div id="notif-estado" class="rounded-xl bg-slate-50 border border-slate-200 p-4 mb-4"></div>
      <div id="notif-lista" class="divide-y divide-slate-100 -mx-1"><p class="py-6 text-center text-sm text-slate-400">Cargando…</p></div>`,
    pie: '<button data-acc="cancelar-modal" class="btn-primario">Cerrar</button>'
  });
  pintarEstadoPush();
  try {
    const d = await api('misNotificaciones', {}, { silencioso: true });
    const lista = $('#notif-lista');
    if (!lista) return;
    lista.innerHTML = d.notificaciones.length ? d.notificaciones.map(n => {
      const [ic, cl] = ICONO_NOTIF[n.Tipo] || ['bell', 'bg-slate-100 text-slate-600'];
      return `<button data-acc="ir-notif" data-ruta="${esc(n.Ruta || '')}" class="w-full text-left px-1 py-3 flex items-start gap-3 hover:bg-slate-50 rounded-lg">
        <span class="h-9 w-9 shrink-0 rounded-xl flex items-center justify-center ${cl}"><i data-lucide="${ic}" class="w-4 h-4"></i></span>
        <span class="flex-1 min-w-0"><span class="block text-sm ${n.Leida ? 'text-slate-700' : 'font-bold text-slate-900'}">${esc(n.Titulo)}</span>
          ${n.Cuerpo ? `<span class="block text-xs text-slate-500">${esc(n.Cuerpo)}</span>` : ''}
          <span class="block text-[11px] text-slate-400 mt-0.5">${esc(haceCuanto(n.Creado))}</span></span>
        ${n.Leida ? '' : '<span class="mt-1.5 h-2.5 w-2.5 rounded-full bg-marca-600 shrink-0"></span>'}</button>`;
    }).join('') : '<p class="py-8 text-center text-sm text-slate-400">No tienes notificaciones todavía.</p>';
    iconos();
    if (d.noLeidas) {
      actualizarCampana(0);
      api('leerNotificaciones', {}, { silencioso: true }).catch(() => {});
    }
  } catch (e) { const l = $('#notif-lista'); if (l) l.innerHTML = `<p class="py-6 text-center text-sm text-rose-600">${esc(e.message)}</p>`; }
}

async function probarNotificacion() {
  try {
    const r = await api('probarNotificacion', {}, { texto: 'Enviando prueba…' });
    toast(r.dispositivos ? 'Prueba enviada: debería llegarte en unos segundos.' : 'No hay dispositivos con notificaciones activas para tu usuario.', r.dispositivos ? 'ok' : 'aviso', 6000);
  } catch (e) { toast(e.message, 'error'); }
}

/** Mensajes del service worker: llegó un aviso con la app abierta, o se tocó una notificación. */
function escucharServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.addEventListener('message', ev => {
    const m = ev.data || {};
    if (m.tipo === 'push' && S.sesion) {
      const n = (m.nuevas || [])[0];
      if (!n) return;
      if (document.visibilityState === 'visible') {
        sonarNotificacion();
        toast(n.titulo + (n.cuerpo ? ' · ' + n.cuerpo : ''), 'info', 7000);
      }
      actualizarCampana((S.sesion.notifNoLeidas || 0) + (m.nuevas || []).length);
      if (!$('#v-marcaje').classList.contains('hidden')) refrescarTabEmp();
      if (S.seccion === 'pedidos' && !$('#v-admin').classList.contains('hidden')) cargarPedidosAdmin();
      if (S.seccion === 'tareas' && !$('#v-admin').classList.contains('hidden')) cargarTareas(true);
      refrescarPendientes(); // un aviso nuevo suele traer un pendiente nuevo
    }
    if (m.tipo === 'abrir' && m.ruta && S.sesion) { cerrarModal(); location.hash = m.ruta; }
  });
}

/* ======================= 17n. REGISTRO DE ACTIVIDAD (solo lectura) ======================= */
const CAT_REGISTRO = {
  'Marcajes': ['PAUSA_REGISTRADA', 'PAUSA_ELIMINADA', 'ENTRADA', 'SALIDA', 'SOLICITUD_MARCAJE', 'SOLICITUD_APROBADA', 'SOLICITUD_RECHAZADA', 'MARCAJE_RECHAZADO', 'MARCAJE_FALLIDO', 'ASISTENCIA_MANUAL', 'ASISTENCIA_MANUAL_LOTE', 'ASISTENCIA_CORREGIDA', 'ASISTENCIA_ELIMINADA'],
  'Empleados y accesos': ['EMPLEADO_CREADO', 'EMPLEADO_EDITADO', 'EMPLEADOS_IMPORTADOS', 'FOTO_ACTUALIZADA', 'SOLICITUD_ACCESO', 'ACCESO_APROBADO', 'ACCESO_RECHAZADO', 'ACCESO_VINCULADO'],
  'Permisos y vacaciones': ['PERMISO_CREADO', 'PERMISO_EDITADO', 'PERMISO_ELIMINADO', 'PERMISO_SOLICITADO', 'PERMISO_ANULADO', 'PERMISO_APROBADO', 'PERMISO_RECHAZADO', 'PERMISO_RECUPERADO', 'PERMISO_RECUPERADO_DESHECHO'],
  'Documentos y manuales': ['DOCUMENTO_LEIDO', 'DOCUMENTO_SUBIDO', 'DOCUMENTO_ELIMINADO', 'MANUAL_SUBIDO', 'MANUAL_ELIMINADO'],
  'Desempeño y reconocimientos': ['EVALUACION_CREADA', 'EVALUACION_EDITADA', 'EVALUACION_ELIMINADA', 'EMPLEADO_DEL_MES', 'EMPLEADO_DEL_MES_QUITADO', 'DEPARTAMENTO_DEL_MES', 'DESEMPENO_CERRADO'],
  'Tareas y agenda': ['TAREA_CREADA', 'TAREA_EDITADA', 'TAREA_MOVIDA', 'TAREA_ELIMINADA', 'TAREA_PROPUESTA', 'TAREA_APROBADA', 'TAREA_RECHAZADA', 'TAREA_RETIRADA',
    'EVENTO_CREADO', 'EVENTO_EDITADO', 'EVENTO_ELIMINADO'],
  'Material': ['MATERIAL_ALERTA', 'MATERIAL_EN_COMPRA', 'MATERIAL_RESUELTO', 'MATERIAL_ANULADA'],
  'Pedidos': ['PEDIDO_APROBADO_RRHH', 'PEDIDO_RECHAZADO_RRHH', 'PEDIDO_CREADO', 'PEDIDO_EDITADO', 'PEDIDO_AUTORIZADO', 'PEDIDO_NO_AUTORIZADO', 'PEDIDO_TOMAR', 'PEDIDO_REASIGNAR', 'PEDIDO_ETIQUETAR', 'PEDIDO_NOTA_CREADA',
    'PEDIDO_NOTA_COMPLETADA', 'PEDIDO_RECORDATORIO_CREADO', 'PEDIDO_RECORDATORIO_ENVIADO', 'PEDIDO_LISTO', 'PEDIDO_DEVOLVER', 'PEDIDO_AVISADO', 'PEDIDO_ENTREGADO', 'PEDIDO_CANCELAR'],
  'Clima y constancias': ['CONSULTA_EXTRA_PEDIDA', 'CONSULTA_EXTRA_RESPONDIDA', 'CONSULTA_EXTRA_NO_COMPARTIDA', 'VACACIONES_PREVIAS', 'ENCUESTA_CREADA', 'ENCUESTA_EDITADA', 'ENCUESTA_ELIMINADA', 'ENCUESTA_RESPONDIDA', 'CONSTANCIA_SOLICITADA', 'CONSTANCIA_EMITIDA', 'CONSTANCIA_RECHAZADA'],
  'Currículums': ['POSTULACION_PORTAL', 'CURRICULUM_REGISTRADO', 'CURRICULUM_EDITADO', 'CURRICULUM_CALIFICADO', 'CURRICULUM_ELIMINADO'],
  'Ajustes y sistema': ['AJUSTES', 'DEPARTAMENTO_CREADO', 'DEPARTAMENTO_RENOMBRADO', 'DEPARTAMENTO_ACTIVADO', 'DEPARTAMENTO_DESACTIVADO', 'DEPARTAMENTO_ELIMINADO', 'RESPALDO',
    'NOTIFICACIONES_ACTIVADAS', 'NOTIFICACIONES_DESACTIVADAS', 'MIGRACION_CARGOS']
};
const COLOR_CAT = ['bg-sky-100 text-sky-700', 'bg-violet-100 text-violet-700', 'bg-emerald-100 text-emerald-700', 'bg-amber-100 text-amber-700',
  'bg-marca-100 text-marca-700', 'bg-navy-100 text-navy-700', 'bg-oro-100 text-oro-700', 'bg-slate-200 text-slate-700'];
const ETIQUETA_ACCION = { ENTRADA: 'Marcó entrada', SALIDA: 'Marcó salida', AJUSTES: 'Cambió ajustes', RESPALDO: 'Respaldo creado', EMPLEADO_DEL_MES: 'Empleado del mes',
  DEPARTAMENTO_DEL_MES: 'Departamento del mes', SOLICITUD_ACCESO: 'Pidió acceso', SOLICITUD_MARCAJE: 'Pidió marcaje manual', PERMISO_SOLICITADO: 'Pidió permiso',
  TAREA_PROPUESTA: 'Propuso una actividad', TAREA_APROBADA: 'Aprobó una actividad', TAREA_RECHAZADA: 'No aprobó una actividad', TAREA_RETIRADA: 'Retiró una actividad',
  NOTIFICACIONES_ACTIVADAS: 'Activó notificaciones', NOTIFICACIONES_DESACTIVADAS: 'Desactivó notificaciones', MIGRACION_CARGOS: 'Cargos corregidos', ASISTENCIA_MANUAL_LOTE: 'Registro manual de varios días', ASISTENCIA_RECALCULADA: 'Asistencia recalculada',
  MARCAJE_FALLIDO: 'Marcaje fallido (GPS del teléfono)', SESIONES_CERRADAS: 'Se cerraron todas las sesiones',
  PAUSA_REGISTRADA: 'Registró una pausa', PAUSA_ELIMINADA: 'Quitó una pausa', PEDIDO_CREADO: 'Creó un pedido', PEDIDO_EDITADO: 'Editó un pedido',
  PEDIDO_AUTORIZADO: 'Autorizó un pedido', PEDIDO_NO_AUTORIZADO: 'No autorizó un pedido', PEDIDO_TOMAR: 'Tomó un pedido', PEDIDO_LISTO: 'Terminó una etapa',
  PEDIDO_REASIGNAR: 'Reasignó un pedido', PEDIDO_ETIQUETAR: 'Cambió la etiqueta de un pedido', PEDIDO_NOTA_CREADA: 'Agregó una nota a un pedido',
  PEDIDO_NOTA_COMPLETADA: 'Completó una nota de un pedido', PEDIDO_RECORDATORIO_CREADO: 'Programó un recordatorio de pedido',
  PEDIDO_RECORDATORIO_ENVIADO: 'Se envió un recordatorio de pedido',
  PEDIDO_DEVOLVER: 'Devolvió un pedido', PEDIDO_AVISADO: 'Avisó al cliente', PEDIDO_ENTREGADO: 'Entregó un pedido', PEDIDO_CANCELAR: 'Canceló un pedido',
  PEDIDO_APROBADO_RRHH: 'RRHH aprobó el trabajo de una etapa', PEDIDO_RECHAZADO_RRHH: 'RRHH rechazó el trabajo de una etapa',
  MATERIAL_ALERTA: 'Avisó que falta material', MATERIAL_EN_COMPRA: 'Material en compra', MATERIAL_RESUELTO: 'Material resuelto', MATERIAL_ANULADA: 'Alerta de material anulada',
  CONSULTA_EXTRA_PEDIDA: 'Pidió conocer sus horas extra', CONSULTA_EXTRA_RESPONDIDA: 'Compartió un saldo de horas extra', CONSULTA_EXTRA_NO_COMPARTIDA: 'No compartió un saldo de horas extra',
  VACACIONES_PREVIAS: 'Registró vacaciones previas al sistema',
  POSTULACION_PORTAL: 'Postulación desde el portal', DOCUMENTO_LEIDO: 'Datos leídos de un documento', ENCUESTA_CREADA: 'Creó una encuesta', ENCUESTA_EDITADA: 'Editó una encuesta', ENCUESTA_ELIMINADA: 'Eliminó una encuesta',
  ENCUESTA_RESPONDIDA: 'Respuesta anónima a una encuesta', CONSTANCIA_SOLICITADA: 'Pidió una constancia', CONSTANCIA_EMITIDA: 'Emitió una constancia', CONSTANCIA_RECHAZADA: 'Rechazó una constancia' };
const etiquetaAccion = a => ETIQUETA_ACCION[a] || (a.charAt(0) + a.slice(1).toLowerCase().replace(/_/g, ' '))
  .replace(/^Curriculum/, 'Currículum').replace(/^Evaluacion/, 'Evaluación').replace(/ dia/, ' día');
const catDeAccion = a => Object.keys(CAT_REGISTRO).find(k => CAT_REGISTRO[k].includes(a)) || 'Otros';

function prepararFiltrosRegistro() {
  if ($('#rg-desde').value) return;
  $('#rg-desde').value = sumarDias(hoyStr(), -30);
  $('#rg-hasta').value = hoyStr();
  $('#rg-categoria').innerHTML = opciones(Object.keys(CAT_REGISTRO), '', 'Todos los tipos');
}

async function cargarRegistro(mas = false) {
  try { await asegurarCatalogo(); } catch (e) { return toast(e.message, 'error'); }
  prepararFiltrosRegistro();
  const sel = $('#rg-usuario'), v = sel.value;
  const correos = [...new Set(S.empleados.filter(e => e.Email).map(e => e.Email).concat([S.sesion.email]))].sort();
  sel.innerHTML = opciones(correos.map(c => { const e = S.empleados.find(x => x.Email === c); return { v: c, t: e ? nombreCompleto(e) : c }; }), v, 'Todos los usuarios');
  sel.value = v;
  const cat = $('#rg-categoria').value;
  const p = { desde: $('#rg-desde').value, hasta: $('#rg-hasta').value, email: sel.value, q: $('#rg-buscar').value.trim(),
    acciones: cat ? CAT_REGISTRO[cat] : [], limite: 200, antes: mas ? S.reg?.siguiente : null };
  if (!mas) $('#rg-tabla').innerHTML = '<p class="text-center text-sm text-slate-400 py-16 pulso">Cargando registro…</p>';
  try {
    const d = await api('auditoria', p, { silencioso: true });
    S.reg = { lista: (mas && S.reg ? S.reg.lista : []).concat(d.registros), siguiente: d.siguiente, total: d.total };
  } catch (e) { return toast(e.message, 'error'); }
  const porCorreo = {};
  S.empleados.forEach(e => { if (e.Email) porCorreo[e.Email.toLowerCase()] = e; });
  const cats = Object.keys(CAT_REGISTRO);
  renderTabla('rg-tabla', 't-registro', [
    { t: 'Fecha y hora', v: r => `<span class="whitespace-nowrap tabular-nums">${esc(r.Fecha.slice(0, 16))}</span>`, c: r => r.Fecha },
    { t: 'Usuario', v: r => { const e = porCorreo[String(r.Email).toLowerCase()]; return e ? `<span class="font-semibold text-slate-800">${esc(nombreCompleto(e))}</span><div class="text-xs text-slate-400">${esc(r.Email)}</div>` : `<span class="text-slate-600">${esc(r.Email || '—')}</span>`; }, c: r => r.Email },
    { t: 'Acción', v: r => { const c = catDeAccion(r.Accion); return `<span class="insignia ${COLOR_CAT[cats.indexOf(c)] || 'bg-slate-100 text-slate-600'}">${esc(etiquetaAccion(r.Accion))}</span><div class="text-[11px] text-slate-400 mt-0.5">${esc(c)}</div>`; }, c: r => r.Accion },
    { t: 'Detalle', v: r => `<span class="text-xs text-slate-600">${esc(r.Detalle)}</span>`, c: r => r.Detalle, cls: 'envolver' }
  ], S.reg.lista, { vacio: 'No hay movimientos con estos filtros.' });
  $('#rg-mas').classList.toggle('hidden', !S.reg.siguiente);
  $('#rg-mas').textContent = `Cargar más (${S.reg.lista.length} mostrados)`;
}

/* ======================= 17o. CENTRO DE AYUDA ======================= */
const GUIAS_INCLUIDAS = [
  { ID: 'guia-rapida', Titulo: 'Guía rápida de uso', Categoria: 'Guías de usuario', Audiencia: 'TODOS', url: 'ayuda/guia-rapida.pdf',
    Descripcion: 'Una sola hoja con lo esencial: instalar la app, marcar entrada y salida, pedir marcajes y permisos, tus tareas y más.', incluida: true }
];

function iconoManual(m) {
  const t = String(m.FileMime || (m.url ? 'application/pdf' : ''));
  return /pdf/.test(t) ? ['file-text', 'bg-rose-50 text-rose-600'] : /image/.test(t) ? ['image', 'bg-sky-50 text-sky-600']
    : /word|document/.test(t) ? ['file-type', 'bg-blue-50 text-blue-600'] : /sheet|excel/.test(t) ? ['file-spreadsheet', 'bg-emerald-50 text-emerald-600'] : ['file', 'bg-slate-100 text-slate-600'];
}

function ayudaHTML(manuales, categorias) {
  const todos = GUIAS_INCLUIDAS.concat(manuales);
  const cats = (categorias || ['Guías de usuario', 'Procedimientos', 'Normas y políticas', 'Formatos', 'Otros']).filter(c => todos.some(m => m.Categoria === c));
  const tarjeta = m => { const [ic, col] = iconoManual(m); return `<div class="tarjeta p-4 flex items-start gap-3">
      <span class="h-11 w-11 rounded-xl ${col} flex items-center justify-center shrink-0"><i data-lucide="${ic}" class="w-5 h-5"></i></span>
      <div class="flex-1 min-w-0">
        <p class="font-semibold text-slate-800">${esc(m.Titulo)}</p>
        ${m.Descripcion ? `<p class="text-xs text-slate-500 mt-0.5">${esc(m.Descripcion)}</p>` : ''}
        <div class="flex flex-wrap items-center gap-1.5 mt-2">
          ${m.incluida ? '<span class="insignia bg-marca-50 text-marca-700">Incluida en la app</span>' : ''}
          ${m.Audiencia === 'GESTION' ? '<span class="insignia bg-navy-50 text-navy-700">Solo RRHH y Dirección</span>' : ''}
          ${m.Tamano ? `<span class="text-[11px] text-slate-400">${esc(fmtTamano(m.Tamano))}</span>` : ''}
        </div>
      </div>
      <div class="flex flex-col gap-1 shrink-0">
        <button data-acc="ver-manual" data-id="${esc(m.ID)}" ${m.url ? `data-url="${esc(m.url)}"` : ''} class="btn-primario btn-sm"><i data-lucide="book-open" class="w-4 h-4"></i>Ver</button>
        ${!m.incluida ? `<button data-acc="borrar-manual" data-id="${esc(m.ID)}" class="solo-rrhh btn-fantasma btn-sm text-rose-600"><i data-lucide="trash-2" class="w-4 h-4"></i></button>` : ''}
      </div></div>`; };
  return cats.map(c => `<div class="mb-6"><h3 class="text-xs font-bold uppercase tracking-wide text-marca-700 mb-3">${esc(c)}</h3>
    <div class="grid md:grid-cols-2 gap-3">${todos.filter(m => m.Categoria === c).map(tarjeta).join('')}</div></div>`).join('') +
    `<p class="text-xs text-slate-400 text-center">¿Tienes una duda que no está aquí? Escríbele a Recursos Humanos.</p>`;
}


async function cargarAyuda() {
  try { S.ayuda = await api('ayuda', {}, { silencioso: !!S.ayuda }); } catch (e) { S.ayuda = S.ayuda || { manuales: [], categorias: null }; }
  $('#ay-contenido').innerHTML = ayudaHTML(S.ayuda.manuales, S.ayuda.categorias);
  iconos();
}

/** Para el empleado (y desde la pantalla de marcaje): el centro de ayuda en una ventana. */
async function abrirAyudaModal() {
  abrirModal({ titulo: 'Ayuda y manuales', ancho: 'sm:max-w-3xl', cuerpo: '<div id="ay-modal"><p class="text-center text-sm text-slate-400 py-10 pulso">Cargando…</p></div>',
    pie: '<button data-acc="cancelar-modal" class="btn-primario">Cerrar</button>' });
  try { S.ayuda = await api('ayuda', {}, { silencioso: true }); } catch (e) { S.ayuda = S.ayuda || { manuales: [], categorias: null }; }
  if ($('#ay-modal')) { $('#ay-modal').innerHTML = ayudaHTML(S.ayuda.manuales, S.ayuda.categorias); iconos(); }
}

function verManual(d) {
  if (d.url) { window.open(d.url, '_blank', 'noopener'); return; }
  abrirArchivo('descargarManual', d.id);
}

function formManual() {
  abrirModal({
    titulo: 'Subir documento de ayuda',
    ancho: 'sm:max-w-lg',
    cuerpo: `<form id="f-manual-ayuda" class="space-y-4" onsubmit="return false">
      <div><label class="etiqueta">Título *</label><input name="titulo" class="campo" required maxlength="120" placeholder="Ej.: Manual de normas internas"></div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="etiqueta">Categoría</label><select name="categoria" class="campo">${opciones(S.ayuda?.categorias || ['Guías de usuario', 'Procedimientos', 'Normas y políticas', 'Formatos', 'Otros'], 'Procedimientos')}</select></div>
        <div><label class="etiqueta">¿Quién lo ve?</label><select name="audiencia" class="campo">${opciones([{ v: 'TODOS', t: 'Todo el personal' }, { v: 'GESTION', t: 'Solo RRHH y Dirección' }], 'TODOS')}</select></div>
      </div>
      <div><label class="etiqueta">Descripción corta</label><input name="descripcion" class="campo" maxlength="300" placeholder="¿De qué trata? ¿Cuándo usarlo?"></div>
      <div><label class="etiqueta">Archivo * (PDF recomendado)</label><input name="archivo" type="file" required accept=".pdf,.doc,.docx,.xls,.xlsx,image/*" class="campo file:mr-3 file:rounded-lg file:border-0 file:bg-marca-50 file:px-3 file:py-1 file:text-marca-700 file:font-semibold"></div>
    </form>`,
    pie: `<button data-acc="cancelar-modal" class="btn-sec">Cancelar</button><button data-acc="guardar-manual-ayuda" class="btn-primario"><i data-lucide="upload" class="w-4 h-4"></i>Subir</button>`
  });
}

async function guardarManualAyuda() {
  const f = $('#f-manual-ayuda');
  if (!f.reportValidity()) return;
  try {
    cargando(true, 'Preparando archivo…');
    let archivo;
    try { archivo = await archivoParaEnviar(f.archivo.files[0]); } finally { cargando(false); }
    await api('subirManual', { titulo: f.titulo.value.trim(), categoria: f.categoria.value, audiencia: f.audiencia.value, descripcion: f.descripcion.value.trim(), archivo }, { texto: 'Subiendo documento…' });
    toast('Documento publicado en Ayuda.', 'ok');
    cerrarModal(); cargarAyuda();
  } catch (e) { toast(e.message, 'error', 7000); }
}

async function borrarManual(id) {
  if (!await confirmar('El documento se quitará de Ayuda y el archivo irá a la papelera de Drive.', { titulo: '¿Eliminar documento?' })) return;
  try { await api('eliminarManual', { id }, { texto: 'Eliminando…' }); toast('Documento eliminado.', 'ok'); cargarAyuda(); }
  catch (e) { toast(e.message, 'error'); }
}

/* ======================= 17c. APP INSTALABLE Y COMPARTIR ======================= */
let eventoInstalar = null;
const esStandalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
const esIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function mostrarBotonesInstalar() {
  const ver = !esStandalone() && (!!eventoInstalar || esIOS());
  $$('.instalar-app').forEach(b => b.classList.toggle('hidden', !ver));
}
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); eventoInstalar = e; mostrarBotonesInstalar(); });
window.addEventListener('appinstalled', () => { eventoInstalar = null; mostrarBotonesInstalar(); toast('¡App instalada! Búscala en tu pantalla de inicio.', 'ok', 6000); });

async function instalarApp() {
  if (eventoInstalar) {
    eventoInstalar.prompt();
    try { await eventoInstalar.userChoice; } catch (e) { /* nada */ }
    eventoInstalar = null;
    return mostrarBotonesInstalar();
  }
  abrirModal({
    titulo: 'Instalar la app',
    ancho: 'sm:max-w-md',
    cuerpo: `<div class="space-y-3 text-sm text-slate-700">
      <p><b>iPhone (Safari):</b> toca el botón <b>Compartir</b> <i data-lucide="share" class="w-4 h-4 inline"></i> y luego <b>"Agregar a inicio"</b>.</p>
      <p><b>Android (Chrome):</b> menú <b>⋮</b> → <b>"Instalar aplicación"</b> o <b>"Agregar a pantalla principal"</b>.</p>
      <p class="text-xs text-slate-500">La app queda con el logo de Sumanpek y abre a pantalla completa.</p></div>`,
    pie: `<button data-acc="cerrar-modal" class="btn-primario">Entendido</button>`
  });
}

function compartirApp() {
  abrirModal({
    titulo: 'Compartir la app con el personal',
    ancho: 'sm:max-w-md',
    cuerpo: `<div class="text-center">
      <img src="qr-app.png" alt="Código QR de ${esc(APP_URL)}" class="mx-auto h-56 w-56 rounded-xl border border-slate-200 p-2 bg-white">
      <p class="mt-3 font-mono text-sm text-navy-900 break-all">${esc(APP_URL)}</p>
      <p class="mt-2 text-xs text-slate-500">Escanéalo con la cámara del teléfono, inicia sesión con tu Gmail y toca <b>Instalar</b>.</p>
      <div class="mt-4 flex flex-wrap justify-center gap-2">
        <button data-acc="copiar-enlace" class="btn-sec btn-sm"><i data-lucide="copy" class="w-4 h-4"></i>Copiar enlace</button>
        <a href="cartel-qr.pdf" target="_blank" class="btn-primario btn-sm"><i data-lucide="printer" class="w-4 h-4"></i>Cartel para imprimir</a>
      </div></div>`
  });
}

async function copiarEnlace() {
  try { await navigator.clipboard.writeText(APP_URL); toast('Enlace copiado.', 'ok'); }
  catch (e) { toast(APP_URL, 'info', 8000); }
}

/* ======================= 18. IMPRESIÓN ======================= */
function imprimir() { setTimeout(() => window.print(), 50); }
function imprimirModal() {
  document.body.classList.add('print-modal');
  const quitar = () => { document.body.classList.remove('print-modal'); window.removeEventListener('afterprint', quitar); };
  window.addEventListener('afterprint', quitar);
  setTimeout(() => { window.print(); setTimeout(quitar, 1500); }, 50);
}

/* ======================= 19. EVENTOS ======================= */
const ACC = {
  'nav': d => navegar(d.sec),
  'salir': async () => { await desactivarNotificaciones({ silencioso: true }).catch(() => {}); cerrarSesion(); },
  'ir-panel': () => mostrarAdmin(),
  'marcar': d => marcar(d.tipo),
  'capturar-domingo': () => capturarDomingo(),
  'ver-domingo': d => verDomingo(d.id),
  'prueba-domingo': d => abrirArchivo('descargarPruebaDomingo', d.id, { prueba: d.prueba }),
  'resolver-domingo': d => resolverDomingo(d.id, d.ok === '1'),
  'domingo-excepcional': d => formDomingoExcepcional(d.id),
  'guardar-domingo-excepcional': () => guardarDomingoExcepcional(),
  'verificar-ubicacion': () => verificarUbicacion(false),
  'cerrar-modal': () => cerrarModal(),
  'cancelar-modal': () => cancelarModal(),
  'ordenar': d => ordenarTabla(d.tabla, d.col),
  'exportar': d => exportarTabla(d.tabla, d.nombre),
  'imprimir': () => imprimir(),
  'imprimir-modal': () => imprimirModal(),
  'nuevo-empleado': () => formEmpleado(),
  'editar-empleado': d => formEmpleado(d.id),
  'guardar-empleado': () => guardarEmpleado(),
  'ver-expediente': d => verExpediente(d.id, d.tab || 'datos'),
  'exp-tab': d => pintarExpTab(d.tab),
  'subir-doc': d => subirDocumento(d.id),
  'ver-doc': d => verDocumento(d.id),
  'borrar-doc': d => borrarDocumento(d.id),
  'nuevo-permiso': d => formPermiso({ emp: d.emp || null }),
  'editar-permiso': d => formPermiso({ id: d.id }),
  'guardar-permiso': () => guardarPermiso(),
  'estado-permiso': d => cambiarEstadoPermiso(d.id, d.estado),
  'borrar-permiso': d => borrarPermiso(d.id),
  'marcar-recuperado': d => marcarRecuperado(d.id),
  'planilla-permisos': () => formPlanillaPermisos(),
  'imprimir-planilla': () => imprimirPlanilla(),
  'nueva-eval': d => formEvaluacion(d.emp || null),
  'calc-puntualidad': () => calcularPuntualidad(),
  'calc-responsabilidad': () => calcularResponsabilidad(),
  'guardar-eval': () => guardarEvaluacion(),
  'borrar-eval': d => borrarEvaluacion(d.id),
  'marcaje-manual': d => formMarcajeManual(d.id || null),
  'guardar-manual': () => guardarManual(),
  'borrar-asis': d => borrarAsistencia(d.id),
  'solicitar-marcaje': () => formSolicitud(),
  'enviar-solicitud': () => enviarSolicitud(),
  'aprobar-solicitud': d => resolverSolicitud(d.id, 'Aprobada'),
  'rechazar-solicitud': d => resolverSolicitud(d.id, 'Rechazada'),
  'ver-soporte': d => verSoporte(d.id),
  'celebrar': () => celebrar(),
  'mes-abrir': d => abrirSelectorMes(d.id),
  'mes-anio': d => pintarPopMes(d.id, Number(d.anio)),
  'mes-elegir': d => elegirMes(d.id, d.valor),
  'enviar-acceso': () => enviarAcceso(),
  'revisar-acceso': () => mostrarAcceso(),
  'revisar-solicitud-acceso': d => revisarAcceso(d.id),
  'rechazar-acceso': d => rechazarAcceso(d.id),
  'vincular-acceso': d => vincularAcceso(d.id, d.emp),
  'cambiar-foto': d => cambiarFoto(d.id || null),
  'instalar-app': () => instalarApp(),
  'compartir-app': () => compartirApp(),
  'copiar-enlace': () => copiarEnlace(),
  'recargar': () => actualizarApp('Recargando…'),
  // v3.1
  'tema': () => alternarTema(),
  'tema-fijo': d => alternarTema(d.tema === 'oscuro'),
  'rec-girar': () => S.recorte?.girar(),
  'rec-centrar': () => S.recorte?.centrar(),
  'rec-zoom': d => S.recorte?.zoomA(S.recorte.zoom + Number(d.paso)),
  'rec-guardar': () => guardarRecorte(),
  'solicitar-permiso': () => formSolicitarPermiso(),
  'enviar-permiso': () => enviarSolicitudPermiso(),
  'anular-permiso': d => anularMiPermiso(d.id),
  'reconocer': d => reconocerEmpleado(d.id),
  'guardar-reconocimiento': d => guardarReconocimiento(d.id, d.periodo),
  'ver-mas-desempeno': () => alternarCandidatosDesempeno(),
  'cerrar-desempeno': () => cerrarDesempeno(),
  'quitar-reconocimiento': d => quitarReconocimiento(d.puesto),
  'reporte': d => formReporte(d.id || null),
  'importar': () => formImportar(),
  'imp-plantilla': () => descargarPlantilla(),
  'imp-revisar': () => revisarImport(),
  'imp-confirmar': () => confirmarImport(),
  'depto-agregar': () => deptoAgregar(),
  'depto-renombrar': d => deptoRenombrar(d.nombre),
  'depto-activo': d => deptoActivo(d.nombre, d.activo === '1'),
  'depto-eliminar': d => deptoEliminar(d.nombre),
  'aj-guardar': () => guardarAjustesForm(),
  'aj-mi-ubicacion': () => ajMiUbicacion(),
  'aj-cierre': () => ajCierre(),
  'aj-respaldo': () => ajRespaldo(),
  'aj-recalcular': () => ajRecalcular(),
  // v3.2
  'reconocer-depto': d => reconocerDepto(d.depto),
  'ver-eval': d => verEvaluacion(d.id),
  'nueva-tarea': d => formTarea(null, { fecha: d.f || '' }),
  'ver-tarea': d => { if (S.plan) formTarea(d.id, { grupo: !!d.grupo }); },
  'ver-grupo': d => { if (S.plan) verGrupo(d.grupo || d.id); },
  'editar-grupo': d => formTarea(d.id, { grupo: true }),
  'aprobar-tarea': d => decidirPropuesta(d.id, true),
  'no-aprobar-tarea': d => decidirPropuesta(d.id, false),
  'proponer-tarea': () => formProponerTarea(),
  'enviar-propuesta': () => enviarPropuesta(),
  'retirar-mi-tarea': d => retirarMiTarea(d.id),
  'notificaciones': () => abrirNotificaciones(),
  'activar-notif': () => activarNotificaciones(),
  'desactivar-notif': () => desactivarNotificaciones(),
  'probar-notif': () => probarNotificacion(),
  'oir-sonido': () => sonarNotificacion(true),
  'notif-luego': () => { try { localStorage.setItem('aa_notif_luego', String(Date.now())); } catch (e) { /* nada */ } $('#mc-notif').classList.add('hidden'); },
  'nav-grupo': d => alternarGrupoMenu(d.grupo),
  'ver-alertas': () => $('#dash-alertas')?.closest('.tarjeta')?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
  'ir-notif': d => { cerrarModal(); if (d.ruta) { if (location.hash === d.ruta) entrarSegunRuta(); else location.hash = d.ruta; } },
  'guardar-tarea': () => guardarTareaForm(),
  'borrar-tarea': d => borrarTarea(d.id),
  'tarea-mover': d => moverTareaPaso(d.id, d.dir),
  'mi-tarea': d => cambiarMiTarea(d.id, d.estado),
  'nuevo-evento': d => formEvento(null, { fecha: d.f || '' }),
  'ver-evento': d => formEvento(d.id),
  'guardar-evento': () => guardarEventoForm(),
  'borrar-evento': d => borrarEvento(d.id),
  'ag-mes': d => { const [y, m] = S.agMes.split('-').map(Number); const n = new Date(y, m - 1 + Number(d.paso), 1); S.agMes = fechaStr(n).slice(0, 7); pintarAgenda(); },
  'ag-hoy': () => { S.agMes = hoyStr().slice(0, 7); S.agDia = hoyStr(); pintarAgenda(); },
  'ag-dia': d => { S.agDia = d.f; pintarAgenda(); },
  'ag-filtro': d => { S.agFiltros.has(d.k) ? S.agFiltros.delete(d.k) : S.agFiltros.add(d.k); pintarAgenda(); },
  'nuevo-cv': () => formCurriculum(),
  'editar-cv': d => formCurriculum(d.id),
  'adjuntar-rif-cv': d => adjuntarRifCV(d.id),
  'guardar-cv': () => guardarCurriculumForm(),
  'borrar-cv': d => borrarCurriculum(d.id),
  'ver-cv': d => abrirArchivo('descargarCurriculum', d.id),
  'contratar-cv': d => contratarCV(d.id),
  'cv-estrella': d => d.id === 'form' ? estrellaFormulario(d.n) : calificarCV(d.id, d.n),
  'rg-aplicar': () => cargarRegistro(),
  'rg-mas': () => cargarRegistro(true),
  'ayuda-modal': () => abrirAyudaModal(),
  'ver-manual': d => verManual(d),
  'subir-manual': () => formManual(),
  'guardar-manual-ayuda': () => guardarManualAyuda(),
  'borrar-manual': d => borrarManual(d.id)
};

function prepararUI() {
  $('#anio').textContent = new Date().getFullYear();
  $('#version').textContent = VERSION;
  $$('.ver-app').forEach(e => { e.textContent = VERSION; });
  $('#foto-input').addEventListener('change', ev => abrirRecorte(ev.target.files[0]));
  // Nombres, apellidos y cargos: mayúscula inicial al salir del campo ("diseñador" → "Diseñador")
  document.addEventListener('focusout', ev => {
    const i = ev.target;
    if (!i.matches || !i.matches('input[name="Cargo"], input[name="Nombres"], input[name="Apellidos"]') || i.disabled) return;
    const v = i.name === 'Cargo' ? capitalizarCargo(i.value) : capitalizarNombre(i.value);
    if (v !== i.value) i.value = v;
  });
  // Teléfonos: se ordenan al salir del campo (0412-1234567) y se marcan si son inválidos
  document.addEventListener('focusout', ev => {
    const i = ev.target;
    if (!i.matches || !i.matches('[data-tel]')) return;
    const v = formatearTelefono(i.value);
    if (v === null) { i.setCustomValidity('Número inválido: debe tener 11 dígitos, por ejemplo 0412-1234567.'); i.reportValidity(); return; }
    i.value = v; i.setCustomValidity('');
    const form = i.closest('#f-empleado');
    if (v && form && i.name === 'Telefono') {
      const otro = S.empleados.find(e => e.ID !== form.ID.value && formatearTelefono(e.Telefono) === v);
      if (otro) toast(`Este teléfono ya está registrado en ${otro.ID} (${nombreCompleto(otro)}).`, 'aviso', 7000);
    }
  });
  document.addEventListener('input', ev => { if (ev.target.matches && ev.target.matches('[data-tel]')) ev.target.setCustomValidity(''); });
  mostrarBotonesInstalar();
  $('#ev-periodo-cont').innerHTML = selectorMesHTML('ev-periodo', '', { vacio: 'Todos los períodos' });
  construirNavegacion();
  prepararFiltro('dash', 'semana', forzar => cargarDashboard(forzar));
  prepararFiltro('asis', 'hoy', forzar => cargarAsistencia(forzar));
  let t1, t2, t3;
  $('#emp-buscar').addEventListener('input', () => { clearTimeout(t1); t1 = setTimeout(pintarEmpleados, 200); });
  ['#emp-depto', '#emp-estado'].forEach(s => $(s).addEventListener('change', pintarEmpleados));
  $('#per-buscar').addEventListener('input', () => { clearTimeout(t2); t2 = setTimeout(pintarPermisos, 200); });
  ['#per-depto', '#per-tipo', '#per-estado'].forEach(s => $(s).addEventListener('change', pintarPermisos));
  $('#ev-buscar').addEventListener('input', () => { clearTimeout(t3); t3 = setTimeout(pintarEvaluaciones, 200); });
  ['#ev-depto', '#ev-periodo'].forEach(s => $(s).addEventListener('change', pintarEvaluaciones));
  $('#sol-todas').addEventListener('change', pintarSolicitudes);
  $('#hx-semana').addEventListener('change', ev => { if (ev.target.value) cargarPeriodoExtra(ev.target.value); });
  window.addEventListener('pagehide', () => terminarCamaraDomingo());
  let t4, t5;
  $('#ta-buscar').addEventListener('input', () => { clearTimeout(t4); t4 = setTimeout(pintarTareas, 200); });
  ['#ta-resp', '#ta-prio', '#ta-vencidas', '#ta-depto', '#ta-origen', '#ta-agrupar'].forEach(x => $(x).addEventListener('change', pintarTareas));
  $('#modal-cuerpo').addEventListener('input', ev => { if (ev.target.closest('[name=q_t]')) contarPreguntasEncuesta(); });
  $('#modal-cuerpo').addEventListener('change', ev => {
    cambioEstadoGrupo(ev);
    const snd = ev.target.closest('[data-cambio="sonido"]');
    if (snd) { try { localStorage.setItem('aa_sonido', snd.checked ? 'si' : 'no'); } catch (e) { /* nada */ } if (snd.checked) sonarNotificacion(true); }
  });
  escucharServiceWorker();
  // Cumpleaños: volver a la app después de 15 minutos cuenta como "abrirla" de nuevo
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { S.ocultaDesde = Date.now(); return; }
    if (S.ocultaDesde && Date.now() - S.ocultaDesde > 15 * 60000) S.cumpleCelebrado = false;
    if (S.sesion && Date.now() - (S.sesionT || 0) < 5 * 60000) celebrarAlAbrir();
  });
  $('#cv-buscar').addEventListener('input', () => { clearTimeout(t5); t5 = setTimeout(pintarCurriculums, 200); });
  ['#cv-estado', '#cv-estrellas', '#cv-depto'].forEach(x => $(x).addEventListener('change', pintarCurriculums));
  $('#rg-buscar').addEventListener('keydown', ev => { if (ev.key === 'Enter') cargarRegistro(); });
  ['#rg-usuario', '#rg-categoria', '#rg-desde', '#rg-hasta'].forEach(x => $(x).addEventListener('change', () => cargarRegistro()));
  prepararTablero();
  window.addEventListener('hashchange', () => { if (S.sesion) entrarSegunRuta(); });
  document.addEventListener('visibilitychange', alVolverALaApp);
  $('#dash-mes-sel').innerHTML = selectorMesHTML('dash-mes-periodo', rangoPreset('mes_ant')[0].slice(0, 7));
  $('#dash-mes-periodo').addEventListener('change', () => pintarEmpleadoMesDash());
  aplicarTema(temaOscuro());

  document.addEventListener('click', ev => {
    if (!ev.target.closest('.selector-mes')) cerrarSelectoresMes();
    const b = ev.target.closest('[data-acc]');
    if (!b || b.disabled) return;
    const fn = ACC[b.dataset.acc];
    if (!fn) return;
    ev.preventDefault();
    fn(b.dataset, b);
  });
  document.addEventListener('keydown', ev => {
    if (ev.key === 'Escape' && !$('#modal').classList.contains('hidden') && !document.querySelector('.confirmacion')) cancelarModal();
  });
  if (window.Chart) Chart.defaults.font.family = 'Inter, system-ui, sans-serif';
  iconos();
}

/* ======================= 20. ARRANQUE ======================= */
document.addEventListener('DOMContentLoaded', () => {
  prepararUI();
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js?v=' + VERSION).catch(() => { /* sin service worker */ });
  }
  if (!configValida()) {
    mostrarLogin('⚙️ Configuración pendiente: escribe API_URL y GOOGLE_CLIENT_ID al inicio del archivo app.js.');
    return;
  }
  iniciarGoogle();
  const guardado = leerToken();
  if (guardado && tokenVigente(guardado)) { S.token = guardado; cargarSesion(); }
  else { olvidarToken(); mostrarLogin(); }
});

/* =========================================================================
 *  21. VERSIÓN 4
 *  Horario especial · Pausas de la jornada · Pedidos entre departamentos ·
 *  Encuestas de clima · Constancias · Indicadores históricos · Portal de empleo
 * ========================================================================= */
const TABS_EMP = ['asistencia', 'trabajo', 'tramites'];
const CON_INSIGNIA = ['asistencia', 'empleados', 'permisos', 'tareas', 'pedidos', 'constancias', 'horas-extra', 'curriculums', 'materiales'];
const DIAS_CORTOS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const URL_PORTAL = APP_URL + 'postulaciones.html';

/* ---------- Horario especial ---------- */
/** Lee el horario especial guardado en el expediente (o null si usa el general). */
function horarioEspecial(e) {
  try { const h = JSON.parse(e && e.HorarioEspecial || 'null'); return h && typeof h === 'object' ? h : null; } catch (err) { return null; }
}

/** Días que le toca asistir a una persona: los suyos si tiene horario especial, si no los de la empresa. */
function diasLabDe(e) {
  const h = horarioEspecial(e);
  return h && Array.isArray(h.d) && h.d.length ? h.d.map(Number) : (S.sesion.diasLaborables || [1, 2, 3, 4, 5, 6]);
}

/** "Entrada 07:30 · salida libre · Lun, Mar…" ('' si usa el horario general). */
function textoHorario(e) {
  const h = horarioEspecial(e);
  if (!h) return '';
  return `${h.e ? 'Entrada ' + h.e : 'Sin hora de entrada fija'} · ${h.s ? 'salida ' + h.s : 'salida libre'} · ${(h.d || []).map(d => DIAS_CORTOS[d - 1]).join(', ')}${h.x ? ' · cuenta horas extra' : ''}`;
}

/** Bloque del formulario de empleado: horario general o especial, y permiso para crear pedidos. */
function camposHorarioHTML(e) {
  const h = horarioEspecial(e) || { e: '', s: '', d: S.sesion.diasLaborables || [1, 2, 3, 4, 5], x: false };
  const especial = !!horarioEspecial(e);
  const chips = DIAS_CORTOS.map((d, i) => `<label class="cursor-pointer"><input type="checkbox" name="he_dia" value="${i + 1}" class="peer sr-only" ${(h.d || []).map(Number).includes(i + 1) ? 'checked' : ''}>
    <span class="block rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 peer-checked:bg-navy-900 peer-checked:text-white peer-checked:border-navy-900">${d}</span></label>`).join('');
  return `<fieldset><legend class="text-sm font-bold text-marca-700 mb-3">Horario y permisos especiales</legend>
    <div class="grid sm:grid-cols-3 gap-4">
      <div><label class="etiqueta">Horario</label><select name="he_tipo" class="campo">
        <option value="general" ${especial ? '' : 'selected'}>General de la empresa</option><option value="especial" ${especial ? 'selected' : ''}>Especial (pasantes, mantenimiento…)</option></select></div>
      <div data-si="he"><label class="etiqueta">Hora de entrada</label><input name="he_e" type="time" class="campo" value="${esc(h.e || '')}"><p class="text-[11px] text-slate-400 mt-1">Vacío = no se cuenta retraso.</p></div>
      <div data-si="he"><label class="etiqueta">Hora de salida</label><input name="he_s" type="time" class="campo" value="${esc(h.s || '')}"><p class="text-[11px] text-slate-400 mt-1">Vacío = salida libre (sin extras).</p></div>
      <div data-si="he" class="sm:col-span-2"><label class="etiqueta">Días que asiste</label><div class="flex flex-wrap gap-2">${chips}</div></div>
      <label data-si="he" class="flex items-center gap-2 text-sm text-slate-600 self-end pb-2"><input type="checkbox" name="he_x" class="h-4 w-4 accent-[#C10866]" ${h.x ? 'checked' : ''}> Cuenta horas extra después de su salida</label>
      <label class="sm:col-span-3 flex items-start gap-3 rounded-xl border border-slate-200 p-3 cursor-pointer"><input type="checkbox" name="he_pedidos" class="mt-0.5 h-5 w-5 accent-[#C10866]" ${e.PuedeCrearPedidos === 'SI' ? 'checked' : ''}>
        <span><span class="block text-sm font-semibold text-slate-800">Puede crear pedidos de clientes</span><span class="block text-xs text-slate-500">Además de los departamentos autorizados en Ajustes (por defecto, Ventas).</span></span></label>
    </div>
    <p data-si="he" class="text-xs text-slate-500 mt-2">Con horario especial no se descuenta nada por la jornada general: el retraso se mide con su propia hora de entrada y solo se cuentan ausencias en sus días.</p>
  </fieldset>`;
}

/** Muestra u oculta los campos del horario especial según la opción elegida. */
function prepararCamposHorario(form) {
  const cambiar = () => $$('[data-si="he"]', form).forEach(x => x.classList.toggle('hidden', form.he_tipo.value !== 'especial'));
  form.he_tipo.addEventListener('change', cambiar);
  cambiar();
}

/** Convierte los campos del horario en los datos que espera el servidor. Devuelve false si falta algo. */
function leerCamposHorario(form, datos) {
  ['he_tipo', 'he_e', 'he_s', 'he_dia', 'he_x', 'he_pedidos'].forEach(k => delete datos[k]);
  datos.PuedeCrearPedidos = form.he_pedidos.checked ? 'SI' : '';
  if (form.he_tipo.value !== 'especial') { datos.HorarioEspecial = ''; return true; }
  const dias = $$('[name=he_dia]:checked', form).map(i => Number(i.value));
  if (!dias.length) { toast('Elige al menos un día de asistencia para el horario especial.', 'aviso'); return false; }
  const e = form.he_e.value, s = form.he_s.value;
  if (e && s && s <= e) { toast('En el horario especial, la salida debe ser posterior a la entrada.', 'aviso'); return false; }
  datos.HorarioEspecial = JSON.stringify({ e, s, d: dias, x: form.he_x.checked && !!s });
  return true;
}

/* ---------- Pestañas del autoservicio (Asistencia · Trabajo · Trámites) ---------- */
/** Prepara solo los bloques disponibles para esta identidad antes de mostrar el panel. */
function prepararBloquesEmp() {
  const identidad = [S.sesion.email, S.sesion.rol, S.sesion.empleadoId, S.sesion.departamento].join('|');
  if (S.identidadBloquesEmp !== identidad) {
    S.identidadBloquesEmp = identidad;
    S.cargasEmp = {};
    Object.assign(S, { ped: null, mat: null, miAgenda: null, misPermisos: null, misEnc: [], misCons: [], misHx: [], pedFiltro: null });
    ['mc-historial', 'mc-solicitudes', 'mc-pedidos', 'mc-material', 'mc-agenda-lista', 'mc-agenda-cuenta',
      'mc-encuestas', 'mc-constancias', 'mc-horas-extra', 'mc-saldo', 'mc-permisos-lista'].forEach(id => { $('#' + id).textContent = ''; });
    $('#mc-solicitudes-tarjeta').classList.add('hidden');
    $$('[data-bloque-emp]').forEach(bloque => {
      bloque.open = true;
      bloque.querySelector('[data-estado-emp]').textContent = 'Cargando…';
      bloque.querySelector('[data-estado-emp]').classList.remove('hidden');
      bloque.querySelector('[data-cuerpo-emp]').classList.add('hidden');
    });
  }
  $$('[data-bloque-emp]').forEach(bloque => {
    const visible = S.sesion.empleadoId || (bloque.dataset.bloqueEmp === 'pedidos' && esGestion());
    bloque.classList.toggle('hidden', !visible);
  });
}

/** Vincula cada consulta a la sesión y descarta respuestas anteriores para el mismo bloque. */
function iniciarCargaEmp(accion) {
  S.cargasEmp ||= {};
  const sesion = S.sesion, turno = {};
  S.cargasEmp[accion] = turno;
  const bloque = $(`[data-bloque-emp="${accion}"]`);
  bloque.setAttribute('aria-busy', 'true');
  return () => S.sesion === sesion && S.cargasEmp[accion] === turno;
}

/** Actualiza el estado interno del bloque y conserva los datos anteriores durante una recarga. */
function finalizarCargaEmp(accion, error) {
  const bloque = $(`[data-bloque-emp="${accion}"]`);
  const estado = bloque.querySelector('[data-estado-emp]');
  bloque.setAttribute('aria-busy', 'false');
  if (error) {
    estado.innerHTML = `No se pudo cargar. <button type="button" data-acc="recargar-bloque-emp" data-bloque="${accion}" class="btn-fantasma btn-sm min-h-[44px]">Reintentar</button>`;
    estado.classList.remove('hidden');
  } else {
    estado.classList.add('hidden');
    bloque.querySelector('[data-cuerpo-emp]').classList.remove('hidden');
  }
}

/** Actualiza el bloque elegido desde su botón de reintento. */
function recargarBloqueEmp(accion) {
  const cargar = { pedidos: cargarPedidos, alertasMaterial: cargarMaterial, miAgenda: cargarMiAgenda, misPermisos: cargarMisPermisos }[accion];
  return cargar ? cargar() : cargarTramites(accion);
}

/** Cambia de pestaña en la app del colaborador y carga lo que esa pestaña necesita. */
function cambiarTabEmp(tab, { primera = false } = {}) {
  S.tabEmp = TABS_EMP.includes(tab) ? tab : 'asistencia';
  $$('[data-tab-emp]').forEach(x => x.classList.toggle('hidden', x.dataset.tabEmp !== S.tabEmp));
  $$('.tab-emp').forEach(b => b.classList.toggle('activo', b.dataset.tab === S.tabEmp));
  fijarHash('#/' + S.tabEmp);
  pintarInsigniasEmp();
  if (!primera) window.scrollTo(0, 0);
  refrescarTabEmp();
}

/** Vuelve a cargar los datos de la pestaña visible. */
function refrescarTabEmp() {
  if (S.tabEmp === 'asistencia') { cargarHistorial(); cargarMisSolicitudes(); }
  if (S.tabEmp === 'trabajo') {
    if (S.sesion.empleadoId || esGestion()) cargarPedidos();
    if (S.sesion.empleadoId) { cargarMaterial(); cargarMiAgenda(); }
  }
  if (S.tabEmp === 'tramites' && S.sesion.empleadoId) { cargarTramites(); cargarMisPermisos(); }
}

function pintarInsigniasEmp() {
  const s = S.sesion || {};
  const marca = (k, n) => $$(`[data-insignia-emp="${k}"]`).forEach(b => { b.textContent = n; b.classList.toggle('hidden', !n); });
  marca('trabajo', (s.misPedidosActivos || 0) + (s.recibeMaterial ? s.materialPendiente || 0 : 0));
  marca('tramites', s.misEncuestasPendientes || 0);
}

/* ---------- Pausas de la jornada ---------- */
const leerPausas = t => { try { const p = JSON.parse(t || '[]'); return Array.isArray(p) ? p : []; } catch (e) { return []; } };

/** En la tarjeta de marcaje: pausas de hoy registradas por RRHH (solo lectura; el personal no puede registrarlas). */
function pintarPausasEmp() {
  const el = $('#mc-pausas');
  if (!el) return;
  const r = S.sesion?.marcajeHoy;
  const pausas = r && r.Entrada ? leerPausas(r.Pausas) : [];
  if (!pausas.length) { el.classList.add('hidden'); el.innerHTML = ''; return; }
  el.classList.remove('hidden');
  el.innerHTML = `<p class="text-xs font-semibold text-slate-500 mb-2">Pausas de hoy registradas por RRHH (no cuentan como trabajadas)</p>
    <div class="space-y-1.5">${pausas.map(p => `<div class="flex items-center gap-2 rounded-lg bg-sky-50 text-sky-700 px-3 py-2 text-xs">
      <i data-lucide="circle-pause" class="w-4 h-4 shrink-0"></i><span class="flex-1"><b>${esc(p[0])} – ${esc(p[1])}</b> · ${esc(String(p[2]).split(':')[0])}</span></div>`).join('')}</div>`;
  iconos();
}

/** Campos comunes del formulario de pausa. */
function camposPausaHTML({ fecha, min, max }) {
  return `<div class="grid grid-cols-3 gap-3">
      <div><label class="etiqueta">Fecha</label><input name="fecha" type="date" class="campo" value="${esc(fecha)}" min="${esc(min)}" max="${esc(max)}" required></div>
      <div><label class="etiqueta">Desde</label><input name="desde" type="time" class="campo" required></div>
      <div><label class="etiqueta">Hasta</label><input name="hasta" type="time" class="campo" required></div>
    </div>
    <div class="grid sm:grid-cols-2 gap-3 mt-3">
      <div><label class="etiqueta">Motivo</label><select name="motivo" class="campo" required>${opciones(S.sesion.motivosPausa || [], 'Falla del servicio eléctrico')}</select></div>
      <div><label class="etiqueta">Nota (opcional)</label><input name="nota" class="campo" maxlength="200" placeholder="Ej.: se fue la luz en todo el sector"></div>
    </div>`;
}



/** RRHH registra la pausa a varias personas a la vez (por ejemplo, todo el personal que se fue por la falla eléctrica). */
async function formPausaRRHH() {
  const hoy = hoyStr();
  abrirModal({
    titulo: 'Registrar pausa del personal',
    ancho: 'sm:max-w-2xl',
    cuerpo: `<form id="f-pausa" data-rrhh="1" onsubmit="return false">
      <p class="text-sm text-slate-600 mb-4">Para fallas eléctricas u otras salidas: el tiempo de la pausa se descuenta de las horas trabajadas de cada persona seleccionada. Cada una recibe un aviso en su teléfono.</p>
      ${camposPausaHTML({ fecha: hoy, min: sumarDias(hoy, -400), max: hoy })}
      <div class="mt-4 flex flex-wrap items-center justify-between gap-2">
        <label class="etiqueta mb-0">Personas que marcaron entrada ese día</label>
        <div class="flex gap-2"><select id="pz-depto" class="campo w-auto py-1.5 text-sm">${opciones(S.sesion.departamentos || [], '', 'Todos los departamentos')}</select>
          <button type="button" data-acc="pz-todos" class="btn-sec btn-sm">Seleccionar todos</button></div>
      </div>
      <div id="pz-lista" class="mt-2 rounded-xl border border-slate-200 max-h-72 overflow-y-auto scroll-fino divide-y divide-slate-100"><p class="p-4 text-sm text-slate-400 pulso">Cargando…</p></div>
    </form>`,
    pie: `<button data-acc="cancelar-modal" class="btn-sec">Cancelar</button><button data-acc="guardar-pausa" class="btn-primario"><i data-lucide="check" class="w-4 h-4"></i>Registrar pausa</button>`
  });
  const f = $('#f-pausa');
  f.fecha.addEventListener('change', () => cargarPresentesPausa(f.fecha.value));
  $('#pz-depto').addEventListener('change', () => $$('[data-pz-depto]').forEach(x => x.classList.toggle('hidden', !!$('#pz-depto').value && x.dataset.pzDepto !== $('#pz-depto').value)));
  cargarPresentesPausa(hoy);
}

/** Lista de quienes marcaron entrada en la fecha elegida (para la pausa colectiva). */
async function cargarPresentesPausa(fecha) {
  const cont = $('#pz-lista');
  if (!cont || !fecha) return;
  cont.innerHTML = '<p class="p-4 text-sm text-slate-400 pulso">Cargando…</p>';
  try {
    const d = await api('datosPeriodo', { desde: fecha, hasta: fecha }, { silencioso: true });
    const emps = new Map(d.empleados.map(e => [e.ID, e]));
    const regs = d.asistencia.filter(a => a.Entrada).map(a => Object.assign({ _e: emps.get(a.EmpleadoID) || {} }, a))
      .sort((a, b) => nombreCompleto(a._e).localeCompare(nombreCompleto(b._e), 'es'));
    if (!$('#pz-lista')) return;
    cont.innerHTML = regs.length ? regs.map(a => `<label data-pz-depto="${esc(a._e.Departamento || '')}" class="flex items-center gap-3 px-4 py-2.5 cursor-pointer hover:bg-slate-50">
        <input type="checkbox" name="pz_emp" value="${esc(a.EmpleadoID)}" class="h-4 w-4 accent-[#C10866]">
        ${avatarHTML(a._e.FotoMini, nombreCompleto(a._e), 'h-8 w-8 text-[10px]')}
        <span class="flex-1 min-w-0"><span class="block text-sm font-semibold text-slate-800 truncate">${esc(nombreCompleto(a._e))}</span>
          <span class="block text-xs text-slate-500">${esc(a._e.Departamento || '')} · entrada ${fmtHora(a.Entrada)}${a.Salida ? ' · salida ' + fmtHora(a.Salida) : ''}${num(a.MinPausa) ? ' · ya tiene ' + fmtMin(a.MinPausa) + ' de pausa' : ''}</span></span></label>`).join('')
      : '<p class="p-4 text-sm text-slate-400">Nadie marcó entrada ese día.</p>';
    if ($('#pz-depto').value) $('#pz-depto').dispatchEvent(new Event('change'));
  } catch (e) { cont.innerHTML = `<p class="p-4 text-sm text-rose-600">${esc(e.message)}</p>`; }
}

/** Envía la pausa (propia o colectiva) y muestra a quién no se le pudo registrar. */
async function guardarPausa() {
  const f = $('#f-pausa');
  if (!f.reportValidity()) return;
  const d = datosFormulario(f);
  if (d.hasta <= d.desde) return toast('La pausa debe terminar después de empezar.', 'aviso');
  const payload = { fecha: d.fecha, desde: d.desde, hasta: d.hasta, motivo: d.motivo, nota: d.nota };
  if (f.dataset.rrhh) {
    payload.empleadoIds = $$('[name=pz_emp]:checked', f).filter(i => !i.closest('.hidden')).map(i => i.value);
    if (!payload.empleadoIds.length) return toast('Selecciona al menos una persona.', 'aviso');
  }
  try {
    const r = await api('registrarPausa', payload, { texto: 'Registrando pausa…' });
    if (r.registros.length) toast(`Pausa registrada a ${r.registros.length} persona${r.registros.length === 1 ? '' : 's'}.`, 'ok');
    r.omitidos.forEach(o => toast('No se registró: ' + o, 'aviso', 9000));
    const mia = r.registros.find(x => x.EmpleadoID === S.sesion.empleadoId && x.Fecha === hoyStr());   // RRHH también marca asistencia
    if (mia) { S.sesion.marcajeHoy = mia; pintarEstadoMarcaje(); }
    if (r.registros.length) { cerrarModal(); invalidarCache(); if (S.seccion === 'asistencia' && !$('#v-admin').classList.contains('hidden')) cargarAsistencia(true); }
    if (!$('#v-marcaje').classList.contains('hidden')) cargarHistorial();
  } catch (e) { toast(e.message, 'error', 7000); }
}

/** RRHH: ver las pausas de un registro y quitar alguna. */
function verPausas(id) {
  const datos = Object.values(S.periodos || {}).map(p => p && p.asistencia || []).flat();
  const a = datos.find(x => x.ID === id) || (S.tablas['t-asistencia']?.filas || []).find(x => x.ID === id);
  if (!a) return toast('Registro no encontrado. Actualiza la página.', 'aviso');
  const pausas = leerPausas(a.Pausas);
  abrirModal({
    titulo: `Pausas · ${nombreCompleto(empPorId(a.EmpleadoID))}`,
    ancho: 'sm:max-w-lg',
    cuerpo: `<p class="text-sm text-slate-500 mb-3 cap1">${esc(fmtFechaCorta(a.Fecha))} · entrada ${fmtHora(a.Entrada)}${a.Salida ? ' · salida ' + fmtHora(a.Salida) : ''} · total de pausa: <b>${fmtMin(a.MinPausa)}</b></p>
      <div class="space-y-2">${pausas.map((p, i) => `<div class="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3">
        <i data-lucide="circle-pause" class="w-5 h-5 text-sky-600 shrink-0"></i>
        <div class="flex-1 min-w-0"><p class="font-semibold text-slate-800">${esc(p[0])} – ${esc(p[1])}</p><p class="text-xs text-slate-500">${esc(p[2])}${p[3] ? ' · registrada por ' + esc(p[3]) : ''}</p></div>
        <button data-acc="quitar-pausa" data-id="${esc(a.ID)}" data-i="${i}" data-pausa="${esc(JSON.stringify(p))}" class="solo-rrhh btn-fantasma btn-sm text-rose-600"><i data-lucide="trash-2" class="w-4 h-4"></i>Quitar</button></div>`).join('')}</div>`,
    pie: '<button data-acc="cerrar-modal" class="btn-primario">Cerrar</button>'
  });
}

async function quitarPausa(id, i, pausa) {
  if (!await confirmar('Ese tiempo volverá a contar como trabajado.', { titulo: '¿Quitar esta pausa?', boton: 'Quitar' })) return;
  try {
    const r = await api('eliminarPausa', { registroId: id, indice: Number(i), pausa }, { texto: 'Quitando pausa…' });
    toast('Pausa quitada.', 'ok');
    if (S.sesion.marcajeHoy && S.sesion.marcajeHoy.ID === r.ID) { S.sesion.marcajeHoy = r; pintarEstadoMarcaje(); }
    cerrarModal(); invalidarCache();
    if (S.seccion === 'asistencia' && !$('#v-admin').classList.contains('hidden')) cargarAsistencia(true);
  } catch (e) { toast(e.message, 'error'); }
}

/* ---------- Pedidos de clientes ---------- */
const ESTILO_PEDIDO = { 'Por autorizar': 'bg-violet-100 text-violet-700', 'En producción': 'bg-sky-100 text-sky-700', 'Listo para entregar': 'bg-emerald-100 text-emerald-700',
  'Cliente avisado': 'bg-oro-100 text-oro-700', 'Entregado': 'bg-slate-200 text-slate-700', 'Cancelado': 'bg-rose-100 text-rose-700', 'No autorizado': 'bg-rose-100 text-rose-700' };
const ESTILO_PRIORIDAD = { Urgente: 'bg-rose-100 text-rose-700', Alta: 'bg-amber-100 text-amber-700', Media: 'bg-sky-100 text-sky-700', Baja: 'bg-slate-200 text-slate-600' };
const PEDIDO_ACTIVO = ['Por autorizar', 'En producción', 'Listo para entregar', 'Cliente avisado'];
const ORDEN_PRIORIDAD = { Urgente: 0, Alta: 1, Media: 2, Baja: 3 };

/** Trae los pedidos que puede ver la persona y vuelve a pintar las vistas abiertas. */
async function cargarPedidos({ silencioso = true } = {}) {
  const vigente = iniciarCargaEmp('pedidos');
  try {
    const d = await api('pedidos', {}, { silencioso });
    if (!vigente()) return;
    S.ped = d;
    if (S.sesion && S.sesion.empleadoId) {
      S.sesion.misPedidosActivos = S.ped.pedidos.filter(x => pedidoEsMiTurno(x) || (x.Estado === 'Listo para entregar' && x.CreadoPor === S.sesion.email)).length;
      pintarInsigniasEmp();
    }
    if (!$('#v-marcaje').classList.contains('hidden')) { pintarPedidosEmp(); finalizarCargaEmp('pedidos'); }
    if (S.seccion === 'pedidos' && !$('#v-admin').classList.contains('hidden')) pintarPedidosAdmin();
  } catch (e) {
    if (!vigente()) return;
    if (!$('#v-marcaje').classList.contains('hidden')) finalizarCargaEmp('pedidos', e);
    else toast(e.message, 'error');
  }
}

const etapaActual = x => x.Etapas[x.EtapaActual] || null;
/** ¿La etapa le corresponde a esta persona? (es la responsable o es de su departamento) */
const esMiEtapa = et => !!et && !!S.sesion.empleadoId && normalizar(et.dep) === normalizar(S.sesion.departamento);
const esEtapaDiseno = et => !!et && normalizar(et.dep) === 'diseno';
const esMiAsignacionPedido = et => !!S.sesion.empleadoId && et?.responsableId === S.sesion.empleadoId;
const pedidoEsMiTurno = x => x.Estado === 'En producción' && esMiEtapa(etapaActual(x)) && etapaActual(x).estado !== 'Por revisar' &&
  (!etapaActual(x).responsableId || esMiAsignacionPedido(etapaActual(x)));
const porRevisar = x => x.Estado === 'En producción' && etapaActual(x)?.estado === 'Por revisar';

/** Barra de etapas: Ventas → Diseño → Impresión → … → Cliente. */
function etapasHTML(x) {
  const color = (et, i) => {
    if (x.Estado === 'Cancelado' || x.Estado === 'No autorizado') return 'bg-slate-200 text-slate-500';
    if (et.estado === 'Listo') return 'bg-emerald-500 text-white';
    if (i === x.EtapaActual && x.Estado === 'En producción') return et.estado === 'Por revisar' ? 'bg-violet-600 text-white' : et.estado === 'En proceso' ? 'bg-marca-700 text-white' : 'bg-oro-400 text-navy-950';
    return 'bg-slate-200 text-slate-500';
  };
  const cerrado = ['Entregado'].includes(x.Estado), listo = ['Listo para entregar', 'Cliente avisado', 'Entregado'].includes(x.Estado);
  const paso = (txt, cls, sub = '') => `<div class="flex flex-col items-center gap-1 min-w-[58px]"><span class="etapa-punto px-2 ${cls}">${txt}</span><span class="text-[10px] leading-tight text-center text-slate-500 max-w-[70px] truncate">${sub}</span></div>`;
  const linea = '<span class="flex-1 h-0.5 min-w-[10px] bg-slate-200 mt-3"></span>';
  return `<div class="flex items-start overflow-x-auto scroll-fino pb-1">${paso('V', 'bg-navy-900 text-white', 'Ventas')}${x.Etapas.map((et, i) => linea + paso(i + 1, color(et, i),
    esc(et.dep))).join('')}${linea}${paso(cerrado ? '✓' : '👤', listo ? (cerrado ? 'bg-emerald-500 text-white' : 'bg-oro-400 text-navy-950') : 'bg-slate-200 text-slate-500', 'Cliente')}</div>`;
}

/** Botones de acción que corresponden a la persona según la etapa y su rol. */
function accionesPedidoHTML(x) {
  const s = S.sesion, rr = s.rol === 'RRHH', creador = x.CreadoPor === s.email, et = etapaActual(x), b = [];
  const btn = (acc, txt, icono, cls = 'btn-sec', extra = '') => `<button data-acc="${acc}" data-id="${esc(x.ID)}" ${extra} class="${cls} btn-sm"><i data-lucide="${icono}" class="w-4 h-4"></i>${txt}</button>`;
  if (x.Estado === 'Por autorizar' && rr) { b.push(btn('autorizar-pedido', 'Autorizar', 'check', 'btn-primario')); b.push(btn('no-autorizar-pedido', 'No autorizar', 'x')); }
  const diseno = esEtapaDiseno(et), mio = esMiAsignacionPedido(et);
  if (x.Estado === 'En producción' && diseno && et.responsableId && (mio || rr) &&
      (S.ped.disenadores || []).some(e => e.id !== et.responsableId)) {
    b.push(btn('reasignar-pedido', 'Reasignar', 'users'));
  }
  if (porRevisar(x)) {
    if (rr) { b.push(btn('revisar-pedido', 'Aprobar trabajo', 'check-check', 'btn-primario', 'data-ok="1"')); b.push(btn('revisar-pedido', 'Rechazar', 'x', 'btn-sec', 'data-ok="0"')); }
    return b.join('') + (rr ? '' : `<span class="text-xs font-semibold text-violet-700 py-1.5">🔎 Esperando la revisión de RRHH</span>`);
  }
  if (x.Estado === 'En producción' && et && (rr || esMiEtapa(et))) {
    if (diseno ? !et.responsableId && esMiEtapa(et) : et.estado === 'Pendiente') {
      b.push(btn('mover-pedido', diseno ? 'Tomar pedido' : 'Tomar', 'hand', 'btn-sec', 'data-accion="tomar"'));
    }
    if (!diseno || (mio && esMiEtapa(et))) {
      if (et.estado === 'En proceso') b.push(btn('etiquetar-pedido', 'Cambiar etiqueta', 'tag'));
      const siguiente = x.Etapas[x.EtapaActual + 1]?.dep || 'Ventas';
      b.push(btn('mover-pedido', (diseno && normalizar(siguiente) === 'impresion' ? 'Pasar a ' : 'Listo: pasar a ') + esc(siguiente),
        'circle-check', 'btn-primario', 'data-accion="listo"'));
      if (x.EtapaActual > 0) b.push(btn('mover-pedido', 'Devolver', 'undo-2', 'btn-sec', 'data-accion="devolver"'));
    }
  }
  if (x.Estado === 'Listo para entregar' && (creador || rr || s.puedeCrearPedidos)) b.push(btn('mover-pedido', 'Ya avisé al cliente', 'phone', 'btn-primario', 'data-accion="avisado"'));
  if (['Listo para entregar', 'Cliente avisado'].includes(x.Estado) && (creador || rr || s.puedeCrearPedidos)) b.push(btn('mover-pedido', 'Entregado', 'package-check', x.Estado === 'Cliente avisado' ? 'btn-primario' : 'btn-sec', 'data-accion="entregado"'));
  if (PEDIDO_ACTIVO.includes(x.Estado) && (creador || rr)) { b.push(btn('editar-pedido', 'Editar', 'pencil')); b.push(btn('mover-pedido', 'Cancelar', 'ban', 'btn-fantasma text-rose-600', 'data-accion="cancelar"')); }
  // v4.3: encuesta de satisfacción del cliente (pedido entregado)
  if (puedeEnviarEncuesta(x)) { b.push(btn('encuesta-cliente-enviar', 'Enviar encuesta', 'message-circle', 'btn-primario')); b.push(btn('encuesta-cliente-copiar', 'Copiar link', 'link')); }
  return b.join('');
}

/** Tarjeta de un pedido (se usa en el teléfono y en el panel). */
function tarjetaPedido(x) {
  const et = etapaActual(x);
  const vence = x.FechaLimite && PEDIDO_ACTIVO.includes(x.Estado) ? (x.FechaLimite < hoyStr() ? 'vencido' : x.FechaLimite <= sumarDias(hoyStr(), 2) ? 'pronto' : '') : '';
  const turno = pedidoEsMiTurno(x);
  return `<div class="tarjeta p-4 ${turno ? 'ring-2 ring-oro-400' : ''}">
    <button data-acc="ver-pedido" data-id="${esc(x.ID)}" class="w-full text-left">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0"><p class="text-xs font-bold text-marca-700">${esc(x.Numero)}${turno ? ' · <span class="text-oro-700">¡Te toca!</span>' : ''}</p>
          <p class="font-bold text-slate-900 truncate">${esc(x.Cliente)}</p></div>
        <div class="flex flex-col items-end gap-1 shrink-0"><span class="insignia ${ESTILO_PEDIDO[x.Estado] || ''}">${esc(x.Estado)}</span><span class="insignia ${ESTILO_PRIORIDAD[x.Prioridad] || ''}">${esc(x.Prioridad)}</span></div>
      </div>
      <ul class="mt-2 text-sm text-slate-700 space-y-0.5">${x.Items.slice(0, 4).map(i => `<li><b class="tabular-nums">${esc(fmtNum(i.c))}</b> × ${esc(i.d)}</li>`).join('')}${x.Items.length > 4 ? `<li class="text-xs text-slate-400">y ${x.Items.length - 4} más…</li>` : ''}</ul>
      <p class="mt-1 text-xs ${vence === 'vencido' ? 'text-rose-600 font-semibold' : vence === 'pronto' ? 'text-amber-600 font-semibold' : 'text-slate-500'}">
        ${x.FechaLimite ? `Entrega: ${esc(fmtFechaCorta(x.FechaLimite))}${vence === 'vencido' ? ' (vencido)' : ''}` : 'Sin fecha de entrega'}${et && x.Estado === 'En producción' ? ` · En ${esc(et.dep)}${et.estado === 'En proceso' ? ' (en proceso)' : et.estado === 'Por revisar' ? ' (revisión de RRHH)' : ''}` : ''}</p>
      ${et && (et.responsableNombre || et.etiqueta) ? `<p class="mt-2 text-xs text-slate-600 break-words">${[et.responsableNombre, et.etiqueta].filter(Boolean).map(esc).join(' · ')}</p>` : ''}
      <div class="mt-3">${etapasHTML(x)}</div>
    </button>
    ${x.Estado === 'No autorizado' && x.Motivo ? `<p class="mt-2 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700"><b>Motivo:</b> ${esc(x.Motivo)}</p>` : ''}
    ${et && et.nota && x.Estado === 'En producción' ? `<p class="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">${esc(et.nota)}</p>` : ''}
    ${lineaEncuestaCliente(x)}
    <div class="mt-3 flex flex-wrap gap-2 empty:hidden">${S.sesion.rol === 'DIRECCION' ? '' : accionesPedidoHTML(x)}</div>
  </div>`;
}

/** Pestaña "Trabajo" del teléfono: pedidos con filtros rápidos. */
function pintarPedidosEmp() {
  const el = $('#mc-pedidos');
  if (!el || !S.ped) return;
  const lista = S.ped.pedidos;
  const diseno = normalizar(S.sesion.departamento) === 'diseno';
  const asignados = diseno ? lista.filter(x => PEDIDO_ACTIVO.includes(x.Estado) && x.Etapas.some(esMiAsignacionPedido)) : [];
  const grupos = {
    turno: lista.filter(x => pedidoEsMiTurno(x) || (porRevisar(x) && esMiEtapa(etapaActual(x)))),
    mios: lista.filter(x => x.CreadoPor === S.sesion.email && PEDIDO_ACTIVO.includes(x.Estado)),
    activos: lista.filter(x => PEDIDO_ACTIVO.includes(x.Estado)),
    cerrados: lista.filter(x => !PEDIDO_ACTIVO.includes(x.Estado))
  };
  if (diseno) grupos.diseno = grupos.activos.filter(x => x.Etapas.some(esEtapaDiseno));
  if (!S.pedFiltro || !grupos[S.pedFiltro]) S.pedFiltro = diseno ? 'diseno' : grupos.turno.length ? 'turno' : (S.ped.puedeCrear ? 'mios' : 'activos');
  const etiquetas = { ...(diseno ? { diseno: 'Diseño' } : {}), turno: 'Mi turno', mios: 'Creados por mí', activos: 'Todos activos', cerrados: 'Cerrados' };
  const ordenar = (a, b) => (ORDEN_PRIORIDAD[a.Prioridad] - ORDEN_PRIORIDAD[b.Prioridad]) || String(a.FechaLimite || '9').localeCompare(String(b.FechaLimite || '9'));
  const visibles = grupos[S.pedFiltro].filter(x => !asignados.includes(x)).sort(ordenar);
  el.innerHTML = `<div class="tarjeta">
      <div class="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
        <div class="min-w-0"><h3 class="titulo-tarjeta">Resumen de pedidos</h3><p class="text-xs text-slate-400">${lista.filter(pedidoEsMiTurno).length ? `${lista.filter(pedidoEsMiTurno).length} esperando por tu departamento` : 'Nada pendiente en tu etapa'}</p></div>
        ${S.ped.puedeCrear ? '<button data-acc="nuevo-pedido" class="btn-primario btn-sm shrink-0"><i data-lucide="plus" class="w-4 h-4"></i>Nuevo</button>' : ''}
      </div>
      <div class="px-4 py-3 flex gap-2 overflow-x-auto scroll-fino">${Object.keys(etiquetas).filter(k => k !== 'mios' || S.ped.puedeCrear).map(k => `<button data-acc="ped-filtro" data-f="${k}"
        class="shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold border ${S.pedFiltro === k ? 'bg-navy-900 text-white border-navy-900' : 'border-slate-300 text-slate-600'}">${etiquetas[k]} (${grupos[k].length})</button>`).join('')}</div>
    </div>
    ${diseno ? `<section class="space-y-3 mt-3" aria-label="Mis pedidos"><h4 class="text-sm font-bold px-1">Mis pedidos (${asignados.length})</h4>${asignados.length ? asignados.sort(ordenar).map(tarjetaPedido).join('') : '<p class="text-xs text-slate-500 px-1">Todavía no tienes pedidos asignados.</p>'}</section>` : ''}
    <div class="space-y-3 mt-3">${diseno && S.pedFiltro === 'diseno' && visibles.length ? '<h4 class="text-sm font-bold px-1">Otros pedidos de Diseño</h4>' : ''}${visibles.length ? visibles.map(tarjetaPedido).join('') : `<div class="tarjeta p-6 text-center text-sm text-slate-400">${S.pedFiltro === 'turno' ? '¡Al día! No hay pedidos esperando por tu departamento.' : 'No hay pedidos en esta lista.'}</div>`}</div>`;
  iconos();
}

/** Lista los tramos medidos y sus totales por etapa, tipo y responsable. */
function tiemposPedidoHTML(x) {
  const tiempos = x.Tiempos || [];
  if (!tiempos.length) return '';
  const totales = new Map();
  tiempos.forEach(t => {
    const clave = JSON.stringify([t.etapa, t.tipo, t.responsableId]);
    if (!totales.has(clave)) totales.set(clave, { ...t, minutos: 0 });
    totales.get(clave).minutos += t.minutos;
  });
  const titulo = t => `${t.etapa + 1}. ${t.departamento} · ${t.tipo}${t.responsable ? ' · ' + t.responsable : ''}`;
  return `<div><p class="etiqueta">Tiempos laborables</p>
    <ul class="space-y-1 text-sm">${[...totales.values()].map(t => `<li>${esc(titulo(t))} · <b>${fmtNum(Math.round(t.minutos * 100) / 100)} min</b></li>`).join('')}</ul>
    <details class="mt-2 text-xs text-slate-600">
      <summary class="cursor-pointer font-semibold">Ver tramos medidos</summary>
      <ul class="space-y-2 mt-2">${tiempos.map(t => `<li>${esc(titulo(t))} · <b>${fmtNum(t.minutos)} min</b><br>${esc(String(t.desde).slice(0, 16))} a ${esc(String(t.hasta).slice(0, 16))}</li>`).join('')}</ul>
    </details></div>`;
}

/** Muestra notas visibles y permite completar las propias. */
function notasPedidoHTML(x) {
  const lectura = S.sesion.rol === 'DIRECCION';
  return `<section class="space-y-2"><div class="flex flex-wrap items-center justify-between gap-2">
    <h4 class="etiqueta mb-0">Notas y recordatorios</h4>
    ${lectura ? '' : `<button data-acc="nota-pedido" data-id="${esc(x.ID)}" class="btn-sec btn-sm">Agregar nota</button>`}</div>
    ${(x.Notas || []).slice().reverse().map(n => `<div class="rounded-lg border border-slate-200 p-3">
      <p class="text-sm whitespace-pre-line break-words">${esc(n.texto)}</p>
      <p class="text-xs text-slate-500 mt-1">${esc(n.autor)} · ${esc(String(n.creada).slice(0, 16))}
        ${n.aviso ? ' · Aviso privado ' + esc(String(n.aviso).slice(0, 16)) : ''}
        ${n.completada ? ' · Completada ' + esc(String(n.completada).slice(0, 16)) : ''}</p>
      ${!lectura && n.propia && !n.completada ? `<button data-acc="completar-nota-pedido" data-id="${esc(x.ID)}" data-nota="${esc(n.id)}" class="btn-sec btn-sm mt-2">Completar</button>` : ''}
    </div>`).join('') || '<p class="text-xs text-slate-500">Todavía no hay notas.</p>'}</section>`;
}

/** Detalle completo del pedido con su historial. */
function verPedido(id) {
  const x = S.ped?.pedidos.find(p => p.ID === id);
  if (!x) return;
  const rr = S.sesion.rol !== 'EMPLEADO';
  abrirModal({
    titulo: `${x.Numero} · ${x.Cliente}`,
    ancho: 'sm:max-w-2xl',
    cuerpo: `<div class="space-y-4">
      <div class="flex flex-wrap gap-2"><span class="insignia ${ESTILO_PEDIDO[x.Estado] || ''}">${esc(x.Estado)}</span><span class="insignia ${ESTILO_PRIORIDAD[x.Prioridad] || ''}">Prioridad ${esc(x.Prioridad.toLowerCase())}</span>
        ${x.FechaLimite ? `<span class="insignia bg-slate-100 text-slate-700">Entrega: ${esc(fmtFecha(x.FechaLimite))}</span>` : ''}</div>
      ${etapasHTML(x)}
      <div class="grid sm:grid-cols-2 gap-4">
        ${campoLectura('Cliente', esc(x.Cliente) + (x.ClienteTelefono ? ` · <a class="text-marca-700 font-semibold" href="tel:${esc(x.ClienteTelefono.replace(/-/g, ''))}">${esc(x.ClienteTelefono)}</a>` : ''))}
        ${campoLectura('Registrado por', esc(x.CreadorNombre || x.CreadoPor) + ' · ' + esc(String(x.Creado).slice(0, 16)))}
      </div>
      <div><p class="etiqueta">Productos y cantidades</p><div class="rounded-xl border border-slate-200 divide-y divide-slate-100">${x.Items.map(i => `<div class="flex justify-between gap-3 px-4 py-2 text-sm"><span>${esc(i.d)}</span><b class="tabular-nums">${esc(fmtNum(i.c))}</b></div>`).join('')}</div></div>
      ${x.Descripcion ? `<div><p class="etiqueta">Descripción</p><p class="text-sm whitespace-pre-line">${esc(x.Descripcion)}</p></div>` : ''}
      <div><p class="etiqueta">Etapas y responsables</p><div class="space-y-1.5">${x.Etapas.map((e, i) => `<div class="flex items-center gap-2 text-sm"><span class="etapa-punto ${e.estado === 'Listo' ? 'bg-emerald-500 text-white' : i === x.EtapaActual && x.Estado === 'En producción' ? 'bg-oro-400 text-navy-950' : 'bg-slate-200 text-slate-500'}">${i + 1}</span>
        <div class="min-w-0 break-words"><b>${esc(e.dep)}</b><span class="text-slate-500"> · ${esc(e.estado || 'Pendiente')}${e.fin ? ' el ' + esc(String(e.fin).slice(0, 16)) : ''}</span>
        ${e.responsableNombre ? `<p class="text-xs">${esc(e.responsableNombre)}</p>` : ''}${e.etiqueta ? `<p class="text-xs font-semibold">${esc(e.etiqueta)}</p>` : ''}</div></div>`).join('')}</div></div>
      ${(x.Errores || []).length ? `<div><p class="etiqueta">Rechazos de RRHH (cuentan como errores del departamento)</p><div class="space-y-1">${x.Errores.map(e => `<p class="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700"><b>${esc(e.dep)}</b> · ${esc(String(e.fecha).slice(0, 16))} · ${esc(e.motivo)}${e.perdida ? ` · <b>Pérdida de material:</b> ${esc(e.detalle)}` : ''}</p>`).join('')}</div></div>` : ''}
      ${detalleEncuestaCliente(x)}
      ${tiemposPedidoHTML(x)}
      ${notasPedidoHTML(x)}
      <div><p class="etiqueta">Historial</p><div class="space-y-1 text-xs text-slate-600">${x.Historial.slice().reverse().map(h => `<p><span class="text-slate-400">${esc(String(h[0]).slice(0, 16))}</span> · ${esc(h[1])}${rr ? ` <span class="text-slate-400">(${esc(h[2])})</span>` : ''}</p>`).join('')}</div></div>
    </div>`,
    pie: `<div class="flex flex-wrap gap-2 mr-auto">${S.sesion.rol === 'DIRECCION' ? '' : accionesPedidoHTML(x)}</div><button data-acc="cerrar-modal" class="btn-sec">Cerrar</button>`
  });
}

/** Fila de producto del formulario de pedido. */
const filaItemHTML = (i = { d: '', c: '' }) => `<div data-item class="flex gap-2">
  <input name="it_d" class="campo flex-1" maxlength="160" placeholder="Producto (ej.: pendón 2 × 1 m)" value="${esc(i.d)}">
  <input name="it_c" type="number" min="0" step="any" inputmode="decimal" class="campo w-24" placeholder="Cant." value="${esc(i.c)}">
  <button type="button" data-acc="ped-item-menos" class="btn-fantasma btn-sm text-rose-600" title="Quitar"><i data-lucide="x" class="w-4 h-4"></i></button></div>`;

/** Fila de etapa: solo el departamento (todo el departamento ve y atiende el pedido). */
function filaEtapaHTML(et = { dep: '' }, bloqueada = false) {
  const deps = S.ped?.departamentos || [];
  const dep = deps.find(d => normalizar(d) === normalizar(et.dep)) || et.dep || '';
  const existe = !dep || deps.includes(dep);
  return `<div data-etapa class="rounded-xl border ${existe ? 'border-slate-200' : 'border-rose-200 bg-rose-50'} p-2 flex flex-wrap items-center gap-2" ${bloqueada ? 'data-bloqueada="1"' : ''}>
    <span data-num class="etapa-punto bg-navy-900 text-white">·</span>
    <select name="et_dep" class="campo flex-1 min-w-[160px]" ${bloqueada ? 'disabled' : ''}>${opciones(existe ? deps : deps.concat([dep]), dep, 'Departamento…')}</select>
    ${bloqueada ? '<span class="text-xs text-emerald-700 font-semibold px-2">Lista ✓</span>' : `<button type="button" data-acc="ped-etapa-subir" class="btn-fantasma btn-sm" title="Subir"><i data-lucide="arrow-up" class="w-4 h-4"></i></button>
    <button type="button" data-acc="ped-etapa-menos" class="btn-fantasma btn-sm text-rose-600" title="Quitar"><i data-lucide="x" class="w-4 h-4"></i></button>`}
    ${existe ? '' : `<p class="w-full text-xs text-rose-700">El departamento "${esc(dep)}" no existe. Créalo en Ajustes → Departamentos o elige otro.</p>`}</div>`;
}

/** Numera las etapas (1, 2, 3…) después de agregar, quitar o mover. */
function renumerarEtapas() { $$('#ped-etapas [data-num]').forEach((n, i) => { n.textContent = i + 1; }); }

/** Formulario para crear o editar un pedido (Ventas desde el teléfono o RRHH desde el panel). */
async function formPedido(id = null) {
  if (!S.ped) await cargarPedidos({ silencioso: false });
  if (!S.ped) return;
  const x = id ? S.ped.pedidos.find(p => p.ID === id) : { Prioridad: 'Media', Items: [{ d: '', c: '' }], Etapas: [], Flujo: '' };
  if (!x) return;
  const pre = S.ped.flujos;
  abrirModal({
    titulo: id ? `Editar ${x.Numero}` : 'Nuevo pedido',
    ancho: 'sm:max-w-2xl',
    cuerpo: `<form id="f-pedido" class="space-y-4" onsubmit="return false" data-id="${esc(x.ID || '')}">
      ${!id && S.ped.requiereAprobacion && S.sesion.rol !== 'RRHH' ? '<div class="rounded-xl bg-violet-50 text-violet-700 px-4 py-3 text-sm">Recursos Humanos debe autorizar el pedido antes de que pase a producción. Recibirás una notificación.</div>' : ''}
      <div class="grid sm:grid-cols-2 gap-4">
        <div><label class="etiqueta">Cliente *</label><input name="Cliente" class="campo" maxlength="100" required value="${esc(x.Cliente || '')}" placeholder="Nombre o empresa"></div>
        <div><label class="etiqueta">Teléfono del cliente</label><input name="ClienteTelefono" class="campo" data-tel inputmode="tel" placeholder="0412-1234567" value="${esc(x.ClienteTelefono || '')}"></div>
        <div><label class="etiqueta">Prioridad</label><select name="Prioridad" class="campo">${opciones(S.ped.prioridades, x.Prioridad)}</select></div>
        <div><label class="etiqueta">Fecha de entrega</label><input name="FechaLimite" type="date" class="campo" value="${esc(x.FechaLimite || '')}" min="${id ? '' : hoyStr()}"></div>
      </div>
      <div><label class="etiqueta">Productos y cantidades *</label><div id="ped-items" class="space-y-2">${x.Items.map(filaItemHTML).join('')}</div>
        <button type="button" data-acc="ped-item-mas" class="btn-fantasma btn-sm mt-2"><i data-lucide="plus" class="w-4 h-4"></i>Agregar producto</button></div>
      <div><label class="etiqueta">Descripción</label><textarea name="Descripcion" rows="2" maxlength="2000" class="campo" placeholder="Medidas, colores, material, arte aprobado…">${esc(x.Descripcion || '')}</textarea></div>
      <div><label class="etiqueta">Flujo de trabajo *</label>
        <div class="grid sm:grid-cols-2 gap-2 mb-3">${pre.map(f => `<button type="button" data-acc="ped-flujo" data-f="${esc(f.id)}" class="text-left rounded-xl border px-3 py-2 text-sm ${x.Flujo === f.nombre ? 'border-marca-700 bg-marca-50' : 'border-slate-200 hover:border-slate-400'}">
          <b>${esc(f.id)}.</b> ${esc(f.nombre)}<span class="block text-[11px] text-slate-500">Ventas → ${esc(f.etapas.join(' → '))} → Cliente</span></button>`).join('')}</div>
        <input type="hidden" name="Flujo" value="${esc(x.Flujo || '')}">
        <div id="ped-etapas" class="space-y-2">${x.Etapas.map((e, i) => filaEtapaHTML(e, !!id && i < x.EtapaActual && x.Estado === 'En producción')).join('')}</div>
        <button type="button" data-acc="ped-etapa-mas" class="btn-fantasma btn-sm mt-2"><i data-lucide="plus" class="w-4 h-4"></i>Agregar etapa</button>
        <p class="text-xs text-slate-400 mt-1">Cada etapa es de todo el departamento: todos sus integrantes ven el pedido y reciben el aviso. Todos los departamentos involucrados pueden seguir el proceso hasta la entrega. Ventas siempre inicia y cierra el flujo.</p></div>
    </form>`,
    pie: `<button data-acc="cancelar-modal" class="btn-sec">Cancelar</button><button data-acc="guardar-pedido" class="btn-primario"><i data-lucide="check" class="w-4 h-4"></i>${id ? 'Guardar cambios' : (S.ped.requiereAprobacion && S.sesion.rol !== 'RRHH' ? 'Enviar a RRHH' : 'Crear pedido')}</button>`
  });
  renumerarEtapas();
}

/** Aplica un flujo prediseñado (A, B, C, D) a la lista de etapas. */
function aplicarFlujo(idFlujo) {
  const f = S.ped.flujos.find(x => x.id === idFlujo);
  const form = $('#f-pedido');
  if (!f || !form) return;
  form.Flujo.value = f.nombre;
  const bloqueadas = $$('#ped-etapas [data-bloqueada]');
  $('#ped-etapas').innerHTML = bloqueadas.map(b => b.outerHTML).join('') + f.etapas.slice(bloqueadas.length).map(d => filaEtapaHTML({ dep: d })).join('');
  $$('[data-acc="ped-flujo"]').forEach(b => { const on = b.dataset.f === idFlujo; b.classList.toggle('border-marca-700', on); b.classList.toggle('bg-marca-50', on); b.classList.toggle('border-slate-200', !on); });
  renumerarEtapas(); iconos();
}

async function guardarPedidoForm() {
  const f = $('#f-pedido');
  if (!f.reportValidity()) return;
  const items = $$('#ped-items [data-item]').map(r => ({ d: $('[name=it_d]', r).value.trim(), c: num($('[name=it_c]', r).value) })).filter(i => i.d || i.c);
  if (!items.length) return toast('Agrega al menos un producto con su cantidad.', 'aviso');
  const malo = items.find(i => !i.d || !(i.c > 0));
  if (malo) return toast(`Revisa el producto "${malo.d || '(sin nombre)'}": necesita nombre y una cantidad mayor que cero.`, 'aviso');
  const etapas = $$('#ped-etapas [data-etapa]').map(r => ({ dep: $('[name=et_dep]', r).value }));
  if (!etapas.length) return toast('Elige un flujo o agrega al menos una etapa.', 'aviso');
  if (etapas.some(e => !e.dep)) return toast('Elige el departamento de cada etapa.', 'aviso');
  const d = datosFormulario(f);
  const pedido = { ID: f.dataset.id || '', Cliente: d.Cliente, ClienteTelefono: d.ClienteTelefono, Prioridad: d.Prioridad, FechaLimite: d.FechaLimite,
    Descripcion: d.Descripcion, Items: items, Etapas: etapas, Flujo: d.Flujo || 'Personalizado' };
  try {
    const r = await api('guardarPedido', { pedido }, { texto: 'Guardando pedido…' });
    toast(pedido.ID ? 'Pedido actualizado.' : r.Estado === 'Por autorizar' ? `Pedido ${r.Numero} enviado a RRHH para su autorización.` : `Pedido ${r.Numero} creado: ya le llegó el aviso a ${r.Etapas[0].dep}.`, 'ok', 7000);
    cerrarModal();
    S.pedFiltro = 'mios';
    cargarPedidos();
  } catch (e) { toast(e.message, 'error', 7000); }
}

/** Abre el formulario para una etiqueta, una reasignación o una nota. */
function formActividadPedido(id, accion) {
  const x = S.ped?.pedidos.find(p => p.ID === id);
  if (!x) return;
  const et = etapaActual(x);
  let titulo, campos;
  if (accion === 'etiquetar') {
    titulo = 'Cambiar etiqueta';
    const etiquetas = [...new Set([...(S.ped.etiquetas || []), ...(x.Etiquetas || []), et.etiqueta].filter(Boolean))];
    campos = `<label class="block">Etiqueta<select name="etiqueta" class="campo">${opciones(etiquetas, et.etiqueta, 'Sin etiqueta')}</select></label>
      <label class="block">Otra etiqueta (opcional)<input name="otra" class="campo" maxlength="80"></label>
      <label class="block">Nota (opcional)<textarea name="motivo" class="campo" maxlength="300" rows="2"></textarea></label>`;
  } else if (accion === 'reasignar') {
    titulo = 'Reasignar pedido';
    const personas = (S.ped.disenadores || []).filter(e => e.id !== et.responsableId).map(e => ({ v: e.id, t: e.nombre }));
    campos = `<label class="block">Nuevo responsable<select name="persona" class="campo" required>${opciones(personas, '', 'Selecciona un diseñador')}</select></label>`;
  } else {
    titulo = 'Agregar nota';
    const permiteAviso = x.Estado === 'En producción' && esEtapaDiseno(et) && esMiAsignacionPedido(et) && esMiEtapa(et);
    campos = `<label class="block">Nota<textarea name="texto" class="campo" maxlength="500" rows="3" required></textarea></label>
      ${permiteAviso ? '<label class="block">Aviso privado (opcional, hora de Caracas)<input name="aviso" type="datetime-local" class="campo min-w-0"></label><p class="text-xs text-slate-500">Si programas un aviso, solo tú podrás ver esta nota.</p>' : ''}`;
  }
  abrirModal({ titulo, volver: () => verPedido(id), cuerpo: `<form id="f-actividad-pedido" class="space-y-3" data-id="${esc(id)}" data-accion="${esc(accion)}" data-etapa="${x.EtapaActual}" onsubmit="return false">${campos}</form>`,
    pie: '<button data-acc="cancelar-modal" class="btn-sec">Cancelar</button><button data-acc="guardar-actividad-pedido" class="btn-primario">Guardar</button>' });
}

/** Guarda el cambio y vuelve al detalle del pedido actualizado. */
async function guardarActividadPedido() {
  const f = $('#f-actividad-pedido');
  if (!f || !f.reportValidity()) return;
  const { id, accion, etapa } = f.dataset;
  const datos = new FormData(f);
  const parametros = { id, accion, etapa };
  if (accion === 'reasignar') parametros.responsableId = datos.get('persona');
  if (accion === 'etiquetar') { parametros.etiqueta = datos.get('otra').trim() || datos.get('etiqueta'); parametros.nota = datos.get('motivo'); }
  if (accion === 'nota') { parametros.texto = datos.get('texto'); parametros.aviso = datos.get('aviso'); }
  await actualizarActividadPedido(accion === 'nota' ? 'notaPedido' : 'moverPedido', parametros);
}

/** Actualiza notas o etapas sin perder el contexto del pedido abierto. */
async function actualizarActividadPedido(accion, datos) {
  try {
    await api(accion, datos, { texto: 'Guardando…' });
    await cargarPedidos();
    verPedido(datos.id);
    toast('Cambios guardados.', 'ok');
  } catch (e) { toast(e.message, 'error'); }
}

/** Avanza, devuelve, cierra o cancela un pedido. */
async function moverPedido(id, accion) {
  const x = S.ped?.pedidos.find(p => p.ID === id);
  let nota = '';
  if (accion === 'tomar' && esEtapaDiseno(x && etapaActual(x)) &&
    !await confirmar('Quedarás a cargo de la etapa de Diseño.', { titulo: '¿Tomar pedido?', boton: 'Tomar pedido', peligro: false })) return;
  if (accion === 'devolver') { nota = await dialogo({ titulo: '¿Qué hay que corregir?', mensaje: `El pedido regresa a ${x ? x.Etapas[x.EtapaActual - 1].dep : 'la etapa anterior'} y se le avisa.`, boton: 'Devolver', conTexto: true, placeholder: 'Ej.: falta el sangrado en el arte' }); if (!nota) return; }
  if (accion === 'cancelar') { nota = await dialogo({ titulo: '¿Cancelar el pedido?', mensaje: 'Se avisará a quienes están trabajando en él.', boton: 'Cancelar pedido', peligro: true, conTexto: true, placeholder: 'Motivo de la cancelación' }); if (!nota) return; }
  if (accion === 'entregado' && !await confirmar('El pedido se cerrará como entregado al cliente.', { titulo: '¿Pedido entregado?', boton: 'Sí, entregado', peligro: false })) return;
  try {
    const r = await api('moverPedido', { id, accion, nota, etapa: x?.EtapaActual }, { texto: 'Actualizando pedido…' });
    const textos = { tomar: esEtapaDiseno(x && etapaActual(x)) ? 'Pedido asignado a ti.' : 'Etapa en proceso.',
      listo: porRevisar(r) ? 'Trabajo enviado a revisión de RRHH.' : r.Estado === 'Listo para entregar' ? '¡Pedido listo! Ventas ya recibió el aviso.' : `Listo. Se avisó a ${etapaActual(r)?.dep}.`,
      devolver: 'Pedido devuelto con tu nota.', avisado: 'Marcado: cliente avisado.', entregado: '¡Pedido entregado!', cancelar: 'Pedido cancelado.' };
    toast(textos[accion], 'ok');
    cerrarModal();
    cargarPedidos();
  } catch (e) { toast(e.message, 'error', 7000); }
}

async function autorizarPedido(id, autorizar) {
  let motivo = '';
  if (!autorizar) { motivo = await dialogo({ titulo: 'No autorizar el pedido', mensaje: 'Ventas recibirá el motivo por notificación y correo.', boton: 'No autorizar', peligro: true, conTexto: true, placeholder: 'Ej.: falta confirmar el pago' }); if (!motivo) return; }
  try {
    await api('autorizarPedido', { id, autorizar, motivo }, { texto: autorizar ? 'Autorizando…' : 'Guardando…' });
    toast(autorizar ? 'Pedido autorizado: ya está en producción y se avisó al primer departamento.' : 'Pedido no autorizado. Ventas fue notificada.', 'ok', 7000);
    S.sesion.pedidosPorAutorizar = Math.max(0, (S.sesion.pedidosPorAutorizar || 1) - 1);
    aplicarPendientes();
    cerrarModal(); cargarPedidos();
  } catch (e) { toast(e.message, 'error', 7000); }
}

/** Panel de gestión: sección Pedidos. */
async function cargarPedidosAdmin() {
  if (!S.ped) $('#pd-tablero').innerHTML = '<p class="text-sm text-slate-400 pulso">Cargando pedidos…</p>';
  else pintarPedidosAdmin();
  await cargarPedidos();
}

/** Resume los tramos cerrados por departamento con los filtros del tablero. */
function pintarTiemposPedidosAdmin(pedidos, departamento) {
  const el = $('#pd-tiempos');
  if (!el) return;
  const tipos = ['Espera', 'Ejecución', 'Retrabajo de RRHH', 'Retrabajo del cliente', 'Retrabajo del departamento'];
  const grupos = new Map();
  pedidos.forEach(x => (x.Tiempos || []).forEach(t => {
    if (departamento && t.departamento !== departamento) return;
    if (!grupos.has(t.departamento)) grupos.set(t.departamento, new Map());
    const totales = grupos.get(t.departamento);
    totales.set(t.tipo, (totales.get(t.tipo) || 0) + t.minutos);
  }));
  if (!grupos.size) { el.innerHTML = ''; return; }
  let detalle = $('details', el);
  if (!detalle) {
    el.innerHTML = '<details class="tarjeta px-4 py-3"><summary class="cursor-pointer font-semibold">Tiempos laborables por departamento</summary><div class="grid gap-3 sm:grid-cols-2 mt-3"></div></details>';
    detalle = $('details', el);
  }
  $('div', detalle).innerHTML = [...grupos].sort(([a], [b]) => a.localeCompare(b, 'es')).map(([dep, totales]) => `
    <section class="rounded-xl border border-slate-200 px-3 py-2 min-w-0">
      <h4 class="font-semibold text-sm break-words">${esc(dep)}</h4>
      <dl class="space-y-1 mt-1">${tipos.filter(t => totales.has(t)).map(t => `
        <div class="flex justify-between gap-2 text-xs"><dt>${esc(t)}</dt><dd class="font-semibold shrink-0">${fmtMin(totales.get(t))}</dd></div>`).join('')}</dl>
    </section>`).join('');
}

/** Pinta el tablero, los tiempos medidos y la tabla de pedidos. */
function pintarPedidosAdmin() {
  if (!S.ped) return;
  const q = normalizar($('#pd-buscar').value.trim()), est = $('#pd-estado').value, dep = $('#pd-depto').value, pr = $('#pd-prio').value;
  const todos = S.ped.pedidos;
  const lista = todos.filter(x => (est !== 'activos' || PEDIDO_ACTIVO.includes(x.Estado)) && (!pr || x.Prioridad === pr) &&
    (!dep || x.Etapas.some(e => e.dep === dep)) &&
    (!q || normalizar([x.Numero, x.Cliente, x.Descripcion, x.CreadorNombre, x.Items.map(i => i.d).join(' ')].join(' ')).includes(q)))
    .sort((a, b) => (ORDEN_PRIORIDAD[a.Prioridad] - ORDEN_PRIORIDAD[b.Prioridad]) || String(a.FechaLimite || '9').localeCompare(String(b.FechaLimite || '9')));
  pintarTiemposPedidosAdmin(lista, dep);
  const activos = todos.filter(x => PEDIDO_ACTIVO.includes(x.Estado));
  const vencidos = activos.filter(x => x.FechaLimite && x.FechaLimite < hoyStr() && x.Estado !== 'Cliente avisado');
  // Los contadores del menú y de la franja "Pendientes" siguen a la lista recién cargada
  S.sesion.pedidosPorAutorizar = todos.filter(x => x.Estado === 'Por autorizar').length;
  S.sesion.pedidosPorRevisar = todos.filter(porRevisar).length;
  aplicarPendientes();
  $('#pd-resumen').innerHTML = [
    tarjetaKPI('hourglass', 'Por autorizar', todos.filter(x => x.Estado === 'Por autorizar').length, 'Esperan la aprobación de RRHH', 'violeta'),
    tarjetaKPI('search-check', 'Por revisar', todos.filter(porRevisar).length, 'Trabajos terminados que RRHH debe revisar', 'ambar'),
    tarjetaKPI('factory', 'En producción', todos.filter(x => x.Estado === 'En producción').length, 'Pasando por los departamentos', 'azul'),
    tarjetaKPI('package-check', 'Listos para entregar', todos.filter(x => ['Listo para entregar', 'Cliente avisado'].includes(x.Estado)).length, 'Ventas debe avisar o entregar', 'verde'),
    tarjetaKPI('alarm-clock', 'Vencidos', vencidos.length, 'Pasaron su fecha de entrega', 'rosa')
  ].join('');
  const columnas = [
    { t: 'Por autorizar / revisar', f: x => x.Estado === 'Por autorizar' || porRevisar(x) },
    { t: 'En producción', f: x => x.Estado === 'En producción' && !porRevisar(x) },
    { t: 'Listos / cliente avisado', f: x => ['Listo para entregar', 'Cliente avisado'].includes(x.Estado) },
    { t: 'Cerrados', f: x => !PEDIDO_ACTIVO.includes(x.Estado) }
  ];
  $('#pd-tablero').innerHTML = columnas.map(c => { const xs = lista.filter(c.f); return `<div class="rounded-2xl bg-slate-100 p-3">
      <p class="px-1 mb-3 text-sm font-bold text-slate-700">${c.t} <span class="text-slate-400">(${xs.length})</span></p>
      <div class="space-y-3">${xs.length ? xs.slice(0, 40).map(tarjetaPedido).join('') : '<p class="text-xs text-slate-400 px-1 pb-2">Sin pedidos.</p>'}</div></div>`; }).join('');
  renderTabla('pd-tabla', 't-pedidos', [
    { t: 'Número', v: x => `<button data-acc="ver-pedido" data-id="${esc(x.ID)}" class="font-bold text-marca-700">${esc(x.Numero)}</button>`, s: x => x.Numero, c: x => x.Numero },
    { t: 'Cliente', v: x => `<b>${esc(x.Cliente)}</b><div class="text-xs text-slate-500">${esc(x.ClienteTelefono || '')}</div>`, s: x => x.Cliente, c: x => x.Cliente },
    { t: 'Productos', v: x => esc(x.Items.map(i => fmtNum(i.c) + ' × ' + i.d).join(', ')), c: x => x.Items.map(i => i.c + ' x ' + i.d).join('; ') },
    { t: 'Prioridad', v: x => `<span class="insignia ${ESTILO_PRIORIDAD[x.Prioridad] || ''}">${esc(x.Prioridad)}</span>`, s: x => ORDEN_PRIORIDAD[x.Prioridad], c: x => x.Prioridad },
    { t: 'Entrega', v: x => esc(fmtFecha(x.FechaLimite)), s: x => x.FechaLimite || '9', c: x => x.FechaLimite },
    { t: 'Etapa', v: x => x.Estado === 'En producción' ? esc(etapaActual(x)?.dep || '') + (porRevisar(x) ? ' <span class="insignia bg-violet-100 text-violet-700">Por revisar</span>' : '') : '—', c: x => x.Estado === 'En producción' ? etapaActual(x)?.dep : '' },
    { t: 'Flujo', v: x => esc(x.Etapas.map(e => e.dep).join(' → ')), c: x => x.Etapas.map(e => e.dep + ' (' + (e.estado || 'Pendiente') + ')').join(' > ') },
    { t: 'Estado', v: x => `<span class="insignia ${ESTILO_PEDIDO[x.Estado] || ''}">${esc(x.Estado)}</span>`, s: x => x.Estado, c: x => x.Estado },
    { t: 'Registró', v: x => esc(x.CreadorNombre || x.CreadoPor), c: x => x.CreadorNombre || x.CreadoPor },
    { t: 'Rechazos', v: x => (x.Errores || []).length ? `<span class="insignia bg-rose-100 text-rose-700">${x.Errores.length}${x.Errores.some(e => e.perdida) ? ' · pérdida' : ''}</span>` : '—', s: x => (x.Errores || []).length, c: x => (x.Errores || []).map(e => e.dep + ': ' + e.motivo + (e.perdida ? ' (pérdida: ' + e.detalle + ')' : '')).join(' | ') },
    { t: 'Creado', v: x => esc(String(x.Creado).slice(0, 10)), s: x => x.Creado, c: x => x.Creado, cls: 'hidden' }
  ], lista, { vacio: todos.length ? 'Ningún pedido coincide con los filtros.' : 'Todavía no hay pedidos. Ventas los registra desde la app (pestaña Trabajo).' });
  iconos();
}

/* ---------- Trámites: encuestas y constancias del colaborador ---------- */
/** Carga cada trámite de forma independiente para mostrar sus datos apenas estén disponibles. */
function cargarTramites(solo) {
  if (!S.sesion?.empleadoId) return;
  const tramites = {
    misEncuestas: datos => {
      S.misEnc = datos.encuestas;
      S.sesion.misEncuestasPendientes = S.misEnc.filter(e => !e.respondida).length;
      pintarInsigniasEmp();
      pintarMisEncuestas();
    },
    misConstancias: datos => { S.misCons = datos; pintarMisConstancias(); },
    misConsultasExtra: datos => { S.misHx = datos; pintarMisHorasExtra(); }
  };
  return Promise.all(Object.entries(tramites).filter(([accion]) => !solo || accion === solo).map(async ([accion, pintar]) => {
    const vigente = iniciarCargaEmp(accion);
    try {
      const datos = await api(accion, {}, { silencioso: true });
      if (!vigente()) return;
      pintar(datos);
      finalizarCargaEmp(accion);
    } catch (e) { if (vigente()) finalizarCargaEmp(accion, e); }
  }));
}

const ESTILO_CONSTANCIA = { Pendiente: 'bg-amber-100 text-amber-700', Aprobada: 'bg-emerald-100 text-emerald-700', Rechazada: 'bg-rose-100 text-rose-700' };

/** Dibuja las encuestas disponibles y muestra también el estado vacío. */
function pintarMisEncuestas() {
  const enc = S.misEnc || [];
  $('#mc-encuestas').innerHTML = enc.length ? `<div class="tarjeta">
    <div class="px-5 py-4 border-b border-slate-100"><h3 class="titulo-tarjeta">Encuestas disponibles</h3><p class="text-xs text-slate-400">Son anónimas: nadie puede ver qué respondiste.</p></div>
    <div class="divide-y divide-slate-100">${enc.map(e => `<div class="px-5 py-3.5 flex items-center gap-3">
      <span class="h-10 w-10 shrink-0 rounded-xl flex items-center justify-center ${e.respondida ? 'bg-emerald-50 text-emerald-700' : 'bg-oro-100 text-oro-700'}"><i data-lucide="${e.respondida ? 'check' : 'smile'}" class="w-5 h-5"></i></span>
      <div class="flex-1 min-w-0"><p class="text-sm font-semibold text-slate-800">${esc(e.Titulo)}</p><p class="text-xs text-slate-500">${e.Preguntas.length} preguntas${e.Cierre ? ' · hasta el ' + esc(fmtFecha(e.Cierre)) : ''}</p></div>
      ${e.respondida ? '<span class="text-xs font-semibold text-emerald-700">Respondida</span>' : `<button data-acc="responder-encuesta" data-id="${esc(e.ID)}" class="btn-primario btn-sm">Responder</button>`}</div>`).join('')}</div></div>` : '<p class="px-3 py-3 text-sm text-slate-500">No tienes encuestas disponibles.</p>';
  iconos();
}

/** Dibuja las constancias que la persona puede solicitar o descargar. */
function pintarMisConstancias() {
  const cons = S.misCons || [];
  $('#mc-constancias').innerHTML = `<div class="tarjeta">
    <div class="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
      <div class="flex items-center gap-3 min-w-0"><span class="h-11 w-11 rounded-xl bg-marca-50 text-marca-700 flex items-center justify-center shrink-0"><i data-lucide="file-badge" class="w-5 h-5"></i></span>
        <div class="min-w-0"><p class="font-semibold text-slate-800">Solicitud de constancia</p><p class="text-xs text-slate-500">RRHH la aprueba y te llega lista en PDF.</p></div></div>
      <button data-acc="solicitar-constancia" class="btn-primario btn-sm shrink-0">Solicitar</button></div>
    <div class="divide-y divide-slate-100">${cons.map(c => `<div class="px-5 py-3 flex items-center gap-3">
      <div class="flex-1 min-w-0"><p class="text-sm font-semibold text-slate-800">${esc(c.Tipo)}</p>
        <p class="text-xs text-slate-500">${esc(String(c.Solicitado).slice(0, 10))}${c.DirigidaA ? ' · para ' + esc(c.DirigidaA) : ''}${c.Estado === 'Rechazada' && c.Comentario ? ' · ' + esc(c.Comentario) : ''}</p></div>
      ${c.Estado === 'Aprobada' && c.FileID ? `<button data-acc="ver-constancia" data-id="${esc(c.ID)}" class="btn-sec btn-sm"><i data-lucide="download" class="w-4 h-4"></i>PDF</button>` : `<span class="insignia ${ESTILO_CONSTANCIA[c.Estado] || ''}">${esc(c.Estado)}</span>`}</div>`).join('')}</div></div>`;
  iconos();
}

function formConstancia() {
  abrirModal({
    titulo: 'Solicitar constancia de trabajo',
    ancho: 'sm:max-w-lg',
    cuerpo: `<form id="f-constancia" class="space-y-4" onsubmit="return false">
      <div><label class="etiqueta">Tipo</label><select name="tipo" class="campo">${opciones(S.sesion.tiposConstancia || [])}</select></div>
      <div><label class="etiqueta">Dirigida a (opcional)</label><input name="dirigidaA" class="campo" maxlength="120" placeholder="Ej.: Banco de Venezuela, A quien pueda interesar"></div>
      <div><label class="etiqueta">Motivo (opcional)</label><input name="motivo" class="campo" maxlength="300" placeholder="Ej.: solicitud de crédito"></div>
    </form>`,
    pie: `<button data-acc="cancelar-modal" class="btn-sec">Cancelar</button><button data-acc="enviar-constancia" class="btn-primario"><i data-lucide="send" class="w-4 h-4"></i>Enviar a RRHH</button>`
  });
}

async function enviarConstancia() {
  const d = datosFormulario($('#f-constancia'));
  try {
    await api('solicitarConstancia', d, { texto: 'Enviando solicitud…' });
    toast('Solicitud enviada. Te avisaremos cuando la constancia esté lista.', 'ok', 6000);
    cerrarModal(); cargarTramites();
  } catch (e) { toast(e.message, 'error', 7000); }
}

/** Formulario para responder una encuesta (escala 1 a 5 y preguntas abiertas). */
function formResponderEncuesta(id) {
  const e = (S.misEnc || []).find(x => x.ID === id);
  if (!e) return;
  const etq = ['Muy en desacuerdo', 'En desacuerdo', 'Neutral', 'De acuerdo', 'Muy de acuerdo'];
  abrirModal({
    titulo: e.Titulo,
    ancho: 'sm:max-w-xl',
    cuerpo: `<form id="f-encuesta" data-id="${esc(e.ID)}" class="space-y-5" onsubmit="return false">
      <div class="rounded-xl bg-emerald-50 text-emerald-800 px-4 py-3 text-sm">🔒 Tu respuesta es <b>anónima</b>: no se guarda tu nombre ni tu correo, y RRHH solo ve resultados de grupos de 3 personas o más.</div>
      ${e.Descripcion ? `<p class="text-sm text-slate-600">${esc(e.Descripcion)}</p>` : ''}
      ${e.Preguntas.map((q, i) => `<div data-preg="${i}" data-tipo="${q.tipo}"><p class="text-sm font-semibold text-slate-800 mb-2">${i + 1}. ${esc(q.t)}</p>
        ${q.tipo === 'texto' ? `<textarea rows="2" maxlength="1000" class="campo" placeholder="Opcional"></textarea>`
          : `<div class="flex gap-1.5">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-acc="enc-escala" data-p="${i}" data-n="${n}" class="escala-btn" title="${etq[n - 1]}">${n}</button>`).join('')}</div>
             <div class="flex justify-between text-[10px] text-slate-400 mt-1"><span>Muy en desacuerdo</span><span>Muy de acuerdo</span></div>`}</div>`).join('')}
    </form>`,
    pie: `<button data-acc="encuesta-luego" class="btn-sec">Responder luego</button><button data-acc="enviar-encuesta" class="btn-primario"><i data-lucide="send" class="w-4 h-4"></i>Enviar respuestas</button>`
  });
}

async function enviarEncuesta() {
  const f = $('#f-encuesta');
  const resp = $$('[data-preg]', f).map(b => b.dataset.tipo === 'texto' ? $('textarea', b).value.trim() : Number(b.dataset.valor || 0));
  const falta = $$('[data-preg]', f).findIndex(b => b.dataset.tipo !== 'texto' && !b.dataset.valor);
  if (falta >= 0) { $$('[data-preg]', f)[falta].scrollIntoView({ behavior: 'smooth', block: 'center' }); return toast(`Responde la pregunta ${falta + 1} (de 1 a 5).`, 'aviso'); }
  try {
    await api('responderEncuesta', { id: f.dataset.id, respuestas: resp }, { texto: 'Enviando…' });
    toast('¡Gracias por tu opinión! 💬', 'ok');
    cerrarModal(); cargarTramites(); siguienteVentanaInicio();
  } catch (e) { toast(e.message, 'error', 7000); }
}

/* ---------- Panel: clima laboral ---------- */
async function cargarClima() {
  if (!S.clima) $('#cl-lista').innerHTML = '<p class="text-sm text-slate-400 pulso">Cargando encuestas…</p>';
  try { S.clima = await api('encuestas', {}, { silencioso: true }); pintarClima(); } catch (e) { toast(e.message, 'error'); }
}

function pintarClima() {
  if (!S.clima) return;
  const l = S.clima.encuestas.slice().sort((a, b) => (b.abierta - a.abierta) || String(b.Creado).localeCompare(String(a.Creado)));
  $('#cl-lista').innerHTML = l.length ? l.map(e => {
    const pct = e.elegibles ? Math.round(e.respuestas / e.elegibles * 100) : 0;
    return `<div class="tarjeta p-5">
      <div class="flex items-start justify-between gap-3"><div class="min-w-0"><p class="font-bold text-slate-900">${esc(e.Titulo)}</p>
        <p class="text-xs text-slate-500">${e.Audiencia === 'TODOS' ? 'Todo el personal' : esc(e.Audiencia)} · ${e.Preguntas.length} preguntas${e.Cierre ? ' · cierra el ' + esc(fmtFecha(e.Cierre)) : ''}</p></div>
        <span class="insignia ${e.abierta ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}">${e.abierta ? 'Abierta' : 'Cerrada'}</span></div>
      <div class="mt-4"><div class="flex justify-between text-xs text-slate-500 mb-1"><span>Participación</span><b>${e.respuestas} de ${e.elegibles} (${pct}%)</b></div>
        <div class="h-2 rounded-full bg-slate-200 overflow-hidden"><div class="h-full bg-marca-700" style="width:${Math.min(100, pct)}%"></div></div></div>
      <div class="mt-4 flex flex-wrap gap-2">
        <button data-acc="resultados-encuesta" data-id="${esc(e.ID)}" class="btn-primario btn-sm"><i data-lucide="chart-bar" class="w-4 h-4"></i>Resultados</button>
        <button data-acc="enc-estado" data-id="${esc(e.ID)}" data-estado="${e.Estado === 'Abierta' ? 'Cerrada' : 'Abierta'}" class="solo-rrhh btn-sec btn-sm"><i data-lucide="${e.Estado === 'Abierta' ? 'lock' : 'lock-open'}" class="w-4 h-4"></i>${e.Estado === 'Abierta' ? 'Cerrar' : 'Reabrir'}</button>
        <button data-acc="editar-encuesta" data-id="${esc(e.ID)}" class="solo-rrhh btn-sec btn-sm"><i data-lucide="pencil" class="w-4 h-4"></i>Editar</button>
        <button data-acc="borrar-encuesta" data-id="${esc(e.ID)}" class="solo-rrhh btn-fantasma btn-sm text-rose-600"><i data-lucide="trash-2" class="w-4 h-4"></i></button></div>
    </div>`; }).join('') : `<div class="tarjeta p-8 text-center text-sm text-slate-400 lg:col-span-2">Todavía no hay encuestas. Pulsa "Nueva encuesta" y elige 3 preguntas del banco (o escribe las tuyas). Puedes publicar una nueva cada cierto tiempo.</div>`;
  iconos();
}

const filaPreguntaHTML = (q = { t: '', tipo: 'escala' }) => `<div data-q class="flex gap-2">
  <input name="q_t" class="campo flex-1" maxlength="200" value="${esc(q.t)}" placeholder="Escribe la pregunta">
  <select name="q_tipo" class="campo w-36"><option value="escala" ${q.tipo !== 'texto' ? 'selected' : ''}>Escala 1 a 5</option><option value="texto" ${q.tipo === 'texto' ? 'selected' : ''}>Respuesta abierta</option></select>
  <button type="button" data-acc="enc-pregunta-menos" class="btn-fantasma btn-sm text-rose-600"><i data-lucide="x" class="w-4 h-4"></i></button></div>`;

/** Nueva encuesta: RRHH elige hasta 3 preguntas del banco (o escribe las suyas). */
function formEncuesta(id = null) {
  const max = S.clima.maximo || 3;
  const e = id ? S.clima.encuestas.find(x => x.ID === id) : { Titulo: 'Clima laboral · ' + new Date().toLocaleDateString('es-VE', { month: 'long', year: 'numeric' }), Audiencia: 'TODOS', Preguntas: [] };
  if (!e) return;
  const bloqueada = id && e.respuestas > 0;
  const elegidas = e.Preguntas.map(q => q.t);
  const propias = e.Preguntas.filter(q => !S.clima.banco.some(b => b.t === q.t));
  abrirModal({
    titulo: id ? 'Editar encuesta' : 'Nueva encuesta de clima laboral',
    ancho: 'sm:max-w-3xl',
    cuerpo: `<form id="f-enc" data-id="${esc(id || '')}" class="space-y-4" onsubmit="return false">
      <div class="grid sm:grid-cols-3 gap-4">
        <div class="sm:col-span-2"><label class="etiqueta">Título *</label><input name="Titulo" class="campo" maxlength="120" required value="${esc(e.Titulo)}"></div>
        <div><label class="etiqueta">Cierra el (opcional)</label><input name="Cierre" type="date" class="campo" value="${esc(e.Cierre || '')}"></div>
        <div class="sm:col-span-2"><label class="etiqueta">Mensaje para el personal</label><input name="Descripcion" class="campo" maxlength="600" value="${esc(e.Descripcion || '')}" placeholder="Son solo 3 preguntas. Tu opinión nos ayuda a mejorar."></div>
        <div><label class="etiqueta">¿Para quién?</label><select name="Audiencia" class="campo" ${bloqueada ? 'disabled' : ''}>${opciones([{ v: 'TODOS', t: 'Todo el personal' }].concat(S.sesion.departamentos || []), e.Audiencia)}</select></div>
      </div>
      <fieldset ${bloqueada ? 'disabled' : ''}>
        <div class="flex items-center justify-between"><label class="etiqueta mb-0">Elige ${max} preguntas para este período</label><span id="enc-cuenta" class="insignia bg-marca-50 text-marca-700">0 de ${max}</span></div>
        ${bloqueada ? '<p class="text-xs text-amber-700 mt-1">Ya hay respuestas: las preguntas no se pueden cambiar.</p>' : ''}
        <div class="mt-2 grid sm:grid-cols-2 gap-2">${S.clima.banco.map((q, i) => `<label class="flex items-start gap-2 rounded-xl border border-slate-200 p-2.5 text-sm cursor-pointer hover:bg-slate-50">
          <input type="checkbox" name="enc_banco" value="${i}" class="mt-0.5 h-4 w-4 accent-[#C10866]" ${elegidas.includes(q.t) ? 'checked' : ''}>
          <span>${esc(q.t)}<span class="block text-[11px] text-slate-400">${q.tipo === 'texto' ? 'Respuesta abierta' : 'Escala del 1 al 5'}</span></span></label>`).join('')}</div>
        <p class="etiqueta mt-4">O escribe tus propias preguntas</p>
        <div id="enc-preguntas" class="space-y-2">${propias.map(filaPreguntaHTML).join('')}</div>
        <button type="button" data-acc="enc-pregunta-mas" class="btn-fantasma btn-sm mt-2"><i data-lucide="plus" class="w-4 h-4"></i>Agregar una pregunta propia</button>
      </fieldset>
      ${id ? '' : '<p class="text-xs text-slate-500">Al publicarla, al personal le aparece una ventana para responderla la próxima vez que abra la app.</p>'}
    </form>`,
    pie: `<button data-acc="cancelar-modal" class="btn-sec">Cancelar</button><button data-acc="guardar-encuesta" class="btn-primario"><i data-lucide="check" class="w-4 h-4"></i>${id ? 'Guardar' : 'Publicar encuesta'}</button>`
  });
  contarPreguntasEncuesta();
}

/** Preguntas elegidas en el formulario (del banco + propias), en orden. */
function preguntasElegidas() {
  return $$('[name=enc_banco]:checked').map(i => S.clima.banco[Number(i.value)])
    .concat($$('#enc-preguntas [data-q]').map(r => ({ t: $('[name=q_t]', r).value.trim(), tipo: $('[name=q_tipo]', r).value })).filter(q => q.t));
}

/** Muestra cuántas preguntas van elegidas (máximo 3). */
function contarPreguntasEncuesta() {
  const el = $('#enc-cuenta');
  if (!el) return;
  const n = preguntasElegidas().length, max = S.clima.maximo || 3;
  el.textContent = `${n} de ${max}`;
  el.className = 'insignia ' + (n > max ? 'bg-rose-100 text-rose-700' : n === max ? 'bg-emerald-100 text-emerald-700' : 'bg-marca-50 text-marca-700');
}

async function guardarEncuestaForm(estado = null, idDirecto = null) {
  let encuesta;
  if (idDirecto) {
    const e = S.clima.encuestas.find(x => x.ID === idDirecto);
    encuesta = { ID: e.ID, Titulo: e.Titulo, Descripcion: e.Descripcion, Cierre: e.Cierre, Audiencia: e.Audiencia, Preguntas: e.Preguntas };
  } else {
    const f = $('#f-enc');
    if (!f.reportValidity()) return;
    const d = datosFormulario(f);
    const e = f.dataset.id ? S.clima.encuestas.find(x => x.ID === f.dataset.id) : null;
    encuesta = { ID: f.dataset.id, Titulo: d.Titulo, Descripcion: d.Descripcion, Cierre: d.Cierre, Audiencia: f.Audiencia.value, Preguntas: preguntasElegidas() };
    if (e && e.respuestas > 0) encuesta.Preguntas = e.Preguntas;
    if (!encuesta.Preguntas.length) return toast('Elige al menos una pregunta.', 'aviso');
    if (encuesta.Preguntas.length > (S.clima.maximo || 3)) return toast(`Elige máximo ${S.clima.maximo || 3} preguntas: las más importantes de este período.`, 'aviso');
  }
  try {
    await api('guardarEncuesta', { encuesta, estado }, { texto: 'Guardando encuesta…' });
    toast(estado ? `Encuesta ${estado.toLowerCase()}.` : encuesta.ID ? 'Encuesta actualizada.' : 'Encuesta publicada: el personal ya recibió el aviso.', 'ok');
    cerrarModal(); cargarClima();
  } catch (e) { toast(e.message, 'error', 7000); }
}

async function borrarEncuesta(id) {
  if (!await confirmar('Se eliminarán la encuesta y todas sus respuestas.', { titulo: '¿Eliminar encuesta?' })) return;
  try { await api('eliminarEncuesta', { id }, { texto: 'Eliminando…' }); toast('Encuesta eliminada.', 'ok'); cargarClima(); } catch (e) { toast(e.message, 'error'); }
}

/** Resultados: índice general, promedio por pregunta, por departamento y comentarios. */
async function verResultadosEncuesta(id) {
  let r;
  try { r = await api('resultadosEncuesta', { id }, { texto: 'Calculando resultados…' }); } catch (e) { return toast(e.message, 'error'); }
  const g = r.general, P = r.encuesta.Preguntas;
  const color = v => v === null || v === undefined ? 'text-slate-400' : v >= 4 ? 'text-emerald-700' : v >= 3 ? 'text-amber-700' : 'text-rose-700';
  const f1 = v => v === null || v === undefined ? '—' : v.toLocaleString('es-VE', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
  const escala = P.map((q, i) => ({ q, i })).filter(x => x.q.tipo !== 'texto');
  abrirModal({
    titulo: 'Resultados · ' + r.encuesta.Titulo,
    ancho: 'sm:max-w-4xl',
    cuerpo: g.oculto ? `<div class="rounded-xl bg-amber-50 text-amber-800 px-4 py-6 text-center">Hay <b>${g.n}</b> respuesta${g.n === 1 ? '' : 's'}. Para proteger el anonimato, los resultados se muestran a partir de <b>${r.minimo}</b>.</div>`
      : `<div class="space-y-5">
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-4">
        ${tarjetaKPI('gauge', 'Índice de clima', `<span class="${color(g.indice)}">${f1(g.indice)}</span><span class="text-base text-slate-400"> / 5</span>`, g.indice >= 4 ? 'Muy bueno' : g.indice >= 3 ? 'Aceptable: hay puntos por mejorar' : 'Requiere atención', 'marca')}
        ${tarjetaKPI('users', 'Participación', `${r.elegibles ? Math.round(g.n / r.elegibles * 100) : 0}%`, `${g.n} de ${r.elegibles} personas`, 'azul')}
        ${tarjetaKPI('message-square', 'Comentarios', (r.comentarios || []).filter(Boolean).reduce((s, c) => s + c.length, 0), 'Respuestas abiertas', 'verde')}
      </div>
      <div class="tarjeta p-5"><h4 class="titulo-tarjeta mb-3">Promedio por pregunta (1 a 5)</h4><div style="height:${Math.max(220, escala.length * 34)}px"><canvas id="enc-graf"></canvas></div></div>
      <div class="tarjeta"><div class="px-5 py-4 border-b border-slate-100"><h4 class="titulo-tarjeta">Por departamento</h4><p class="text-xs text-slate-400">Los departamentos con menos de ${r.minimo} respuestas no se muestran.</p></div>
        <div class="overflow-x-auto scroll-fino"><table class="tabla w-full text-sm"><thead><tr><th class="text-left px-4 py-2">Departamento</th><th class="px-4 py-2">Respuestas</th><th class="px-4 py-2">Índice</th></tr></thead><tbody>
        ${r.porDepto.map(d => `<tr><td class="px-4 py-2 font-semibold">${esc(d.depto)}</td><td class="px-4 py-2 text-center">${d.oculto ? 'menos de ' + r.minimo : d.n}</td><td class="px-4 py-2 text-center font-bold ${color(d.indice)}">${d.oculto ? '🔒' : f1(d.indice)}</td></tr>`).join('')}</tbody></table></div></div>
      ${P.map((q, i) => q.tipo === 'texto' && r.comentarios[i] && r.comentarios[i].length ? `<div class="tarjeta p-5"><h4 class="titulo-tarjeta mb-3">${esc(q.t)}</h4>
        <div class="space-y-2">${r.comentarios[i].map(c => `<p class="rounded-lg bg-slate-50 px-3 py-2 text-sm">“${esc(c)}”</p>`).join('')}</div></div>` : '').join('')}
    </div>`,
    pie: '<button data-acc="imprimir-modal" class="btn-sec"><i data-lucide="printer" class="w-4 h-4"></i>Imprimir</button><button data-acc="cerrar-modal" class="btn-primario">Cerrar</button>'
  });
  if (g.oculto) return;
  const vals = escala.map(x => g.porPregunta[x.i]?.promedio ?? 0);
  grafico('enc-graf', { type: 'bar', data: { labels: escala.map(x => (x.i + 1) + '. ' + (x.q.t.length > 48 ? x.q.t.slice(0, 46) + '…' : x.q.t)),
    datasets: [{ label: 'Promedio', data: vals, borderRadius: 6, backgroundColor: vals.map(v => v >= 4 ? PALETA.turquesa : v >= 3 ? PALETA.amarillo : PALETA.magenta) }] },
    options: baseOpciones({ indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { min: 0, max: 5, ticks: { stepSize: 1 } } } }) });
}

/* ---------- Panel: constancias ---------- */
async function cargarConstanciasAdmin() {
  try { S.cons = await api('constancias', {}, { silencioso: !!S.cons }); if (!S.empleados.length) await asegurarCatalogo(); pintarConstanciasAdmin(); } catch (e) { toast(e.message, 'error'); }
}

function pintarConstanciasAdmin() {
  if (!S.cons) return;
  const lista = S.cons.slice().sort((a, b) => ((a.Estado === 'Pendiente') === (b.Estado === 'Pendiente') ? 0 : a.Estado === 'Pendiente' ? -1 : 1));
  S.sesion.constanciasPendientes = S.cons.filter(c => c.Estado === 'Pendiente').length;
  aplicarPendientes();
  renderTabla('co-tabla', 't-constancias', [
    { t: 'Persona', v: c => `<button data-acc="ver-expediente" data-id="${esc(c.EmpleadoID)}" class="font-semibold text-slate-800 hover:text-marca-700 text-left">${esc(nombreCompleto(empPorId(c.EmpleadoID)) || c.EmpleadoID)}</button><div class="text-xs text-slate-500">${esc(empPorId(c.EmpleadoID)?.Departamento || '')}</div>`, s: c => nombreCompleto(empPorId(c.EmpleadoID)), c: c => nombreCompleto(empPorId(c.EmpleadoID)) },
    { t: 'Tipo', v: c => esc(c.Tipo), s: c => c.Tipo, c: c => c.Tipo },
    { t: 'Dirigida a', v: c => esc(c.DirigidaA || '—'), c: c => c.DirigidaA },
    { t: 'Motivo', v: c => esc(c.Motivo || '—'), c: c => c.Motivo },
    { t: 'Solicitada', v: c => esc(String(c.Solicitado).slice(0, 16)), s: c => c.Solicitado, c: c => c.Solicitado },
    { t: 'Estado', v: c => `<span class="insignia ${ESTILO_CONSTANCIA[c.Estado] || ''}">${esc(c.Estado)}</span>${c.Comentario ? `<div class="text-xs text-slate-500 mt-1">${esc(c.Comentario)}</div>` : ''}`, s: c => c.Estado, c: c => c.Estado },
    { t: '', v: c => `<div class="flex justify-end gap-1 whitespace-nowrap no-print">${c.Estado === 'Pendiente' ? `<button data-acc="aprobar-constancia" data-id="${esc(c.ID)}" class="solo-rrhh btn-primario btn-sm"><i data-lucide="check" class="w-4 h-4"></i>Aprobar y generar</button>
        <button data-acc="rechazar-constancia" data-id="${esc(c.ID)}" class="solo-rrhh btn-sec btn-sm">Rechazar</button>` : ''}${c.FileID ? `<button data-acc="ver-constancia" data-id="${esc(c.ID)}" class="btn-fantasma btn-sm" title="Ver PDF"><i data-lucide="file-down" class="w-4 h-4"></i></button>` : ''}</div>`, cls: 'text-right' }
  ], lista, { vacio: 'Todavía no hay solicitudes de constancias.' });
}

async function resolverConstancia(id, aprobar) {
  let comentario = '';
  if (!aprobar) { comentario = await dialogo({ titulo: 'Rechazar constancia', mensaje: 'La persona recibirá el motivo.', boton: 'Rechazar', peligro: true, conTexto: true, placeholder: 'Motivo' }); if (!comentario) return; }
  try {
    await api('resolverConstancia', { id, aprobar, comentario }, { texto: aprobar ? 'Generando la constancia en PDF…' : 'Guardando…' });
    toast(aprobar ? 'Constancia generada, guardada en el expediente y notificada.' : 'Solicitud rechazada.', 'ok', 6000);
    cargarConstanciasAdmin();
  } catch (e) { toast(e.message, 'error', 8000); }
}

/* ---------- Panel: indicadores históricos ---------- */
/** Carga los datos necesarios (en tramos de hasta 12 meses) y calcula los indicadores de cada mes. */
async function cargarIndicadores() {
  const meses = Number($('#ih-meses').value) || 12;
  const hoy = hoyStr();
  // v4.2.1: no se cargan meses anteriores al inicio del sistema
  const ini = [fechaStr(new Date(Number(hoy.slice(0, 4)), Number(hoy.slice(5, 7)) - meses, 1)), primerMesSistema() + '-01'].sort()[1];
  if (!S.ih || S.ih.desde > ini || Date.now() - S.ih.t > 5 * 60000) {
    $('#ih-kpis').innerHTML = '<p class="text-sm text-slate-400 pulso col-span-4">Cargando el histórico…</p>';
    try {
      const tramos = [];
      for (let d = ini; d <= hoy; d = sumarDias(d, 366)) tramos.push([d, [sumarDias(d, 365), hoy].sort()[0]]);
      const res = await Promise.all(tramos.map(([a, b]) => api('datosPeriodo', { desde: a, hasta: b }, { silencioso: true })));
      S.ih = { t: Date.now(), desde: ini, empleados: res[0].empleados, permisos: res[0].permisos, evaluaciones: res[0].evaluaciones, asistencia: res.map(r => r.asistencia).flat() };
    } catch (e) { $('#ih-kpis').innerHTML = ''; return toast(e.message, 'error'); }
  }
  pintarIndicadores();
}

function pintarIndicadores() {
  if (!S.ih) return;
  const meses = Number($('#ih-meses').value) || 12, dep = $('#ih-depto').value;
  const hoy = hoyStr();
  const lista = [], primerMes = primerMesSistema();
  for (let k = meses - 1; k >= 0; k--) {
    const d = new Date(Number(hoy.slice(0, 4)), Number(hoy.slice(5, 7)) - 1 - k, 1);
    if (fechaStr(d).slice(0, 7) < primerMes) continue; // v4.2.1: el histórico empieza con el sistema
    const desde = fechaStr(d), finMes = fechaStr(new Date(d.getFullYear(), d.getMonth() + 1, 0)), hasta = finMes > hoy ? hoy : finMes;
    const emps = S.ih.empleados.filter(e => (!dep || e.Departamento === dep) && (!e.FechaIngreso || e.FechaIngreso <= hasta) && (!e.FechaEgreso || e.FechaEgreso >= desde));
    const k2 = calcularKPIs(emps, S.ih.asistencia.filter(a => a.Fecha >= desde && a.Fecha <= hasta), S.ih.permisos, S.ih.evaluaciones, desde, hasta).tot;
    const activosFin = S.ih.empleados.filter(e => (!dep || e.Departamento === dep) && e.FechaIngreso && e.FechaIngreso <= hasta && (!e.FechaEgreso || e.FechaEgreso > hasta)).length;
    const ingresos = S.ih.empleados.filter(e => (!dep || e.Departamento === dep) && e.FechaIngreso >= desde && e.FechaIngreso <= hasta).length;
    const egresos = S.ih.empleados.filter(e => (!dep || e.Departamento === dep) && e.FechaEgreso && e.FechaEgreso >= desde && e.FechaEgreso <= hasta).length;
    lista.push({ mes: desde.slice(0, 7), etq: d.toLocaleDateString('es-VE', { month: 'short', year: '2-digit' }), asis: k2.pctAsistencia, punt: k2.pctPuntualidad,
      ausencias: k2.ausencias, tardes: k2.tardes, horas: k2.minTrabajados / 60, extra: k2.minExtra / 60, activos: activosFin, ingresos, egresos,
      rotacion: activosFin ? egresos / activosFin * 100 : null, eval: k2.evalProm });
  }
  S.ihFilas = lista;
  const ult = lista[lista.length - 1] || {}, prev = lista[lista.length - 2] || {};
  const prom = k => { const v = lista.map(x => x[k]).filter(x => x !== null && x !== undefined); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const recortado = lista.length < meses;
  $('#ih-subtitulo').textContent = `${recortado ? `Desde ${fmtPeriodo(primerMes).toLowerCase()} (inicio del sistema)` : `Últimos ${meses} meses`}${dep ? ' · ' + dep : ' · toda la empresa'} · el mes actual va hasta hoy`;
  const delta = (a, b, inv = false, suf = ' pts') => (a === null || b === null || a === undefined || b === undefined) ? 'sin comparación' : `<span class="${(a - b) * (inv ? -1 : 1) >= 0 ? 'text-emerald-600' : 'text-rose-600'} font-semibold">${a - b >= 0 ? '▲' : '▼'} ${Math.abs(a - b).toLocaleString('es-VE', { maximumFractionDigits: 1 })}${suf}</span> vs. mes anterior`;
  $('#ih-kpis').innerHTML = [
    tarjetaKPI('calendar-check', 'Asistencia promedio', fmtPct(prom('asis')), `Este mes: ${fmtPct(ult.asis)} · ${delta(ult.asis, prev.asis)}`, 'verde'),
    tarjetaKPI('timer', 'Puntualidad promedio', fmtPct(prom('punt')), `Este mes: ${fmtPct(ult.punt)} · ${delta(ult.punt, prev.punt)}`, 'azul'),
    tarjetaKPI('hourglass', 'Horas extra / mes', fmtNum(prom('extra')) + ' h', `Este mes: ${fmtNum(ult.extra)} h`, 'violeta'),
    tarjetaKPI('users', 'Personal activo', ult.activos ?? '—', `Rotación del período: ${fmtPct(lista.reduce((s, x) => s + x.egresos, 0) / Math.max(1, prom('activos')) * 100)}`, 'marca')
  ].join('');
  const L = lista.map(x => x.etq);
  grafico('ih-g-asis', { type: 'line', data: { labels: L, datasets: [
    { label: 'Asistencia %', data: lista.map(x => x.asis), borderColor: PALETA.turquesa, backgroundColor: conAlfa(PALETA.turquesa, .15), fill: true, tension: .3 },
    { label: 'Puntualidad %', data: lista.map(x => x.punt), borderColor: PALETA.magenta, backgroundColor: PALETA.magenta, tension: .3 }] },
    options: baseOpciones({ scales: { y: { min: 0, max: 100 } } }) });
  grafico('ih-g-aus', { type: 'bar', data: { labels: L, datasets: [
    { label: 'Ausencias', data: lista.map(x => x.ausencias), backgroundColor: PALETA.magenta, borderRadius: 5 },
    { label: 'Llegadas tarde', data: lista.map(x => x.tardes), backgroundColor: PALETA.amarillo, borderRadius: 5 }] }, options: baseOpciones() });
  grafico('ih-g-horas', { type: 'bar', data: { labels: L, datasets: [
    { label: 'Horas trabajadas', data: lista.map(x => Math.round(x.horas)), backgroundColor: PALETA.azul, borderRadius: 5, yAxisID: 'y' },
    { label: 'Horas extra', data: lista.map(x => Math.round(x.extra * 10) / 10), type: 'line', borderColor: PALETA.cian, backgroundColor: PALETA.cian, tension: .3, yAxisID: 'y1' }] },
    options: baseOpciones({ scales: { y: { position: 'left' }, y1: { position: 'right', grid: { drawOnChartArea: false } } } }) });
  grafico('ih-g-personal', { type: 'bar', data: { labels: L, datasets: [
    { label: 'Activos al cierre', data: lista.map(x => x.activos), type: 'line', borderColor: PALETA.purpura, backgroundColor: PALETA.purpura, tension: .3 },
    { label: 'Ingresos', data: lista.map(x => x.ingresos), backgroundColor: PALETA.turquesa, borderRadius: 5 },
    { label: 'Egresos', data: lista.map(x => x.egresos), backgroundColor: PALETA.naranja, borderRadius: 5 }] }, options: baseOpciones() });
  const igual = m => { const y = String(Number(m.slice(0, 4)) - 1) + m.slice(4); return lista.find(x => x.mes === y); };
  const dlt = (a, b, inv) => (a === null || b === null || a === undefined || b === undefined) ? '' : `<span class="block text-[10px] ${(a - b) * (inv ? -1 : 1) >= 0 ? 'text-emerald-600' : 'text-rose-600'}">${a - b >= 0 ? '▲' : '▼'}${Math.abs(a - b).toLocaleString('es-VE', { maximumFractionDigits: 1 })}</span>`;
  renderTabla('ih-tabla', 't-indicadores', [
    { t: 'Mes', v: x => `<b class="cap1">${esc(x.etq)}</b>`, s: x => x.mes, c: x => x.mes },
    { t: 'Asistencia', v: (x, i) => fmtPct(x.asis) + dlt(x.asis, lista[lista.indexOf(x) - 1]?.asis) + (igual(x.mes) ? `<span class="block text-[10px] text-slate-400">año ant.: ${fmtPct(igual(x.mes).asis)}</span>` : ''), s: x => x.asis ?? -1, c: x => x.asis === null ? '' : Math.round(x.asis) },
    { t: 'Puntualidad', v: x => fmtPct(x.punt) + dlt(x.punt, lista[lista.indexOf(x) - 1]?.punt), s: x => x.punt ?? -1, c: x => x.punt === null ? '' : Math.round(x.punt) },
    { t: 'Ausencias', v: x => x.ausencias + dlt(x.ausencias, lista[lista.indexOf(x) - 1]?.ausencias, true), s: x => x.ausencias, c: x => x.ausencias },
    { t: 'Llegadas tarde', v: x => x.tardes + dlt(x.tardes, lista[lista.indexOf(x) - 1]?.tardes, true), s: x => x.tardes, c: x => x.tardes },
    { t: 'Horas trabajadas', v: x => fmtNum(x.horas), s: x => x.horas, c: x => Math.round(x.horas) },
    { t: 'Horas extra', v: x => fmtNum(x.extra), s: x => x.extra, c: x => Math.round(x.extra * 10) / 10 },
    { t: 'Activos', v: x => x.activos, s: x => x.activos, c: x => x.activos },
    { t: 'Ingresos', v: x => x.ingresos, c: x => x.ingresos },
    { t: 'Egresos', v: x => x.egresos, c: x => x.egresos },
    { t: 'Rotación', v: x => fmtPct(x.rotacion), c: x => x.rotacion === null ? '' : Math.round(x.rotacion * 10) / 10 },
    { t: 'Desempeño', v: x => x.eval === null ? '—' : fmtNum(x.eval), c: x => x.eval === null ? '' : Math.round(x.eval) }
  ], lista.slice().reverse(), { vacio: 'Sin datos.' });
}

/** Mes (aaaa-mm) en que empezó a usarse el sistema; los meses anteriores no se muestran en los históricos. */
function primerMesSistema() {
  return String(S.sesion?.inicioSistema || '2026-11-02').slice(0, 7);
}

/* ---------- Ajustes v4 ---------- */
/** Muestra la selección de vacantes entre los departamentos activos. */
function ajustesVacantesHTML(config, departamentos, dis) {
  const elegidos = JSON.parse(config.PORTAL_DEPARTAMENTOS || '[]');
  const opciones = departamentos.filter(d => d.Activo).map(d => `<label class="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm">
    <input type="checkbox" name="vacanteDep" value="${esc(d.Nombre)}" class="h-4 w-4 accent-[#C10866]" ${elegidos.includes(d.Nombre) ? 'checked' : ''} ${dis}>
    ${esc(d.Nombre)}</label>`).join('');
  return `<fieldset id="aj-vacantes" class="mt-4">
    <legend class="etiqueta">Departamentos con vacantes</legend>
    <p class="text-xs text-slate-500 mb-2">Marca los departamentos que quieres publicar. Si no marcas ninguno y el portal está abierto, se aceptan postulaciones generales.</p>
    <div class="flex flex-wrap gap-x-4 gap-y-2">${opciones || 'No hay departamentos activos.'}</div>
  </fieldset>`;
}

/** Tarjeta de Ajustes para pedidos, portal de empleo y datos de las constancias. */
function ajustesV4HTML(c, departamentos, campo, interruptor, dis) {
  const elegidos = String(c.PEDIDOS_DEPARTAMENTOS || '').split(/[,;]/).map(x => normalizar(x.trim())).filter(Boolean);
  const chips = departamentos.filter(d => d.Activo).map(d => `<label class="cursor-pointer"><input type="checkbox" name="pedDep" value="${esc(d.Nombre)}" class="peer sr-only" ${elegidos.includes(normalizar(d.Nombre)) ? 'checked' : ''} ${dis}>
    <span class="block rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 peer-checked:bg-navy-900 peer-checked:text-white peer-checked:border-navy-900">${esc(d.Nombre)}</span></label>`).join('');
  return `<div class="tarjeta p-5">
      <h3 class="titulo-tarjeta">Pedidos de clientes</h3>
      <p class="text-xs text-slate-400 mb-4">Quién puede registrar pedidos desde la app. También puedes dar el permiso a una persona desde su expediente.</p>
      <label class="etiqueta">Departamentos que crean pedidos</label><div class="flex flex-wrap gap-2 mb-4">${chips}</div>
      ${interruptor('PEDIDOS_REQUIEREN_APROBACION', 'RRHH autoriza cada pedido antes de producción', 'Si lo apagas, el pedido pasa directo al primer departamento del flujo.')}
    </div>
    <div class="tarjeta p-5">
      <h3 class="titulo-tarjeta">Portal "Trabaja con nosotros"</h3>
      <p class="text-xs text-slate-400 mb-4">Los aspirantes dejan sus datos de contacto, currículum y cédula en PDF. El RIF es opcional. Todo llega al banco de currículums.</p>
      <div class="grid sm:grid-cols-2 gap-4">
        ${interruptor('PORTAL_ABIERTO', 'Recibir postulaciones', 'Si lo apagas, el portal deja de recibir postulaciones.')}
        <div class="rounded-xl border border-slate-200 p-3 text-sm"><p class="font-semibold text-slate-800 mb-1">Enlace para compartir</p>
          <a href="${URL_PORTAL}" target="_blank" rel="noopener" class="text-marca-700 break-all">${URL_PORTAL}</a>
          <button type="button" data-acc="copiar-portal" class="btn-sec btn-sm mt-2 w-full"><i data-lucide="copy" class="w-4 h-4"></i>Copiar enlace</button></div>
      </div>
      ${c.PORTAL_DEPARTAMENTOS !== undefined ? ajustesVacantesHTML(c, departamentos, dis) : ''}
    </div>
    <div class="tarjeta p-5">
      <h3 class="titulo-tarjeta">Datos para las constancias de trabajo</h3>
      <p class="text-xs text-slate-400 mb-4">Aparecen en el encabezado y la firma del PDF.</p>
      <div class="grid sm:grid-cols-2 gap-4">
        ${campo('EMPRESA_RIF', 'RIF', 'text', 'maxlength="20" placeholder="J-12345678-9"')}${campo('EMPRESA_TELEFONO', 'Teléfono', 'text', 'maxlength="40"')}
        <div class="sm:col-span-2">${campo('EMPRESA_DIRECCION', 'Dirección fiscal', 'text', 'maxlength="200"')}</div>
        ${campo('EMPRESA_CIUDAD', 'Ciudad de emisión', 'text', 'maxlength="60" placeholder="Barcelona, estado Anzoátegui"')}<div></div>
        ${campo('FIRMANTE_NOMBRE', 'Nombre de quien firma', 'text', 'maxlength="80"')}${campo('FIRMANTE_CARGO', 'Cargo de quien firma', 'text', 'maxlength="80"')}
        ${c.FIRMANTE_CEDULA !== undefined ? campo('FIRMANTE_CEDULA', 'Cédula de quien firma', 'text', 'maxlength="14" placeholder="V-12345678"') : ''}
      </div>
    </div>`;
}

async function copiarPortal() {
  try { await navigator.clipboard.writeText(URL_PORTAL); toast('Enlace copiado: ' + URL_PORTAL, 'ok'); }
  catch (e) { await dialogo({ titulo: 'Enlace del portal de empleo', mensaje: 'Cópialo y compártelo en redes o WhatsApp:', conTexto: true, linea: true, valor: URL_PORTAL, boton: 'Listo' }); }
}

/* ---------- Acciones de botones (v4) ---------- */
Object.assign(ACC, {
  'recargar-bloque-emp': d => recargarBloqueEmp(d.bloque),
  'tab-emp': d => cambiarTabEmp(d.tab),
  'pausa-rrhh': () => formPausaRRHH(),
  'pz-todos': () => { const v = $$('[name=pz_emp]').filter(i => !i.closest('.hidden')); const todos = v.every(i => i.checked); v.forEach(i => { i.checked = !todos; }); },
  'guardar-pausa': () => guardarPausa(),
  'ver-pausas': d => verPausas(d.id),
  'quitar-pausa': d => quitarPausa(d.id, d.i, d.pausa),
  'nuevo-pedido': () => formPedido(),
  'editar-pedido': d => formPedido(d.id),
  'ver-pedido': d => verPedido(d.id),
  'guardar-pedido': () => guardarPedidoForm(),
  'ped-item-mas': () => { $('#ped-items').insertAdjacentHTML('beforeend', filaItemHTML()); iconos(); $$('#ped-items [name=it_d]').pop().focus(); },
  'ped-item-menos': (d, b) => { if ($$('#ped-items [data-item]').length > 1) b.closest('[data-item]').remove(); else $$('#ped-items input').forEach(i => { i.value = ''; }); },
  'ped-etapa-mas': () => { $('#ped-etapas').insertAdjacentHTML('beforeend', filaEtapaHTML()); $('#f-pedido').Flujo.value = 'Personalizado'; renumerarEtapas(); iconos(); },
  'ped-etapa-menos': (d, b) => { b.closest('[data-etapa]').remove(); $('#f-pedido').Flujo.value = 'Personalizado'; renumerarEtapas(); },
  'ped-etapa-subir': (d, b) => { const r = b.closest('[data-etapa]'), a = r.previousElementSibling; if (a && !a.dataset.bloqueada) { r.parentNode.insertBefore(r, a); $('#f-pedido').Flujo.value = 'Personalizado'; renumerarEtapas(); } },
  'ped-flujo': d => aplicarFlujo(d.f),
  'ped-filtro': d => { S.pedFiltro = d.f; pintarPedidosEmp(); },
  'mover-pedido': d => moverPedido(d.id, d.accion),
  'etiquetar-pedido': d => formActividadPedido(d.id, 'etiquetar'),
  'reasignar-pedido': d => formActividadPedido(d.id, 'reasignar'),
  'nota-pedido': d => formActividadPedido(d.id, 'nota'),
  'guardar-actividad-pedido': guardarActividadPedido,
  'completar-nota-pedido': d => actualizarActividadPedido('notaPedido', { id: d.id, completar: d.nota }),
  'autorizar-pedido': d => autorizarPedido(d.id, true),
  'no-autorizar-pedido': d => autorizarPedido(d.id, false),
  'nueva-encuesta': () => (S.clima ? formEncuesta() : cargarClima().then(() => formEncuesta())),
  'editar-encuesta': d => formEncuesta(d.id),
  'guardar-encuesta': () => guardarEncuestaForm(),
  'enc-pregunta-mas': () => { $('#enc-preguntas').insertAdjacentHTML('beforeend', filaPreguntaHTML()); iconos(); contarPreguntasEncuesta(); },
  'enc-pregunta-menos': (d, b) => { b.closest('[data-q]').remove(); contarPreguntasEncuesta(); },
  'enc-estado': d => guardarEncuestaForm(d.estado, d.id),
  'borrar-encuesta': d => borrarEncuesta(d.id),
  'resultados-encuesta': d => verResultadosEncuesta(d.id),
  'responder-encuesta': d => formResponderEncuesta(d.id),
  'encuesta-luego': () => { cerrarModal(); siguienteVentanaInicio(); },
  'version-ok': () => { cerrarModal(); siguienteVentanaInicio(); },
  'ver-rif-cv': d => abrirArchivoDoc('rif', d.id),
  'enc-escala': (d, b) => { const caja = b.closest('[data-preg]'); caja.dataset.valor = d.n; $$('.escala-btn', caja).forEach(x => x.classList.toggle('on', x === b)); },
  'enviar-encuesta': () => enviarEncuesta(),
  'solicitar-constancia': () => formConstancia(),
  'enviar-constancia': () => enviarConstancia(),
  'aprobar-constancia': d => resolverConstancia(d.id, true),
  'rechazar-constancia': d => resolverConstancia(d.id, false),
  'ver-constancia': d => descargarConstancia(d.id),
  'ver-cedula-cv': d => abrirArchivoDoc('cedula', d.id),
  'copiar-portal': () => copiarPortal()
});

/** Filtros de las secciones nuevas y cambio de departamento en las etapas del pedido. */
document.addEventListener('DOMContentLoaded', () => {
  let t;
  $('#pd-buscar')?.addEventListener('input', () => { clearTimeout(t); t = setTimeout(pintarPedidosAdmin, 200); });
  ['#pd-estado', '#pd-depto', '#pd-prio'].forEach(x => $(x)?.addEventListener('change', pintarPedidosAdmin));
  $('#ih-meses')?.addEventListener('change', cargarIndicadores);
  $('#ih-depto')?.addEventListener('change', pintarIndicadores);
  $('#modal-cuerpo').addEventListener('change', ev => {
    if (ev.target.closest('[name=et_dep]')) $('#f-pedido').Flujo.value = 'Personalizado';
    if (ev.target.closest('[name=enc_banco], [name=q_t]')) contarPreguntasEncuesta();
  });
});

/* =========================================================================
 *  22. VERSIÓN 4.1
 *  Documentos de identidad (lectura automática y vencimientos) · ventanas al abrir la app
 * ========================================================================= */
/** Nombres legibles de los datos que se llenan solos al leer un documento. */
const ETQ_DATO_DOC = { CedulaExpedicion: 'expedición de la cédula', CedulaVencimiento: 'vencimiento de la cédula', RIF: 'RIF', DomicilioFiscal: 'domicilio fiscal',
  RifVencimiento: 'vencimiento del RIF', Nombres: 'nombres', Apellidos: 'apellidos', FechaNacimiento: 'fecha de nacimiento', EstadoCivil: 'estado civil' };

/** 'vencido', 'por vencer' (próximos 30 días) o '' según la fecha de vencimiento de un documento. */
function estadoDoc(fecha) {
  if (!fecha) return '';
  if (fecha < hoyStr()) return 'vencido';
  return fecha <= sumarDias(hoyStr(), 30) ? 'por vencer' : '';
}

/**
 * Fecha de vencimiento con su insignia de estado ("Vencida/Vencido" en rojo, "Por vencer" en ámbar).
 * femenino = true para la cédula ("Vencida"); el RIF va en masculino ("Vencido").
 */
function fechaConEstado(fecha, prefijo = '', femenino = false) {
  if (!fecha) return prefijo ? `${esc(prefijo)}: —` : '';
  const st = estadoDoc(fecha);
  const ins = st === 'vencido' ? ` <span class="insignia bg-rose-100 text-rose-700">${femenino ? 'Vencida' : 'Vencido'}</span>` : st === 'por vencer' ? ' <span class="insignia bg-amber-100 text-amber-700">Por vencer</span>' : '';
  return `${prefijo ? esc(prefijo) + ': ' : ''}${esc(fmtFecha(fecha))}${ins}`;
}

/** Aviso en la cabecera del expediente si la cédula o el RIF están vencidos o por vencer. */
function alertasDocumentosHTML(e) {
  const avisos = [['cédula', e.CedulaVencimiento], ['RIF', e.RifVencimiento]].map(([doc, f]) => ({ doc, f, st: estadoDoc(f) })).filter(x => x.st);
  if (!avisos.length) return '';
  const vencido = avisos.some(x => x.st === 'vencido');
  return `<p class="mt-1.5 inline-flex items-center gap-1.5 rounded-lg ${vencido ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'} px-2.5 py-1 text-xs font-semibold mr-1">
    <i data-lucide="id-card" class="w-3.5 h-3.5"></i>${avisos.map(x => `La ${x.doc === 'RIF' ? 'constancia de RIF' : x.doc} ${x.st === 'vencido' ? 'venció el' : 'vence el'} ${fmtFecha(x.f)}`).join(' · ')}</p>`;
}

/** Descarga la constancia con su nombre (Constancia_de_Trabajo_Nombre_Apellido_dd_mm_aaaa.pdf). */
async function descargarConstancia(id) {
  try {
    const d = await api('descargarConstancia', { id }, { texto: 'Descargando constancia…' });
    descargarBlob(new Blob([Uint8Array.from(atob(d.base64), c => c.charCodeAt(0))], { type: 'application/pdf' }), d.nombre);
    toast('Constancia descargada: ' + d.nombre, 'ok');
  } catch (e) { toast(e.message, 'error'); }
}

/** Abre la cédula o el RIF adjuntos a una postulación. */
async function abrirArchivoDoc(doc, id) {
  const ventana = window.open('', '_blank');
  try {
    const d = await api('descargarCedulaCV', { id, doc }, { texto: 'Descargando documento…' });
    const blob = new Blob([Uint8Array.from(atob(d.base64), c => c.charCodeAt(0))], { type: d.mimeType });
    const url = URL.createObjectURL(blob);
    if (ventana) ventana.location.href = url; else descargarBlob(blob, d.nombre);
    setTimeout(() => URL.revokeObjectURL(url), 120000);
  } catch (e) { if (ventana) ventana.close(); toast(e.message, 'error'); }
}

/* ---------- Ventanas al abrir la app ---------- */
/** Decide qué ventanas mostrar al entrar: primero el aviso de la versión nueva y luego la encuesta pendiente. */
function prepararVentanasInicio() {
  if (S.ventanasPreparadas) return;
  S.ventanasPreparadas = true;
  S.ventanasInicio = [];
  let vista = '';
  try { vista = localStorage.getItem('aa_version_vista') || ''; } catch (e) { /* nada */ }
  // El aviso sale cuando cambia la versión principal (4.1 → 4.2); las correcciones (4.1.1, 4.1.2) no lo repiten
  if (vista.split('.').slice(0, 2).join('.') !== VERSION.split('.').slice(0, 2).join('.')) S.ventanasInicio.push('version');
  if (S.sesion.empleadoId && S.sesion.misEncuestasPendientes > 0) S.ventanasInicio.push('encuesta');
  setTimeout(siguienteVentanaInicio, 600);
}

/** Muestra la siguiente ventana pendiente (si no hay otra ventana abierta). */
async function siguienteVentanaInicio() {
  const v = (S.ventanasInicio || []).shift();
  if (!v || !$('#modal').classList.contains('hidden')) return;
  if (v === 'version') return mostrarAvisoVersion();
  if (v === 'encuesta') {
    try {
      const r = await api('misEncuestas', {}, { silencioso: true });
      S.misEnc = r.encuestas;
      const pendiente = r.encuestas.find(e => !e.respondida);
      if (pendiente && $('#modal').classList.contains('hidden')) formResponderEncuesta(pendiente.ID);
    } catch (e) { /* se puede responder luego en Trámites */ }
  }
}

/** Aviso de actualización: nombre de la versión, fecha y hora de desarrollo y enlace al PDF de novedades. */
function mostrarAvisoVersion() {
  try { localStorage.setItem('aa_version_vista', VERSION); } catch (e) { /* nada */ }
  const f = new Date(VERSION_FECHA);
  const fecha = f.toLocaleDateString('es-VE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Caracas' });
  const hora = f.toLocaleTimeString('es-VE', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Caracas' });
  const novedades = [
    ['layout-list', 'Abre y cierra las secciones de <b>Trabajo</b> y <b>Trámites</b>. La hora de Caracas y los reconocimientos quedan visibles en todas las pestañas.'],
    ['clipboard-list', 'En <b>Diseño</b> puedes tomar pedidos y ver los que tienes asignados en <b>Mis pedidos</b>.'],
    ['camera', 'Si trabajas el <b>domingo</b>, marca entrada y salida en las instalaciones con GPS, una foto en vivo y el motivo. RRHH revisa el marcaje antes de reconocer las horas.'],
    ['timer', 'En <b>Trámites → Mis horas extra</b>, toca <b>Consultar</b> para pedir a RRHH las horas y el estado de pago de un período.'],
    ['trophy', 'Consulta el <b>Top 3</b> y el <b>departamento del mes</b> cuando se publique el resultado.']
  ];
  abrirModal({
    titulo: '🎉 ¡Sumanpek App se actualizó!',
    ancho: 'sm:max-w-md',
    cuerpo: `<div class="text-center">
        <img src="logo.png" alt="" class="mx-auto h-16 w-16 object-contain">
        <p class="mt-2 text-2xl font-extrabold text-navy-900">Versión ${esc(VERSION)}</p>
        <p class="text-sm text-slate-500 cap1">Desarrollada el ${esc(fecha)}, a las ${esc(hora)}</p>
      </div>
      <ul class="mt-5 space-y-2.5">${novedades.map(([i, t]) => `<li class="flex items-start gap-3 text-sm text-slate-700">
        <span class="h-8 w-8 shrink-0 rounded-lg bg-marca-50 text-marca-700 flex items-center justify-center"><i data-lucide="${i}" class="w-4 h-4"></i></span><span class="pt-1">${t}</span></li>`).join('')}</ul>
      <a id="ver-novedades" href="novedades/v${esc(VERSION.split('.').slice(0, 2).join('.'))}.0.pdf" target="_blank" rel="noopener" class="mt-5 flex items-center justify-center gap-2 rounded-xl border border-marca-200 bg-marca-50 px-4 py-3 text-sm font-bold text-marca-700 hover:bg-marca-100">
        <i data-lucide="file-text" class="w-4 h-4"></i>Conoce más sobre esta actualización (PDF)</a>`,
    pie: '<button data-acc="version-ok" class="btn-primario w-full sm:w-auto">¡Entendido!</button>'
  });
}

/* =========================================================================
 *  23. VERSIÓN 4.2
 *  Vacaciones previas · Consulta de horas extra · Revisión de RRHH en pedidos ·
 *  Producción en el empleado del mes · Material faltante · Ajustes nuevos
 * ========================================================================= */

/** Días de vacaciones registrados como disfrutados antes de usar el sistema. */
function totalVacPrevias(e) {
  let v = {};
  try { v = JSON.parse(e && e.VacacionesPrevias || '{}') || {}; } catch (err) { v = {}; }
  return Object.keys(v).filter(k => /^\d+$/.test(k)).reduce((s, k) => s + num(v[k]), 0);
}

/**
 * Puntaje del empleado del mes con los pesos de Ajustes (v4.2.1).
 * - Sin evaluación de desempeño del mes: devuelve null (no entra al ranking; RRHH debe evaluarla primero).
 * - Producción: la del departamento de la persona. Si su departamento no trabajó en pedidos ese mes,
 *   ese peso se reparte entre puntualidad, asistencia y evaluación.
 */
function puntajeMes(r, prod) {
  if (r.evalProm === null || r.evalProm === undefined) return null;
  const w = pesosDelMes();
  const partes = [[r.pctPuntualidad ?? 0, w.puntualidad], [r.pctAsistencia ?? 100, w.asistencia], [r.evalProm, w.evaluacion]];
  if (prod !== null && prod !== undefined) partes.push([prod, w.produccion]);
  const total = partes.reduce((s, [, p]) => s + p, 0) || 1;
  return partes.reduce((s, [v, p]) => s + v * p, 0) / total;
}

/** Pesos configurados en Ajustes (o los de fábrica si la sesión es de un servidor viejo). */
function pesosDelMes() {
  return S.sesion.pesosMes || { puntualidad: 30, asistencia: 20, evaluacion: 25, produccion: 25 };
}

/** Texto de la fórmula para mostrarlo encima del ranking: "Ranking: 25% puntualidad + …". */
function textoFormulaMes(w = pesosDelMes()) {
  const partes = [[w.puntualidad, 'puntualidad'], [w.asistencia, 'asistencia'], [w.evaluacion, 'evaluación de desempeño'], [w.produccion, 'producción del departamento']]
    .filter(([p]) => p > 0).map(([p, t]) => `${p}% ${t}`);
  return `Ranking del mes: ${partes.join(' + ')}. Solo entra quien sigue contratado, tiene al menos 12 días de asistencia y cuenta con evaluación del mes.`;
}

/** Lista corta de quienes no entran al ranking porque les falta la evaluación del mes. */
function faltaEvaluarHTML(nombres, que = 'personas') {
  if (!nombres.length) return '';
  const lista = nombres.slice(0, 8).map(esc).join(', ') + (nombres.length > 8 ? ` y ${nombres.length - 8} más` : '');
  return `<div class="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
    <b>Falta evaluar (${nombres.length} ${que}):</b> ${lista}.
    ${esRRHH() ? '<button type="button" data-acc="nav" data-sec="evaluaciones" class="font-semibold underline">Ir a Desempeño</button>' : ''}</div>`;
}

/**
 * Producción de una persona ({email}) o de un departamento ({dep}) en un período:
 * etapas aprobadas, rechazos de RRHH y pérdidas de material. Puntaje 0–100 (null si no trabajó en pedidos).
 */
function produccionDe({ email = '', dep = '' }, desde, hasta) {
  const enRango = f => { const d = String(f || '').slice(0, 10); return d >= desde && d <= hasta; };
  const mio = x => email ? String(x.por || '').toLowerCase() === String(email).toLowerCase() : normalizar(x.dep) === normalizar(dep);
  let aprobadas = 0, rechazos = 0, perdidas = 0;
  (S.ped?.pedidos || []).forEach(p => {
    (p.Etapas || []).forEach(et => { if (et.estado === 'Listo' && mio(et) && enRango(et.revisado || et.fin)) aprobadas++; });
    (p.Errores || []).forEach(e => { if (mio(e) && enRango(e.fecha)) { rechazos++; if (e.perdida) perdidas++; } });
  });
  const total = aprobadas + rechazos;
  return { aprobadas, rechazos, perdidas, puntaje: total ? Math.max(0, 100 * aprobadas / total - 10 * perdidas) : null };
}

/** Texto corto de las encuestas de clientes en la producción: " · clientes: 2 buenas, 1 mala". */
function textoClientes(prod) {
  const partes = [];
  if (prod.buenas) partes.push(`${prod.buenas} buena${prod.buenas === 1 ? '' : 's'}`);
  if (prod.malas) partes.push(`${prod.malas} mala${prod.malas === 1 ? '' : 's'}`);
  return partes.length ? ` · encuestas de clientes: ${partes.join(', ')}` : '';
}

/* ---------- Vacaciones disfrutadas antes del sistema ---------- */
async function formVacPrevias(id) {
  let d;
  try { d = await api('expediente', { id }, { texto: 'Cargando…' }); } catch (e) { return toast(e.message, 'error'); }
  const e = d.empleado, v = saldoVacaciones(e, d.permisos);
  let previas = {};
  try { previas = JSON.parse(e.VacacionesPrevias || '{}') || {}; } catch (err) { previas = {}; }
  const ing = aFecha(e.FechaIngreso);
  const filas = Array.from({ length: v ? v.anios : 0 }, (_, i) => {
    const k = i + 1, max = Math.min(15 + i, 30), y = ing.getFullYear() + i;
    return `<div class="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-2">
      <div class="flex-1 min-w-0"><p class="text-sm font-semibold text-slate-800">${y}–${y + 1} <span class="text-slate-400 font-normal">· año ${k}</span></p><p class="text-xs text-slate-500">Le corresponden ${max} días</p></div>
      <input name="vp_${k}" type="number" min="0" max="${max}" inputmode="numeric" class="campo w-20 text-center" value="${num(previas[k]) || ''}" placeholder="0">
      <button type="button" data-acc="vp-todo" data-k="${k}" data-max="${max}" class="btn-sec btn-sm">Todo</button></div>`;
  }).join('');
  abrirModal({
    titulo: `Vacaciones antes del sistema · ${nombreCompleto(e)}`,
    ancho: 'sm:max-w-lg',
    cuerpo: `<form id="f-vp" data-id="${esc(e.ID)}" class="space-y-3" onsubmit="return false">
      <p class="text-sm text-slate-600">Indica cuántos días ya disfrutó en cada año de servicio, antes de usar la app. Se descuentan de su saldo, que también ve en su teléfono.</p>
      ${filas || '<p class="text-sm text-slate-400">Todavía no cumple su primer año de servicio.</p>'}
      <div><label class="etiqueta">Nota (opcional)</label><input name="nota" class="campo" maxlength="300" value="${esc(previas.nota || '')}" placeholder="Ej.: según el libro de vacaciones"></div>
    </form>`,
    pie: `<button data-acc="cancelar-modal" class="btn-sec">Cancelar</button><button data-acc="guardar-vp" class="btn-primario"><i data-lucide="refresh-cw" class="w-4 h-4"></i>Guardar y recalcular saldo</button>`
  });
}

async function guardarVacPrevias() {
  const f = $('#f-vp');
  const periodos = {};
  $$('input[name^="vp_"]', f).forEach(i => { if (num(i.value) > 0) periodos[i.name.slice(3)] = num(i.value); });
  try {
    const r = await api('guardarVacacionesPrevias', { empleadoId: f.dataset.id, periodos, nota: f.nota.value }, { texto: 'Recalculando saldo…' });
    toast(`Saldo recalculado: ${r.saldo.pendientes} día(s) pendientes.`, 'ok');
    const i = S.empleados.findIndex(x => x.ID === r.empleado.ID); if (i >= 0) S.empleados[i] = Object.assign(S.empleados[i], r.empleado);
    cerrarModal(); verExpediente(f.dataset.id, 'permisos');
  } catch (e) { toast(e.message, 'error', 7000); }
}

/* ---------- Consulta de horas extra ---------- */
/** Tarjeta en Trámites: el colaborador pide conocer su saldo; RRHH decide si lo comparte. */
function pintarMisHorasExtra() {
  const el = $('#mc-horas-extra');
  const hx = S.misHx || [];
  const pend = hx.find(x => x.Estado === 'Pendiente');
  el.innerHTML = `<div class="tarjeta">
    <div class="px-5 py-4 flex items-center justify-between gap-3 ${hx.length ? 'border-b border-slate-100' : ''}">
      <div class="flex items-center gap-3 min-w-0"><span class="h-11 w-11 rounded-xl bg-navy-50 text-navy-700 flex items-center justify-center shrink-0"><i data-lucide="timer" class="w-5 h-5"></i></span>
        <div class="min-w-0"><p class="font-semibold text-slate-800">Consulta por período</p><p class="text-xs text-slate-500">Pide a RRHH que te comparta un período.</p></div></div>
      ${pend ? '<span class="insignia bg-amber-100 text-amber-700 shrink-0">En revisión</span>' : '<button data-acc="pedir-hx" class="btn-primario btn-sm shrink-0">Consultar</button>'}</div>
    <div class="divide-y divide-slate-100">${hx.filter(x => x.Estado !== 'Pendiente').slice(0, 3).map(x => `<div class="px-5 py-3">
      ${x.Estado === 'Respondida' ? `<p class="text-sm"><b class="text-marca-700 text-lg">${fmtMin(x.Minutos)}</b> <span class="text-slate-500">${esc(x.EstadoPago || '')}</span></p>
        <p class="text-xs text-slate-500">Del ${esc(fmtFecha(x.Desde))} al ${esc(fmtFecha(x.Hasta))}</p>`
        : `<p class="text-sm text-slate-600">No compartida: ${esc(x.Comentario)}</p>`}
      <p class="text-[11px] text-slate-400 mt-0.5">Respondida el ${esc(String(x.Resuelto).slice(0, 10))}</p></div>`).join('')}</div></div>`;
  iconos();
}

async function pedirHorasExtra() {
  const motivo = await dialogo({ titulo: 'Consultar mis horas extra', mensaje: 'RRHH elegirá las fechas y te avisará por aquí. Puedes indicar el motivo (opcional).', boton: 'Enviar', conTexto: true, opcional: true, placeholder: 'Ej.: quiero consultar la semana anterior' });
  if (motivo === null || motivo === false) return;
  try { await api('pedirConsultaExtra', { motivo: motivo || '' }, { texto: 'Enviando…' }); toast('Listo: RRHH te responderá pronto.', 'ok'); cargarTramites(); }
  catch (e) { toast(e.message, 'error'); }
}

/** Muestra las consultas junto con el corte semanal en Horas extra. */
function pintarConsultasExtraAdmin() {
  renderTabla('hx-tabla', 't-horas-extra', [
    { t: 'Persona', v: c => `<b>${esc(nombreCompleto(empPorId(c.EmpleadoID)) || c.EmpleadoID)}</b><div class="text-xs text-slate-500">${esc(empPorId(c.EmpleadoID)?.Departamento || '')}</div>`, s: c => nombreCompleto(empPorId(c.EmpleadoID)), c: c => nombreCompleto(empPorId(c.EmpleadoID)) },
    { t: 'Motivo', v: c => esc(c.Motivo || '—'), c: c => c.Motivo },
    { t: 'Solicitada', v: c => esc(String(c.Solicitado).slice(0, 16)), s: c => c.Solicitado, c: c => c.Solicitado },
    { t: 'Período compartido', v: c => c.Estado === 'Respondida' ? `<b>${fmtMin(c.Minutos)}</b><div class="text-xs">${fmtFecha(c.Desde)} al ${fmtFecha(c.Hasta)}</div>` : '—' },
    { t: 'Estado', v: c => `<span class="insignia ${c.Estado === 'Pendiente' ? 'bg-amber-100 text-amber-700' : c.Estado === 'Respondida' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}">${esc(c.Estado)}</span>`, s: c => c.Estado, c: c => c.Estado },
    { t: '', v: c => c.Estado === 'Pendiente' ? `<div class="flex justify-end gap-1 whitespace-nowrap no-print"><button data-acc="hx-compartir" data-id="${esc(c.ID)}" class="solo-rrhh btn-primario btn-sm">Compartir período</button>
      <button data-acc="hx-no" data-id="${esc(c.ID)}" class="solo-rrhh btn-sec btn-sm">No compartir</button></div>` : '', cls: 'text-right' }
  ], S.hx || [], { vacio: 'Nadie ha pedido conocer sus horas extra.' });
}

async function resolverHorasExtra(id, compartir) {
  if (compartir) {
    const hoy = momentoCaracas().fecha, p = S.periodoExtra;
    const desde = p && p.desde <= hoy ? p.desde : hoy, hasta = p && p.hasta <= hoy ? p.hasta : hoy;
    abrirModal({ titulo: 'Compartir horas extra', ancho: 'sm:max-w-lg',
      cuerpo: `<form id="f-hx-compartir" data-id="${esc(id)}" class="space-y-3" onsubmit="return false">
        <p class="text-sm text-slate-500">La persona recibirá las horas y el estado de pago del período elegido.</p>
        <div class="grid grid-cols-2 gap-2">
          <label>Desde <input name="desde" type="date" class="campo" max="${hoy}" value="${desde}" required></label>
          <label>Hasta <input name="hasta" type="date" class="campo" max="${hoy}" value="${hasta}" required></label>
        </div></form>`,
      pie: '<button data-acc="cancelar-modal" class="btn-sec">Cancelar</button><button data-acc="hx-enviar" class="btn-primario">Compartir</button>' });
    return;
  }
  const comentario = await dialogo({ titulo: 'No compartir el período', mensaje: 'La persona verá este motivo.', boton: 'Enviar', conTexto: true, placeholder: 'Motivo' });
  if (comentario) await enviarConsultaExtra({ id, compartir: false, comentario });
}

/** Envía las fechas elegidas para la consulta. */
async function compartirConsultaExtra() {
  const f = $('#f-hx-compartir');
  if (!f.reportValidity()) return;
  if (f.desde.value > f.hasta.value) return toast('La fecha Hasta debe ser igual o posterior a Desde.', 'aviso');
  await enviarConsultaExtra({ id: f.dataset.id, compartir: true, desde: f.desde.value, hasta: f.hasta.value });
}

/** Guarda la respuesta y actualiza la lista de consultas. */
async function enviarConsultaExtra(datos) {
  try {
    await api('resolverConsultaExtra', datos, { texto: 'Guardando…' });
    if (datos.compartir) cerrarModal();
    toast(datos.compartir ? 'Período compartido.' : 'Respuesta enviada.', 'ok');
    await cargarConsultasExtraAdmin();
  } catch (e) { toast(e.message, 'error'); }
}

/** Carga las consultas y el corte al entrar en la sección dedicada. */
function cargarHorasExtraAdmin() {
  return Promise.all([cargarPeriodoExtra(), cargarConsultasExtraAdmin()]);
}

/** Carga las solicitudes del personal y actualiza su insignia. */
async function cargarConsultasExtraAdmin() {
  try {
    if (!S.empleados.length) await asegurarCatalogo();
    S.hx = await api('consultasExtra', {}, { silencioso: true });
    S.sesion.consultasExtraPendientes = S.hx.filter(c => c.Estado === 'Pendiente').length;
    aplicarPendientes();
    pintarConsultasExtraAdmin();
  } catch (e) { toast(e.message, 'error'); }
}

/** Consulta el período elegido y evita que una respuesta anterior reemplace a la última. */
async function cargarPeriodoExtra(desde = $('#hx-semana').value) {
  const consulta = S.consultaPeriodoExtra = (S.consultaPeriodoExtra || 0) + 1;
  $('#hx-corte-estado').textContent = 'Cargando período…';
  $('#hx-cerrar-corte').disabled = true;
  $('#hx-pago-tabla').innerHTML = '';
  $('#hx-formula').textContent = '';
  S.periodoExtra = null;
  try {
    const p = await api('horasExtraPeriodo', { desde }, { silencioso: true });
    if (S.consultaPeriodoExtra === consulta) pintarPeriodoExtra(p);
  } catch (e) {
    if (S.consultaPeriodoExtra === consulta) $('#hx-corte-estado').textContent = e.message;
  }
}

/** Muestra tarifas, minutos, monto congelado y pago por persona. */
function pintarPeriodoExtra(p) {
  S.periodoExtra = p;
  $('#hx-semana').value = p.desde;
  const sinSalario = p.personas.some(f => f.TotalCentavos === '');
  $('#hx-cerrar-corte').disabled = !p.puedeCerrar || sinSalario;
  const rango = `${fmtFecha(p.desde)} al ${fmtFecha(p.hasta)} · Pago previsto ${fmtFecha(p.fechaPago)}`;
  const estado = p.historico ? 'Pagado por regla del panel' : p.corte ? 'Corte confirmado el ' + fmtFecha(p.corte.slice(0, 10)) + ' a las ' + fmtHora(p.corte.slice(11))
    : p.ventanaSalidaAbierta ? 'El corte se habilita después de las 05:00 de Caracas'
    : sinSalario ? 'Completa los salarios semanales pendientes para cerrar' : p.puedeCerrar ? 'Pendiente de confirmar el corte' : 'Período en curso';
  $('#hx-corte-estado').textContent = rango + ' · ' + estado;
  $('#hx-formula').textContent = p.historico ? '' : `Salario semanal ÷ ${p.diasSemanales} días ÷ ${p.horasDiarias} horas. Extra diurna: ordinaria × 1,30. Extra nocturna: diurna × 1,50 (7:00 p. m.–5:00 a. m.).`;
  const dinero = centavos => centavos === '' || centavos === undefined ? '—'
    : (num(centavos) / 100).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ' + esc(p.moneda);
  renderTabla('hx-pago-tabla', 't-pago-extra', [
    { t: 'Persona', v: f => esc(f.Nombre) },
    { t: 'Salario semanal', v: f => f.SalarioSemanal === '' ? 'Por completar' : num(f.SalarioSemanal).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 12 }) + ' ' + esc(p.moneda) },
    { t: 'Tarifa ordinaria', v: f => dinero(f.OrdinariaCentavos) },
    { t: 'Tarifa diurna', v: f => dinero(f.DiurnaCentavos) },
    { t: 'Tarifa nocturna', v: f => dinero(f.NocturnaCentavos) },
    { t: 'Minutos diurnos', v: f => fmtNum(f.MinDiurnos) },
    { t: 'Minutos nocturnos', v: f => fmtNum(f.MinNocturnos) },
    { t: 'Total', v: f => `<b>${dinero(f.TotalCentavos)}</b>` },
    { t: 'Estado', v: f => f.PagadoEn ? 'Pagado · ' + fmtFecha(f.PagadoEn.slice(0, 10)) : p.corte ? 'Pendiente de pago' : 'Pendiente de corte' },
    { t: '', v: f => p.corte && !f.PagadoEn ? `<button data-acc="hx-pagar" data-id="${esc(f.ID)}" class="btn-primario btn-sm solo-rrhh">Marcar como pagado</button>` : '' }
  ], p.personas, { pie: false, vacio: p.historico ? 'Los períodos anteriores al 05/12/2026 se consideran pagados.' : 'No hay horas extra reconocidas para este período.' });
}

/** Confirma el corte mostrado y vuelve a cargar el cálculo si cambió antes de guardar. */
async function cerrarCorteExtra() {
  const p = S.periodoExtra;
  if (!p?.puedeCerrar) return;
  if (!await confirmar(`Se fijarán las horas, tarifas y montos del ${fmtFecha(p.desde)} al ${fmtFecha(p.hasta)}. Las correcciones posteriores quedan fuera de este pago.`,
    { titulo: '¿Confirmar corte de horas extra?', boton: 'Confirmar corte', peligro: false })) return;
  try {
    const r = await api('cerrarCorteExtra', { desde: p.desde, huella: p.huella });
    if ($('#hx-semana').value === p.desde) pintarPeriodoExtra(r);
    toast('Corte confirmado.', 'ok');
  } catch (e) {
    toast(e.message, 'error');
    if ($('#hx-semana').value === p.desde) cargarPeriodoExtra(p.desde);
  }
}

/** Confirma que se pagó el monto completo del corte para esta persona. */
async function marcarPagoExtra(id) {
  const p = S.periodoExtra, f = p?.personas.find(x => x.ID === id);
  if (!f || f.PagadoEn) return;
  if (!await confirmar(`Se registrará el pago completo de ${f.Nombre} para este período.`,
    { titulo: '¿Marcar como pagado?', boton: 'Marcar como pagado', peligro: false })) return;
  try {
    const r = await api('marcarPagoExtra', { id });
    if ($('#hx-semana').value === p.desde) pintarPeriodoExtra(r);
    toast('Pago registrado.', 'ok');
  } catch (e) { toast(e.message, 'error'); }
}

/* ---------- Revisión de RRHH en los pedidos ---------- */
/** Revisa la misma entrega que se mostró al abrir el pedido. */
async function revisarPedido(id, aprobar) {
  const x = S.ped?.pedidos.find(p => p.ID === id);
  if (!x) return;
  const et = etapaActual(x), enviado = et?.enviado || '';
  if (aprobar) {
    try { const r = await api('revisarPedido', { id, aprobar: true, etapa: x.EtapaActual, enviado }, { texto: 'Aprobando…' }); toast(r.Estado === 'Listo para entregar' ? 'Aprobado: Ventas ya puede avisar al cliente.' : `Aprobado: pasó a ${etapaActual(r)?.dep}.`, 'ok'); cerrarModal(); cargarPedidos(); }
    catch (e) { toast(e.message, 'error'); }
    return;
  }
  abrirModal({
    titulo: `Rechazar trabajo · ${x ? x.Numero + ' · ' + etapaActual(x)?.dep : ''}`,
    ancho: 'sm:max-w-lg',
    cuerpo: `<form id="f-rev" data-id="${esc(id)}" data-etapa="${x.EtapaActual}" data-enviado="${esc(enviado)}" class="space-y-4" onsubmit="return false">
      <p class="text-sm text-slate-600">El trabajo vuelve a <b>${esc(x ? etapaActual(x)?.dep : '')}</b> con tu motivo y cuenta como un error de ese departamento en su producción.</p>
      <div><label class="etiqueta">¿Qué hay que corregir? *</label><textarea name="motivo" rows="3" maxlength="300" class="campo" required placeholder="Ej.: los colores no coinciden con el arte aprobado"></textarea></div>
      <label class="flex items-start gap-3 rounded-xl border border-slate-200 p-3 cursor-pointer"><input type="checkbox" name="perdida" class="mt-0.5 h-5 w-5 accent-[#C10866]">
        <span><span class="block text-sm font-semibold text-slate-800">Hubo pérdida de material</span><span class="block text-xs text-slate-500">Resta más en la producción del departamento.</span></span></label>
      <div id="rev-det" class="hidden"><label class="etiqueta">¿Qué material se perdió? *</label><input name="detalle" class="campo" maxlength="300" placeholder="Ej.: 2 m de lona y tinta"></div>
    </form>`,
    pie: `<button data-acc="cancelar-modal" class="btn-sec">Cancelar</button><button data-acc="enviar-rechazo" class="btn btn-sm bg-rose-600 text-white hover:bg-rose-700"><i data-lucide="undo-2" class="w-4 h-4"></i>Rechazar y devolver</button>`
  });
  const f = $('#f-rev');
  f.perdida.addEventListener('change', () => $('#rev-det').classList.toggle('hidden', !f.perdida.checked));
}

async function enviarRechazo() {
  const f = $('#f-rev');
  if (!f.reportValidity()) return;
  if (f.perdida.checked && !f.detalle.value.trim()) return toast('Describe qué material se perdió.', 'aviso');
  try {
    await api('revisarPedido', { id: f.dataset.id, etapa: f.dataset.etapa, enviado: f.dataset.enviado, aprobar: false, motivo: f.motivo.value, perdida: f.perdida.checked, detalle: f.detalle.value }, { texto: 'Devolviendo…' });
    toast('Trabajo rechazado: el departamento ya recibió el aviso.', 'ok'); cerrarModal(); cargarPedidos();
  } catch (e) { toast(e.message, 'error'); }
}

/* ---------- "Me falta material" (v4.3: requisiciones con varios renglones) ---------- */
const ESTILO_MATERIAL = { Pendiente: 'bg-amber-100 text-amber-700', 'En compra': 'bg-sky-100 text-sky-700', Resuelto: 'bg-emerald-100 text-emerald-700', Anulada: 'bg-slate-200 text-slate-600' };
const MATERIAL_ABIERTO = ['Pendiente', 'En compra'];
const MAX_RENGLONES_MATERIAL = 20;

async function cargarMaterial() {
  const vigente = iniciarCargaEmp('alertasMaterial');
  try {
    const d = await api('alertasMaterial', {}, { silencioso: true });
    if (!vigente()) return;
    S.mat = d;
    if (!$('#v-marcaje').classList.contains('hidden')) { pintarMaterialEmp(); finalizarCargaEmp('alertasMaterial'); }
    if (S.seccion === 'materiales' && !$('#v-admin').classList.contains('hidden')) pintarMaterialAdmin();
  } catch (e) { if (vigente() && !$('#v-marcaje').classList.contains('hidden')) finalizarCargaEmp('alertasMaterial', e); }
}

/** Renglones de una requisición (las alertas viejas llegan del servidor como un solo renglón). */
const renglonesMat = a => (a.Renglones && a.Renglones.length ? a.Renglones : [{ material: a.Material, cantidad: a.Cantidad, urgencia: a.Urgencia, estado: a.Estado, nota: a.Nota }]);

/** Botones de un renglón: compras (En compra / Resuelto) y el departamento que lo pidió (anular si sigue pendiente). */
function botonesRenglon(a, r, i) {
  if (!MATERIAL_ABIERTO.includes(r.estado)) return '';
  const gestiona = S.mat?.gestiona, propia = normalizar(a.Departamento) === normalizar(S.sesion.departamento);
  const b = (estado, txt, cls = 'btn-sec') => `<button data-acc="mover-material" data-id="${esc(a.ID)}" data-renglon="${i}" data-estado="${estado}" class="${cls} btn-sm">${txt}</button>`;
  return [gestiona && r.estado === 'Pendiente' ? b('En compra', '🛒 En compra') : '', gestiona ? b('Resuelto', '✅ Resuelto', 'btn-primario') : '',
    (propia || gestiona) && r.estado === 'Pendiente' ? b('Anulada', 'Ya no hace falta', 'btn-fantasma') : ''].join('');
}

/** Un renglón (material, cantidad, urgencia, estado y nota) con sus botones. */
function renglonMaterialHTML(a, r, i, conBotones = true) {
  const acciones = conBotones ? botonesRenglon(a, r, i) : '';
  return `<div class="py-2 first:pt-0 last:pb-0">
    <div class="flex items-start justify-between gap-2"><div class="min-w-0">
      <p class="text-sm font-semibold ${r.estado === 'Anulada' ? 'text-slate-400 line-through' : 'text-slate-800'} envolver">${r.urgencia === 'Urgente' ? '🚨 ' : ''}${esc(r.material)}</p>
      <p class="text-xs text-slate-500">${r.cantidad ? esc(r.cantidad) : 'Sin cantidad'}${r.nota ? ' · ' + esc(r.nota) : ''}</p></div>
      <span class="insignia shrink-0 ${ESTILO_MATERIAL[r.estado] || ''}">${esc(r.estado)}</span></div>
    ${acciones ? `<div class="mt-1.5 flex flex-wrap gap-2">${acciones}</div>` : ''}</div>`;
}

/** Tarjeta de una requisición en la pestaña Trabajo: número, departamento y sus renglones. */
function filaMaterial(a) {
  const rs = renglonesMat(a);
  const abiertos = rs.filter(r => MATERIAL_ABIERTO.includes(r.estado)).length;
  const todo = S.mat?.gestiona && rs.length > 1 && abiertos > 1
    ? `<button data-acc="mover-material" data-id="${esc(a.ID)}" data-renglon="" data-estado="Resuelto" class="btn-fantasma btn-sm">✅ Resolver todo</button>` : '';
  return `<div class="px-4 py-3">
    <div class="flex items-start justify-between gap-2 mb-2"><div class="min-w-0"><p class="text-xs font-bold text-marca-700">${esc(a.Numero)} · ${esc(a.Departamento)}${a.Urgencia === 'Urgente' ? ' · <span class="text-rose-600">🚨 Urgente</span>' : ''}</p>
      <p class="text-xs text-slate-500">${esc(String(a.Creado).slice(0, 16))}${rs.length > 1 ? ` · ${rs.length} materiales` : ''}</p></div>
      <span class="insignia shrink-0 ${ESTILO_MATERIAL[a.Estado] || ''}">${esc(a.Estado)}</span></div>
    <div class="rounded-xl border border-slate-100 px-3 py-2 divide-y divide-slate-100">${rs.map((r, i) => renglonMaterialHTML(a, r, i)).join('')}</div>
    ${todo ? `<div class="mt-2 flex justify-end">${todo}</div>` : ''}</div>`;
}

/** Tarjeta en la pestaña Trabajo. */
function pintarMaterialEmp() {
  const el = $('#mc-material');
  if (!S.sesion.empleadoId) { el.innerHTML = ''; return; }
  const l = (S.mat?.alertas || []).filter(a => S.mat.gestiona || MATERIAL_ABIERTO.includes(a.Estado) || String(a.Actualizado).slice(0, 10) >= sumarDias(hoyStr(), -7));
  el.innerHTML = `<div class="tarjeta">
    <div class="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
      <div class="min-w-[11rem] flex-1"><h3 class="titulo-tarjeta">Requisiciones</h3><p class="text-xs text-slate-400">${S.mat?.gestiona ? 'Requisiciones de los departamentos para compras' : 'Avisa a compras lo que le falta a tu departamento'}</p></div>
      <div class="flex justify-end gap-2 shrink-0 ml-auto">
        <button data-acc="imprimir-material" class="btn-sec btn-sm" title="Imprimir listado"><i data-lucide="printer" class="w-4 h-4"></i></button>
        <button data-acc="nuevo-material" class="btn-primario btn-sm"><i data-lucide="plus" class="w-4 h-4"></i>Me falta material</button></div></div>
    <div class="divide-y divide-slate-100">${l.length ? l.slice(0, 15).map(filaMaterial).join('') : '<p class="px-5 py-4 text-sm text-slate-400">Sin alertas de material.</p>'}</div></div>`;
  iconos();
}

/** Renglón del formulario: qué material, cuánto y qué tan urgente. */
const filaFormMaterialHTML = () => `<div data-renglon class="rounded-xl border border-slate-200 p-3 space-y-2">
    <div class="flex items-start gap-2"><span data-num class="etapa-punto bg-navy-900 text-white shrink-0 mt-1.5">1</span>
      <textarea name="material" rows="2" maxlength="300" class="campo flex-1" placeholder="Ej.: tinta magenta para el plotter"></textarea>
      <button type="button" data-acc="mat-quitar" class="btn-fantasma btn-sm text-rose-600 shrink-0 mt-1" title="Quitar este material"><i data-lucide="x" class="w-4 h-4"></i></button></div>
    <div class="grid grid-cols-2 gap-2 pl-9"><input name="cantidad" class="campo" maxlength="60" placeholder="Cantidad (ej.: 2 litros)" aria-label="Cantidad aproximada">
      <select name="urgencia" class="campo" aria-label="Urgencia"><option>Normal</option><option value="Urgente">🚨 Urgente</option></select></div></div>`;

/** Numera los renglones y oculta "Quitar" cuando queda uno solo. */
function renumerarMaterial() {
  const filas = $$('#mat-renglones [data-renglon]');
  filas.forEach((f, i) => { $('[data-num]', f).textContent = i + 1; $('[data-acc="mat-quitar"]', f).classList.toggle('invisible', filas.length === 1); });
  const mas = $('[data-acc="mat-agregar"]');
  if (mas) mas.classList.toggle('hidden', filas.length >= MAX_RENGLONES_MATERIAL);
}

function formMaterial() {
  const activos = (S.ped?.pedidos || []).filter(p => p.Estado === 'En producción' && p.Etapas.some(et => normalizar(et.dep) === normalizar(S.sesion.departamento)));
  abrirModal({
    titulo: 'Me falta material',
    ancho: 'sm:max-w-lg',
    cuerpo: `<form id="f-mat" class="space-y-4" onsubmit="return false">
      <div><label class="etiqueta">¿Qué material falta? *</label><div id="mat-renglones" class="space-y-2">${filaFormMaterialHTML()}</div>
        <button type="button" data-acc="mat-agregar" class="btn-fantasma btn-sm mt-2"><i data-lucide="plus" class="w-4 h-4"></i>Agregar otro material</button></div>
      ${activos.length ? `<div><label class="etiqueta">¿Para qué pedido? (opcional)</label><select name="pedidoId" class="campo">${opciones([{ v: '', t: 'Ninguno en particular' }].concat(activos.map(p => ({ v: p.ID, t: p.Numero + ' · ' + p.Cliente }))), '')}</select></div>` : ''}
      <p class="text-xs text-slate-500">Todo va en una sola requisición con un número. Le llega un aviso a compras y a RRHH; si algún material es urgente, también un correo. Te avisaremos cuando cada material esté en compra o resuelto.</p>
    </form>`,
    pie: `<button data-acc="cancelar-modal" class="btn-sec">Cancelar</button><button data-acc="enviar-material" class="btn-primario"><i data-lucide="send" class="w-4 h-4"></i>Enviar requisición</button>`
  });
  renumerarMaterial();
}

/** "Agregar otro material": suma un renglón vacío (máximo 20). */
function agregarRenglonMaterial() {
  if ($$('#mat-renglones [data-renglon]').length >= MAX_RENGLONES_MATERIAL) return toast(`Máximo ${MAX_RENGLONES_MATERIAL} materiales por requisición.`, 'aviso');
  $('#mat-renglones').insertAdjacentHTML('beforeend', filaFormMaterialHTML());
  renumerarMaterial(); iconos();
  $$('#mat-renglones [name=material]').pop().focus();
}

function quitarRenglonMaterial(el) {
  if ($$('#mat-renglones [data-renglon]').length <= 1) return;
  el.closest('[data-renglon]').remove();
  renumerarMaterial();
}

async function enviarMaterial() {
  const f = $('#f-mat');
  const renglones = $$('#mat-renglones [data-renglon]').map(r => ({ material: $('[name=material]', r).value.trim(), cantidad: $('[name=cantidad]', r).value.trim(), urgencia: $('[name=urgencia]', r).value }))
    .filter(r => r.material || r.cantidad);
  if (!renglones.length) { $('#mat-renglones [name=material]').focus(); return toast('Escribe qué material hace falta.', 'aviso'); }
  const malo = renglones.findIndex(r => r.material.length < 3);
  if (malo !== -1) return toast(renglones.length === 1 ? 'Escribe qué material hace falta.' : `Escribe qué material hace falta en el renglón ${malo + 1}.`, 'aviso');
  try {
    const r = await api('alertarMaterial', { renglones, pedidoId: f.pedidoId ? f.pedidoId.value : '' }, { texto: 'Enviando requisición…' });
    toast(`Requisición ${r.Numero} enviada a compras${renglones.length > 1 ? ` (${renglones.length} materiales)` : ''}.`, 'ok'); cerrarModal(); cargarMaterial();
  } catch (e) { toast(e.message, 'error'); }
}

/** Cambia el estado de un renglón (o de todos los abiertos si no se indica renglón). */
async function moverMaterial(id, estado, renglon = '') {
  let nota = '';
  if (estado === 'En compra' || estado === 'Resuelto') {
    nota = await dialogo({ titulo: estado === 'En compra' ? 'Material en compra' : renglon === '' ? 'Resolver todos los materiales' : 'Material resuelto', mensaje: 'Puedes dejar una nota para el departamento (opcional).', boton: 'Guardar', conTexto: true, opcional: true, placeholder: estado === 'En compra' ? 'Ej.: llega el jueves' : 'Ej.: entregado en el almacén' });
    if (nota === null || nota === false) return;
  } else if (!await confirmar(renglon === '' ? 'Se anularán todos los materiales abiertos de esta requisición.' : 'Este material se cerrará como anulado.', { titulo: '¿Ya no hace falta?', boton: 'Anular' })) return;
  const datos = { id, estado, nota: nota || '' };
  if (renglon !== '' && renglon !== undefined) datos.renglon = Number(renglon);
  try { await api('moverAlertaMaterial', datos, { texto: 'Guardando…' }); toast('Requisición actualizada.', 'ok'); cargarMaterial(); }
  catch (e) { toast(e.message, 'error'); }
}

/** Panel: sección Material faltante. */
async function cargarMaterialAdmin() {
  if (!S.mat) $('#ma-lista').innerHTML = '<p class="p-5 text-sm text-slate-400 pulso">Cargando alertas…</p>';
  await cargarMaterial();
}

function pintarMaterialAdmin() {
  if (!S.mat || !$('#ma-lista')) return;
  const l = S.mat.alertas;
  const todos = l.flatMap(a => renglonesMat(a));
  $('#ma-resumen').innerHTML = [
    tarjetaKPI('wrench', 'Pendientes', l.filter(a => a.Estado === 'Pendiente').length, 'Requisiciones que esperan a compras', 'ambar'),
    tarjetaKPI('siren', 'Urgentes abiertas', todos.filter(r => r.urgencia === 'Urgente' && MATERIAL_ABIERTO.includes(r.estado)).length, 'Materiales que pueden detener la producción', 'rosa'),
    tarjetaKPI('shopping-cart', 'En compra', todos.filter(r => r.estado === 'En compra').length, 'Materiales que ya se están comprando', 'azul'),
    tarjetaKPI('check-check', 'Resueltas (60 días)', l.filter(a => a.Estado === 'Resuelto').length, 'Requisiciones completas', 'verde')
  ].join('');
  renderTabla('ma-lista', 't-material', [
    { t: 'N.º', v: a => `<b class="text-marca-700">${esc(a.Numero)}</b>`, s: a => a.Numero, c: a => a.Numero },
    { t: 'Departamento', v: a => esc(a.Departamento), s: a => a.Departamento, c: a => a.Departamento },
    { t: 'Materiales', v: a => `<div class="min-w-[260px] divide-y divide-slate-100">${renglonesMat(a).map((r, i) => renglonMaterialHTML(a, r, i, S.mat.gestiona)).join('')}</div>`,
      c: a => renglonesMat(a).map(r => r.material + (r.cantidad ? ' (' + r.cantidad + ')' : '') + ' [' + r.estado + (r.urgencia === 'Urgente' ? ', urgente' : '') + ']').join('; ') },
    { t: 'Urgencia', v: a => a.Urgencia === 'Urgente' ? '<span class="insignia bg-rose-100 text-rose-700">🚨 Urgente</span>' : 'Normal', s: a => a.Urgencia, c: a => a.Urgencia },
    { t: 'Enviada', v: a => esc(String(a.Creado).slice(0, 16)), s: a => a.Creado, c: a => a.Creado },
    { t: 'Estado', v: a => `<span class="insignia ${ESTILO_MATERIAL[a.Estado] || ''}">${esc(a.Estado)}</span>${a.Nota ? `<div class="text-xs text-slate-500 mt-1">${esc(a.Nota)}</div>` : ''}`, s: a => a.Estado, c: a => a.Estado },
    { t: '', v: a => MATERIAL_ABIERTO.includes(a.Estado) && S.mat.gestiona && renglonesMat(a).filter(r => MATERIAL_ABIERTO.includes(r.estado)).length > 1
      ? `<div class="flex justify-end whitespace-nowrap no-print"><button data-acc="mover-material" data-id="${esc(a.ID)}" data-renglon="" data-estado="Resuelto" class="btn-sec btn-sm">Resolver todo</button></div>` : '', cls: 'text-right' }
  ], l, { vacio: 'Ningún departamento ha reportado material faltante.' });
  // v4.3: cuenta las requisiciones con al menos un material pendiente (igual que el servidor)
  S.sesion.materialPendiente = l.filter(a => a.Estado === 'Pendiente' || (a.Estado === 'En compra' && renglonesMat(a).some(r => r.estado === 'Pendiente'))).length;
  aplicarPendientes();
}

/* ---------- v4.3: listado de material para imprimir (por departamento y fechas) ---------- */
/** ¿Puede imprimir cualquier departamento? (RRHH, Dirección y compras; los demás, solo el suyo) */
const imprimeTodoMaterial = () => S.sesion.rol !== 'EMPLEADO' || !!S.sesion.recibeMaterial;

function formImprimirMaterial() {
  const hoy = hoyStr(), todo = imprimeTodoMaterial();
  const deps = todo ? (S.sesion.departamentos || [...new Set((S.mat?.alertas || []).map(a => a.Departamento))].sort((a, b) => a.localeCompare(b, 'es'))) : [S.sesion.departamento];
  abrirModal({
    titulo: 'Listado de material',
    ancho: 'sm:max-w-5xl',
    cuerpo: `<div class="no-print grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
        <div class="col-span-2 sm:col-span-1"><label class="etiqueta">Departamento</label><select id="mt-depto" class="campo" ${todo ? '' : 'disabled'}>${todo ? opciones(deps, '', 'Todos los departamentos') : opciones(deps, deps[0])}</select></div>
        <div><label class="etiqueta">Desde</label><input id="mt-desde" type="date" class="campo" value="${esc(sumarDias(hoy, -30))}" max="${esc(hoy)}"></div>
        <div><label class="etiqueta">Hasta</label><input id="mt-hasta" type="date" class="campo" value="${esc(hoy)}" max="${esc(hoy)}"></div>
      </div>
      <p class="no-print text-xs text-slate-500 mb-3">Primero los materiales urgentes, luego los pendientes, los que están en compra y al final los resueltos (los anulados aparecen tachados al final). Para guardarlo como PDF: pulsa <b>Imprimir / Guardar PDF</b> y en "Destino" elige <b>Guardar como PDF</b>.</p>
      <div id="mt-hoja" class="hoja-impresion rounded-xl border border-slate-200 p-4 sm:p-7"><p class="text-sm text-slate-400 pulso">Cargando…</p></div>`,
    pie: `<button data-acc="cancelar-modal" class="btn-sec">Cerrar</button><button data-acc="imprimir-planilla" class="btn-primario"><i data-lucide="printer" class="w-4 h-4"></i>Imprimir / Guardar PDF</button>`
  });
  ['#mt-depto', '#mt-desde', '#mt-hasta'].forEach(id => $(id).addEventListener('change', pintarListadoMaterial));
  pintarListadoMaterial();
}

/** Pide al servidor los renglones del rango y dibuja la hoja (encabezado con logo, resumen, tabla y firmas). */
async function pintarListadoMaterial() {
  const cont = $('#mt-hoja');
  if (!cont) return;
  const desde = $('#mt-desde').value, hasta = $('#mt-hasta').value;
  if (!desde || !hasta) return;
  if (desde > hasta) { cont.innerHTML = '<p class="text-sm text-rose-600">La fecha "Desde" debe ser anterior o igual a "Hasta".</p>'; return; }
  let d;
  try { d = await api('reporteMaterial', { departamento: $('#mt-depto').value, desde, hasta }, { silencioso: true }); }
  catch (e) { cont.innerHTML = `<p class="text-sm text-rose-600">${esc(e.message)}</p>`; return; }
  if (!$('#mt-hoja')) return;
  const chip = (t, v) => `<div class="rounded-xl border border-slate-200 px-3 py-2"><p class="text-[10px] font-semibold uppercase tracking-wide text-slate-500">${t}</p><p class="text-lg font-extrabold text-slate-900 tabular-nums">${v}</p></div>`;
  const filas = d.renglones.map(r => `<tr class="${r.estado === 'Anulada' ? 'mt-anulada' : ''}">
      <td><b>${esc(r.numero)}</b></td><td>${esc(fmtFechaCorta(r.fecha.slice(0, 10)))}<span class="block text-[10px] text-slate-400">${esc(r.fecha.slice(11, 16))}</span></td>
      <td class="envolver">${esc(r.solicitante)}${d.departamento ? '' : `<span class="block text-[10px] text-slate-400">${esc(r.departamento)}</span>`}</td>
      <td class="envolver"><b>${esc(r.material)}</b></td><td class="envolver">${esc(r.cantidad || '—')}</td>
      <td>${r.urgencia === 'Urgente' ? '<b class="text-rose-700">🚨 Urgente</b>' : 'Normal'}</td><td>${esc(r.estado)}</td><td class="envolver">${esc(r.nota || '')}</td></tr>`).join('');
  cont.innerHTML = `<div class="flex flex-wrap items-start justify-between gap-4 pb-4 mb-4 border-b-2 border-navy-900">
      <div class="flex items-center gap-3"><img src="logo.png" alt="" class="h-12 w-12 object-contain">
        <div><p class="text-lg font-extrabold text-navy-900 leading-tight">Sumanpek, C.A.</p><p class="text-xs text-slate-500">Material faltante · Requisiciones a compras</p></div></div>
      <div class="text-right"><p class="font-extrabold text-slate-900">Listado de material</p><p class="text-sm text-slate-600">${esc(d.departamento || 'Todos los departamentos')} · del ${esc(fmtFecha(d.desde))} al ${esc(fmtFecha(d.hasta))}</p>
        <p class="text-[11px] text-slate-400">Generado el ${esc(new Date().toLocaleString('es-VE'))}</p></div></div>
    <div class="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-4">${chip('Urgentes abiertos', d.resumen.urgentes)}${chip('Pendientes', d.resumen.pendientes)}${chip('En compra', d.resumen.enCompra)}${chip('Resueltos', d.resumen.resueltos)}${chip('Total', d.resumen.total)}</div>
    <div class="overflow-x-auto"><table class="rep-tabla pl-tabla mt-tabla"><thead><tr><th>N.º</th><th>Fecha</th><th>Solicitante</th><th>Material</th><th>Cantidad</th><th>Urgencia</th><th>Estado</th><th>Nota</th></tr></thead>
      <tbody>${filas || '<tr><td colspan="8" class="text-center text-slate-400 py-6">No hay requisiciones en estas fechas.</td></tr>'}</tbody></table></div>
    <div class="rep-firma grid grid-cols-2 gap-10 mt-14">${['Jefe(a) del departamento', 'Compras'].map(f => `<div class="text-center"><div class="border-t border-slate-400 pt-1 text-xs text-slate-600">${f}</div></div>`).join('')}</div>
    <p class="text-[10px] text-slate-400 mt-6 text-center">Sumanpek App · © Anabel Martínez RRHH · Fechas según el día en que se envió cada requisición.</p>`;
}

/* ---------- v4.3: encuesta de satisfacción a clientes ---------- */
const CARITAS = [{ e: '😞', t: 'Muy malo' }, { e: '🙁', t: 'Malo' }, { e: '😐', t: 'Normal' }, { e: '🙂', t: 'Bueno' }, { e: '😄', t: 'Excelente' }];
const caritaTxt = n => (CARITAS[Number(n) - 1] ? `${CARITAS[Number(n) - 1].e} ${CARITAS[Number(n) - 1].t}` : '—');
const colorCarita = n => (n <= 2 ? 'text-rose-700' : n === 3 ? 'text-slate-600' : 'text-emerald-700');

/** ¿Esta persona puede enviar la encuesta del pedido? (Ventas o RRHH, con el pedido entregado y la encuesta abierta) */
function puedeEnviarEncuesta(x) {
  const s = S.sesion;
  return x.Estado === 'Entregado' && x.EncuestaCliente?.estado === 'abierta' && s.rol !== 'DIRECCION' && (s.rol === 'RRHH' || x.CreadoPor === s.email || s.puedeCrearPedidos);
}

/** Línea corta con el estado de la encuesta (en la tarjeta del pedido). */
function lineaEncuestaCliente(x) {
  const enc = x.EncuestaCliente;
  if (!enc || (x.Estado !== 'Entregado' && enc.estado !== 'respondida')) return '';
  if (enc.estado === 'respondida') return `<p class="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800">⭐ Encuesta del cliente: <b>${esc(fmtNum(enc.promedio))} de 5</b> · ${Object.keys(enc.respuestas).map(d => `${esc(d)} ${CARITAS[enc.respuestas[d] - 1]?.e || ''}`).join(' · ')}</p>`;
  if (enc.estado === 'abierta' && enc.enviada) return `<p class="mt-2 text-xs text-slate-500">📨 Encuesta enviada el ${esc(fmtFechaCorta(String(enc.enviada).slice(0, 10)))} · esperando respuesta</p>`;
  if (enc.estado === 'vencida') return '<p class="mt-2 text-xs text-slate-400">Encuesta vencida sin respuesta</p>';
  return '';
}

/** Bloque del detalle del pedido: cada departamento con su carita y las observaciones del cliente. */
function detalleEncuestaCliente(x) {
  const enc = x.EncuestaCliente;
  if (!enc || enc.estado !== 'respondida') return lineaEncuestaCliente(x);
  return `<div><p class="etiqueta">Encuesta del cliente · respondida el ${esc(String(enc.respondida).slice(0, 16))}</p>
    <div class="rounded-xl border border-slate-200 divide-y divide-slate-100">${enc.departamentos.map(d => `<div class="flex justify-between gap-3 px-4 py-2 text-sm"><span>${esc(d)}</span><b class="${colorCarita(enc.respuestas[d])}">${esc(caritaTxt(enc.respuestas[d]))}</b></div>`).join('')}</div>
    ${enc.observaciones ? `<p class="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700 whitespace-pre-line">“${esc(enc.observaciones)}”</p>` : ''}</div>`;
}

/** "Enviar encuesta": pide el link al servidor y abre WhatsApp con el mensaje listo para el cliente. */
async function enviarEncuestaCliente(id) {
  const ventana = window.open('about:blank', '_blank');   // se abre antes de esperar al servidor para que el teléfono no la bloquee
  try {
    const r = await api('enlaceEncuestaCliente', { id }, { texto: 'Preparando la encuesta…' });
    const url = `https://wa.me/${r.telefonoWa || ''}?text=${encodeURIComponent(r.mensaje)}`;
    if (ventana) ventana.location.href = url; else location.href = url;
    toast(r.telefonoWa ? 'Se abrió WhatsApp con el mensaje para el cliente.' : 'El pedido no tiene teléfono: elige el chat del cliente en WhatsApp.', 'ok', 6000);
    cargarPedidos();
  } catch (e) { if (ventana) ventana.close(); toast(e.message, 'error', 7000); }
}

/** "Copiar link": para enviarlo por otro medio. */
async function copiarEncuestaCliente(id) {
  try {
    const r = await api('enlaceEncuestaCliente', { id }, { texto: 'Preparando la encuesta…' });
    try { await navigator.clipboard.writeText(r.mensaje); toast('Mensaje con el link copiado: pégalo en el chat del cliente.', 'ok', 6000); }
    catch (e) { await dialogo({ titulo: 'Link de la encuesta', mensaje: 'Cópialo y envíalo al cliente:', conTexto: true, valor: r.mensaje, boton: 'Listo', opcional: true }); }
    cargarPedidos();
  } catch (e) { toast(e.message, 'error', 7000); }
}

/** RRHH y Dirección: resultados de la encuesta a clientes (promedio por departamento y lista de respuestas). */
function verEncuestasClientes() {
  const hoy = hoyStr();
  abrirModal({
    titulo: 'Encuesta a clientes',
    ancho: 'sm:max-w-3xl',
    cuerpo: `<div class="grid grid-cols-2 gap-3 mb-4">
        <div><label class="etiqueta">Desde</label><input id="ec-desde" type="date" class="campo" value="${esc(sumarDias(hoy, -90))}" max="${esc(hoy)}"></div>
        <div><label class="etiqueta">Hasta</label><input id="ec-hasta" type="date" class="campo" value="${esc(hoy)}" max="${esc(hoy)}"></div></div>
      <div id="ec-cuerpo"><p class="text-sm text-slate-400 pulso">Cargando…</p></div>`,
    pie: '<button data-acc="cerrar-modal" class="btn-sec">Cerrar</button>'
  });
  ['#ec-desde', '#ec-hasta'].forEach(s => $(s).addEventListener('change', pintarEncuestasClientes));
  pintarEncuestasClientes();
}

async function pintarEncuestasClientes() {
  const cont = $('#ec-cuerpo');
  if (!cont) return;
  let d;
  try { d = await api('encuestasClientes', { desde: $('#ec-desde').value, hasta: $('#ec-hasta').value }, { silencioso: true }); }
  catch (e) { cont.innerHTML = `<p class="text-sm text-rose-600">${esc(e.message)}</p>`; return; }
  if (!$('#ec-cuerpo')) return;
  const barra = g => `<div class="rounded-xl border border-slate-200 p-3">
      <div class="flex items-center justify-between gap-2"><p class="font-semibold text-slate-800 truncate">${esc(g.departamento)}</p><p class="font-extrabold tabular-nums ${colorCarita(Math.round(g.promedio))}">${esc(fmtNum(g.promedio))} <span class="text-xs font-semibold text-slate-400">/ 5</span></p></div>
      <p class="text-xs text-slate-500 mt-1">${g.respuestas} respuesta${g.respuestas === 1 ? '' : 's'} · ${[1, 2, 3, 4, 5].filter(n => g.conteo[n]).map(n => `${CARITAS[n - 1].e} ${g.conteo[n]}`).join(' · ')}</p></div>`;
  cont.innerHTML = `<p class="text-xs text-slate-500 mb-3">Encuestas enviadas sin respuesta en estas fechas: <b>${d.enviadasSinRespuesta}</b>. El cliente califica a Ventas y a cada departamento de su pedido; responde una sola vez.</p>
    ${d.porDepartamento.length ? `<div class="grid sm:grid-cols-2 gap-2 mb-4">${d.porDepartamento.map(barra).join('')}</div>` : '<p class="text-sm text-slate-400 mb-4">Todavía no hay respuestas en estas fechas.</p>'}
    <div class="space-y-2">${d.respuestas.map(x => `<div class="rounded-xl border border-slate-200 px-4 py-3">
      <div class="flex items-start justify-between gap-2"><p class="text-sm"><b class="text-marca-700">${esc(x.Numero)}</b> · ${esc(x.Cliente)}</p><span class="text-xs text-slate-400 shrink-0">${esc(String(x.Respondida).slice(0, 16))}</span></div>
      <p class="text-xs text-slate-600 mt-1">${Object.keys(x.Respuestas).map(k => `${esc(k)}: <b class="${colorCarita(x.Respuestas[k])}">${esc(caritaTxt(x.Respuestas[k]))}</b>`).join(' · ')}</p>
      ${x.Observaciones ? `<p class="text-xs text-slate-500 mt-1 whitespace-pre-line">“${esc(x.Observaciones)}”</p>` : ''}</div>`).join('')}</div>`;
}

/** Ajustes: tarjeta de la encuesta a clientes (activa y días para responder). */
function ajustesEncuestaClienteHTML(c, campo, interruptor) {
  if (!c.ENCUESTA_CLIENTE_DIAS) return '';
  return `<div class="tarjeta p-5">
      <h3 class="titulo-tarjeta">Encuesta a clientes</h3>
      <p class="text-xs text-slate-400 mb-4">Cuando un pedido se entrega, Ventas envía por WhatsApp un link para que el cliente califique a Ventas y a cada departamento del pedido. Sin registrarse y una sola vez.</p>
      <div class="grid sm:grid-cols-2 gap-4 items-end">${interruptor('ENCUESTA_CLIENTE_ACTIVA', 'Encuesta a clientes activa', 'Si la apagas, no se pueden enviar ni responder encuestas.')}
        ${campo('ENCUESTA_CLIENTE_DIAS', 'Días para responder después de la entrega', 'number', 'min="1" max="365" required')}</div>
    </div>`;
}


/* ---------- Ajustes de la versión 4.2 ---------- */
function ajustesV42HTML(c, departamentos, campo, interruptor, dis) {
  if (c.INICIO_SISTEMA === undefined) return `<div class="tarjeta p-5 border-amber-300 bg-amber-50"><p class="text-sm text-amber-800"><b>Falta un paso:</b> ejecuta <b>Instalar / reparar</b> en la hoja de cálculo para activar los ajustes de la versión 4.2.</p></div>`;
  const elegidos = String(c.MATERIAL_DEPARTAMENTOS || '').split(/[,;]/).map(x => normalizar(x.trim())).filter(Boolean);
  const chips = departamentos.filter(d => d.Activo).map(d => `<label class="cursor-pointer"><input type="checkbox" name="matDep" value="${esc(d.Nombre)}" class="peer sr-only" ${elegidos.includes(normalizar(d.Nombre)) ? 'checked' : ''} ${dis}>
    <span class="block rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 peer-checked:bg-navy-900 peer-checked:text-white peer-checked:border-navy-900">${esc(d.Nombre)}</span></label>`).join('');
  return `<div class="tarjeta p-5">
      <h3 class="titulo-tarjeta">Inicio del sistema y versiones</h3>
      <p class="text-xs text-slate-400 mb-4">Antes de la fecha de inicio no se cuentan ausencias ni estadísticas.</p>
      <div class="grid sm:grid-cols-2 gap-4 items-end">${campo('INICIO_SISTEMA', 'Fecha de inicio del sistema', 'date')}
        <div class="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">Página <b>${esc(VERSION)}</b> · Servidor <b>${esc(S.sesion.version || '')}</b></div></div>
    </div>
    <div class="tarjeta p-5">
      <h3 class="titulo-tarjeta">Revisión de calidad de los pedidos</h3>
      <p class="text-xs text-slate-400 mb-4">RRHH aprueba el trabajo de cada departamento antes de que pase al siguiente o a Ventas. Los rechazos restan en la producción.</p>
      <div class="grid sm:grid-cols-2 gap-4 items-end">${interruptor('PEDIDOS_REVISION_RRHH', 'RRHH revisa cada etapa', 'Diseño siempre requiere aprobación de RRHH para pasar a Impresión.')}
        ${campo('PEDIDOS_HORAS_REVISION', 'Alerta si una revisión espera más de (horas)', 'number', 'min="1" max="72"')}</div>
    </div>
    ${ajustesEncuestaClienteHTML(c, campo, interruptor)}
    <div class="tarjeta p-5">
      <h3 class="titulo-tarjeta">Material faltante</h3>
      <p class="text-xs text-slate-400 mb-4">Departamentos que reciben las alertas de "Me falta material" (compras).</p>
      <div class="flex flex-wrap gap-2">${chips}</div>
    </div>
    <div class="tarjeta p-5">
      <h3 class="titulo-tarjeta">Empleado y departamento del mes</h3>
      <p class="text-xs text-slate-400 mb-4">Peso de cada indicador en el puntaje. Deben sumar 100%. Si a alguien le falta un dato (sin evaluación o sin pedidos), su peso se reparte entre los demás.</p>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">${campo('PESO_PUNTUALIDAD', 'Puntualidad %', 'number', 'min="0" max="100"')}${campo('PESO_ASISTENCIA', 'Asistencia %', 'number', 'min="0" max="100"')}
        ${campo('PESO_EVALUACION', 'Evaluación %', 'number', 'min="0" max="100"')}${campo('PESO_PRODUCCION', 'Producción %', 'number', 'min="0" max="100"')}</div>
      <p class="text-xs text-slate-400 mt-3">En la producción, las encuestas de clientes "Muy malo" y "Malo" restan como un rechazo de RRHH; "Bueno" y "Excelente" suman media etapa aprobada.</p>
    </div>
    ${ajustesResponsabilidadHTML(c, campo)}`;
}

/** Ajustes (v4.3): puntos que resta cada falla al calcular "Responsabilidad y compromiso". */
function ajustesResponsabilidadHTML(c, campo) {
  if (!c.RESP_PUNTOS_FALTA) return '';
  return `<div class="tarjeta p-5">
      <h3 class="titulo-tarjeta">Responsabilidad y compromiso (evaluación)</h3>
      <p class="text-xs text-slate-400 mb-4">El botón "Calcular desde asistencia y tareas" empieza en 100 y resta estos puntos por cada falla del mes. RRHH puede ajustar el resultado a mano.</p>
      <div class="grid sm:grid-cols-3 gap-4">${campo('RESP_PUNTOS_FALTA', 'Por falta injustificada', 'number', 'min="0" max="100" required')}
        ${campo('RESP_PUNTOS_OLVIDO', 'Por olvido de marcaje', 'number', 'min="0" max="100" required')}${campo('RESP_PUNTOS_TAREA', 'Por tarea vencida o tarde', 'number', 'min="0" max="100" required')}</div>
    </div>`;
}

/* ---------- Acciones de botones (v4.2) ---------- */
Object.assign(ACC, {
  'vac-previas': d => formVacPrevias(d.id),
  'vp-todo': d => { const i = $(`[name="vp_${d.k}"]`); if (i) i.value = d.max; },
  'guardar-vp': () => guardarVacPrevias(),
  'pedir-hx': () => pedirHorasExtra(),
  'hx-compartir': d => resolverHorasExtra(d.id, true),
  'hx-no': d => resolverHorasExtra(d.id, false),
  'hx-enviar': () => compartirConsultaExtra(),
  'hx-semana': d => { const desde = S.periodoExtra?.desde; if (desde) cargarPeriodoExtra(sumarDias(desde, Number(d.paso))); },
  'hx-cerrar-corte': () => cerrarCorteExtra(),
  'hx-pagar': d => marcarPagoExtra(d.id),
  'revisar-pedido': d => revisarPedido(d.id, d.ok === '1'),
  'enviar-rechazo': () => enviarRechazo(),
  'nuevo-material': () => formMaterial(),
  'enviar-material': () => enviarMaterial(),
  'mover-material': d => moverMaterial(d.id, d.estado, d.renglon),
  // v4.3 · operaciones
  'mat-agregar': () => agregarRenglonMaterial(),
  'mat-quitar': (d, b) => quitarRenglonMaterial(b),
  'imprimir-material': () => formImprimirMaterial(),
  'encuesta-cliente-enviar': d => enviarEncuestaCliente(d.id),
  'encuesta-cliente-copiar': d => copiarEncuestaCliente(d.id),
  'encuestas-clientes': () => verEncuestasClientes()
});
