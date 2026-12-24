import { useState, useEffect } from "react";

// ─── CONFIGURACIÓN DE SUPABASE Y VERSIONES ──────────────────────────────────
const SUPABASE_URL = "https://fhcbaafzccjkbkskreje.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZoY2JhYWZ6Y2Nqa2Jrc2tyZWplIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEwMDA0MDIsImV4cCI6MjA5NjU3NjQwMn0.R7G1zaDI7yoPuq8ECIt8tWvnVxJZ4JNQWKe7ilJxpk4";
const APP_VERSION = "6.3"; 

const sb = async (path, opts = {}) => {
  const res = await fetch(`${SUPABASE_URL}${path}`, {
    headers: { 
      apikey: SUPABASE_ANON_KEY, 
      Authorization: `Bearer ${(opts.token || SUPABASE_ANON_KEY)}`, 
      "Content-Type": "application/json", 
      Prefer: opts.prefer || "", 
      ...opts.headers 
    },
    method: opts.method || "GET",
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  if (!res.ok) { 
    const err = await res.json().catch(() => ({})); 
    console.error("Error detallado de Supabase:", err);
    throw new Error(err.message || err.error_description || `HTTP ${res.status}`); 
  }
  return res.status === 204 ? null : res.json();
};

const authSignIn = (email, password) => sb("/auth/v1/token?grant_type=password", { method: "POST", body: { email, password } });
const authSignOut = (token) => sb("/auth/v1/logout", { method: "POST", token });

const dbGet = (table, query, token) => sb(`/rest/v1/${table}?${query}`, { token, headers: { "Range": "0-4999" } });
const dbPost = (table, body, token) => sb(`/rest/v1/${table}`, { method: "POST", body, token, prefer: "resolution=merge-duplicates,return=representation" });

// ─── BANCO MAESTRO DE RESPALDO AMPLIADO (ROBUSTO) ───────────────────────
const BANCO_MAESTRO_FALLBACK = [
  {
    id: 1,
    dominio: 1,
    subtema: "D1-T1 Caracterización de los Activos",
    pregunta: "Según los estándares de referencia, ¿cuál es el primer paso ineludible en cualquier evaluación de seguridad física (Evaluación)?",
    opciones: [
      { key: "A", texto: "La instalación de sistemas electrónicos de detección y cámaras." },
      { key: "B", texto: "La caracterización e inventario de los activos organizacionales." },
      { key: "C", texto: "El análisis financiero del presupuesto anual de seguridad." },
      { key: "D", texto: "La contratación de guardias de seguridad privada." }
    ],
    respuesta_correcta: "B",
    explicacion: "La caracterización e inventario de activos (modelo PPIR) es siempre el punto de partida fundamental para determinar qué se protege y con qué nivel de prioridad."
  },
  {
    id: 2,
    dominio: 1,
    subtema: "D1-T2 Análisis de Amenazas",
    pregunta: "En el análisis de amenazas de seguridad física, ¿qué evalúa el modelo ICO?",
    opciones: [
      { key: "A", texto: "Impacto, Costo y Oportunidad." },
      { key: "B", texto: "Intención, Capacidad y Oportunidad." },
      { key: "C", texto: "Infraestructura, Conectividad y Operación." },
      { key: "D", texto: "Inspección, Control y Organización." }
    ],
    respuesta_correcta: "B",
    explicacion: "El modelo ICO evalúa la Intención (motivación del atacante), la Capacidad (recursos y medios) y la Oportunidad (ventanas vulnerables)."
  },
  {
    id: 3,
    dominio: 1,
    subtema: "D1-T3 Análisis de Vulnerabilidades",
    pregunta: "¿Cuál de las siguientes afirmaciones describe correctamente la relación entre amenaza y vulnerabilidad?",
    opciones: [
      { key: "A", texto: "La organización puede controlar directamente las amenazas externas." },
      { key: "B", texto: "La vulnerabilidad es una debilidad interna susceptible de ser aprovechada por una amenaza." },
      { key: "C", texto: "Una amenaza sin vulnerabilidad genera un riesgo crítico inmediato." },
      { key: "D", texto: "Las vulnerabilidades son siempre de carácter tecnológico y nunca procedimentales." }
    ],
    respuesta_correcta: "B",
    explicacion: "Las vulnerabilidades son debilidades internas bajo control de la organización que pueden ser explotadas por amenazas externas o internas."
  },
  {
    id: 4,
    dominio: 1,
    subtema: "D1-T4 Riesgo y Consecuencias",
    pregunta: "En la gestión cuantitativa de riesgos, ¿cómo se define la Expectativa de Pérdida Anual (ALE)?",
    opciones: [
      { key: "A", texto: "SLE multiplicado por ARO." },
      { key: "B", texto: "Costo de reposición menos depreciación." },
      { key: "C", texto: "Probabilidad de amenaza dividida por vulnerabilidad." },
      { key: "D", texto: "Impacto total más costo de contramedidas." }
    ],
    respuesta_correcta: "A",
    explicacion: "ALE (Annualized Loss Expectancy) se calcula multiplicando la Expectativa de Pérdida Única (SLE) por la Tasa Anual de Ocurrencia (ARO)."
  },
  {
    id: 5,
    dominio: 1,
    subtema: "D1-T5 Análisis de Contramedidas",
    pregunta: "En el diseño de seguridad física, ¿cuál es la regla temporal fundamental que debe cumplirse para garantizar una protección efectiva?",
    opciones: [
      { key: "A", texto: "Tiempo de respuesta mayor que el tiempo de detección." },
      { key: "B", texto: "Tiempo total de retardo mayor que el tiempo total de respuesta." },
      { key: "C", texto: "Tiempo de disuasión igual al tiempo de videovigilancia." },
      { key: "D", texto: "Tiempo de comisionamiento menor a 24 horas." }
    ],
    respuesta_correcta: "B",
    explicacion: "La regla de oro exige que el Tiempo de Retardo (T_retardo) supere al Tiempo de Respuesta (T_respuesta) para interceptar al intruso antes de que alcance el activo."
  },
  {
    id: 6,
    dominio: 2,
    subtema: "D2-T1 Barreras Físicas y Perímetro",
    pregunta: "¿Cuál es el propósito principal de la primera línea de defensa perimetral?",
    opciones: [
      { key: "A", texto: "Eliminar por completo la necesidad de guardias de seguridad." },
      { key: "B", texto: "Disuadir, demorar y detectar intentos de intrusión no autorizados." },
      { key: "C", texto: "Garantizar el aislamiento acústico de la instalación." },
      { key: "D", texto: "Reducir los impuestos prediales de la corporación." }
    ],
    respuesta_correcta: "B",
    explicacion: "Las barreras perimetrales buscan la disuasión visual, la detección temprana y el retardo físico del acceso no autorizado."
  },
  {
    id: 7,
    dominio: 2,
    subtema: "D2-T2 Control de Accesos",
    pregunta: "En un sistema de control de accesos, ¿qué característica define a una autenticación de doble factor (2FA) verdaderamente robusta?",
    opciones: [
      { key: "A", texto: "Utilizar dos tarjetas de proximidad idénticas en lectores distintos." },
      { key: "B", texto: "Combinar dos factores de categorías diferentes (ej. algo que sabes y algo que eres)." },
      { key: "C", texto: "Exigir dos claves numéricas consecutivas ingresadas en el mismo teclado." },
      { key: "D", texto: "Registrar el ingreso mediante dos vigilantes diferentes de forma simultánea." }
    ],
    respuesta_correcta: "B",
    explicacion: "La autenticación robusta de múltiples factores exige combinar elementos de distinta naturaleza: conocimiento (PIN), posesión (tarjeta) e inherencia (biometría)."
  },
  {
    id: 8,
    dominio: 2,
    subtema: "D2-T3 Detección de Intrusos",
    pregunta: "¿Cuál es la principal limitación operativa de los sensores volumétricos infrarrojos pasivos (PIR) en exteriores?",
    opciones: [
      { key: "A", texto: "Consumen demasiada energía eléctrica en comparación con la fibra óptica." },
      { key: "B", texto: "Son altamente susceptibles a falsas alarmas provocadas por cambios térmicos y corrientes de aire." },
      { key: "C", texto: "No pueden operar en total oscuridad nocturna." },
      { key: "D", texto: "Requieren contacto físico directo con el intruso para activarse." }
    ],
    respuesta_correcta: "B",
    explicacion: "Los sensores PIR detectan cambios de temperatura corporal en movimiento, por lo que las corrientes de aire caliente o radiación solar directa en exteriores generan falsas alarmas."
  },
  {
    id: 9,
    dominio: 2,
    subtema: "D2-T4 Videovigilancia",
    pregunta: "En el diseño de sistemas de cámaras (CCTV), ¿qué parámetro normativo define la cantidad de pixeles por metro necesarios para lograr la identificación positiva de un rostro?",
    opciones: [
      { key: "A", texto: "Detección (mínimo 20 px/m)." },
      { key: "B", texto: "Observación (mínimo 60 px/m)." },
      { key: "C", texto: "Identificación (mínimo 250 px/m o superior según estándar)." },
      { key: "D", texto: "Monitoreo general (mínimo 5 px/m)." }
    ],
    respuesta_correcta: "C",
    explicacion: "Los estándares internacionales de videovigilancia establecen densidades de pixeles específicas para cada tarea: monitoreo, detección, reconocimiento e identificación."
  },
  {
    id: 10,
    dominio: 2,
    subtema: "D2-T5 Iluminación y CPTED",
    pregunta: "¿En qué consiste fundamentalmente el principio de 'Vigilancia Natural' dentro de las directrices CPTED?",
    opciones: [
      { key: "A", texto: "Instalar sistemas de cámaras PTZ con inteligencia artificial en todo el perímetro." },
      { key: "B", texto: "Diseñar espacios físicos y visuales para maximizar la visibilidad de los usuarios y reducir oportunidades ocultas para el delito." },
      { key: "C", texto: "Contratar patrullas caninas las 24 horas del día." },
      { key: "D", texto: "Colocar muros perimetrales de concreto armado de 4 metros de altura." }
    ],
    respuesta_correcta: "B",
    explicacion: "CPTED (Crime Prevention Through Environmental Design) utiliza la vigilancia natural mediante diseño arquitectónico para que los ocupantes supervisen su propio entorno."
  },
  {
    id: 11,
    dominio: 3,
    subtema: "D3-T1 Gestión de Proyectos",
    pregunta: "Durante la fase de implementación de un proyecto de seguridad física, ¿qué documento técnico detalla las pruebas en fábrica antes de realizar el envío a sitio?",
    opciones: [
      { key: "A", texto: "SAT (Site Acceptance Test)." },
      { key: "B", texto: "FAT (Factory Acceptance Test)." },
      { key: "C", texto: "BIA (Business Impact Analysis)." },
      { key: "D", texto: "SLA (Service Level Agreement)." }
    ],
    respuesta_correcta: "B",
    explicacion: "El FAT (Factory Acceptance Test) se ejecuta en las instalaciones del fabricante para validar el cumplimiento de especificaciones antes de la instalación en campo."
  },
  {
    id: 12,
    dominio: 3,
    subtema: "D3-T2 Instalación y Comisionamiento",
    pregunta: "¿Qué valida una prueba SAT (Site Acceptance Test) en un proyecto de seguridad electrónica?",
    opciones: [
      { key: "A", texto: "El funcionamiento integrado y correcto de los equipos ya instalados y cableados en el entorno operativo real." },
      { key: "B", texto: "Los costos contables y facturas del proveedor internacional." },
      { key: "C", texto: "La resistencia balística de los materiales en laboratorio." },
      { key: "D", texto: "La cotización inicial de los equipos comprados." }
    ],
    respuesta_correcta: "A",
    explicacion: "El SAT valida in situ que todo el sistema opere con total estabilidad y cumpla los requerimientos técnicos dentro de la infraestructura del cliente."
  },
  {
    id: 13,
    dominio: 3,
    subtema: "D3-T3 Operación y Mantenimiento",
    pregunta: "En la gestión de centros de control (SOC/GSOC), ¿cuál es el objetivo principal del mantenimiento preventivo frente al reactivo?",
    opciones: [
      { key: "A", texto: "Eliminar la necesidad de operadores humanos." },
      { key: "B", texto: "Minimizar tiempos de inactividad imprevistos y asegurar la confiabilidad continua de los sistemas críticos." },
      { key: "C", texto: "Reducir los anchos de banda de red al mínimo absoluto." },
      { key: "D", texto: "Evitar la realización de auditorías anuales." }
    ],
    respuesta_correcta: "B",
    explicacion: "El mantenimiento preventivo anticipa fallas mediante revisiones programadas, reduciendo costosas interrupciones operativas imprevistas."
  },
  {
    id: 14,
    dominio: 3,
    subtema: "D3-T4 Capacitación y Ejercicios",
    pregunta: "¿Cuál es el propósito fundamental de realizar simulacros y ejercicios periódicos con el personal de seguridad?",
    opciones: [
      { key: "A", texto: "Cumplir un requisito burocrático sin impacto operativo." },
      { key: "B", texto: "Evaluar la efectividad de los planes de emergencia, validar tiempos de respuesta y corregir desviaciones." },
      { key: "C", texto: "Reemplazar los manuales de procedimientos escritos." },
      { key: "D", texto: "Sustituir la necesidad de equipos de protección electrónica." }
    ],
    respuesta_correcta: "B",
    explicacion: "Los simulacros prácticos permiten comprobar la asimilación de protocolos, medir tiempos de reacción reales y afinar la coordinación ante incidentes."
  },
  {
    id: 15,
    dominio: 1,
    subtema: "D1-T6 Marco ESRM",
    pregunta: "En el estándar Enterprise Security Risk Management (ESRM), ¿cómo se vincula la gestión de seguridad con la organización?",
    opciones: [
      { key: "A", texto: "La seguridad opera de forma totalmente aislada del negocio principal." },
      { key: "B", texto: "La seguridad gestiona los riesgos alineándose directamente con los objetivos estratégicos y de negocio de la empresa." },
      { key: "C", texto: "El departamento de seguridad toma el control financiero de toda la corporación." },
      { key: "D", texto: "La seguridad se limita exclusivamente al cumplimiento legal de extintores." }
    ],
    respuesta_correcta: "B",
    explicacion: "El ESRM alinea la gestión integral de riesgos de seguridad con los objetivos estratégicos del negocio para proteger la continuidad y el valor corporativo."
  }
];

// ─── UTILIDADES DE PARSEO Y MANIPULACIÓN DE DATOS ───────────────────────────
const obtenerValorBD = (obj, posiblesLlaves) => {
  if (!obj) return null;
  const keys = Object.keys(obj);
  for (let llave of posiblesLlaves) {
    const found = keys.find(k => k.toLowerCase().trim() === llave.toLowerCase().trim());
    if (found) return obj[found];
  }
  for (let llave of posiblesLlaves) {
    const found = keys.find(k => k.toLowerCase().includes(llave.toLowerCase()));
    if (found) return obj[found];
  }
  return null;
};

const getTextoPregunta = (p) => {
  const explicit = obtenerValorBD(p, ['pregunta', 'enunciado', 'text', 'question', 'texto', 'descripcion', 'body', 'prompt', 'item', 'contenido']);
  if (explicit) return explicit;
  let longest = "";
  for (let key in p) {
    if (typeof p[key] === 'string' && p[key].length > longest.length) {
      if (!p[key].trim().startsWith('{') && !p[key].trim().startsWith('[')) longest = p[key];
    }
  }
  return longest || "Pregunta no detectada correctamente en BD.";
};

const C = {
  black: "#0b1d2a", dark: "#132c3f", card: "#1b3a52",
  border: "rgba(216,232,240,0.12)", gold: "#ff5a1f", goldD: "rgba(255,90,31,0.12)", goldB: "rgba(255,90,31,0.35)",
  white: "#e3edf2", muted: "#7a92a3", green: "#3ddc84", greenD: "rgba(61,220,132,0.10)",
  red: "#ff5c5c", redD: "rgba(255,92,92,0.1)", blue: "#5fb8e0", purple: "#9d7aff"
};

const mezclar = (arr) => Array.isArray(arr) ? [...arr].sort(() => Math.random() - 0.5) : [];
const mezclarConOpciones = (ps) => mezclar(ps).map((p) => {
  let ops = obtenerValorBD(p, ['opciones', 'options', 'alternativas']);
  if (ops && !Array.isArray(ops) && typeof ops === "object") ops = Object.entries(ops).map(([key, texto]) => ({ key, texto }));
  return { ...p, opcionesExtraidas: mezclar(Array.isArray(ops) ? ops : []) };
});

// ─── PLAN DE ESTUDIOS Y TEORÍA ──────────────────────────────────
const DOMINIOS_CURSO = [
  { 
    id: 1, 
    nombre: "DOMINIO 1 ASSESSMENT (EVALUACIÓN)", 
    subtemas: [
      "D1-T1 Caracterización de los Activos",
      "D1-T2 Análisis de Amenazas",
      "D1-T3 Análisis de Vulnerabilidades",
      "D1-T4 Riesgo y Consecuencias",
      "D1-T5 Análisis de Contramedidas",
      "D1-T6 Marco ESRM",
      "D1-T7 Inspecciones y Auditorías",
      "D1-T8 Requisitos Legales",
      "D1-T9 Documentación e Informes"
    ] 
  },
  { 
    id: 2, 
    nombre: "DOMINIO 2 DESIGN (DISEÑO)", 
    subtemas: [
      "D2-T1 Barreras Físicas y Perímetro",
      "D2-T2 Control de Accesos",
      "D2-T3 Detección de Intrusos",
      "D2-T4 Videovigilancia",
      "D2-T5 Iluminación y CPTED",
      "D2-T6 Comunicaciones",
      "D2-T7 Integración y Convergencia"
    ] 
  },
  { 
    id: 3, 
    nombre: "DOMINIO 3 IMPLEMENTATION", 
    subtemas: [
      "D3-T1 Gestión de Proyectos",
      "D3-T2 Instalación y Comisionamiento",
      "D3-T3 Operación y Mantenimiento",
      "D3-T4 Capacitación y Ejercicios"
    ] 
  }
];

const SUBTEMAS_LISTA = DOMINIOS_CURSO.flatMap(d => d.subtemas);

// MAPA DE VIDEOS 
const VIDEOS_MAP = {
  0: "https://drive.google.com/file/d/1Q4d2aLpZhfLMMx65ifio0ViyUSv9-OaI/preview", // D1-T1 Caracterizacion de los Activos
  1: "https://drive.google.com/file/d/1yQULfuFk31wbvyuabX3DeK5lKFqfhm8v/preview", // D1-T2 Analisis de Amenazas
  2: "https://drive.google.com/file/d/1XNOCRcm76dLs-hWzRkEIs0WjKAsio79Z/preview", // D1-T3 Analisis de Vulnerabilidades
  3: "https://drive.google.com/file/d/1YNfAwsbRut3NS3hPShEui_nSXuyXhdGT/preview", // D1-T4 Riesgo y Consecuencias
  4: "https://drive.google.com/file/d/1CovQB2BtYLpnrI0qW0nW-j6-C11nvCYo/preview", // D1-T5 Analisis de Contramedidas
  5: "https://drive.google.com/file/d/1auyouqVIfS96l5HVR-GxTSeHSx1FgDvM/preview", // D1-T6 Marco ESRM
  6: "https://drive.google.com/file/d/133m3jn8PP-qCpBdUPoIqcKIWBj4r-0gv/preview", // D1-T7 Inspecciones y Auditorias
  7: "https://drive.google.com/file/d/1hvXERzTYQK4VarcYJzN8sr6apgkw0UYW/preview", // D1-T8 Requisitos Legales
  8: "https://drive.google.com/file/d/14PnpdGd5aclZ635z0HOxyvkp6cMtot09/preview", // D1-T9 Documentacion e Informes
  9: "https://drive.google.com/file/d/1O_g6CHUNkonOxoaxkboZbZY2jlGrheU9/preview", // D2-T1 Barreras Fisicas y Perimetro
  10: "https://drive.google.com/file/d/1WPpuuwc4xk-iayNSCtYJNVt9sslr9aXL/preview", // D2-T2 Control de Accesos
  11: "https://drive.google.com/file/d/1NElMHQU521s21-cQvizr0hwEcPdTFe-u/preview", // D2-T3 Deteccion de Intrusos
  12: "https://drive.google.com/file/d/1ELBueKPJizZJWAtkNG27crXcz0VhdcDW/preview", // D2-T4 Videovigilancia
  13: "https://drive.google.com/file/d/1x6Z9iBXRyBWwui9PZIgq0BgCwSRkLM9U/preview", // D2-T5 Iluminacion y CPTED
  14: "https://drive.google.com/file/d/1XoloUzZXkN-ia5VVOA0vxpypRCrB6Quj/preview", // D2-T6 Comunicaciones
  15: "https://drive.google.com/file/d/1hm9NjmTGX5KzkYLahpzdioBTiL9b3BWk/preview", // D2-T7 Integracion y Convergencia
  16: "https://drive.google.com/file/d/11QNTyGxnP-eqTFpOw9ghXDpqxAmtJN92/preview", // D3-T1 Gestion de Proyectos
  17: "https://drive.google.com/file/d/1eZNCZRFI4oYEHTYJQ2l8nrH-flfMfmD7/preview", // D3-T2 Instalacion y Comisionamiento
  18: "https://drive.google.com/file/d/1WyXx40lpK9ElNIn_yRKtUt6KgYu5UdM8/preview", // D3-T3 Operacion y Mantenimiento
  19: "https://drive.google.com/file/d/1a-IhCblpA58ispQiyknCOMEhpd6LQ0Hd/preview", // D3-T4 Capacitacion y Ejercicios
};

const ACTIVIDADES_MAP = {
  3: "https://drive.google.com/file/d/1_IRmyGYY1NUAgdoSSLceLe48HFdqvIHn/preview", 
};

const VIDEOS_VIEW_MAP = {
  0: "https://drive.google.com/file/d/1Q4d2aLpZhfLMMx65ifio0ViyUSv9-OaI/view?usp=sharing", // D1-T1 Caracterizacion de los Activos
  1: "https://drive.google.com/file/d/1yQULfuFk31wbvyuabX3DeK5lKFqfhm8v/view?usp=sharing", // D1-T2 Analisis de Amenazas
  2: "https://drive.google.com/file/d/1XNOCRcm76dLs-hWzRkEIs0WjKAsio79Z/view?usp=sharing", // D1-T3 Analisis de Vulnerabilidades
  3: "https://drive.google.com/file/d/1YNfAwsbRut3NS3hPShEui_nSXuyXhdGT/view?usp=sharing", // D1-T4 Riesgo y Consecuencias
  4: "https://drive.google.com/file/d/1CovQB2BtYLpnrI0qW0nW-j6-C11nvCYo/view?usp=sharing", // D1-T5 Analisis de Contramedidas
  5: "https://drive.google.com/file/d/1auyouqVIfS96l5HVR-GxTSeHSx1FgDvM/view?usp=sharing", // D1-T6 Marco ESRM
  6: "https://drive.google.com/file/d/133m3jn8PP-qCpBdUPoIqcKIWBj4r-0gv/view?usp=sharing", // D1-T7 Inspecciones y Auditorias
  7: "https://drive.google.com/file/d/1hvXERzTYQK4VarcYJzN8sr6apgkw0UYW/view?usp=sharing", // D1-T8 Requisitos Legales
  8: "https://drive.google.com/file/d/14PnpdGd5aclZ635z0HOxyvkp6cMtot09/view?usp=sharing", // D1-T9 Documentacion e Informes
  9: "https://drive.google.com/file/d/1O_g6CHUNkonOxoaxkboZbZY2jlGrheU9/view?usp=sharing", // D2-T1 Barreras Fisicas y Perimetro
  10: "https://drive.google.com/file/d/1WPpuuwc4xk-iayNSCtYJNVt9sslr9aXL/view?usp=sharing", // D2-T2 Control de Accesos
  11: "https://drive.google.com/file/d/1NElMHQU521s21-cQvizr0hwEcPdTFe-u/view?usp=sharing", // D2-T3 Deteccion de Intrusos
  12: "https://drive.google.com/file/d/1ELBueKPJizZJWAtkNG27crXcz0VhdcDW/view?usp=sharing", // D2-T4 Videovigilancia
  13: "https://drive.google.com/file/d/1x6Z9iBXRyBWwui9PZIgq0BgCwSRkLM9U/view?usp=sharing", // D2-T5 Iluminacion y CPTED
  14: "https://drive.google.com/file/d/1XoloUzZXkN-ia5VVOA0vxpypRCrB6Quj/view?usp=sharing", // D2-T6 Comunicaciones
  15: "https://drive.google.com/file/d/1hm9NjmTGX5KzkYLahpzdioBTiL9b3BWk/view?usp=sharing", // D2-T7 Integracion y Convergencia
  16: "https://drive.google.com/file/d/11QNTyGxnP-eqTFpOw9ghXDpqxAmtJN92/view?usp=sharing", // D3-T1 Gestion de Proyectos
  17: "https://drive.google.com/file/d/1eZNCZRFI4oYEHTYJQ2l8nrH-flfMfmD7/view?usp=sharing", // D3-T2 Instalacion y Comisionamiento
  18: "https://drive.google.com/file/d/1WyXx40lpK9ElNIn_yRKtUt6KgYu5UdM8/view?usp=sharing", // D3-T3 Operacion y Mantenimiento
  19: "https://drive.google.com/file/d/1a-IhCblpA58ispQiyknCOMEhpd6LQ0Hd/view?usp=sharing", // D3-T4 Capacitacion y Ejercicios
};

const ACTIVIDADES_VIEW_MAP = {
  3: "https://drive.google.com/file/d/1_IRmyGYY1NUAgdoSSLceLe48HFdqvIHn/view?usp=sharing",
};

// ─── TEORÍA AMPLIADA ───────────────────────────────────────
const HANDBOOK_TEORIA = {
  0: { 
    mapaConceptual: {
      ubicacion: "Todo lo que la organización debe proteger: personas, propiedad, información y reputación (modelo PPIR).",
      recorrido: "Las cinco fases para caracterizarlos: inventario, clasificación, valoración, priorización y gobernanza.",
      resultado: "Podrás cuantificar el impacto operacional de perder un activo y sustentar por qué uno es más crítico que otro.",
    },
    subsub: [
      { 
        titulo: "1. Fundamentos Teóricos y Filosofía de Protección", 
        puntos: [
          "Definición de referencia de Activo: Cualquier persona, bien tangible, información o capacidad intangible con valor para la organización que requiere un nivel de protección proporcional a su criticidad.",
          "Modelo PPIR (People, Property, Information, Reputation): Marco fundamental de referencia para clasificar todo el universo de activos corporativos.",
          "Prioridad Absoluta del Activo Humano: La protección de la vida, la salud y la integridad física de empleados, contratistas y visitantes antecede siempre a cualquier bien material o propiedad intelectual.",
          "Estándar de Diligencia Debida (Due Diligence): Obligación legal y ética corporativa de implementar salvaguardas razonables y probadas para mitigar exposiciones previsibles.",
          "Proporcionalidad de la Seguridad: Los costos y restricciones de las contramedidas nunca deben superar el valor potencial de pérdida del activo protegido."
        ] 
      },
      { 
        titulo: "2. Tipología Exhaustiva: Tangibles e Intangibles", 
        puntos: [
          "Activos Tangibles Humanos: Personal ejecutivo, fuerza laboral general, personal de seguridad, visitantes y contratistas recurrentes.",
          "Activos Tangibles Físicos: Inmuebles, plantas de producción, centros de datos, maquinaria crítica, inventarios y valores monetarios.",
          "El Modelo CRAVED para Activos Físicos: Criterios que evalúan por qué un activo es blanco de robo (Concealable, Removable, Available, Valuable, Enjoyable, Disposable).",
          "Activos Intangibles: Información corporativa confidencial, propiedad intelectual, secretos industriales, patentes, software propietario y reputación de marca.",
          "Peso Económico Moderno: En las organizaciones actuales, los activos intangibles representan entre el 70% y el 90% del valor corporativo total."
        ] 
      },
      { 
        titulo: "3. Metodología de referencia de las 5 Fases (Inventario y Alcance)", 
        puntos: [
          "Fase 1 (Alcance e Inventario): Definición rigurosa de perímetros físicos, lógicos y temporales. Aplicación de la técnica de las 6 superficies (piso, techo y 4 paredes de un recinto).",
          "Enfoques Metodológicos: Top-Down (desde la dirección estratégica hacia las operaciones) y Bottom-Up (desde las instalaciones hacia el corporativo).",
          "Fase 2 (Clasificación por Sensibilidad): Niveles normalizados como Público, Interno, Confidencial y Restringido / Secret.",
          "Fase 3 y 4 (Valoración y Priorización): Jerarquización mediante Tiers (A, B, C) y análisis de dependencias críticas o Puntos Únicos de Falla (SPOF).",
          "Fase 5 (Gobernanza del Activo): Establecimiento formal de registros maestros, auditorías de inventario y separación estricta entre Propietario (Accountable) y Custodio (Responsible)."
        ]
      },
      {
        titulo: "4. Las Seis Categorías del Framework de Referencia",
        puntos: [
          "Tipos de activo reconocidos: personas, información, instalaciones físicas, equipos y sistemas, actividades y procesos, y reputación. Son seis categorías y conviene conocerlas de memoria.",
          "Trampa frecuente: la participación de mercado y las ventajas competitivas son conceptos de estrategia empresarial, no categorías de activo del framework. Aparecen como distractor en las preguntas de este subtema.",
          "Activo primario frente a activo de soporte: los primarios — procesos, información, personas — se apoyan en elementos de soporte como infraestructura, suministro eléctrico y redes. El soporte no es menos importante: su falla detiene al primario.",
          "Activos bajo control de terceros: los productos almacenados en centros de distribución ajenos siguen siendo parte del inventario de riesgos si son vitales para la cadena propia. Tercerizar la custodia no terceriza el impacto.",
          "Documentación de activos distribuidos: cuando un sistema reside en otra ubicación geográfica, se registra su ubicación exacta y su dependencia de las redes de transmisión que lo conectan con la sede."
        ]
      },
      {
        titulo: "5. Criticidad, Valoración e Interdependencias",
        puntos: [
          "Criticidad de activo (asset criticality): medida de impacto misional — cuánto afecta a la organización que ese activo falle o se comprometa. Un activo puede ser costoso y de baja criticidad si se repone rápido, o barato y de alta criticidad si su pérdida detiene la operación.",
          "Método correcto de valoración: evaluar el impacto de la pérdida, el daño o la divulgación sobre la operación, las finanzas y la reputación. No es el valor de mercado, ni el valor asegurado, ni el valor contable en libros.",
          "Factores que determinan la criticidad: el valor intrínseco del activo, la consecuencia de su pérdida y la dificultad o el costo de reponerlo. El costo de adquisición y los años de depreciación no son criterios de criticidad.",
          "Tiempo máximo de interrupción aceptable (MTD): periodo máximo que el activo puede estar inactivo antes de que el daño sea inaceptable. Traduce la criticidad a términos temporales y es la bisagra con la continuidad del negocio.",
          "Interdependencia y efecto dominó: un activo de bajo valor puede ser muy crítico si sostiene el funcionamiento de otros vitales. Si el activo base falla, el sistema completo puede colapsar.",
          "Activos intangibles: se valoran mediante evaluación cualitativa del impacto en el negocio si la información se filtra o se destruye. Excluirlos por ser difíciles de cuantificar deja fuera lo que suele ser más valioso.",
          "Criterio de priorización al cerrar la caracterización: impacto sobre la misión organizacional, seguridad de las personas —la vida siempre primero— y continuidad operacional, combinados. No se prioriza por valor monetario ni por la regla de Pareto."
        ]
      },
      {
        titulo: "6. Registro, Gobernanza y Mantenimiento del Inventario",
        puntos: [
          "Información mínima que debe documentarse por activo: descripción de qué es, ubicación, valor o criticidad, propietario o custodio, dependencias en ambos sentidos e impacto de su pérdida o compromiso.",
          "Características de la documentación: precisa, estructurada, formalmente aprobada y mantenida al día de forma continua. Un inventario que no se actualiza deja desprotegidas las operaciones nuevas.",
          "Consecuencia de un inventario desactualizado ante un cambio de procesos: el plan protege activos obsoletos y descuida los nuevos, generando una falsa sensación de seguridad.",
          "Momento de incorporar un activo nuevo: de inmediato, caracterizándolo y valorándolo antes de evaluar sus amenazas o vulnerabilidades. Esperar al primer incidente invierte el orden del método.",
          "Rol de la alta dirección: validar y aprobar el inventario y las valoraciones críticas que presentan los dueños de proceso. No ejecuta el conteo ni el levantamiento, pero responde por el resultado.",
          "Relación con la normativa de infraestructura crítica: el inventario es lo que revela qué instalaciones quedan sujetas a mandatos especiales por su impacto nacional.",
          "Conflicto entre criterio técnico y criterio comercial: cuando la gerencia prioriza activos por su valor comercial e ignora otros de consecuencia catastrófica, el profesional de seguridad demuestra con la caracterización cuál es el impacto real y deja constancia de su recomendación."
        ]
      }
    ]
  },
  1: { 
    mapaConceptual: {
      ubicacion: "El entorno que rodea a la instalación: geopolítico, social y criminal.",
      recorrido: "La taxonomía de amenazas (naturales, humanas y técnicas) y el modelo ICO: intención, capacidad y oportunidad.",
      resultado: "Podrás perfilar a un actor hostil y construir la amenaza base de diseño (DBT).",
    },
    subsub: [
      { 
        titulo: "1. Naturaleza y Taxonomía de las Amenazas", 
        puntos: [
          "Definición de referencia: Una amenaza es cualquier evento, circunstancia, condición o actor hostil con el potencial de causar pérdida, daño, lesión o interrupción a un activo.",
          "Amenazas Humanas Intencionales: Delincuencia común, crimen organizado, terrorismo, sabotaje industrial, espionaje corporativo y activismo radical.",
          "Amenazas Humanas Negligentes: Errores operativos involuntarios, fallas de juicio y descuidos del personal interno.",
          "Amenazas Naturales y Ambientales: Sismos, inundaciones, eventos climáticos extremos, tormentas eléctricas y deslizamientos geológicos.",
          "Amenazas Técnicas y Estructurales: Colapsos de suministros críticos (energía eléctrica, agua, telecomunicaciones) y fallas de materiales de construcción."
        ] 
      },
      { 
        titulo: "2. El Modelo ICO (Intención, Capacidad y Oportunidad)", 
        puntos: [
          "Intención (Intent): Motivación psicológica, ideológica, financiera o geopolítica que impulsa al actor hostil a perpetrar un ataque.",
          "Capacidad (Capability): Recursos financieros, equipamiento táctico, armamento, especialización técnica y redes de apoyo con que cuenta el agresor.",
          "Oportunidad (Opportunity): Ventanas temporales, fallas de supervisión, deficiencias perimetrales y condiciones que reducen el costo operativo del ataque.",
          "Ecuación del Amenazante: Un actor con alta intención y alta capacidad pero sin oportunidad operativa no puede concretar exitosamente el evento hostil.",
          "Factores que componen la capacidad: recursos financieros y logísticos, conocimiento técnico, acceso a herramientas o armamento y experiencia operacional previa. El nivel educativo formal del adversario no es un factor de capacidad.",
          "Amenaza creíble frente a amenaza teórica: sin capacidad operativa real, la amenaza es teórica por mucha intención que exista. Confundirlas lleva a invertir contra adversarios que no pueden ejecutar."
        ]
      },
      {
        titulo: "3. Caracterización del Agente y las Tres Dimensiones",
        puntos: [
          "Threat Characterization: busca entender al agente en profundidad — qué lo motiva, si tiene intención de actuar, si puede ejecutarlo y si lo ha hecho antes. Ese perfil es lo que permite diseñar una protección dirigida y no genérica.",
          "Las tres dimensiones del Threat Analysis de referencia: Existencia, es decir si la amenaza aplica a esta instalación concreta; Probabilidad, qué tan factible es que ocurra; y Consecuencia, cuál sería el impacto si ocurre. Las tres combinadas determinan el tratamiento.",
          "Perfil de amenaza adversarial (Threat Profile): debe contener el agente, su motivación, su capacidad, sus métodos de ataque o modus operandi y sus antecedentes históricos.",
          "Modus operandi y tácticas, técnicas y procedimientos (TTP): describen cómo actúa el adversario en la práctica, y son lo que permite anticipar su recorrido y no solo su existencia.",
          "Agente accidental frente a agente deliberado: el accidental causa daño sin intención — error humano, negligencia, falla de juicio; el deliberado actúa con propósito. La distinción determina el tipo de control, porque al accidental no se le disuade.",
          "Diferencia entre safety y security: ante un incendio por descuido y un sabotaje deliberado que producen la misma pérdida, la clave es la causa. Safety atiende lo accidental y lo natural; security atiende lo malicioso de origen humano, que es para lo que se diseña el sistema de protección física."
        ]
      },
      {
        titulo: "4. Design Basis Threat (DBT)",
        puntos: [
          "Definición: el DBT define la amenaza más severa razonablemente creíble contra la cual el sistema de protección debe diseñarse. Se usa principalmente en instalaciones de alta consecuencia — nucleares, infraestructura crítica, instalaciones gubernamentales de alto valor.",
          "Contenido necesario para que sirva de base a la evaluación de vulnerabilidades: tipo de amenaza, tácticas, modo de operación, capacidades, niveles y probabilidad de ocurrencia, además de motivación, vehículos, armas, herramientas y explosivos. Debe abarcar todo el sitio, no solo el punto más protegido.",
          "Carácter sensible del DBT: detalla el adversario contra el que se protege la instalación. Filtrado, ese mismo documento le indica a un adversario real dónde el sistema es más débil, por lo que su clasificación y distribución se controlan estrictamente.",
          "Función de diseño: el DBT convierte el análisis de amenazas en un requisito de ingeniería verificable, porque fija contra qué capacidad concreta debe medirse el retardo y la respuesta."
        ]
      },
      {
        titulo: "5. La Amenaza Interna (Insider Threat)",
        puntos: [
          "Rasgo distintivo: el insider posee acceso legítimo y conocimiento profundo de los controles, lo que lo hace más difícil de detectar que un adversario externo. Los controles perimetrales no lo frenan porque ya está dentro.",
          "Error metodológico de omitirla: concentrar todo el análisis en amenazas externas deja sin cubrir al actor que menos barreras necesita superar.",
          "El exempleado con acceso previo y resentimiento explícito combina las tres variables del modelo — intención, capacidad y oportunidad — y por eso suele superar en prioridad a amenazas externas más vistosas.",
          "Competidores comerciales: aunque no siempre actúen con intención criminal, pueden recurrir al espionaje industrial o al sabotaje para ganar ventaja, por lo que forman parte legítima del catálogo de amenazas.",
          "Activos en mayor riesgo ante espionaje industrial: la información confidencial, la propiedad intelectual, las fórmulas y las estrategias comerciales no públicas, es decir los intangibles de valor estratégico."
        ]
      },
      {
        titulo: "6. Fuentes de Información e Inteligencia",
        puntos: [
          "Historial de incidentes propio: es la fuente de mayor valor probatorio porque refleja lo que realmente ocurrió en esa instalación y no lo que ocurre en promedio en el sector.",
          "Fuentes abiertas (OSINT) y reportes policiales o sectoriales: aportan el contexto criminal y las tendencias del entorno que el historial interno no captura.",
          "Credibilidad de la fuente: una fuente de alta credibilidad es verificable, trazable y consistente con otras. Las conclusiones del análisis heredan la calidad de las fuentes que las sustentan.",
          "Juicio experto: herramienta estándar cuando no existen datos estadísticos suficientes. Aporta una estimación cualitativa informada basada en experiencia, contexto e historial, y se documenta como tal, no como dato duro.",
          "Entorno geopolítico y social: cambios legales, inestabilidad social y delincuencia local alteran la probabilidad de ataque, por lo que su monitoreo forma parte del análisis y no es un añadido de contexto.",
          "Período de evaluación y análisis de tendencias: delimitan la ventana temporal del estudio y permiten detectar patrones de cambio en la criminalidad que afectarán a la organización a futuro, en lugar de solo describir el pasado.",
          "Amenazas emergentes: peligros o modos de operación nuevos — drones, ataques a sistemas físicos — poco frecuentes hasta hace poco, que el catálogo debe incorporar mediante revisión periódica.",
          "Consecuencia de evaluar sobre supuestos no contrastados: se construye una prioridad falsa y el presupuesto se destina a riesgos que no son los reales."
        ]
      },
      {
        titulo: "7. Escalas, Priorización y Producto Final",
        puntos: [
          "Escalas de probabilidad: la metodología de referencia usa escalas cualitativas ordinales, típicamente de tres a cinco niveles, porque la mayoría de las amenazas carece de datos históricos que justifiquen precisión estadística. Lo crítico es definir y documentar qué significa cada nivel.",
          "Dificultad de estimar la probabilidad de un adversario humano: a diferencia de un evento natural, el adversario decide, se adapta y reacciona a las contramedidas, de modo que su frecuencia pasada no proyecta linealmente hacia el futuro.",
          "Criterio de priorización: combina probabilidad y consecuencia. Una amenaza de alta probabilidad y baja consecuencia puede quedar por debajo de una de baja probabilidad y consecuencia catastrófica, como la pérdida de vidas.",
          "Orden metodológico obligatorio: el análisis de amenazas se realiza después de la caracterización de activos, porque solo se puede evaluar qué amenaza a algo una vez que se sabe qué es ese algo y cuánto vale.",
          "Aporte al cálculo del riesgo: el análisis de amenazas entrega la componente de probabilidad que, junto con la vulnerabilidad y la consecuencia, define el riesgo inherente.",
          "Requisito del informe: cada amenaza documentada debe poder rastrearse hasta su fuente, con las asunciones explícitas, para que un tercero pueda auditar la conclusión.",
          "Influencia en el diseño posterior: el perfil de amenaza determina qué barreras, qué tecnología de detección y qué tiempos de respuesta debe dimensionar el diseño del sistema."
        ]
      }
    ]
  },
  2: { 
    mapaConceptual: {
      ubicacion: "Las tres familias de vulnerabilidad: física, electrónica y administrativa.",
      recorrido: "Los seis pasos de la metodología de evaluación, desde el alcance hasta las recomendaciones.",
      resultado: "Podrás calcular la severidad de una vulnerabilidad y elegir su estrategia de remediación.",
    },
    subsub: [
      { 
        titulo: "1. Definición Oficial y Conceptos Fundamentales", 
        puntos: [
          "Definición de referencia: Una vulnerabilidad es una debilidad, deficiencia o ausencia de control que permite que una amenaza explote un activo y cause daño.",
          "Fórmula Clave: Vulnerabilidad = Deficiencia en Control (Físico, Electrónico o Administrativo). Sin vulnerabilidad, la amenaza no puede ejecutarse.",
          "Diferencia Crítica: La Amenaza es el ACTOR (quien quiere atacar), mientras que la Vulnerabilidad es el DEFECTO (la puerta que permite el ataque).",
          "Taxonomía de Deficiencias: Una 'Deficiencia' (ej. falta de política) genera una 'Debilidad' (patrón general), que a su vez crea 'Vulnerabilidades' específicas (ej. sistema sin autenticación)."
        ] 
      },
      { 
        titulo: "2. Las 3 Familias de Vulnerabilidades (Tipología de referencia)", 
        puntos: [
          "Vulnerabilidades Físicas: Deficiencias arquitectónicas o perimetrales. Ejemplos: cerraduras débiles, iluminación pobre, zonas muertas sin cobertura CCTV.",
          "Vulnerabilidades Electrónicas: Fallas en sistemas y ciberseguridad. Ejemplos: sensores obsoletos, falta de autenticación 2FA, redes sin segmentar, backups sin pruebas.",
          "Vulnerabilidades Administrativas: Vacíos en políticas y procedimientos. Representan el 70% de los incidentes. Ejemplos: falta de capacitación, ausencia de segregación de roles, auditorías infrecuentes."
        ] 
      },
      { 
        titulo: "3. Metodología de Evaluación (Los 6 Pasos)", 
        puntos: [
          "Paso 1 (Alcance y Planificación): Definir qué se evaluará (perímetro, activos) y cómo (recorrido físico, escaneo técnico, análisis documental).",
          "Paso 2 y 3 (Recolección y Documentación): Levantamiento de datos mediante entrevistas y pruebas. Cada vulnerabilidad debe documentarse con ID, tipo, activo afectado y evidencia.",
          "Paso 4 (Clasificación): Agrupar los hallazgos por severidad, activo afectado o amenaza que la explota para facilitar la toma de decisiones.",
          "Paso 5 y 6 (Severidad y Mapeo): Calcular el nivel de criticidad y establecer un plan de remediación con prioridades de inversión."
        ] 
      },
      { 
        titulo: "4. Severidad y Estrategias de Remediación", 
        puntos: [
          "Cálculo de Severidad: Severidad = (Facilidad de Explotación × 0.4) + (Impacto × 0.6). Define niveles del 1 (Mínima) al 10 (Crítica).",
          "Opción 1 - Eliminación: Suprimir la vulnerabilidad por completo (ej. implementar 2FA biométrico). Es mandatorio para vulnerabilidades Críticas.",
          "Opción 2 - Mitigación: Reducir la severidad agregando controles compensatorios (ej. monitoreo intensivo).",
          "Opciones 3 y 4 - Transferencia y Aceptación: Transferir mediante seguros, o aceptar formalmente (solo aplicable y recomendado para vulnerabilidades de impacto mínimo)."
        ] 
      },
      { 
        titulo: "5. Puntos Clave y Trampas para el Examen", 
        puntos: [
          "Estadística Crítica: El 80% de las brechas corporativas explotan vulnerabilidades CONOCIDAS, y la detección promedio de una brecha tarda más de 200 días.",
          "Trampa de Examen 1: Pensar que Mitigación es igual a Eliminación. La mitigación solo reduce la severidad, no elimina la vulnerabilidad de raíz.",
          "Trampa de Examen 2: Documentar solo vulnerabilidades técnicas (CCTV, alarmas). Las administrativas causan la gran mayoría de problemas reales.",
          "Regla de Priorización: Las vulnerabilidades Críticas (Niveles 8-10) deben remediarse inmediatamente (0-7 días), sin importar si el costo es alto, ya que el riesgo empresarial lo justifica."
        ]
      },
      {
        titulo: "6. Técnicas de Identificación y Entregable",
        puntos: [
          "Enfoque multi-método: es el más completo porque cada técnica revela un tipo distinto de deficiencia. El recorrido físico detecta lo visible, las entrevistas revelan los vacíos de procedimiento, la revisión documental identifica lo que debería existir y las pruebas funcionales verifican que los sistemas respondan.",
          "Evaluación basada en escenarios: recomendada para infraestructura crítica. En vez de listar vulnerabilidades abstractas, se construye el escenario completo del agente — motivación, capacidad, modus operandi — y se analiza cómo recorrería la instalación.",
          "Revisión de bitácoras y registros de acceso: detecta anomalías, accesos fuera de horario y credenciales inactivas que aún otorgan ingreso, que un recorrido visual no puede ver.",
          "Pruebas de penetración física controladas: verifican empíricamente si la barrera, la detección y la respuesta funcionan ante un intento real.",
          "Entregable final del análisis: un informe documentado y priorizado de las debilidades de control, listo para alimentar el cálculo del riesgo. No es un plan de compras ni una matriz de riesgo ya cerrada.",
          "Función metodológica del cruce con el análisis de amenazas: determinar qué brechas pueden explotar amenazas reales sobre los activos caracterizados. Ese cruce es lo que produce el riesgo inherente del sitio."
        ]
      },
      {
        titulo: "7. Vulnerabilidad Residual y Relación con las Contramedidas",
        puntos: [
          "Vulnerabilidad residual: la que permanece después de implementar las contramedidas, porque ningún sistema elimina el riesgo por completo.",
          "Por qué reconocerla importa: informa a la gerencia de que no existe seguridad absoluta, permite planificar controles compensatorios y deja constancia de la exposición que la organización acepta de forma consciente.",
          "Relación contramedida-vulnerabilidad: es de reducción, no de eliminación. El objetivo no es llegar a cero vulnerabilidades — imposible y económicamente inviable — sino mantener el riesgo residual en niveles aceptables.",
          "Clasificación correcta de un hallazgo: unas credenciales activas conocidas por exempleados son una vulnerabilidad operacional de criticidad alta, porque el procedimiento de baja no se ejecuta y la brecha se combina con una amenaza interna concreta. No es una vulnerabilidad de diseño ni de nivel bajo.",
          "Vulnerabilidad temporal: ventanas de tiempo en que los controles se debilitan, como los cambios de turno o los fines de semana. Son brechas transitorias que el recorrido en horario de oficina no revela.",
          "Vulnerabilidad procedimental: existe cuando la política está escrita pero no se ejecuta. Un procedimiento que no se aplica no ofrece protección real ante un acceso no autorizado."
        ]
      }
    ]
  },
  3: { 
    mapaConceptual: {
      ubicacion: "La ecuación del riesgo: amenaza, vulnerabilidad y consecuencia.",
      recorrido: "La valoración del impacto y el análisis de consecuencias, en versión cualitativa y cuantitativa.",
      resultado: "Podrás calcular SLE, ARO y ALE, ubicar el riesgo en la matriz y decidir cómo tratarlo.",
    },
    subsub: [
      { 
        titulo: "1. La Ecuación Fundamental del Riesgo en Seguridad", 
        puntos: [
          "Fórmula de referencia: Riesgo = Amenaza (Probabilidad de ocurrencia) × Vulnerabilidad (Probabilidad de éxito del ataque) × Impacto (Valor del Activo afectado).",
          "Rol del Impacto: El valor monetario, operativo o reputacional del activo es el factor que traduce un incidente físico en una consecuencia corporativa crítica.",
          "Riesgo Inherente vs Residual: El riesgo inherente es la exposición neta sin salvaguardas; el riesgo residual es el remanente operativo tras aplicar las contramedidas."
        ] 
      },
      { 
        titulo: "2. Modelos Cuantitativos y Cualitativos de Pérdida", 
        puntos: [
          "Expectativa de Pérdida Única (SLE - Single Loss Expectancy): Costo financiero directo de un único evento disruptivo.",
          "Tasa Anual de Ocurrencia (ARO - Annualized Rate of Occurrence): Estimación estadística de cuántas veces ocurre el evento en un año.",
          "Expectativa de Pérdida Anual (ALE = SLE × ARO): Métrica financiera clave para justificar presupuestos ante el directorio.",
          "Matrices Cualitativas (3x3 o 5x5): Herramientas basadas en escalas ancladas para evaluar escenarios complejos donde no existen datos estadísticos históricos.",
          "Criterio de elección entre enfoques: el cuantitativo aporta objetividad y permite comparar con cifras, pero exige datos históricos confiables. El cualitativo es el recomendado cuando esos datos no existen, que es la situación habitual en seguridad física.",
          "Pérdida máxima probable (MLE): estimación del peor impacto financiero razonable de un único evento bajo condiciones normales. Dimensiona la exposición máxima, no la esperada.",
          "Composición del costo total de una pérdida: costo del activo perdido, costo del sustituto temporal, costo de reposición y costo relacionado o consecuente. Este último es el efecto indirecto sobre otras actividades, como pagar horas extra para no atrasar la producción, y se confunde a menudo con el sustituto temporal.",
          "Cálculo del costo neto con seguro: al costo total de la pérdida se le resta la indemnización recibida menos la prima pagada. Los errores frecuentes son restar solo la indemnización u olvidar que la prima suma al costo."
        ]
      },
      {
        titulo: "3. Consequence Analysis: Medir el Impacto",
        puntos: [
          "Consequence Analysis: evalúa qué ocurriría si la amenaza se materializara — impacto sobre los activos, la operación, las personas y la reputación. Es la pieza que convierte un escenario en una cifra comparable.",
          "Impactos tangibles e intangibles: el análisis debe incluir tanto la pérdida financiera y material como la reputación, la moral del personal y la confianza del cliente. Un daño severo a la imagen puede costar más a largo plazo que la pérdida física.",
          "Error frecuente al definir la severidad: considerar solo el daño material e ignorar los efectos secundarios — multas, pérdida de clientes, daño reputacional.",
          "Consecuencia catastrófica: aquella cuyo impacto es irreversible o de muy larga recuperación, como pérdida de vidas, quiebra o daño permanente. No se define por superar un umbral presupuestal.",
          "Construcción de la tabla de consecuencias: se recomiendan entre cuatro y ocho criterios, preferentemente cuantitativos, porque son más difíciles de manipular y sesgan menos el resultado. Más criterios vuelven la tabla inmanejable.",
          "Efectos en cascada sobre la cadena de suministro: un incidente en un punto crítico puede paralizar a proveedores y multiplicar el impacto mucho más allá de la instalación afectada.",
          "Velocidad de impacto (velocity of impact): mide qué tan rápido el evento se convierte en crisis, y es lo que permite dimensionar los tiempos de reacción.",
          "Análisis de impacto en el negocio (BIA): herramienta complementaria que aporta el tiempo máximo de interrupción aceptable de cada proceso y traduce la criticidad del activo a términos temporales.",
          "Capacidad de resiliencia: una organización que absorbe el impacto y recupera sus operaciones críticas reduce la consecuencia final del mismo evento."
        ]
      },
      {
        titulo: "4. La Matriz de Riesgo y la Priorización",
        puntos: [
          "Matriz de probabilidad versus impacto: cruza ambas dimensiones para ubicar cada riesgo en un nivel y permitir su comparación con criterio uniforme.",
          "Regla de la consecuencia dominante: cuando la consecuencia es catastrófica, el riesgo se eleva con independencia de que la probabilidad sea baja. Los factores no se promedian.",
          "Matriz de criticidad: ordena los riesgos para decidir cuáles requieren tratamiento inmediato y cuáles pueden aceptarse, y es el insumo directo del análisis de contramedidas.",
          "Resultado de la matriz bien aplicada: un mapa de calor que muestra la distribución del riesgo y hace evidente dónde concentrar el presupuesto.",
          "Escenario de riesgo: descripción concreta de cómo un agente explota una vulnerabilidad sobre un activo determinado. Sin escenario, la evaluación se queda en categorías abstractas que no se pueden tratar.",
          "Escenarios de peor caso: dimensionan la exposición máxima y prueban si los controles actuales contendrían un ataque más severo que el previsto.",
          "Interdependencia de riesgos: muestra cómo la falla de un sistema o activo puede desencadenar efectos en cadena sobre otros servicios, un punto ciego habitual cuando los riesgos se evalúan de forma aislada.",
          "Error crítico de evaluar los riesgos por separado: ignora las dependencias entre ellos y subestima el impacto agregado de un evento único.",
          "Enfoque inductivo frente a deductivo: el inductivo identifica riesgos de abajo hacia arriba y su lista de partida puede quedar incompleta; el deductivo parte del evento indeseado y lo descompone mediante árboles de fallas."
        ]
      },
      {
        titulo: "5. Tratamiento del Riesgo y Criterios de Aceptación",
        puntos: [
          "Las cuatro opciones de tratamiento: Evitar, eliminando la actividad que genera el riesgo; Mitigar, reduciendo probabilidad o consecuencia con contramedidas; Transferir, pasándolo a un tercero mediante seguros o contratos; y Aceptar, reconociéndolo de forma formal sin aplicar controles adicionales.",
          "Qué transfiere y qué no transfiere un seguro: la transferencia traslada el impacto financiero a un tercero, pero no reduce la probabilidad del evento ni exime de la responsabilidad legal ni reputacional.",
          "Cuándo es apropiado aceptar un riesgo: cuando el costo de las contramedidas disponibles supera el valor del activo o el impacto esperado del riesgo. Es una decisión económica racional, no una omisión.",
          "Apetito y tolerancia al riesgo: el apetito, definido por la alta dirección, fija el nivel de riesgo admisible y determina hasta dónde se invierte en contramedidas. La tolerancia marca el margen de variación aceptable en la operación concreta.",
          "Criterios de aceptación transparentes y aprobados: evitan que cada área decida con su propia vara y permiten auditar por qué un riesgo quedó sin tratar.",
          "Riesgo inherente frente a riesgo residual: el inherente es la exposición sin salvaguardas; el residual es el que permanece tras aplicar las contramedidas. Ninguna contramedida lleva el residual a cero.",
          "Documentación del riesgo residual en el informe final: informa a la dirección de la exposición remanente para que su aceptación sea consciente e informada.",
          "Consecuencia de no reevaluar el riesgo residual: el programa opera con una foto vencida y asume protegido lo que ya dejó de estarlo.",
          "Rol de la alta gerencia al cierre: revisar resultados, aprobar el tratamiento y autorizar el presupuesto para ejecutarlo. La decisión de aceptar es suya, no del área de seguridad."
        ]
      },
      {
        titulo: "6. Calidad del Proceso y Trampas del Examen",
        puntos: [
          "Evaluación frente a gestión del riesgo: la evaluación responde qué puede salir mal, con qué probabilidad y con qué consecuencias. La gestión agrega qué opciones existen, cuánto cuestan, qué beneficios traen y cómo las decisiones de hoy condicionan las de mañana.",
          "Carácter iterativo y continuo: el Risk Analysis se actualiza ante cambios significativos — nuevas instalaciones, cambios de proceso, variaciones del entorno de amenazas — y no solo en el ciclo anual.",
          "Enfoque multidisciplinario: la participación de logística, recursos humanos, tecnología y operaciones aporta vulnerabilidades y dependencias que el área de seguridad no ve desde su propia perspectiva. Excluirlas produce evaluaciones sesgadas.",
          "Peligro de los datos subjetivos no contrastados: distorsionan la prioridad y llevan a gastar en riesgos menores mientras se deja sin defensa lo verdaderamente peligroso.",
          "Documentación de asunciones y limitaciones: deja claras las premisas bajo las que se calculó el riesgo y hace interpretable el resultado en auditorías posteriores.",
          "Normalización de la desviación: fenómeno por el cual conductas riesgosas repetidas sin consecuencia visible terminan aceptándose como normales. Es un riesgo operacional en sí mismo y por eso la reevaluación periódica es obligatoria.",
          "Lecciones aprendidas de incidentes pasados: omitirlas perpetúa fallas que ya demostraron ser explotables.",
          "Output final del Risk Analysis: una matriz de riesgo priorizada con todos los riesgos clasificados, que sirve de base al análisis de contramedidas y a la decisión de inversión. No es el plan de acción ni el presupuesto, que vienen después."
        ]
      }
    ]
  },
  4: { 
    mapaConceptual: {
      ubicacion: "La defensa en profundidad como arquitectura de protección.",
      recorrido: "Las cuatro funciones de la seguridad física: disuasión, detección, retardo y respuesta.",
      resultado: "Podrás comparar el retardo contra el tiempo de respuesta y sustentar una contramedida por su retorno (ROSI).",
    },
    subsub: [
      { 
        titulo: "1. Arquitectura de Defensa en Profundidad", 
        puntos: [
          "Concepto de Anillos Concéntricos: Implementación de múltiples barreras perimetrales y zonificadas (perímetro exterior, fachada, controles internos y gabinetes blindados).",
          "Objetivo Táctico: Obligar al agresor a superar sucesivas capas defensivas, incrementando el esfuerzo operativo y el tiempo acumulado de exposición."
        ] 
      },
      { 
        titulo: "2. Las Cuatro Funciones Esenciales de la Seguridad Física", 
        puntos: [
          "Disuasión (Deterrence): Elementos psicológicos, cartelería e iluminación para desalentar el ataque antes de su inicio.",
          "Detección (Detection): Sensores perimetrales y sistemas CCTV para alertar al centro de control sobre la intrusión en tiempo real.",
          "Retardo (Delay): Barreras físicas, rejas, puertas reforzadas y esclusas diseñadas para frenar físicamente el avance del intruso.",
          "Respuesta (Response): Acciones coordinadas de la fuerza de reacción para interceptar al agresor antes de que vulnere el activo.",
          "Recuperación (Recover): quinta función del modelo completo Deter-Detect-Delay-Respond-Recover. Restablece las operaciones tras el evento y cierra el ciclo; omitirla deja el diseño sin previsión para el día después del incidente."
        ]
      },
      {
        titulo: "3. Qué es y Qué no es el Análisis de Contramedidas",
        puntos: [
          "Propósito del Countermeasure Analysis: responde qué necesitamos y por qué. Es evaluación estratégica basada en el riesgo previamente calculado, no ingeniería de detalle.",
          "Diferencia con el diseño del sistema: el diseño responde cómo lo implementamos y pertenece al dominio de aplicación. Un profesional que salta directo al diseño elige equipos antes de saber qué riesgo está tratando.",
          "Relación con el análisis de riesgo: el análisis de contramedidas toma como insumo la matriz de riesgo priorizada. Sin riesgo cuantificado no hay criterio para dimensionar la contramedida.",
          "Output esperado: un plan de implementación con qué contramedidas se recomiendan, en qué orden de prioridad, con qué costo estimado, qué reducción de riesgo logran y cuál es el riesgo residual esperado tras aplicarlas.",
          "Cierre formal del análisis: concluye cuando la gerencia decide sobre las recomendaciones, no cuando el profesional termina de redactarlas.",
          "Efectividad de una contramedida: mide qué tan bien cumple su objetivo de protección frente a la amenaza modelada, no su sofisticación técnica ni su costo."
        ]
      },
      {
        titulo: "4. Taxonomías de Contramedidas",
        puntos: [
          "Por momento de actuación: preventivas, que evitan el incidente; detectivas, que lo identifican mientras ocurre; correctivas, que restauran la situación después.",
          "Disuasivas frente a preventivas: las disuasivas actúan sobre la percepción y la intención del adversario — señalización, patrullaje visible, iluminación; las preventivas bloquean su capacidad material de actuar.",
          "Activas frente a pasivas: las activas exigen intervención humana o de sistemas en tiempo real; las pasivas resisten sin necesidad de operar, como un muro o una puerta reforzada.",
          "Por naturaleza: físicas (barreras, cerraduras), electrónicas (sensores, CCTV, control de accesos) y administrativas (políticas, procedimientos, capacitación). Las tres se complementan: un control electrónico sin procedimiento que lo gobierne es una inversión incompleta.",
          "Contramedida compensatoria: se aplica cuando la solución ideal no es factible por costo o por restricciones de diseño, y aporta un nivel de protección equivalente o suficiente. Si no puede instalarse una barrera física, aumentar la frecuencia de patrullaje en ese punto cumple esa función.",
          "Mitigación frente a eliminación: la mitigación reduce la severidad del riesgo mediante controles adicionales; no lo suprime. Confundirlas lleva a dar por cerrado un riesgo que sigue vivo."
        ]
      },
      {
        titulo: "5. Criterios Económicos de Selección",
        puntos: [
          "Principio de proporcionalidad: la inversión en contramedidas debe guardar proporción con el nivel de riesgo que mitiga. Es el criterio que evita tanto la sobreinversión como la desprotección.",
          "Costo-efectividad y costo-beneficio: se evalúa cada opción por su efectividad y su costo total, y se consideran combinaciones cuando ofrecen mejor relación que cualquier alternativa aislada.",
          "Costo total de propiedad (TCO): además del precio de compra, incluye mantenimiento, licencias, actualizaciones, energía y soporte durante toda la vida útil del equipo. Comparar solo precios de compra distorsiona la decisión.",
          "Vida útil y obsolescencia: un equipo barato con ciclo de vida corto o sin soporte del fabricante resulta más caro en el horizonte del programa.",
          "Disponibilidad de repuestos y soporte técnico local: condiciona el tiempo de reposición ante una falla y, por tanto, la disponibilidad real de la protección.",
          "Dependencia de un único proveedor (vendor lock-in): ata a la organización a un fabricante para repuestos, licencias y ampliaciones, encareciendo todo el ciclo y reduciendo su capacidad de negociación.",
          "Presupuesto limitado: se prioriza la mitigación de los riesgos de mayor criticidad, no la compra de la tecnología más visible ni el gasto repartido por igual entre áreas.",
          "Cuándo recomendar NO implementar: cuando el análisis concluye que el costo supera el impacto esperado del riesgo, o cuando la contramedida generaría disrupciones operacionales que crean riesgos mayores que los que mitiga. Recomendar no hacer algo también es un resultado válido del análisis."
        ]
      },
      {
        titulo: "6. Factibilidad Operativa, Cultural y Legal",
        puntos: [
          "Factibilidad operativa y cultural: una contramedida técnicamente impecable fracasa si el personal no sabe usarla, no se adapta a los procedimientos o la rechaza. Se evalúa antes de comprar, no después de instalar.",
          "Aceptabilidad operacional y ergonomía: un control incómodo o lento termina siendo evadido por los propios usuarios, que crean atajos y anulan la protección.",
          "Capacitación requerida: se analiza la complejidad del equipo y el tiempo, los recursos y el costo de entrenar a operadores y administradores. Forma parte del costo de la contramedida, no es un añadido posterior.",
          "Restricciones arquitectónicas y legales: patrimonio edificado, normas de construcción, servidumbres y límites normativos acotan lo que puede instalarse con independencia del presupuesto disponible.",
          "Impacto sobre la privacidad individual: toda contramedida que capte datos de personas debe revisarse contra el marco de protección de datos antes de proponerse, y no después de que un trabajador reclame.",
          "Impacto ambiental y estético: una barrera que degrada la fachada o el entorno puede ser rechazada por la autoridad o por la propia organización, por efectiva que sea."
        ]
      },
      {
        titulo: "7. Efectos Adversos y Robustez Técnica",
        puntos: [
          "Precedencia absoluta de la vida humana: la contramedida nunca puede comprometer la seguridad de las personas. Un control de acceso que no se libera automáticamente ante una alarma de incendio puede causar muertes durante una evacuación. Es el riesgo secundario más crítico del análisis.",
          "Compatibilidad con los planes de emergencia y evacuación: torniquetes, portones y esclusas se analizan contra las rutas de salida antes de su instalación.",
          "Consecuencias no intencionadas sobre la operación: un control excesivo frena la productividad legítima, entorpece procesos y genera resistencia organizacional.",
          "Vulnerabilidad frente al bypass: evalúa si la barrera puede evadirse sin romperla — saltar un torniquete, escalar una reja, seguir a una persona autorizada.",
          "Vulnerabilidad a la manipulación o sabotaje (tamper): mide si un intruso o un interno malicioso puede desactivar o alterar el control, y qué resistencia mecánica y lógica opone el equipo.",
          "Confiabilidad y redundancia: probabilidad de falla del equipo y existencia de sistemas o energía de respaldo que sostengan la protección cuando el principal falla. La redundancia de energía mediante UPS y generador es el caso más frecuente.",
          "Resistencia al clima y al entorno: grado de protección frente a polvo, agua, temperatura y radiación solar en el punto concreto donde se instalará.",
          "Falsas alarmas: un índice alto satura a la fuerza de respuesta, genera fatiga de alarma y termina restando credibilidad al sistema completo.",
          "Ciberseguridad de los dispositivos físicos e interoperabilidad: cámaras, controladores y paneles son equipos de red. Deben integrarse de forma centralizada con la plataforma existente y no convertirse en el eslabón más débil de la red corporativa."
        ]
      },
      {
        titulo: "8. Validación, Decisión y Documentación",
        puntos: [
          "Prueba de concepto (PoC): verifica el funcionamiento real del equipo en un entorno controlado antes de la compra masiva, y evita adquirir soluciones costosas que no se adaptan a la operación.",
          "Evaluación posterior a la implementación (post-implementation review) y métricas de desempeño: confirman que la contramedida está logrando la reducción de riesgo prometida y no solo que quedó instalada.",
          "Procedimientos operativos estándar asociados: toda contramedida nueva requiere documentar cómo se opera, se mantiene y se responde ante su activación, de forma uniforme entre turnos.",
          "Plan de mantenimiento preventivo y correctivo: sin él, la contramedida se degrada en silencio — sensores sin sensibilidad, baterías agotadas, lentes sucios — hasta fallar cuando se la necesita.",
          "Rol del profesional de seguridad en la decisión final: presenta opciones con su análisis de efectividad y costo, y deja la decisión a la gerencia como propietaria del riesgo. No decide unilateralmente ni limita sus recomendaciones a lo que ya cabe en el presupuesto aprobado.",
          "Contramedidas rechazadas por la gerencia: se documentan en el informe como recomendación no implementada, con el riesgo residual que implica y la fecha de la decisión. Protege a la organización y al propio profesional.",
          "Resultado final del análisis: una selección justificada y priorizada de controles que deja el riesgo dentro del nivel aceptado por la organización, con el riesgo residual explícito y aceptado de forma consciente."
        ]
      }
    ]
  },
  5: {
    mapaConceptual: {
      ubicacion: "La seguridad como habilitador del negocio, no como centro de costo.",
      recorrido: "El ciclo ESRM de cuatro fases: identificar y priorizar, mitigar, responder e investigar, aprender y mejorar.",
      resultado: "Podrás explicar por qué el dueño del riesgo es el dueño del proceso, y distinguir apetito de tolerancia.",
    },
    subsub: [
      {
        titulo: "1. Fundamentos y Cambio de Paradigma",
        puntos: [
          "Definición de referencia del ESRM (Enterprise Security Risk Management): marco estratégico que vincula directamente la gestión de la seguridad con la misión, la visión y las metas de la organización, en lugar de tratarla como una función técnica aislada.",
          "Enfoque impulsado por el valor (value-driven), no por el miedo: la inversión en seguridad se justifica por el valor de negocio que protege — continuidad para operar, resguardo de inversiones para crecer y protección de propiedad intelectual para competir — y no por el catálogo de amenazas.",
          "Diferencia con el modelo tradicional: el modelo tradicional decide qué proteger desde el criterio técnico del área de seguridad; el ESRM parte de los objetivos del negocio y convierte a seguridad en asesor experto que presenta opciones informadas.",
          "Gestión continua, no proyecto: el ESRM es un ciclo permanente. Una evaluación de riesgos aislada envejece con el entorno; la reevaluación periódica es parte del marco, no una buena práctica opcional.",
          "Punto de partida del ciclo: identificar y valorar qué activos son verdaderamente vitales para cumplir las metas estratégicas. Sin esa caracterización previa, cualquier priorización de riesgos carece de base."
        ]
      },
      {
        titulo: "2. El Ciclo ESRM de Cuatro Fases",
        puntos: [
          "Fase 1 — Identificar y priorizar riesgos: determinar qué puede afectar a los activos críticos y ordenar esos riesgos por su impacto sobre el negocio, no por su interés técnico.",
          "Fase 2 — Mitigar riesgos: seleccionar contramedidas proporcionales al nivel de riesgo que atienden, evitando tanto la sobreinversión como la desprotección.",
          "Fase 3 — Responder e investigar incidentes: cuando el riesgo se materializa, gestionarlo, documentarlo e investigarlo para extraer aprendizaje aprovechable.",
          "Fase 4 — Aprender y mejorar: mecanismo de mejora continua. Cada incidente, cada cuasi-incidente (near-miss), cada cambio del entorno de amenazas y cada cambio organizacional obliga a actualizar el análisis, refinar las contramedidas y corregir procedimientos.",
          "Carácter no lineal del ciclo: las cuatro fases se retroalimentan de forma permanente. Sin la cuarta fase, el ESRM degenera en un ejercicio estático que describe el riesgo del año pasado.",
          "Monitoreo del entorno: la vigilancia constante del contexto social, criminal, legal y tecnológico garantiza que la estrategia responda a la realidad presente y no a la pasada."
        ]
      },
      {
        titulo: "3. Propiedad del Riesgo, Gobernanza y Rendición de Cuentas",
        puntos: [
          "El dueño del riesgo es el dueño del negocio: la decisión final de aceptar o tratar un riesgo corresponde al responsable del proceso o del activo, porque es su operación y su presupuesto los que quedan expuestos.",
          "Rol del profesional de seguridad: experto técnico que identifica, cuantifica y presenta opciones con su análisis de efectividad y costo. Asesora, no decide por el negocio.",
          "Error de gobernanza frecuente: que el área de seguridad asuma la aceptación de riesgos que no le pertenecen. Carece de autoridad sobre el activo y distorsiona la línea de responsabilidad de toda la organización.",
          "Gobernanza: estructuras, políticas y procesos formales que alinean las decisiones de seguridad con la estrategia corporativa y el marco legal aplicable, de modo que la seguridad no actúe por impulso ni por criterio individual.",
          "Rendición de cuentas (accountability) y transparencia: cada riesgo aceptado se documenta con su nivel, su riesgo residual y la firma del ejecutivo con autoridad para aceptarlo. Protege a la organización, a la gerencia y al propio profesional de seguridad.",
          "Revisión gerencial (management review): cierre formal de cada ciclo de evaluación, donde la alta dirección revisa resultados, aprueba el tratamiento del riesgo y autoriza el presupuesto para mitigarlo."
        ]
      },
      {
        titulo: "4. Apetito y Tolerancia al Riesgo",
        puntos: [
          "Apetito de riesgo (risk appetite): declaración estratégica del nivel de riesgo que la organización está dispuesta a asumir en la búsqueda de sus objetivos. Se define en el nivel directivo.",
          "Tolerancia al riesgo (risk tolerance): rango de variación aceptable en situaciones operacionales concretas. Opera dentro del apetito declarado.",
          "Relación entre ambos: son complementarios, nunca sinónimos. El apetito fija el marco estratégico; la tolerancia define el margen admisible en la operación diaria.",
          "Aplicación práctica: ante un riesgo de probabilidad alta y consecuencia baja, el tratamiento se gradúa según la política de aceptación de la organización, buscando eficiencia en el control y no la eliminación total del riesgo.",
          "Gestionar no es eliminar: el riesgo cero no existe y perseguirlo resulta económicamente inviable. El objetivo del ESRM es mantener la exposición dentro de lo tolerable, con riesgo residual conocido y aceptado de forma consciente."
        ]
      },
      {
        titulo: "5. Ruptura de Silos y Convergencia",
        puntos: [
          "Eliminación de silos: el riesgo no respeta los límites de los organigramas. Un mismo evento puede afectar simultáneamente a personas, información, instalaciones y reputación, por lo que exige una visión coordinada.",
          "Colaboración interdisciplinaria: Recursos Humanos, Tecnología de la Información y Operaciones aportan información y controles que el área de seguridad no posee por sí sola. Excluirlos genera puntos ciegos en la evaluación.",
          "Convergencia física y cibernética: ambos dominios comparten activos y vectores de ataque; tratarlos por separado deja expuestas las dependencias entre uno y otro.",
          "Participación de los propietarios de activos en la priorización: conocen el valor real del activo dentro de la operación, de modo que su intervención alinea las decisiones de tratamiento con las prioridades del negocio.",
          "Identificación de partes interesadas (stakeholders): paso inicial de toda implementación. Determina con quién se construye el programa, quién decide y quién debe quedar informado.",
          "Cultura de seguridad: sin respaldo visible de la alta dirección y sin apropiación por parte de las áreas, el ESRM queda en el papel. La cultura es condición de la implementación, no su consecuencia."
        ]
      },
      {
        titulo: "6. Medición, Comunicación Ejecutiva y Marcos Relacionados",
        puntos: [
          "Medición del éxito: el ESRM mide resultados de negocio — cuánto riesgo se redujo, cuánto valor se protegió, si el riesgo residual se mantiene dentro del apetito — y no insumos como el presupuesto ejecutado o el número de incidentes reportados.",
          "Métricas alineadas al negocio: los indicadores de seguridad se expresan en el mismo lenguaje que los indicadores corporativos, lo que permite integrarlos en los cuadros de mando (dashboards) de la dirección.",
          "Comunicación basada en riesgos: a la alta gerencia se le presenta el impacto, el valor en riesgo, las opciones con su relación costo-beneficio y una recomendación. El detalle técnico de vulnerabilidades corresponde al informe técnico, no al ejecutivo.",
          "Lenguaje común de riesgos: una terminología compartida en toda la compañía permite comparar y consolidar riesgos de distinta naturaleza y evita que cada área califique con criterios propios.",
          "Relación con el ISO 31000: son complementarios. El ISO 31000 fija principios universales de gestión de riesgos aplicables a cualquier dominio; el ESRM los adapta al dominio de la seguridad corporativa en terminología, proceso y roles. Pueden convivir sin conflicto.",
          "Relación con la continuidad del negocio y la resiliencia: la resiliencia complementa a la mitigación. Una organización resiliente absorbe el impacto y recupera sus operaciones críticas cuando el riesgo se materializa pese a los controles."
        ]
      }
    ]
  },
  6: {
    mapaConceptual: {
      ubicacion: "Tres herramientas distintas: el survey describe, el assessment analiza y la auditoría verifica conformidad.",
      recorrido: "El ciclo de auditoría: alcance, revisión documental, campo, hallazgos, informe y seguimiento.",
      resultado: "Podrás sostener la independencia del auditor, apoyar un hallazgo en evidencia objetiva y priorizar por riesgo.",
    },
    subsub: [
      {
        titulo: "1. Survey, Assessment y Audit: Tres Herramientas con Propósitos Distintos",
        puntos: [
          "Security Survey (encuesta o estudio): es descriptivo y responde a la pregunta qué existe. Levanta el inventario del estado actual de la instalación y su entorno.",
          "Security Assessment (evaluación): es analítico y responde a cuál es el riesgo. Cruza activos, amenazas y vulnerabilidades para cuantificar la exposición.",
          "Security Audit (auditoría): es evaluativa de conformidad y responde a si se cumple lo establecido. Contrasta la práctica real contra políticas, estándares y objetivos definidos.",
          "Uso combinado: un programa maduro aplica las tres en momentos diferentes del ciclo. No son sinónimos ni etapas sustituibles entre sí.",
          "Clasificación por parte interesada (alineada con la ISO 19011): auditoría de primera parte, cuando la organización se audita a sí misma; de segunda parte, cuando la audita un cliente, socio o contratante; de tercera parte, cuando la realiza un organismo externo independiente como una certificadora o un regulador. Cada nivel aporta un grado distinto de independencia."
        ]
      },
      {
        titulo: "2. Preparación: Alcance, Documentos y Planificación",
        puntos: [
          "Definición previa de alcance y objetivos: delimita qué se evalúa, con qué metodología y qué queda fuera. Sin esta frontera, la auditoría se dispersa y sus conclusiones no son interpretables.",
          "Documentos esenciales para preparar la auditoría: políticas, procedimientos, el último informe de riesgos y los contratos de servicios de seguridad. Son los criterios contra los cuales se evalúa la conformidad.",
          "Revisión documental previa (desk audit): examen de políticas, manuales, bitácoras y planos antes de pisar la instalación. Permite conocer lo que debería estar ocurriendo y detectar desviaciones en campo con mayor precisión.",
          "Reunión de apertura (kick-off): alinea expectativas con el auditado, confirma el alcance, los tiempos y los interlocutores, y reduce la fricción durante el trabajo de campo.",
          "Listas de verificación estandarizadas: garantizan cobertura uniforme y comparabilidad entre sedes y entre ciclos, siempre que no sustituyan el juicio profesional del auditor.",
          "Muestreo representativo: en instalaciones grandes o con múltiples sedes, se elige una muestra de áreas críticas para inferir el estado del control general cuando auditar todo resulta inviable en tiempo y recursos."
        ]
      },
      {
        titulo: "3. Independencia, Objetividad y Escepticismo Profesional",
        puntos: [
          "Independencia del auditor: condición esencial para que el resultado sea válido y confiable. Quien audita no debe haber diseñado ni operar el control que evalúa.",
          "Escepticismo profesional: el auditor no asume que lo documentado se cumple. Contrasta la afirmación con evidencia verificable, en especial cuando el auditado presenta su propio desempeño.",
          "Conflicto del profesional de seguridad que audita su propio programa: pierde independencia. Para una evaluación creíble se requiere un auditor interno de otra área o un tercero externo.",
          "Objetividad en la redacción: los hallazgos se sustentan en hechos observados y no en opiniones ni críticas personales, porque el informe puede tener consecuencias laborales y legales."
        ]
      },
      {
        titulo: "4. Técnicas de Campo y Evidencia de Auditoría",
        puntos: [
          "Enfoque multi-método: el recorrido físico detecta deficiencias visibles, las entrevistas revelan cómo se opera en la práctica, la revisión de procedimientos muestra lo que debería hacerse y las pruebas funcionales verifican que los sistemas respondan. Ninguna técnica por separado cubre todos los tipos de vulnerabilidad.",
          "Evidencia de auditoría: información o registro — fotografías, logs, bitácoras — que sustenta cada hallazgo y lo hace verificable por un tercero. Sin evidencia objetiva, el hallazgo carece de peso técnico y legal.",
          "Documentación fotográfica fechada: deja constancia de la condición encontrada en el momento de la inspección y elimina la discusión posterior sobre interpretaciones subjetivas.",
          "Entrevistas al personal operativo: revelan la brecha entre el procedimiento escrito y la ejecución cotidiana, que es donde se alojan las vulnerabilidades procedimentales.",
          "Pruebas de intrusión física controladas: verifican empíricamente si las barreras, la detección y la respuesta funcionan ante un intento real, en lugar de suponerlo a partir de la especificación.",
          "Revisión de registros de mantenimiento y bitácoras de incidentes: muestra la degradación acumulada del sistema y los patrones recurrentes que un recorrido puntual no revela."
        ]
      },
      {
        titulo: "5. Alcance Material: Qué se Audita en una Instalación",
        puntos: [
          "Envolvente física y perímetro: integridad de cercas, muros, techos y aberturas; vigencia de los planos arquitectónicos contra lo construido realmente.",
          "Control de accesos y credenciales: altas, cambios y bajas; control de llaves y credenciales maestras, con registro de quién las tiene, control de duplicados y trazabilidad.",
          "Sistemas técnicos: iluminación de seguridad, comunicaciones y radiofrecuencia, energía de respaldo, protección de las salas de equipos contra intrusión y sabotaje, y nivel de integración entre subsistemas.",
          "Procesos de personas: selección y validación de antecedentes, competencias y capacitación, control de visitantes y contratistas.",
          "Información y cumplimiento: protección de datos y documentación sensible, protocolos de destrucción documental, licencias y permisos vigentes, cobertura de pólizas y análisis de cumplimiento legal.",
          "Seguridad humana: rutas de evacuación, señalización y procedimientos de respuesta ante incidentes críticos. Una salida de emergencia bloqueada se comunica de inmediato al auditado para su corrección urgente, documentando tanto el hallazgo como el aviso, sin esperar al informe final.",
          "Coherencia entre política escrita y práctica: un procedimiento documentado que no se ejecuta no ofrece protección real; constituye una vulnerabilidad procedimental y se reporta como tal."
        ]
      },
      {
        titulo: "6. Hallazgos, Informe y Comunicación",
        puntos: [
          "Hallazgo frente a recomendación: el hallazgo es descriptivo y objetivo — documenta lo observado con su evidencia, sin interpretación. La recomendación es prescriptiva — propone qué hacer. Separarlos permite que la gerencia entienda qué existe antes de decidir qué cambiar.",
          "Estructura del informe de referencia: objetivo, alcance, metodología, hallazgos tanto de conformidad como de no conformidad, conclusiones y recomendaciones. Reportar solo lo negativo distorsiona el estado real del programa.",
          "Resumen ejecutivo: traduce el hallazgo técnico a impacto de negocio y decisión de inversión, porque la alta dirección decide sobre esa base y no sobre el detalle técnico.",
          "Priorización por riesgo: ante un conjunto amplio de recomendaciones, se atienden primero las no conformidades mayores asociadas a riesgos altos. Una no conformidad menor en un área de baja consecuencia puede esperar.",
          "Borrador al auditado antes del informe final: permite corregir errores de hecho y construir la aceptación de los hallazgos, sin que el auditor ceda en el fondo de lo observado.",
          "Comunicación de hallazgos negativos en el cierre: se presentan con evidencia, en términos de riesgo y no de culpa, para que el auditado los asuma como insumo de mejora."
        ]
      },
      {
        titulo: "7. Seguimiento, Madurez y Mejora Continua",
        puntos: [
          "Plan de seguimiento (audit follow-up plan): define quién verificará la implementación de las acciones correctivas, cuándo y cómo. Una auditoría sin seguimiento es un ejercicio incompleto.",
          "Acciones correctivas y preventivas (CAPA): aseguran que los hallazgos se remedien en los plazos acordados y que el mismo riesgo no reaparezca en el siguiente ciclo.",
          "Consecuencia de no auditar periódicamente: el programa se degrada sin que la gerencia lo note — procedimientos que dejan de aplicarse, sistemas que acumulan fallas — hasta que un incidente revela las brechas.",
          "Frecuencia recomendada: ciclos regulares predefinidos, que generan continuidad y permiten ver tendencias, combinados con auditorías no programadas ante cambios significativos como reorganizaciones, expansiones o cambios en el entorno de amenazas. La periodicidad del ciclo regular depende del nivel de riesgo.",
          "Madurez del programa en escala progresiva: documentado (existe en papel), implementado (se ejecuta), medido (tiene métricas), gestionado (se decide con base en esas métricas) y optimizado (mejora continua). Un programa con mucha tecnología o muchos años puede tener madurez baja si no está documentado ni medido.",
          "Indicadores de desempeño de la auditoría: permiten evaluar cuantitativamente si las inspecciones están generando correcciones efectivas y no solo informes. Al auditar un programa de guardias, los indicadores relevantes son de efectividad operacional — cobertura de puestos, tiempo de respuesta y cumplimiento de rondas — y no de esfuerzo ni de costo.",
          "Historial de auditorías y lecciones aprendidas: permite comparar ciclos, detectar hallazgos recurrentes y acreditar la debida diligencia de la organización ante un tercero.",
          "Benchmarking: compara prácticas, métricas y madurez contra organizaciones similares para identificar brechas y mejores prácticas, como herramienta de mejora continua y no de justificación presupuestal."
        ]
      }
    ]
  },
  7: {
    mapaConceptual: {
      ubicacion: "La ley como piso mínimo y el estándar como mejor práctica.",
      recorrido: "Los cuatro bloques normativos: seguridad privada, trabajo, datos personales, y penal y sectorial.",
      resultado: "Podrás fijar los límites del uso de la fuerza, aplicar la expectativa razonable de privacidad y reconocer la responsabilidad solidaria.",
    },
    subsub: [
      {
        titulo: "1. Jerarquía entre la Ley y el Estándar",
        puntos: [
          "La ley y los estándares no se contradicen, se complementan: la norma legal establece el piso mínimo no negociable y el estándar de referencia aporta la mejor práctica por encima de ese piso.",
          "Criterio de aplicación cuando la normativa local exige menos que el estándar: se cumple la ley como mínimo obligatorio y se recomienda el estándar cuando el nivel de riesgo lo justifique, documentando la decisión y su fundamento.",
          "Concurrencia de normas: el marco regulatorio no es excluyente. Varias normas aplican a la vez en sus respectivos ámbitos, y cumplir una no exime de las demás.",
          "Responsabilidad de la organización: identificar todos los requisitos legales aplicables a su actividad, su sector y su ubicación, y acreditar su cumplimiento. El desconocimiento de la norma no es defensa."
        ]
      },
      {
        titulo: "2. Marco de la Seguridad Privada en el Perú",
        puntos: [
          "Ley 28879, Ley de Servicios de Seguridad Privada: regula habilitaciones, uniformes, armamento y funciones de las empresas del rubro.",
          "Actividades expresamente prohibidas por la Ley 28879: ejercer funciones exclusivas de la Policía Nacional — investigación criminal, detenciones fuera de la flagrancia e inteligencia del Estado.",
          "DS 003-2011-IN, reglamento de la ley: fija los elementos mínimos del contrato de servicio — identificación de las partes, número de habilitación ante el MININTER, descripción detallada del servicio, número de efectivos y sus calificaciones, responsabilidades, condiciones de uso de armas y procedimientos de coordinación con la autoridad.",
          "Personal armado: requiere licencia de uso de armas emitida por la SUCAMEC, capacitación aprobada en manejo seguro y porte limitado a los tipos de arma autorizados para seguridad privada. El incumplimiento compromete al trabajador y a la empresa.",
          "Armas no letales: los dispositivos de electrochoque y similares también están alcanzados por la norma de seguridad privada; portarlos sin la homologación correspondiente constituye infracción sancionable.",
          "Obligación del contratante: verificar que la empresa de seguridad cuente con habilitación vigente antes de contratarla, y mantener esa verificación durante toda la relación."
        ]
      },
      {
        titulo: "3. Límites Legales de la Actuación del Personal de Seguridad",
        puntos: [
          "Uso de la fuerza: debe ser proporcional a la agresión, aplicarse como último recurso tras agotar las medidas no coercitivas y limitarse a lo estrictamente necesario para repeler la amenaza.",
          "Protocolos escritos y capacitados: sin procedimientos documentados y entrenados, cada actuación queda al criterio individual del agente y expone a la empresa a responsabilidad penal por lesiones o abuso de autoridad.",
          "Privación de libertad: el personal privado no es policía. La retención solo procede en los supuestos de flagrancia que fija la ley, y el sospechoso debe entregarse de inmediato a la autoridad policial. Exceder ese marco configura el delito de secuestro o coacción.",
          "Retención de documentos de identidad: retener o decomisar el documento de un visitante vulnera el derecho a la libre circulación y a la identidad. La práctica correcta es registrar los datos y devolverlo en el acto.",
          "Inspección corporal y revisión de pertenencias: requiere base contractual o reglamentaria, consentimiento informado y procedimiento uniforme, y debe revisarse con el área legal antes de implementarse.",
          "Marco Ruggie de Naciones Unidas sobre empresas y derechos humanos: impone a la organización respetar los derechos humanos en todas sus operaciones, incluida la seguridad — fuerza proporcional y documentada, prohibición de tratos degradantes y respeto de la libertad de las personas."
        ]
      },
      {
        titulo: "4. Privacidad, Datos Personales y Videovigilancia",
        puntos: [
          "Ley 29733 de Protección de Datos Personales: las grabaciones de video y los registros de acceso son datos personales. Su tratamiento exige finalidad declarada, aviso visible, acceso restringido y plazos de conservación definidos.",
          "Expectativa razonable de privacidad: las cámaras no pueden instalarse en baños, vestuarios ni salas de lactancia bajo ninguna justificación, y su uso debe limitarse a fines de seguridad.",
          "Cámaras orientadas a propiedades vecinas o a la vía pública: pueden invadir la privacidad de terceros y vulnerar la norma de datos, por lo que el ángulo de visión debe limitarse al predio propio.",
          "Grabación de audio oculta: la captación clandestina de conversaciones vulnera el secreto de las comunicaciones y puede configurar delito contra la intimidad cuando no media autorización judicial ni consentimiento.",
          "Plazo de retención de grabaciones: ni el estándar de referencia ni la Ley 29733 fijan un período universal. El principio es conservar solo el tiempo necesario para la finalidad declarada — en la práctica, un rango de quince a noventa días. La retención indefinida vulnera el principio de minimización; si existe una investigación en curso, la grabación se preserva de forma específica.",
          "Alcance extraterritorial del GDPR: si la organización trata datos de residentes europeos, el reglamento europeo puede aplicarle con independencia de dónde esté domiciliada, y no solo al área de tecnología."
        ]
      },
      {
        titulo: "5. Responsabilidad Corporativa y Debida Diligencia",
        puntos: [
          "Responsabilidad solidaria (vicarious liability): la empresa principal puede responder ante terceros por los actos del personal de la contrata. Ninguna cláusula contractual la libera frente a la víctima.",
          "Responsabilidad penal de las personas jurídicas: la organización puede ser sancionada penalmente por actos de corrupción o delitos cometidos por sus colaboradores o intermediarios en su beneficio.",
          "Negligencia en el cumplimiento: cuando el riesgo estaba identificado y documentado y no se adoptó ninguna medida, la organización enfrenta una exposición agravada ante el daño consumado.",
          "Debida diligencia legal en la contratación: verificar habilitaciones, licencias de armas, pólizas, cumplimiento laboral y antecedentes del proveedor antes de firmar, y homologarlo periódicamente después.",
          "Cláusulas contractuales con proveedores de tecnología: deben incluir el cumplimiento de la normativa de datos y la asignación de responsabilidad ante fallas, vulnerabilidades o brechas del equipo o del software suministrado.",
          "Manejo de evidencia y cadena de custodia: sin un procedimiento formal que registre quién recolecta, traslada y conserva cada elemento, la prueba pierde valor jurídico en un proceso."
        ]
      },
      {
        titulo: "6. Otros Marcos Normativos Concurrentes",
        puntos: [
          "Seguridad y salud en el trabajo (Ley 29783): obliga a contar con política de SST, identificar peligros, evaluar riesgos con medidas de control proporcionales e investigar los accidentes de trabajo. Un incidente de seguridad que lesiona a un trabajador activa simultáneamente esta norma y la de seguridad privada.",
          "Normativa sectorial: minería, banca, hidrocarburos y otros sectores imponen requisitos propios que conviven con el marco general, como el DS 024-2016-EM en minería.",
          "Derecho laboral y convenios colectivos: condicionan jornadas, turnos, descansos y la implementación de controles sobre el personal; también la contratación de personal extranjero.",
          "Defensa civil, códigos de construcción y seguridad humana: fijan rutas de evacuación, resistencia al fuego, señalización y aforos que el diseño de seguridad debe respetar. Ninguna contramedida física puede bloquear una vía de evacuación.",
          "Medio ambiente y residuos peligrosos, transparencia y antisoborno, prevención de lavado de activos, protección de infraestructura crítica, propiedad intelectual y secretos industriales, delitos informáticos y permisos aeronáuticos para drones: todos imponen obligaciones concretas al programa de seguridad.",
          "Coordinación con el área legal: toda política, protocolo de uso de la fuerza o control sobre personas se valida con asesoría jurídica antes de su implementación, no después del incidente."
        ]
      },
      {
        titulo: "7. Gestión del Cumplimiento",
        puntos: [
          "Matriz de cumplimiento legal: centraliza, da seguimiento y actualiza todas las obligaciones legales, licencias y normas aplicables, previniendo brechas e incumplimientos.",
          "Auditoría legal periódica: verifica que lo exigido por la norma se cumpla en la práctica y detecta vencimientos de licencias y permisos antes de que los detecte la autoridad.",
          "Registro de cambios regulatorios y jurisprudencia: la norma y su interpretación cambian; un programa que no se actualiza queda desalineado sin que nadie lo advierta.",
          "Documentación del programa: políticas escritas, difundidas y acusadas de recibo por el personal. Una política que no se comunica no es exigible y no acredita diligencia.",
          "Resultado esperado: un programa que opera dentro del marco legal, con las licencias vigentes, la documentación completa y la capacidad de acreditar su diligencia ante una autoridad, un asegurador o un tribunal."
        ]
      }
    ]
  },
  8: {
    mapaConceptual: {
      ubicacion: "La documentación como prueba de debida diligencia.",
      recorrido: "Las tres audiencias del reporte: resumen ejecutivo, informe técnico y bitácora operativa.",
      resultado: "Podrás redactar un hallazgo objetivo, específico y sustentado en evidencia, y manejar la cadena de custodia.",
    },
    subsub: [
      {
        titulo: "1. Para Qué Sirve Documentar",
        puntos: [
          "Función probatoria: la documentación formal es lo que acredita la debida diligencia de la organización ante un tribunal, un regulador o un asegurador. Sin registro, la medida adoptada no existe a efectos legales.",
          "Función de gobernanza: da trazabilidad y consistencia al programa. Lo que no está escrito depende del criterio de quien esté de turno y se pierde con la rotación del personal.",
          "Función de continuidad operativa: permite que el programa sobreviva al cambio de personas. El conocimiento que solo vive en la cabeza del responsable se va con él.",
          "Consecuencia de la ausencia de documentación: el programa se vuelve subjetivo, no auditable y no defendible, por bien ejecutado que esté en la práctica."
        ]
      },
      {
        titulo: "2. El Informe de Evaluación: Estructura y Audiencias",
        puntos: [
          "Estructura mínima de referencia: portada, resumen ejecutivo, alcance y metodología, hallazgos documentados por fase (activos, amenazas, vulnerabilidades, riesgos), recomendaciones priorizadas con su relación costo-beneficio, y anexos con la evidencia.",
          "Resumen ejecutivo frente a informe técnico: el resumen ejecutivo habla el lenguaje del negocio — riesgos, impactos y decisiones de inversión — para la alta gerencia; el informe técnico detalla metodología y evidencia para quienes van a implementar. Son audiencias distintas, no versiones largas y cortas del mismo texto.",
          "Informe operativo diario frente a informe ejecutivo gerencial: el operativo detalla novedades de campo para el control diario; el ejecutivo sintetiza métricas y tendencias para decidir.",
          "Sección de alcance y limitaciones: declara qué se evaluó, con qué metodología y qué fuentes, y qué quedó excluido o no pudo evaluarse y por qué. Sin ella, los hallazgos no son interpretables.",
          "Plan de acción que acompaña al informe: cada acción con responsable nombrado, plazo, recursos requeridos, indicador de cumplimiento y mecanismo de seguimiento. Convierte la recomendación en compromiso ejecutable.",
          "Recomendaciones accionables: específicas, priorizadas, con el riesgo que mitigan y una estimación de costo. Una recomendación genérica no se puede presupuestar ni verificar.",
          "Presentación a la gerencia: en reunión formal, partiendo del resumen ejecutivo y en términos de negocio, para que los que deciden entiendan y decidan. Enviar el informe por correo y esperar preguntas desperdicia el trabajo."
        ]
      },
      {
        titulo: "3. Cómo se Redacta un Hallazgo",
        puntos: [
          "Objetividad: el hallazgo describe lo observado, no lo que el auditor opina. La interpretación corresponde a la recomendación, que va aparte.",
          "Sustento en evidencia: cada hallazgo debe poder respaldarse con documentos, fotografías, registros o entrevistas verificables por un tercero.",
          "Especificidad: no se escribe que la seguridad es deficiente, sino que una cámara determinada tiene un ángulo muerto que impide cubrir un acceso concreto. Lo específico se corrige; lo genérico se archiva.",
          "Lenguaje sin jerga excesiva: el informe lo leen gerentes, abogados y aseguradores. El tecnicismo innecesario reduce su utilidad para quien debe decidir.",
          "Imparcialidad en investigaciones internas: un informe sesgado destruye la justicia laboral, expone a la empresa a demandas por difamación o despido nulo y desacredita al área de seguridad.",
          "Evidencia visual fechada: las fotografías dejan constancia de la condición encontrada y eliminan la discusión posterior sobre interpretaciones."
        ]
      },
      {
        titulo: "4. Reportes de Incidente y Cadena de Custodia",
        puntos: [
          "Contenido de un reporte de incidente completo: descripción objetiva, hora exacta y lugar preciso, personas involucradas — víctimas, testigos y presuntos responsables —, cronología de los hechos, respuesta del equipo, evidencias recolectadas y preservadas, daños cuantificados y causa raíz identificada.",
          "Registro cronológico preciso: la hora y el lugar exactos son lo que permite correlacionar el relato con las grabaciones, los registros de acceso y las comunicaciones.",
          "Firma y validación del supervisor: cierra el reporte, fija la responsabilidad y evita modificaciones posteriores no trazables.",
          "Cadena de custodia: registra cada persona que recolecta, traslada y custodia la evidencia. Si se rompe, la prueba pierde valor jurídico y la investigación se frustra.",
          "Alteración o falsificación de registros: configura delito de falsificación, obstrucción a la justicia y encubrimiento, y convierte un error operativo en responsabilidad penal deliberada de los autores y de la empresa.",
          "Omisión deliberada de registrar un incidente grave: destruye la debida diligencia de la organización ante tribunales y reguladores con el mismo efecto que la falsificación.",
          "Bitácora de turno (logbook) en garitas y centros de control: es el registro primario de la operación y la primera fuente que se consulta tras un incidente, por lo que su llenado no es un trámite administrativo."
        ]
      },
      {
        titulo: "5. Registros Vivos del Programa",
        puntos: [
          "Registro de riesgos (risk register): herramienta dinámica que documenta cada riesgo, su criticidad, el tratamiento decidido, el responsable, el estado de implementación y el riesgo residual actual. A diferencia del informe de evaluación, que es una fotografía estática, el registro se actualiza de forma continua.",
          "Documentación de la aceptación formal de riesgos: documento con el riesgo aceptado, su nivel, el riesgo residual y la firma del ejecutivo con autoridad. Protege a la organización, a la gerencia y al profesional de seguridad.",
          "Excepciones y conformidad del dueño del activo: toda desviación autorizada respecto de la política se registra por escrito y con la conformidad de quien asume la consecuencia.",
          "Procedimientos operativos estándar (SOP): eliminan la improvisación bajo presión y hacen que la tarea rutinaria y la de emergencia se ejecuten igual, de forma segura y predecible, sea quien sea que esté de turno. Un procedimiento ambiguo es peor que no tenerlo, porque confunde en el momento crítico.",
          "Inventario documentado de activos de seguridad: ubicación, estado, número de serie y mantenimiento de cámaras, radios, sensores y controles de acceso, para evitar pérdidas y obsolescencia no advertida.",
          "Registros de mantenimiento, capacitación, simulacros, SLA con proveedores y visitas de fiscalización: cada uno acredita el cumplimiento de una obligación concreta y es lo primero que pide una auditoría.",
          "Análisis de tendencias de incidentes: convierte el archivo histórico en inteligencia — detecta patrones recurrentes y permite anticipar en lugar de solo reaccionar."
        ]
      },
      {
        titulo: "6. Control, Confidencialidad y Retención",
        puntos: [
          "Clasificación de confidencialidad del informe: los informes de evaluación revelan vulnerabilidades y son, por definición, documentos sensibles. Deben llevar su clasificación, con reglas explícitas sobre quién accede, cómo se guarda y cómo se destruye.",
          "Deber de confidencialidad del evaluador: la información obtenida pertenece al cliente. No se divulga sin autorización, no se reutiliza como portafolio profesional y se destruye de forma segura cuando deja de ser necesaria.",
          "Control de versiones de manuales y políticas: permite saber cuándo cambió un procedimiento, quién lo aprobó y qué lo motivó. En una investigación posterior a un incidente, es lo que determina qué procedimiento estaba vigente en ese momento.",
          "Revisión y actualización periódica: el entorno cambia, la tecnología evoluciona y los procesos dejan obsoletos los procedimientos. Una documentación estática pierde valor y puede inducir a error.",
          "Políticas de retención y destrucción: conservar solo lo necesario, por el plazo que exige la finalidad y la ley. Para los informes de evaluación, el estándar no fija un plazo universal, pero conservarlos entre cinco y siete años permite comparar evaluaciones sucesivas y acreditar diligencia dentro de los plazos de prescripción habituales.",
          "Respaldos seguros y cifrados: aseguran la disponibilidad y la recuperación de la documentación crítica y de las grabaciones ante falla, desastre o sabotaje.",
          "Estandarización de formatos entre sedes: sin plantillas comunes, la casa matriz no puede consolidar datos ni comparar perfiles de riesgo entre plantas, y la gobernanza se desordena."
        ]
      },
      {
        titulo: "7. Ética Profesional en el Reporte",
        puntos: [
          "Integridad del informe: el profesional de seguridad responde con su nombre y sus credenciales por el documento que firma. Un informe que omite vulnerabilidades identificadas es engañoso para quien lo use para decidir.",
          "Presión del cliente para suprimir hallazgos: la respuesta correcta no es eliminarlos, sino atender la preocupación legítima de confidencialidad mediante la clasificación del documento y el control de su distribución.",
          "Brecha entre política escrita y práctica real: cuando se detecta, se reporta como vulnerabilidad procedimental. Un procedimiento que no se ejecuta no protege.",
          "Lecciones aprendidas tras cada incidente: se documentan y se incorporan al programa, incluida la revisión de si una brecha de capacitación influyó en el resultado.",
          "Resultado esperado: un sistema de información auditable que respalda la gobernanza del programa, sostiene las decisiones de inversión y protege legalmente a la organización."
        ]
      }
    ]
  },
  9: {
    mapaConceptual: {
      ubicacion: "Las tres características de un PPS bien diseñado: protección en profundidad, protección equilibrada y consecuencia mínima de falla.",
      recorrido: "Las zonas concéntricas: perímetro exterior, perímetro del edificio y áreas internas.",
      resultado: "Podrás especificar cercas, muros, barreras vehiculares, clear zone e iluminación perimetral.",
    },
    subsub: [
      {
        titulo: "1. Las Tres Características de un PPS Bien Diseñado",
        puntos: [
          "Protección en profundidad (defense in depth): el adversario debe superar varias capas sucesivas, no una sola. La cerca exterior demora, el clear zone lo expone, el PIDS detecta, los guardias responden y en el edificio encuentra controles adicionales.",
          "Consecuencia mínima de falla de componente: ningún elemento aislado debe poder derribar el sistema completo. Si una cámara, un sensor o una cerradura falla, el sistema conserva capacidad de detección, retardo y respuesta.",
          "Protección equilibrada (balanced protection): todas las vías de ataque hacia un mismo activo deben ofrecer un tiempo de retardo comparable. Reforzar los cuatro muros de una sala de servidores y dejar la puerta con una cerradura común destruye el equilibrio: el adversario usará la puerta.",
          "Los tres beneficios concretos de la protección en profundidad: aumenta la incertidumbre del adversario sobre el sistema, le exige una preparación más exhaustiva antes de atacar y crea pasos adicionales donde puede fallar o abortar la misión.",
          "Causas típicas de falla de un componente (§2.1.2): factores ambientales no previstos en el diseño original, fallas de diseño del propio componente y fallas provocadas deliberadamente por el adversario como parte del ataque."
        ]
      },
      {
        titulo: "2. Dónde Nacen Realmente las Vulnerabilidades",
        puntos: [
          "Hallazgo central de la Parte II: las vulnerabilidades principales de un PPS rara vez provienen del diseño conceptual, sino de la ejecución — selección, instalación, mantenimiento, operación o integración inadecuadas.",
          "Agravantes habituales: capacitación insuficiente y procedimientos pobres o inexistentes. El mejor equipo mal operado rinde menos que un equipo modesto bien gestionado.",
          "Acoplamiento tecnología-procedimiento: todo cambio tecnológico en el PPS obliga a actualizar los procedimientos del sitio, porque el equipo nuevo cambia qué se detecta, quién evalúa la alarma y cómo se responde.",
          "Alcance de la capacitación del personal de seguridad: además de operar el equipo, debe cubrir conciencia de seguridad y procedimientos de mantenimiento, para que el operador detecte una falla o un uso indebido antes de que se convierta en una brecha.",
          "Qué elementos de diseño conviene incorporar a los procedimientos (§2.3): depende del valor del activo, la amenaza definida, la probabilidad de ataque y la consecuencia de la pérdida — las mismas variables del análisis de riesgo, no una lista genérica aplicable a cualquier sitio."
        ]
      },
      {
        titulo: "3. Criterios de Diseño y Medidas de Desempeño",
        puntos: [
          "Criterio basado en desempeño (performance-based): mide la contribución real del elemento al rendimiento del sistema — probabilidad de detección, minutos de retardo, tiempo de respuesta.",
          "Criterio basado en características (feature-based): solo confirma presencia o ausencia del elemento, típicamente con una lista de verificación. Dice que hay una cerca, no si esa cerca detiene a alguien.",
          "Medidas de desempeño de la función de detección: la probabilidad de detección y el tiempo necesario para comunicar y evaluar la alarma. El tiempo de penetración pertenece a retardo y el tiempo de despliegue a respuesta.",
          "Función de la barrera dentro del modelo: la barrera aporta retardo (delay); no detecta por sí sola. Por eso toda barrera relevante se acompaña de un medio de detección.",
          "Selección de barreras según el riesgo: la decisión entre cerca y muro, o entre perfiles de barrera vehicular, se deriva del análisis de riesgo previo — qué amenazas enfrenta el sitio y cuántos minutos de retardo se necesitan contra ellas — no del catálogo del proveedor ni del presupuesto disponible."
        ]
      },
      {
        titulo: "4. Zonas Concéntricas y Elección Cerca-Muro",
        puntos: [
          "Modelo de zonas concéntricas: perímetro exterior, que delimita la propiedad con cercas, muros y barreras vehiculares; perímetro del edificio, que controla el acceso a la estructura mediante puertas, ventanas y fachada; y áreas internas, donde residen los activos críticos con controles propios.",
          "Trade-off muro frente a cerca de eslabón de cadena: el muro entrega más retardo, sobre todo ante vehículos, y bloquea la visibilidad hacia el interior protegiendo los activos de la observación externa; pero también ciega al guardia hacia afuera. La cerca permite vigilancia en ambos sentidos y cuesta menos, con menor retardo.",
          "Puertas y ventanas como punto más débil: son aberturas funcionales en una envolvente diseñada para resistir, y por eso su resistencia es casi siempre inferior a la de paredes, pisos y techos. Un perímetro se evalúa por su abertura más débil.",
          "Número de puntos de acceso: el mínimo necesario desde el punto de vista de seguridad, porque cada acceso es una vulnerabilidad potencial, pero suficiente para la operación normal y para la evacuación de emergencia conforme a la normativa de vida segura.",
          "Especificación mínima de cerca de eslabón de cadena en instalación de mediano riesgo: 1,8 metros (6 pies) de altura más extensión superior de alambre de púas o concertina.",
          "Dirección de la extensión superior: inclinada hacia afuera, en dirección del atacante, porque la lógica es direccional — así dificulta el escalamiento desde el exterior. Vertical o inclinada hacia adentro facilitaría al intruso el paso final."
        ]
      },
      {
        titulo: "5. Clear Zone, Iluminación y Detección Perimetral",
        puntos: [
          "Clear zone (zona despejada): espacio libre a ambos lados de la cerca, típicamente de 3 a 5 metros por lado. Elimina puntos de ocultamiento, permite patrullar y observar, y evita que objetos o vegetación sirvan de apoyo para escalar.",
          "Árboles con ramas sobre la cerca: vulnerabilidad física documentada, porque permiten escalar desde fuera y descender al interior anulando por completo la función de retardo de la cerca. Se documenta como hallazgo y se corrige podando o reubicando la línea perimetral.",
          "Iluminación perimetral: parte integral del sistema de barreras. Debe iluminar el clear zone sin dejar sombras, orientarse de modo que el guardia interior no quede deslumbrado y permitir que el CCTV opere con el contraste que necesita.",
          "PIDS (Perimeter Intrusion Detection System): cubre la función de detección mientras la barrera cumple la de retardo. Detecta la tentativa en tiempo real y alerta al equipo de respuesta; incluye sensores de vibración en cerca, cables enterrados, barreras de microondas e infrarrojos.",
          "Corte del suministro eléctrico antes de forzar el acceso: el diseño responde con energía de respaldo para los componentes críticos y con supervisión de línea, de modo que la pérdida de alimentación genere alarma en lugar de silencio.",
          "Vigilancia técnica y barridos (sweeps): complementan el perímetro frente a la intrusión encubierta y la escucha no autorizada, que ninguna cerca detiene."
        ]
      },
      {
        titulo: "6. Protección Vehicular y Anti-VBIED",
        puntos: [
          "Standoff distance: distancia entre el punto posible de detonación y la estructura protegida. Es uno de los conceptos centrales del diseño anti-VBIED, porque la onda de presión se disipa con el cuadrado de la distancia: duplicar la separación reduce el daño estructural de forma drástica.",
          "Diseño del acceso vehicular: combina standoff, medidas de reducción de velocidad — serpentines o chicanes y resaltos — que impiden al vehículo alcanzar velocidad de impacto, y una barrera capaz de detener la masa y velocidad previstas.",
          "Barreras vehiculares activas: se mueven para permitir el acceso autorizado y bloquean el no autorizado. Incluyen pilones hidráulicos retráctiles, barras de seguridad, placas de cuña y bloqueadores de carriles.",
          "Jersey barriers o bloques tipo New Jersey: barreras de concreto prefabricadas de perfil trapezoidal, conectables en serie, reutilizables y reubicables, con buena capacidad de protección vehicular. Su ventaja sobre el muro permanente es la flexibilidad de despliegue.",
          "Piggybacking vehicular: equivalente vehicular del tailgating peatonal — un vehículo no autorizado cruza aprovechando que la barrera se abrió para uno autorizado. Se previene con control de un vehículo a la vez, detección de presencia en el carril y barreras de cierre rápido.",
          "Man trap, porta o esclusa peatonal: cámara de dos puertas interbloqueadas en la que la persona se autentica entre ambas. Imposibilita el tailgating porque el sistema no deja pasar a dos personas con una sola credencial, y se recomienda en accesos de alta criticidad."
        ]
      },
      {
        titulo: "7. CPTED Aplicado al Perímetro",
        puntos: [
          "Vigilancia natural: el diseño permite que personas legítimas vean aproximarse una amenaza, mediante líneas de visión limpias, iluminación y ubicación de ventanas y accesos.",
          "Control natural de accesos: el diseño canaliza el movimiento hacia puntos controlados mediante senderos, jardineras y cambios de nivel, en lugar de depender solo de prohibiciones.",
          "Refuerzo territorial: el diseño comunica que el espacio tiene dueño y está vigilado, con señalización, cambios de pavimento y transiciones claras entre lo público y lo privado.",
          "Mantenimiento: un perímetro descuidado — vegetación crecida, luminarias quemadas, cercas dañadas — señala ausencia de control y eleva la probabilidad de ataque.",
          "Cerca perimetral dañada y no reparada: más allá de la brecha física, indica un fallo del programa de mantenimiento y comunica al observador que el sitio no está supervisado."
        ]
      }
    ]
  },
  10: {
    mapaConceptual: {
      ubicacion: "El principio de proporcionalidad: el nivel de autenticación se fija según la criticidad de la zona.",
      recorrido: "Las zonas de seguridad, el ciclo de vida de la credencial y las escuelas del CPTED.",
      resultado: "Podrás elegir factores de autenticación y resolver anti-passback y fail-safe frente a fail-secure sin romper el life safety.",
    },
    subsub: [
      {
        titulo: "1. Zonas de Seguridad y Proporcionalidad",
        puntos: [
          "Zonas de seguridad: categorizan las áreas según su criticidad para fijar un nivel de autenticación proporcional. Zona pública — lobby y recepción, sin autenticación o con registro de visitantes; zona restringida — acceso con credencial; zona crítica — autenticación reforzada y registro completo.",
          "Zona controlada (§3.2): área sensible como la sala de cómputo o el muelle de carga, con acceso limitado al personal que trabaja allí y no abierta al público general.",
          "Principio de proporcionalidad: el nivel de autenticación debe corresponder al riesgo del activo protegido. Un centro de datos justifica autenticación multifactor; una oficina administrativa no.",
          "Need-to-know y need-to-go: mínimo privilegio aplicado al acceso físico. El empleado accede solo a las áreas estrictamente necesarias para sus funciones; el administrador de TI necesita el centro de datos, el contador no.",
          "Segregación de funciones (separation of duties): nadie debe poder completar por sí solo un proceso crítico. Quien programa las credenciales no debe ser quien autoriza los accesos ni quien audita el sistema."
        ]
      },
      {
        titulo: "2. Autenticación: los Tres Factores",
        puntos: [
          "Algo que tienes: tarjeta de proximidad, llave, token. Es el factor más común y el más fácil de prestar, perder o clonar.",
          "Algo que sabes: PIN, contraseña, código. No se pierde físicamente pero se comparte, se observa y se olvida.",
          "Algo que eres: biometría — huella, iris, reconocimiento facial. Vincula la credencial a la persona, no al objeto.",
          "Autenticación multifactor: combina factores de categorías distintas. Dos tarjetas no son dos factores; tarjeta más PIN sí lo son.",
          "Cuándo aplicar biometría: solo donde el riesgo lo justifica. Agrega costo de lector, fricción operacional por el mayor tiempo de autenticación y consideraciones de privacidad sobre el dato biométrico, de modo que su uso indiscriminado es desproporcionado.",
          "Código de coacción (duress code): el usuario tiene un PIN normal y otro de coacción. Si lo obligan a abrir, ingresa el de coacción: la puerta se abre con normalidad y el sistema envía una alarma silenciosa, sin delatar al usuario ante el agresor."
        ]
      },
      {
        titulo: "3. Vulnerabilidades Clásicas del Control de Accesos",
        puntos: [
          "Tailgating o piggybacking peatonal: la vulnerabilidad más frecuente. La persona autorizada abre y una no autorizada entra detrás antes del cierre. Contramedidas: esclusas, torniquetes de altura completa, detección de ocupación, señalización y cultura de no permitir el paso.",
          "Anti-passback: resuelve el préstamo de credencial — A entra, pasa la tarjeta hacia afuera y B la usa. El sistema rechaza una entrada si no registró la salida previa de esa credencial.",
          "Credential creep: acumulación de accesos a lo largo de los años. Un empleado con cinco años puede conservar acceso a doce áreas cuando su rol actual requiere tres. Cada acceso sobrante es superficie de ataque y se corrige con recertificación periódica.",
          "Falta de integración entre el control de accesos y recursos humanos: cuando la baja de personal no dispara la revocación automática, el sistema queda dependiendo de un aviso manual que suele no ocurrir.",
          "Credenciales activas de exempleados: vulnerabilidad crítica y sistémica, no un error puntual, porque revela que el procedimiento de desvinculación no se ejecuta. El hallazgo se clasifica por la falla del proceso, no por el número de tarjetas.",
          "Standalone frente a networked: el sistema standalone autentica localmente en cada lector, por lo que revocar una credencial obliga a actualizar físicamente lector por lector; el sistema en red revoca de forma central e inmediata y centraliza los registros."
        ]
      },
      {
        titulo: "4. Ciclo de Vida de la Credencial",
        puntos: [
          "Onboarding: emisión con los accesos estrictamente necesarios para el rol, bajo need-to-go.",
          "Cambios: actualización cuando el empleado cambia de puesto o de sede, agregando lo nuevo y retirando lo anterior.",
          "Offboarding: revocación inmediata y recuperación física de la credencial al terminar la relación laboral.",
          "Provisioning completo: verificación de identidad, autorización documentada por el supervisor o recursos humanos, configuración de los accesos del rol, entrega registrada y constancia firmada.",
          "Control de acceso basado en roles (RBAC): en lugar de administrar permisos persona por persona, se definen perfiles por rol y se asigna el perfil. Simplifica la administración, hace auditable el criterio y evita que cada alta se decida por correo.",
          "Credenciales de visitante: limitadas al área específica, temporales por el día o por la visita, visualmente distintivas y devueltas a la salida con registro de entrada y salida.",
          "Registro mínimo del sistema: quién — identificador del titular de la credencial; dónde — punto de acceso específico; cuándo — fecha y hora; y resultado — autorizado o denegado. Sin el resultado, el registro no sirve para investigar intentos fallidos."
        ]
      },
      {
        titulo: "5. Life Safety: el Límite No Negociable",
        puntos: [
          "La vida humana tiene precedencia sobre la protección de activos. Es un principio no negociable, alineado con los códigos de vida segura y construcción.",
          "Las salidas de emergencia deben poder abrirse siempre desde el interior sin llave, sin credencial y sin conocimiento especial, por mucho que eso reduzca el control.",
          "Fail-safe: ante falla de energía o del sistema, la cerradura libera y la puerta se abre. Prioriza la evacuación y es el modo obligatorio en rutas de escape.",
          "Fail-secure: ante la falla, la puerta permanece cerrada. Prioriza la protección del activo y se usa donde no hay ocupación o no es ruta de salida.",
          "Decidir entre ambos no es una preferencia técnica: depende de si esa puerta es vía de evacuación. Un almacén de alto valor sin ocupación admite fail-secure; una escalera de emergencia nunca."
        ]
      },
      {
        titulo: "6. CPTED: Escuelas, Estrategias y Método",
        puntos: [
          "Jane Jacobs (1961) introdujo los 'ojos en la calle': la vigilancia natural desde áreas de uso intenso distingue lo público de lo privado y previene el delito. Es el antecedente directo del CPTED.",
          "Espacio defendible de Oscar Newman: territorialidad, vigilancia natural, imagen y entorno o contexto del lugar — cuatro componentes.",
          "Las cuatro estrategias del CPTED: control natural de accesos, vigilancia natural, refuerzo territorial y mantenimiento, este último ligado a la teoría de las ventanas rotas.",
          "Las tres medidas de implementación: naturales, logradas por el propio diseño; mecánicas, como cerraduras, cámaras y cercas; y organizacionales, como patrullas, conserjes y vigilancia vecinal.",
          "Método 3-D de Crowe: Designación cubre el propósito del espacio, Definición cómo están establecidos sus límites físicos y sociales y quién es su propietario o responsable, y Diseño su forma física.",
          "CPTED de segunda generación (Saville y Cleveland, 2008): añade el ingrediente social — cohesión, umbral de capacidad, conectividad y cultura comunitaria — sin descartar el diseño físico de la primera generación.",
          "Prevención situacional del delito (Cornish y Clarke), cuatro enfoques: incrementar el esfuerzo, incrementar el riesgo, disminuir los beneficios esperados y eliminar las excusas.",
          "Selección del objetivo (Weisel, 2005): el delincuente confiado se siente atraído por objetivos poco protegidos, con vigilancia deficiente y buena posibilidad de escape.",
          "Repetición de la victimización: un lugar o una persona ya victimizada tiene mayor riesgo de volver a serlo, de modo que reforzar la seguridad justo después del primer incidente es cuando más rinde.",
          "Control espacial y temporal, aplicado a una escuela: separar adultos de menores mediante vigilancia natural, programar horarios distintos por nivel y definir el movimiento esperado en cada momento del día."
        ]
      },
      {
        titulo: "7. Parámetros de Diseño del Entorno",
        puntos: [
          "Vegetación: setos y arbustos bajos por debajo de 3 pies (1 m) y copas de árboles por encima de 8 pies (2,5 m), para mantener despejada la línea de visión.",
          "Columnas de estacionamiento: redondas o rectangulares en vez de cuadradas, porque las cuadradas generan puntos ciegos que pueden ocultar a un agresor.",
          "Planta del edificio: rectangular simple antes que en forma de L, porque las esquinas entrantes hacen que las ondas de una explosión reboten y se amplifiquen dentro de la estructura por difracción.",
          "Estacionamiento no controlado: distancia mínima sugerida de 100 pies (30 m) respecto del edificio, para reducir el efecto de una eventual explosión vehicular.",
          "Ubicación de cajeros automáticos: evitar emplazamientos próximos a bares u otros establecimientos con consumo de alcohol o drogas, por la mayor tasa de delincuencia asociada."
        ]
      }
    ]
  },
  11: {
    mapaConceptual: {
      ubicacion: "La función de detección dentro del sistema de protección.",
      recorrido: "Los tres pilares del sensor: probabilidad de detección, tasa de alarmas no deseadas y vulnerabilidad a la anulación.",
      resultado: "Podrás elegir la tecnología de sensor, cerrar la línea continua de detección y diseñar las pruebas de aceptación.",
    },
    subsub: [
      {
        titulo: "1. Función y Lógica del IDS",
        puntos: [
          "El sistema de detección de intrusos (IDS) cumple la función DETECT dentro del modelo Deter-Detect-Delay-Respond-Recover. Su valor no está en alarmar, sino en alarmar con suficiente anticipación para que la respuesta llegue antes de que el adversario complete su objetivo.",
          "Time-to-detect (TTD): tiempo que transcurre entre el inicio de la intrusión y la alarma evaluada. Entra directamente en la ecuación del sistema — el tiempo disponible para responder es el retardo de las barreras menos el tiempo de detección y el tiempo de reacción del operador. Un TTD alto consume el retardo que pagaron las barreras.",
          "IDS perimetral frente a IDS interior: el perimetral es la primera capa y detecta la violación del límite exterior, cuando el adversario aún está fuera o en el clear zone; el interior es la segunda capa y detecta al que ya penetró la envolvente. La protección en profundidad exige ambas.",
          "IDS monitoreado frente a local: el monitoreado transmite a una central que verifica el evento y notifica a la respuesta o a las autoridades, garantizando atención incluso sin personal en sitio; el local solo activa una sirena y depende de que alguien la escuche y actúe.",
          "Panel de control: es el cerebro del sistema. Recibe las señales de todos los sensores, aplica la lógica — si el sistema está armado, qué zona se activó, si la condición exige alarma — y comunica el evento al operador y a la central.",
          "Protección en profundidad aplicada a sensores: usar varias líneas de detección aumenta la probabilidad de que al menos una capa detecte al intruso aunque una línea individual falle o sea derrotada."
        ]
      },
      {
        titulo: "2. Los Tres Pilares de Desempeño",
        puntos: [
          "Probabilidad de detección (PD): proporción de intrusiones reales que el sensor detecta. Es el primer pilar y el único que mide capacidad efectiva.",
          "Tasa de alarmas no deseadas (NAR): frecuencia con que el sensor alarma sin intrusión. Agrupa las alarmas falsas, originadas por fallo del propio equipo, y las alarmas no deseadas, causadas por el entorno — fauna, clima, interferencia electromagnética.",
          "Vulnerabilidad a la anulación: facilidad con que el adversario puede derrotar el sensor. Un sensor de PD alta que se burla con un movimiento lento no protege.",
          "Especificación típica: PD mínima declarada de 90 % para la línea de detección, con un nivel de confianza del 95 % para esa medición. El número sin el nivel de confianza no significa nada.",
          "Las dos formas de derrotar un sensor: evitarlo, pasando por fuera de su zona de detección, o engañarlo, atravesando la zona normal sin generar alarma — típicamente moviéndose muy lento.",
          "Falsas alarmas como mayor problema operacional: cuando el sistema alarma constantemente sin intrusión real, los operadores desarrollan fatiga de alarma y terminan ignorando o inhibiendo las zonas, de modo que el sistema queda neutralizado por su propio ruido."
        ]
      },
      {
        titulo: "3. Clasificación de Sensores",
        puntos: [
          "Activo frente a pasivo: el sensor activo emite una señal y mide los cambios en ella — microondas biestáticas, haz de infrarrojos; el pasivo solo escucha la energía que el entorno o el intruso emiten — PIR, acústicos, de vibración.",
          "Volumétrico frente a lineal: el volumétrico alarma por movimiento o presencia dentro de un volumen de espacio; el lineal detecta solo a lo largo de una línea estrecha de cobertura, como un borde, un cable o un haz.",
          "Los cinco ejes de clasificación de un sensor exterior: pasivo o activo, encubierto o visible, línea de visión o seguimiento del terreno, volumétrico o lineal, y por aplicación — montado en valla, enterrado o autosoportado.",
          "Microondas biestático: transmisor y receptor separados generan un campo de microondas; el cuerpo que cruza ese campo produce un cambio de fase que el receptor interpreta como alarma.",
          "Haz de infrarrojos (beam detector): proyecta un haz o cortina entre transmisor y receptor, y la interrupción genera la alarma. El corte transversal típico del volumen de detección es de 2 a 6 pulgadas (5 a 15 cm) de ancho.",
          "Fibra óptica perimetral: el cable instalado en la cerca actúa como sensor distribuido — cualquier perturbación mecánica, escalamiento o corte altera la luz transmitida y localiza el punto afectado. Es inmune a la interferencia electromagnética.",
          "Cable coaxial con portadora frente a sensor de perturbación de cercas: el coaxial detecta por cambio en el campo electromagnético radiado alrededor del cable; el de perturbación usa transductores — piezoeléctricos, geófonos — que sienten directamente la vibración o la tensión.",
          "Sensor de efecto Hall en puertas: mide la intensidad y la polaridad del campo magnético, no solo su presencia. Por eso es más difícil de burlar que un interruptor magnético simple, al que un imán externo puede engañar.",
          "Sensores de rotura de cristal: el pasivo usa un micrófono que escucha la frecuencia característica de la rotura, normalmente por encima de 20 KHz; el activo coloca un transductor sobre el propio cristal. El patrón acústico que se busca es el impacto de baja frecuencia seguido de inmediato por la fragmentación de alta frecuencia.",
          "Sensor de malla o rejilla frente a sensor de vibración: la malla detecta el corte o rotura física del propio alambre que cubre una abertura como una ventilación o claraboya; el de vibración detecta el impacto o el esfuerzo de corte transmitido a una pared o superficie.",
          "Sensor de alfombra o tapete: umbral de peso configurable, ajustable dentro de un rango aproximado de 24,4 a 97,6 kg/m².",
          "VMD digital frente a analógico: el digital divide la escena en celdas y las procesa por separado, lo que permite ajustar la sensibilidad por zona y reduce las alarmas no deseadas frente al analógico, que evalúa la señal de video completa de forma uniforme."
        ]
      },
      {
        titulo: "4. Tecnología Dual y Lógica AND",
        puntos: [
          "Sensor de doble tecnología (dual-tech): combina dos principios físicos distintos, típicamente PIR que detecta calor corporal y microondas que detecta movimiento por efecto Doppler.",
          "Lógica de puerta AND: solo genera alarma cuando ambas tecnologías detectan dentro de un intervalo determinado. Como cada tecnología tiene causas de alarma no deseada diferentes, es improbable que ambas se activen a la vez por una causa espuria.",
          "Costo de la puerta AND: reduce mucho la NAR, pero introduce un pequeño retraso en la detección y baja algo la PD, porque exige que las dos tecnologías acierten.",
          "Efecto Doppler como fuente de problema: es el cambio de frecuencia que el sensor registra cuando un objeto se mueve en su campo; vehículos cercanos o luminarias fluorescentes con gas ionizado producen un cambio similar y generan alarma.",
          "Línea continua de detección: el perímetro debe formar un anillo cerrado sin brechas. Donde el sensor principal no cubre de forma uniforme — esquinas, puertas de servicio — se necesita un sensor alternativo para esa zona."
        ]
      },
      {
        titulo: "5. Entorno y Causas de Alarma No Deseada",
        puntos: [
          "Selección de sensores exteriores: debe considerar el entorno completo — lluvia que activa sensores de vibración, viento que mueve vegetación y dispara PIR, frío extremo que afecta la electrónica, y fauna local.",
          "Rango térmico exigible a un sensor exterior: operación de -30 °F a 150 °F (-34 °C a 66 °C) con hasta 95 % de humedad relativa, considerablemente más amplio que el del sensor interior, de 32 °F a 120 °F.",
          "Ruido de fondo: el tráfico de carreteras, los ferrocarriles y los aeropuertos cercanos son fuentes típicas que generan alarmas no deseadas en sensores exteriores.",
          "Condiciones interiores que afectan al sensor, además de la temperatura: energía electromagnética de líneas de distribución, radiofrecuencia y equipos telefónicos; radiación nuclear; y energía acústica de compresores y maquinaria.",
          "PIR y luz solar directa: la radiación que entra por ventanas, o el calor que el sol genera en objetos del área, crea gradientes de temperatura que el PIR interpreta como movimiento de un cuerpo.",
          "Ubicación del PIR: considerar el patrón de detección — la mayoría detecta mejor el movimiento transversal al haz que el frontal —, las fuentes de calor fijas y las corrientes de aire.",
          "Sensores inalámbricos: cuando varios transmiten en el mismo rango se producen colisiones de radiofrecuencia, los mensajes se pierden o se bloquean entre sí y el receptor deja de recibir el estado esperado del sensor.",
          "Exposición del cableado exterior: los sensores al aire libre son los más expuestos, por lo que se recomienda blindaje, puesta a tierra adecuada cerca de la zona despejada y, en alta seguridad, canalización en tubo metálico."
        ]
      },
      {
        titulo: "6. Resiliencia: Supervisión de Línea, Tamper e Inhibición",
        puntos: [
          "Supervisión de línea (line supervision): si el adversario corta el cable entre el sensor y el panel, un sistema sin supervisión no detecta la falla y el panel interpreta silencio como normalidad. Con supervisión, el corte o el cortocircuito generan alarma de problema.",
          "Detección de manipulación (tamper detection): función de meta-seguridad que alarma cuando alguien intenta neutralizar el sensor antes de la intrusión — abrir la carcasa, desconectar cables, cubrir el lente.",
          "Protección contra manipulación en el cableado: interruptores en cajas de conexión y canalización metálica que alarman si alguien abre, desconecta o manipula físicamente el sensor o su cableado.",
          "Inhibición de zona (zone bypass): función legítima pero que exige control — el técnico que trabaja fuera de horario en un área protegida necesita inhibir esa zona, y por eso la inhibición se autoriza, se registra y se revierte automáticamente al finalizar la ventana.",
          "Alarma en cascada (escalation): si el operador no confirma la alarma dentro del tiempo definido, el sistema la escala al supervisor, luego a la central y luego a la respuesta externa. Garantiza que ningún evento quede sin atención por omisión del operador.",
          "Zone mapping: diseño de las zonas de detección agrupando sensores en zonas lógicas — planta baja norte, sala de servidores — en lugar de una alarma genérica para todo el edificio. Permite que la respuesta sepa a dónde ir y acorta el tiempo de evaluación."
        ]
      },
      {
        titulo: "7. Pruebas, Normas y Certificación",
        puntos: [
          "Prueba de aceptación del IDS: cada sensor se prueba individualmente, no por muestreo; la cobertura se verifica caminando la zona de detección declarada; la tasa de falsas alarmas se mide contra el límite especificado; y se documenta el resultado de cada punto.",
          "Regla de las dos personas (§4.4.3): las pruebas las realizan dos personas autorizadas en conjunto, para que ninguna persona sola pueda comprometer la seguridad de la instalación durante la prueba.",
          "UL: aprueba dispositivos de seguridad y mantiene listas públicas de productos certificados.",
          "NFPA 72: código de la National Fire Protection Association que consolidó los antiguos códigos 71 y 72A-H.",
          "ASTM, mediante su comité F-12 de Security Systems, publicó Building Security (Stroik, 1981), orientada a establecer una base de referencia para construir y evaluar sistemas de seguridad."
        ]
      }
    ]
  },
  12: {
    mapaConceptual: {
      ubicacion: "El doble propósito del video: monitorear en vivo y servir como evidencia forense.",
      recorrido: "Los niveles de imagen (detección, reconocimiento e identificación) y la arquitectura cámara, VMS y almacenamiento.",
      resultado: "Podrás definir campo de visión, cuadros por segundo y retención, y proteger la cadena de custodia.",
    },
    subsub: [
      {
        titulo: "1. Niveles de Imagen según el Propósito",
        puntos: [
          "Detección: responder si hay alguien ahí. Es el nivel más bajo y admite menor densidad de píxeles.",
          "Reconocimiento: responder qué características tiene la persona — si es hombre o mujer, qué ropa lleva. Exige resolución intermedia.",
          "Identificación: responder quién es esa persona concreta, con calidad suficiente para sostenerlo ante un tercero. Es el nivel más exigente y el que define la especificación de las cámaras de accesos.",
          "Consecuencia de diseño: especificar toda la instalación al nivel de identificación encarece el sistema sin necesidad; especificarla toda al nivel de detección produce grabaciones inútiles cuando hay un incidente. El nivel se asigna cámara por cámara según lo que esa cámara deba probar.",
          "Field of view (FOV): ángulo de escena que cubre la cámara. Un FOV amplio, de unos 120°, cubre más área pero reparte menos píxeles por metro, de modo que gana cobertura a costa del detalle. Es el intercambio central del diseño de cobertura.",
          "Frame rate (fps): a 1-4 fps el video se ve entrecortado y puede perderse un movimiento rápido entre cuadros; alrededor de 15 fps el movimiento es continuo y utilizable forensemente; más allá aumenta el almacenamiento sin aportar valor probatorio proporcional."
        ]
      },
      {
        titulo: "2. Tipos de Cámara y su Uso",
        puntos: [
          "Cámara fija: cubre un encuadre constante y predecible. Es la base del sistema, porque garantiza que un punto crítico esté siempre grabado.",
          "Cámara PTZ (pan-tilt-zoom): permite seguir un evento, pero tiene una limitación operacional crítica — mientras el operador la dirige hacia un punto, el área que normalmente cubría queda sin vigilancia. Por eso la PTZ complementa cámaras fijas, nunca las reemplaza en un punto crítico.",
          "Cámara multisensor o panorámica 360°: útil en espacios abiertos grandes — estacionamientos, plazas, lobbies amplios, depósitos — donde sustituye a varias cámaras fijas con una sola instalación y un solo punto de cableado.",
          "DVR frente a NVR: el DVR recibe señal analógica de cámaras tradicionales, la digitaliza y la almacena, haciendo el procesamiento en el propio equipo; el NVR recibe flujo ya digital de cámaras IP por red, de modo que el procesamiento ocurre en la cámara y el NVR gestiona y almacena.",
          "VMS (Video Management System): el sistema operativo del CCTV IP moderno. Gestiona la grabación — continua, por movimiento, por horario o por evento —, la reproducción y búsqueda, los permisos de usuario y la integración con el control de accesos y las alarmas."
        ]
      },
      {
        titulo: "3. Iluminación, Contraluz y Condiciones Difíciles",
        puntos: [
          "Diseño de CCTV exterior: debe considerar el rango completo de iluminación, de la oscuridad nocturna al brillo solar directo, la sensibilidad mínima de la cámara en lux y la iluminación suplementaria necesaria.",
          "Backlight o contraluz: vulnerabilidad frecuente en accesos con puerta al exterior. Si la cámara está dentro apuntando hacia la puerta, la luz del día detrás de la persona la convierte en una silueta negra, inútil para identificar.",
          "WDR (Wide Dynamic Range): la respuesta a esa situación. Se aplica cuando en el mismo encuadre coexisten zonas muy brillantes y muy oscuras, porque una cámara estándar quema las brillantes o hunde las oscuras, pero no resuelve ambas.",
          "Solución complementaria al contraluz: reubicar la cámara fuera del eje de la puerta o iluminar el rostro desde el interior, de modo que el sujeto no quede solo recortado contra la luz.",
          "Indicadores de que un sistema de CCTV es efectivo: cobertura sin zonas muertas verificada en campo, calidad de imagen adecuada al propósito de cada cámara, retención suficiente para el ciclo de detección de incidentes y evidencia realmente utilizable. No son indicadores el número de cámaras ni el porcentaje de disponibilidad del equipo."
        ]
      },
      {
        titulo: "4. Almacenamiento y Retención",
        puntos: [
          "Cálculo del almacenamiento: depende de la resolución, el frame rate, el factor de compresión y los días de retención, multiplicado por el número de cámaras. Omitir cualquiera de esas variables produce un dimensionamiento equivocado.",
          "Compresión: H.265 es aproximadamente un 50 % más eficiente que H.264 para la misma calidad percibida, lo que reduce el almacenamiento o permite más días con el mismo disco.",
          "Retención diferenciada: asignar días distintos por zona según la criticidad — por ejemplo 15 días en un lobby de empleados y 90 días en la sala de servidores. Optimiza el almacenamiento sin sacrificar la evidencia donde importa.",
          "Criterio para fijar la retención: el tiempo típico que tarda la organización en detectar ese tipo de incidente. Un hurto de inventario que se descubre en el conteo mensual requiere retención superior a 30 días o la grabación ya no existe cuando se la necesita."
        ]
      },
      {
        titulo: "5. Analítica, Metadatos y Modo de Monitoreo",
        puntos: [
          "Video analytics: convierte el CCTV de reactivo en proactivo. En lugar de exigir que un operador vigile decenas de cámaras de forma continua —algo operacionalmente insostenible—, el sistema detecta cruce de línea, merodeo, objeto abandonado o dirección prohibida y llama la atención del operador.",
          "Metadatos de video: describen lo que ocurre en la escena y permiten buscar en lugar de revisar. Hacen posible consultar todas las apariciones de una persona con determinada característica en una ventana de tiempo, en vez de mirar horas de grabación.",
          "LPR o ALPR (reconocimiento de placas): lee automáticamente la placa de cada vehículo que se aproxima, la compara contra listas blancas y negras y automatiza la decisión de acceso, además de dejar registro de cada ingreso y salida.",
          "Monitoreo proactivo: observación en tiempo real para prevenir e intervenir durante el evento, cuando el intruso aún está en el perímetro.",
          "Monitoreo reactivo: revisión posterior de la grabación para investigar y sostener la evidencia. Ambos usos son legítimos y el sistema debe diseñarse para los dos, no para uno solo."
        ]
      },
      {
        titulo: "6. Evidencia y Cadena de Custodia",
        puntos: [
          "Documentar la extracción: quién la realizó, cuándo, desde qué sistema, qué cámara y con qué marca de tiempo.",
          "Verificar la integridad del archivo con una función hash — MD5 o SHA-256 — que permita demostrar después que el archivo no fue alterado.",
          "Registrar cada transferencia de custodia, de modo que exista una línea continua entre la extracción y su presentación.",
          "Almacenar la copia en un medio controlado, con acceso restringido y registrado.",
          "Sin estos requisitos la grabación puede ser cuestionada y perder valor probatorio, aunque muestre con claridad lo ocurrido."
        ]
      },
      {
        titulo: "7. Privacidad y Marco Legal",
        puntos: [
          "Expectativa razonable de privacidad: baños, vestuarios y salas de lactancia están absolutamente prohibidos para cámaras, sin excepción por nivel de riesgo.",
          "Condiciones para el CCTV en áreas comunes de trabajo, conforme a la normativa peruana de protección de datos personales (Ley 29733) y las directrices laborales: aviso de videovigilancia visible, finalidad limitada y declarada, acceso restringido a las grabaciones y plazo de conservación definido.",
          "Aviso visible: los trabajadores deben saber que el sistema existe. La videovigilancia oculta en áreas laborales comunes carece de base y expone a la organización.",
          "Uso limitado a la finalidad declarada: un sistema instalado para seguridad no se usa para controlar productividad o conducta sin una base propia que lo sustente.",
          "Consecuencia de ignorarlo: además del riesgo legal y laboral, la evidencia obtenida puede resultar inadmisible justo cuando más se la necesita."
        ]
      }
    ]
  },
  13: {
    mapaConceptual: {
      ubicacion: "Los cuatro principios del CPTED: vigilancia natural, control natural de accesos, refuerzo territorial y mantenimiento.",
      recorrido: "La iluminación tratada como componente del sistema de protección, no como servicio de alumbrado.",
      resultado: "Podrás fijar niveles por zona, uniformidad y temperatura de color, y controlar el deslumbramiento.",
    },
    subsub: [
      {
        titulo: "1. Los Cuatro Principios del CPTED",
        puntos: [
          "Vigilancia natural: el entorno permite que los usuarios legítimos vean aproximarse a un extraño, mediante iluminación, líneas de visión despejadas y ventanas orientadas hacia los espacios de circulación.",
          "Control natural de accesos: el diseño guía el comportamiento. Jardineras, senderos y cambios de nivel canalizan el movimiento hacia la entrada principal en lugar de depender solo de carteles y prohibiciones.",
          "Refuerzo territorial: opera sobre la percepción. Un entorno bien mantenido y señalizado comunica que el espacio tiene un dueño activo que lo supervisa, lo que disuade a quien no pertenece.",
          "Mantenimiento: cierra el ciclo. El deterioro visible — luminarias quemadas, cercas dañadas, vegetación crecida — comunica abandono y eleva la probabilidad de que el sitio sea elegido como objetivo.",
          "Vigilancia natural aplicada a estacionamientos: se logra con diseño antes que con tecnología — pilares de perfil reducido en lugar de masivos que crean puntos ciegos, barandas transparentes, iluminación uniforme y líneas de visión continuas entre niveles.",
          "Vegetación sin mantenimiento como vulnerabilidad progresiva: los arbustos altos junto a la cerca dan ocultamiento para la aproximación y los árboles de ramas bajas permiten el escalamiento, de modo que el jardín termina derrotando al perímetro."
        ]
      },
      {
        titulo: "2. Security Lighting frente a Alumbrado General",
        puntos: [
          "La iluminación de seguridad es un componente del sistema de protección física, con requerimientos propios: niveles mínimos por zona expresados en fc o lux, cobertura continua sin interrupciones, uniformidad controlada, respaldo de energía y resistencia a la manipulación.",
          "El alumbrado general persigue confort visual y eficiencia energética; la iluminación de seguridad persigue capacidad de detección y evidencia utilizable. Un diseño que solo cumple el primero deja zonas ciegas aunque el recinto se vea bien iluminado.",
          "Foot-candle (fc): unidad de iluminancia del sistema imperial, equivalente a 1 lumen por pie cuadrado. En el sistema métrico se usa el lux, donde 1 fc equivale aproximadamente a 10,76 lux.",
          "La iluminación debe proyectarse hacia afuera del perímetro, porque crea una asimetría favorable: la zona exterior donde estaría el intruso queda iluminada y visible, mientras el defensor observa desde la penumbra sin ser deslumbrado ni expuesto.",
          "Luminarias perimetrales: grado de protección IP alto por la exposición a la intemperie, construcción antivandálica porque el intruso puede intentar inutilizarlas, y alimentación protegida contra la manipulación del cableado."
        ]
      },
      {
        titulo: "3. Niveles de Iluminancia por Zona",
        puntos: [
          "Clear zone perimetral en instalación de mediano riesgo: al menos 0,5 fc en el punto más oscuro. Es el nivel que permite al CCTV capturar imágenes utilizables y al guardia distinguir una silueta y su movimiento.",
          "Puntos de acceso vehicular con inspección: nivel considerablemente más alto, porque el guardia debe poder ver el interior del vehículo, el compartimento de carga, la zona bajo el chasis y los documentos que revisa.",
          "Rutas de evacuación: el criterio se alinea con el código de vida segura, con un mínimo a nivel del piso en operación normal y 1 fc con el sistema de emergencia activo durante el tiempo exigido.",
          "El nivel se especifica en el punto más desfavorable, no como promedio del área. Un promedio aceptable puede esconder un punto negro justo donde el perímetro es más vulnerable.",
          "Cálculo de luminarias: se hace con fotometría profesional — método de cavidad zonal o software de simulación — que considera la curva de distribución de la luminaria, la altura de montaje, el espaciamiento, las reflectancias y el factor de mantenimiento. No se estima por metros cuadrados ni por analogía con otra instalación."
        ]
      },
      {
        titulo: "4. Uniformidad, Glare y Temperatura de Color",
        puntos: [
          "Uniformidad de iluminación: relación entre la iluminancia máxima y la mínima del área. Una iluminación desigual crea zonas de sombra entre luminarias, y el ojo adaptado a la zona brillante no ve nada en la oscura.",
          "Por qué la uniformidad importa más que la potencia total: una luz muy intensa mal distribuida produce contrastes que degradan tanto la visión del guardia como la imagen de la cámara.",
          "Glare o deslumbramiento: la luz apuntada directamente a los ojos del guardia o al sensor de la cámara genera una zona de ceguera en esa dirección, que el adversario puede usar como corredor de aproximación.",
          "Temperatura de color y consecuencia forense: la cámara reproduce los colores según la luz disponible. Una lámpara de sodio de alta presión, de luz amarilla intensa en torno a 2000 K, distorsiona los colores y hace imposible describir con fidelidad la ropa o el vehículo del sospechoso.",
          "Criterio práctico: donde se necesite evidencia de color, la fuente debe tener temperatura e índice de reproducción cromática adecuados, aunque consuma algo más que una alternativa monocromática."
        ]
      },
      {
        titulo: "5. Modo de Operación, Respaldo y Mantenimiento",
        puntos: [
          "Iluminación constante frente a reactiva: la constante garantiza que las cámaras capturen siempre con calidad y que el guardia tenga visibilidad permanente; la reactiva por sensor ahorra energía y puede sorprender al intruso, pero deja al sistema ciego justo en los segundos previos al encendido.",
          "Criterio de elección: en perímetros con CCTV de grabación continua se prefiere iluminación constante; la reactiva se reserva para zonas secundarias o como complemento disuasivo.",
          "Luminarias de emergencia: cumplen dos funciones distintas — vida segura, iluminando rutas de evacuación cuando falla la energía principal según el código aplicable, y continuidad de seguridad, manteniendo iluminados los puntos críticos para que el sistema de protección no quede ciego durante el corte.",
          "Mantenimiento deficiente como vulnerabilidad de degradación: una lámpara quemada en el perímetro no es un incidente, es una brecha silenciosa que persiste hasta que alguien la reporta. Por eso la inspección de iluminación es parte del programa de mantenimiento preventivo y no de la atención de fallas.",
          "Light trespass o derrame de luz: la luz de seguridad que invade propiedades vecinas genera conflictos con la comunidad y puede infringir ordenanzas locales, por lo que el diseño usa luminarias con control de distribución y apantallamiento en lugar de más potencia."
        ]
      }
    ]
  },
  14: {
    mapaConceptual: {
      ubicacion: "La comunicación como el eslabón que define el tiempo de respuesta.",
      recorrido: "El centro de control y sus canales múltiples e independientes.",
      resultado: "Podrás evaluar latencia, cifrado y redundancia real, y definir el modo degradado y las alarmas de coacción.",
    },
    subsub: [
      {
        titulo: "1. La Comunicación dentro de la Ecuación de Respuesta",
        puntos: [
          "Tiempo disponible para responder = tiempo de retardo de las barreras − tiempo de detección − tiempo de comunicación − tiempo de desplazamiento. La comunicación es un sumando propio, no un detalle administrativo.",
          "Latencia: el tiempo de respuesta efectivo depende del ciclo completo — detección, transmisión de la alarma, procesamiento en el centro de control y despacho de la respuesta. Una latencia alta en cualquier tramo consume el retardo que las barreras compraron.",
          "Requerimiento de latencia para voz: por debajo de 150 ms para que sea inteligible. Más allá aparecen eco y solapamiento, y los interlocutores se pisan justo cuando la precisión importa.",
          "Requerimiento para datos y video: tolera más latencia que la voz, pero exige ancho de banda sostenido y pérdida de paquetes baja para que la imagen sea utilizable.",
          "Consecuencia práctica: una red que cursa video y voz de seguridad necesita priorización de tráfico, no solo capacidad total."
        ]
      },
      {
        titulo: "2. El Centro de Control (CCS) y su Operador",
        puntos: [
          "Función del operador del CCS: recibe la información de todos los sistemas — IDS, control de accesos, CCTV —, verifica si el evento es real o falsa alarma, decide la respuesta inicial, despacha al personal y escala según el protocolo.",
          "Canales que el CCS debe tener: radio bidireccional para comunicación táctica con el personal en campo, telefonía fija y móvil, megafonía de emergencia, enlace con la central de monitoreo y un canal de respaldo independiente de la red principal.",
          "Grabación de comunicaciones: las transmisiones de radio y teléfono del CCS son evidencia de cómo se gestionó el evento, qué instrucciones se dieron y en qué momento. Tienen valor forense y sirven para la revisión posterior del desempeño.",
          "Documentación mínima del CCS: directorio de contactos de emergencia actualizado — un directorio vencido es inútil en una emergencia —, procedimientos operativos por tipo de evento, planos de la instalación, listas de notificación y bitácora de turno.",
          "Protección física del CCS: debe estar en área protegida y no accesible al público, porque quien controla el centro controla la instalación. Su compromiso equivale a perder el sistema completo."
        ]
      },
      {
        titulo: "3. Seguridad de las Comunicaciones",
        puntos: [
          "Encriptación de radio: evita que un adversario con un escáner conozca las posiciones, los turnos y la respuesta en curso. La interceptación de radio analógica es trivial.",
          "Códigos de radio o lenguaje operativo: cumplen función de seguridad operacional — si la transmisión es interceptada, el adversario no entiende el estado del sitio — y además estandarizan el mensaje y acortan la transmisión.",
          "Requisitos de un sistema de radio de seguridad más allá del alcance: encriptación, canales dedicados, identificación de unidad, supervisión del enlace y prioridad de emergencia.",
          "Sistema convencional frente a troncalizado: en el convencional cada grupo de usuarios ocupa un canal fijo, que puede saturarse mientras otros quedan ociosos; el troncalizado asigna dinámicamente los canales disponibles entre todos los grupos, lo que importa en instalaciones grandes con muchos equipos simultáneos.",
          "Intercomunicación (intercom): componente del control de accesos que permite identificar y autorizar a un visitante en el punto de acceso sin que el guardia abandone su posición ni se exponga."
        ]
      },
      {
        titulo: "4. Redundancia, Energía y Modo Degradado",
        puntos: [
          "Redundancia real exige independencia, no duplicación: dos radios del mismo sistema no protegen nada si falla la torre. La redundancia efectiva usa tecnologías distintas con infraestructura distinta — radio, telefonía celular, enlace satelital, línea dedicada.",
          "Energía de respaldo: los cortes de energía ocurren con frecuencia durante las emergencias mismas — incendio, sabotaje de la infraestructura eléctrica, desastre natural — es decir, justo cuando la comunicación es indispensable. Por eso los sistemas de comunicación críticos llevan respaldo propio dimensionado en horas, no en minutos.",
          "Comunicación en modo degradado: planificar qué hace el CCS si cae la radio, si cae la telefonía, si cae el enlace satelital. Reconoce que ningún sistema es totalmente confiable y define el procedimiento alterno por escrito, antes de necesitarlo.",
          "Prueba del modo degradado: se verifica en simulacro desconectando deliberadamente el canal principal, no suponiendo que el alterno funcionará."
        ]
      },
      {
        titulo: "5. Notificación: Megafonía, MNS y Protocolos",
        puntos: [
          "Megafonía de emergencia (PA): permite emitir instrucciones simultáneas a toda la instalación — evacuación, confinamiento, instrucciones específicas — y es un componente de respuesta, no de confort.",
          "Sistemas de notificación masiva (MNS): evolución del PA. Distribuyen el mensaje por múltiples canales a la vez — altavoces, mensajes de texto, correo, pantallas, aplicación móvil — porque ningún canal único alcanza a toda la población en todo momento.",
          "Protocolo de notificación a la gerencia en emergencia activa: rige el principio de que la información temprana incompleta vale más que la tardía completa. La primera notificación es breve — qué ocurre, dónde, qué se está haciendo — y se actualiza después.",
          "Protocolo de confinamiento (lockdown): debe estar predefinido y practicado — qué se comunica, a quién primero empezando por el personal en zonas de mayor riesgo, por qué canal y qué se espera que haga cada grupo.",
          "Comunicación con servicios externos: no basta tener el número de la policía o los bomberos. Se requiere contactos directos y no centralitas generales, protocolos acordados previamente, información del sitio entregada por anticipado y ejercicios conjuntos.",
          "Botones de pánico y alarmas de coacción: deben ser silenciosos para que el agresor no sepa que se activaron, transmitir la ubicación del dispositivo y generar una respuesta definida, no solo una luz en un tablero."
        ]
      }
    ]
  },
  15: {
    mapaConceptual: {
      ubicacion: "Integrar es coordinar sistemas entre sí, no solo hacerlos técnicamente compatibles.",
      recorrido: "La conciencia situacional a través del SOC y el PSIM, montada sobre un diseño abierto.",
      resultado: "Podrás exigir ONVIF y OSDP, detectar puntos únicos de falla y planificar el testing de integración.",
    },
    subsub: [
      {
        titulo: "1. Qué Significa Integrar",
        puntos: [
          "Integración no es que los sistemas sean compatibles: es que se comuniquen entre sí y actúen de forma coordinada. Si el IDS detecta intrusión en el sector norte, el sistema debe orientar la cámara de esa zona, mostrar el video al operador, registrar el evento y notificar a la respuesta sin intervención manual.",
          "Interoperabilidad: capacidad de que componentes de distintos fabricantes funcionen juntos mediante protocolos comunes. Permite elegir el mejor componente de cada categoría en lugar de aceptar el catálogo completo de un proveedor.",
          "Caso de mayor valor, control de accesos con CCTV: cuando el control de accesos registra un evento relevante —intento denegado, acceso fuera de horario, credencial usada en área no autorizada— el sistema asocia automáticamente el video de ese instante y esa puerta, de modo que el operador ve quién fue sin buscar en la grabación.",
          "Gestión unificada de incidentes: ante un evento, el operador ve el video, verifica quién tiene credencial en esa zona, revisa el historial de accesos y despacha la respuesta desde una sola interfaz, con todo quedando en un registro único.",
          "Situational awareness: comprensión completa de lo que ocurre en la instalación en tiempo real. Sin integración, el operador tiene pantallas separadas con información fragmentada y debe reconstruir mentalmente el evento, que es precisamente lo que no se puede hacer bien bajo presión."
        ]
      },
      {
        titulo: "2. SOC y PSIM",
        puntos: [
          "Security Operations Center (SOC): centro nervioso de la operación. Integra el monitoreo de CCTV, control de accesos, IDS y comunicaciones, gestiona la respuesta a incidentes y coordina con las fuerzas externas.",
          "PSIM (Physical Security Information Management): evolución del SOC hacia la integración total. En lugar de que el operador vigile varias pantallas desconectadas, la plataforma correlaciona los eventos de todos los sistemas y presenta un flujo de trabajo guiado por procedimiento.",
          "Dashboard unificado: muestra el estado de todos los sistemas en código de color, el mapa de la instalación con las zonas en alarma, los eventos activos y su estado de atención, y los indicadores operativos del turno.",
          "SOC centralizado frente a distribuido: el centralizado concentra experiencia, permite correlacionar eventos entre sedes y es más eficiente en costo de personal; pero si es comprometido física o lógicamente, se pierde la visibilidad de todo. El distribuido resiste mejor pero fragmenta la información y multiplica el costo.",
          "Criterio de decisión: no hay una respuesta única; depende del tamaño de la operación, la dispersión geográfica, la criticidad de los activos y la capacidad de sostener personal capacitado en cada sitio."
        ]
      },
      {
        titulo: "3. Diseño Abierto y Protocolos",
        puntos: [
          "Principio de diseño abierto: construir sobre estándares abiertos protege la inversión a largo plazo, porque permite agregar equipos de otras marcas, cambiar de proveedor y ampliar el sistema sin rehacerlo.",
          "ONVIF: estándar que permite integrar cámaras IP de distintos fabricantes en un mismo VMS.",
          "OSDP: protocolo abierto para la comunicación entre lector y controladora en control de accesos, que además admite cifrado del canal, a diferencia del Wiegand tradicional.",
          "APIs REST: permiten que las plataformas intercambien eventos y comandos con sistemas de terceros, incluidos los de gestión de personal o de tickets.",
          "Vendor lock-in: riesgo central de los protocolos propietarios. Si el CCTV solo se integra con el control de accesos del mismo fabricante, la organización pierde poder de negociación, queda expuesta a su hoja de ruta y paga cada ampliación al precio que ese proveedor fije.",
          "Sistemas heredados (legacy): la falta de APIs modernas obliga a adaptadores o middleware costosos, los protocolos antiguos pueden no ser compatibles, el soporte del fabricante puede haber terminado y a veces el reemplazo resulta más barato que la integración."
        ]
      },
      {
        titulo: "4. Puntos Únicos de Falla y Continuidad",
        puntos: [
          "Punto único de falla (SPOF): si el servidor del VMS es único y falla, cae todo el CCTV; si un solo switch conecta todos los dispositivos de seguridad, su caída deja ciego al sistema completo. La integración concentra funciones y por eso concentra riesgo.",
          "Tratamiento del SPOF: servidores redundantes, rutas de red alternas, alimentación eléctrica respaldada y capacidad de que los subsistemas operen de forma autónoma cuando la plataforma central no responde.",
          "Plan de continuidad de seguridad: define cómo mantener la protección durante situaciones anormales — qué pasa con el monitoreo si el CCTV entra en mantenimiento, qué se hace si el control de accesos falla y las puertas quedan liberadas, quién cubre manualmente los puntos críticos.",
          "Medidas compensatorias: cuando un subsistema está fuera de servicio, se refuerza con personal, con rondas adicionales o con controles mecánicos mientras dura la indisponibilidad, y eso se documenta.",
          "Gestión de versiones: la actualización de firmware de un componente puede romper la compatibilidad con otros del sistema integrado. Por eso las actualizaciones se prueban en ambiente controlado, se programan en ventana autorizada y se mantiene un registro de versiones compatibles con la posibilidad de revertir."
        ]
      },
      {
        titulo: "5. Convergencia Física-Cibernética",
        puntos: [
          "La convergencia responde a la amenaza real: un atacante puede vulnerar físicamente un edificio para insertar un dispositivo en la red, o vulnerar la red para desactivar el control de accesos y abrir las puertas. Los dos dominios se atacan entre sí.",
          "Los sistemas de seguridad física modernos son activos cibernéticos: cámaras IP, control de accesos en red e IDS conectado tienen sistema operativo, dirección IP y superficie de ataque propia.",
          "Contraseñas por defecto: las de las cámaras IP son de dominio público. Dejarlas sin cambiar convierte al propio sistema de seguridad en la vía de entrada.",
          "Medidas mínimas: cambio de credenciales por defecto, segmentación de la red de seguridad respecto de la red corporativa, actualización de firmware, desactivación de servicios innecesarios y cifrado del tráfico de gestión.",
          "Implicación organizacional: la seguridad física y la seguridad de la información dejan de ser áreas independientes y necesitan criterios, inventario y respuesta a incidentes compartidos."
        ]
      },
      {
        titulo: "6. Testing de Integración",
        puntos: [
          "El testing de integración va más allá de probar cada componente: verifica que el sistema completo se comporte como fue diseñado.",
          "Un sitio donde el IDS detecta bien, el CCTV graba bien y el control de accesos funciona bien puede fallar igualmente si la alarma del IDS no dispara la cámara correcta o si el evento no llega al operador.",
          "Qué se prueba: los escenarios de evento de punta a punta, el tiempo desde la detección hasta la presentación al operador, el comportamiento ante falla de un componente y la correcta escalada cuando nadie confirma la alarma.",
          "Se documenta cada escenario con el resultado esperado y el obtenido, porque la prueba sin registro no sirve para la aceptación ni para la auditoría posterior.",
          "El testing de integración se repite tras cada cambio relevante de versión o de topología, no solo en la puesta en marcha."
        ]
      }
    ]
  },
  16: {
    mapaConceptual: {
      ubicacion: "La triple restricción: alcance, tiempo y costo.",
      recorrido: "El ciclo de vida del proyecto: iniciación, planificación, ejecución, monitoreo y control, y cierre.",
      resultado: "Podrás construir una WBS, ubicar el camino crítico, dimensionar la contingencia y separar CAPEX de OPEX.",
    },
    subsub: [
      {
        titulo: "1. Ciclo de Vida y Triple Restricción",
        puntos: [
          "Fases del ciclo de vida, alineadas con el marco de gestión de proyectos: Iniciación, donde se define y autoriza formalmente el proyecto; Planificación, donde se fijan alcance, cronograma, presupuesto y riesgos; Ejecución; Monitoreo y Control; y Cierre.",
          "Triple restricción o triángulo de hierro: alcance —qué se entrega—, tiempo —cuándo— y costo —cuánto—. Son interdependientes: ampliar el alcance sin mover tiempo ni costo degrada inevitablemente la calidad.",
          "Rol del profesional de seguridad: puede actuar como gerente del proyecto, asumiendo responsabilidad integral por costo, tiempo, calidad y alcance, o como especialista técnico que define requerimientos y valida entregables. El contexto decide cuál, pero los dos roles no se confunden.",
          "Owner's requirements: punto de partida de cualquier proyecto. Documentan qué debe lograr el sistema —no cómo lograrlo—, las limitaciones de presupuesto, estética y operación continua, y los criterios con los que el propietario dará por bueno el resultado.",
          "Plan de proyecto frente a cronograma: el cronograma es solo un componente. El plan integra alcance, cronograma, presupuesto, gestión de riesgos del proyecto, plan de calidad, plan de comunicaciones y criterios de aceptación."
        ]
      },
      {
        titulo: "2. Alcance, WBS y Cronograma",
        puntos: [
          "Alcance del proyecto: define qué incluye y, con igual importancia, qué no incluye — sistemas a instalar, áreas a cubrir, integraciones, documentación a entregar y capacitación comprendida.",
          "Scope creep: una de las principales causas de fracaso. El cliente pide 'de paso' cámaras adicionales o cambiar la tecnología de lectores sin presupuesto ni plazo extra. Se controla con un procedimiento formal de control de cambios, no negándose a todo.",
          "Estructura de desglose del trabajo (WBS): descompone el proyecto en entregables y cada entregable en actividades concretas — Sistema de CCTV → Cableado → Tendido de bandeja → Certificación de puntos. Lo que no está en la WBS no está presupuestado ni programado.",
          "Método del camino crítico (CPM): identifica la secuencia de actividades que determina la duración total. Si el tendido de cableado es la actividad más larga y todo depende de ella, cualquier retraso en esa actividad retrasa el proyecto completo, mientras que el retraso de una actividad con holgura no lo hace.",
          "Hitos (milestones): puntos de verificación de avance sin duración propia — diseño aprobado, cableado completo, integración funcional, pruebas de aceptación aprobadas. Sirven para decidir si se continúa, no para medir esfuerzo."
        ]
      },
      {
        titulo: "3. Presupuesto, Contingencia y Contratos",
        puntos: [
          "CAPEX frente a OPEX: el gasto de capital —instalación del CCTV, servidores, cableado— es inversión que se deprecia en el tiempo; el gasto operativo —licencias, mantenimiento, monitoreo, servicio de guardias— se consume en el ejercicio. La distinción determina cómo se aprueba y se registra el gasto, y a menudo quién lo aprueba.",
          "Presupuesto de contingencia: reserva gestionada activamente, no un colchón oculto. Se calcula como porcentaje del total según la incertidumbre — del orden del 10 % en proyectos bien definidos y hasta el 20 % en proyectos con alta incertidumbre — y su uso se autoriza y documenta.",
          "Contenido mínimo de un contrato de servicios de seguridad: alcance detallado, acuerdos de nivel de servicio con tiempos de respuesta y disponibilidad, responsabilidades de cada parte, penalidades por incumplimiento, condiciones de pago, vigencia y causales de término.",
          "Gestión de interesados (stakeholders): los proyectos de seguridad afectan a varios grupos a la vez — recursos humanos por la privacidad del CCTV, tecnología de la información por la carga de red, operaciones por la interrupción, finanzas por el costo. Se identifican temprano, se les consulta y se les informa, porque la oposición tardía de uno solo puede detener el proyecto.",
          "Escalamiento: sigue umbrales predefinidos — un retraso superior a cierto número de días o un sobrecosto superior a cierto porcentaje obliga a elevar la decisión. Escalar sin umbral es ruido; no escalar por encima del umbral es ocultar."
        ]
      },
      {
        titulo: "4. Riesgos del Proyecto y Calidad",
        puntos: [
          "Gestión de riesgos del proyecto frente a gestión de riesgos de seguridad: la primera evalúa qué puede impedir que el proyecto se complete — incumplimiento del proveedor, indisponibilidad del sitio, cambios regulatorios, incompatibilidad técnica —; la segunda evalúa las amenazas contra los activos. Son procesos distintos y se documentan por separado.",
          "Gestión de calidad, tres componentes: planificación, donde se define qué significa calidad para este proyecto mediante especificaciones y criterios de aceptación; aseguramiento, que vigila que los procesos se sigan; y control, que verifica los entregables contra el criterio.",
          "Implementación con operación continua: la instalación no puede dejar sin protección los activos críticos mientras se trabaja. Se resuelve con trabajo por fases, medidas compensatorias temporales, trabajo en horarios de baja actividad y coordinación con operaciones.",
          "Documentar las medidas compensatorias: durante la transición, la protección provisional es la que responde ante un incidente, de modo que debe quedar formalmente definida y no improvisada."
        ]
      },
      {
        titulo: "5. Cierre del Proyecto",
        puntos: [
          "Dossier de cierre: planos as-built que reflejan cómo quedó realmente instalado el sistema y no el diseño original, manuales de operación y mantenimiento, certificados de garantía, protocolos de prueba firmados, listas de equipos con números de serie, credenciales administrativas y constancias de capacitación.",
          "Importancia del as-built: es el documento con el que trabajará el mantenimiento durante toda la vida del sistema. Entregar el plano de diseño en su lugar condena a cada técnico futuro a redescubrir la instalación.",
          "Lecciones aprendidas: documentan qué contribuyó al éxito para replicarlo, qué problemas surgieron y cómo se resolvieron para no repetirlos, y qué estimaciones fallaron para mejorar las siguientes.",
          "El cierre es formal: el proyecto no termina cuando el sistema enciende, sino cuando el cliente acepta por escrito, recibe el dossier y se liquidan las obligaciones contractuales."
        ]
      }
    ]
  },
  17: {
    mapaConceptual: {
      ubicacion: "Instalado no es lo mismo que comisionado.",
      recorrido: "La secuencia FAT, SAT, pruebas funcionales y de desempeño, comisionamiento de integración y aceptación.",
      resultado: "Podrás armar el protocolo de pruebas, exigir los planos as-built y conducir la transferencia con garantías.",
    },
    subsub: [
      {
        titulo: "1. Qué es Comisionar",
        puntos: [
          "Distinción fundamental: un sistema puede estar físicamente instalado y no estar comisionado — cámaras montadas pero mal apuntadas, detectores instalados pero sin calibrar, integración configurada pero sin probar. Comisionar es demostrar que el sistema hace lo que se le pidió.",
          "Especificación de desempeño frente a especificación prescriptiva: la de desempeño define el resultado requerido y deja al contratista proponer la mejor solución técnica; la prescriptiva define marca, modelo y método. La primera aprovecha la experiencia del contratista, la segunda da control pero traslada al propietario la responsabilidad del resultado.",
          "Contrato llave en mano: transfiere al contratista el riesgo de costo y de diseño, porque se compromete a entregar el sistema funcionando según los requerimientos del propietario a precio cerrado, gestionando él las interfaces entre especialidades.",
          "Revisión previa a la instalación: antes de que el contratista empiece se verifican los planos aprobados, las especificaciones técnicas, el protocolo de pruebas acordado, el cronograma y las fichas de los equipos que llegaron a obra.",
          "Impacto de una instalación deficiente de cableado: un empalme incorrecto puede funcionar el día de la entrega y fallar meses después por corrosión, vibración o variación térmica. El cableado es uno de los factores más determinantes de la confiabilidad a largo plazo y de los más difíciles de corregir después."
        ]
      },
      {
        titulo: "2. FAT y SAT",
        puntos: [
          "FAT (Factory Acceptance Test): se ejecuta en las instalaciones del fabricante o del integrador y verifica que el sistema está correctamente configurado antes del envío, evitando retrabajo costoso en el sitio.",
          "SAT (Site Acceptance Test): se ejecuta en la instalación real, con el sistema montado y conectado, y verifica el desempeño en las condiciones del sitio — ruido, iluminación, clima, interferencias.",
          "Por qué ambos: el FAT ahorra tiempo y dinero en proyectos complejos, pero no sustituye al SAT, porque las condiciones del laboratorio no reproducen el entorno donde el sistema debe operar.",
          "Protocolo de pruebas: es el contrato técnico de la verificación. Define cada prueba, el procedimiento para ejecutarla, el resultado esperado como criterio de éxito y quién firma la aprobación. Sin protocolo previo, cada parte interpreta el resultado a su favor."
        ]
      },
      {
        titulo: "3. Pruebas Funcionales, de Desempeño y de Penetración",
        puntos: [
          "Prueba funcional: verifica que el elemento hace lo que debe. Un sensor que detecta la intrusión funciona.",
          "Prueba de desempeño: verifica que lo hace dentro del parámetro requerido. Un sensor que detecta en 45 segundos funciona, pero incumple si el requerimiento era detectar en menos de 10. Esta es la diferencia que separa un comisionamiento serio de una verificación de encendido.",
          "Verificación de cobertura de video: física y documentada — se ubica una persona en cada punto de cobertura definido en el diseño, se captura la imagen y se evalúa si alcanza el nivel requerido de detección, reconocimiento o identificación en ese punto.",
          "Protocolo de aceptación del control de accesos: cada lector probado individualmente y no por muestreo, verificación tanto del acceso autorizado como del denegado, prueba de anti-passback donde aplique, comportamiento ante falla de energía y registro correcto de cada evento en la bitácora.",
          "Ajuste de sensibilidad de sensores: paso crítico del comisionamiento. Un PIR puede venir en un rango adecuado para un ambiente estable y generar alarmas constantes en el entorno real, de modo que la calibración se hace en sitio, con las condiciones reales, y se repite en distintos momentos del día.",
          "Prueba de penetración física: simula escenarios de intrusión reales — escalar la cerca en un sector, forzar una puerta de servicio — y verifica si el sistema detecta, si la alarma llega al centro de control en el tiempo requerido y si la respuesta se despliega como está previsto."
        ]
      },
      {
        titulo: "4. Comisionamiento de Integración",
        puntos: [
          "Es el nivel más complejo de prueba: verifica los flujos de trabajo que involucran varios sistemas a la vez.",
          "Caso típico: el sensor del IDS funciona, el VMS graba y el control de accesos opera, pero la alarma no dispara la cámara correcta o el evento no llega a la pantalla del operador. Cada componente aprueba su prueba individual y el sistema integrado falla.",
          "Qué se verifica: la secuencia completa desde el evento hasta la acción del operador, el tiempo total del ciclo, el comportamiento ante la caída de un componente y la escalada automática cuando nadie confirma.",
          "Se documenta escenario por escenario con el resultado esperado y el obtenido, porque es la evidencia de aceptación y la línea base para futuras actualizaciones."
        ]
      },
      {
        titulo: "5. Documentación, Etiquetado y Capacitación",
        puntos: [
          "Planos as-built: documentan la realidad instalada. Durante la obra siempre hay cambios respecto al diseño — un cable que toma otro recorrido, una cámara reubicada por un obstáculo — y el as-built es lo que permite mantener el sistema años después.",
          "Etiquetado de componentes: cuando un sensor genere alarmas repetidas dos años más tarde, el técnico debe poder localizarlo físicamente a partir del identificador que muestra el sistema. El etiquetado coherente entre plano, software y campo es lo que hace posible el mantenimiento.",
          "Capacitación de operadores: parte integral del comisionamiento, no un extra. Un sistema técnicamente perfecto no sirve si el operador no sabe responder a una alarma, extraer una grabación o escalar un evento.",
          "Contenido mínimo de la capacitación: operación diaria, respuesta por tipo de alarma, extracción de evidencia, uso del modo degradado y procedimientos de escalamiento, con constancia firmada de quienes la recibieron."
        ]
      },
      {
        titulo: "6. Aceptación, Garantías y Transferencia",
        puntos: [
          "Aceptación provisional: permite al cliente comenzar a usar el sistema cuando quedan deficiencias menores, dejando una lista de pendientes con plazo. Da operatividad sin renunciar al reclamo.",
          "Aceptación definitiva: se otorga cuando la lista de pendientes está cerrada y todas las pruebas están aprobadas. Es la que libera las retenciones contractuales.",
          "Fin formal del comisionamiento: la aceptación firmada del cliente, que solo procede cuando las pruebas están aprobadas, la documentación entregada, la capacitación realizada y las deficiencias resueltas.",
          "Período de garantía en dos capas: la garantía de instalación, por la que el contratista responde por su trabajo —cableado, configuración, integración—, y la garantía del fabricante sobre cada equipo. Tienen alcances y plazos distintos y conviene no confundirlas al reclamar.",
          "Transferencia de responsabilidad: es un proceso formal y documentado, no el momento en que el contratista se retira. Incluye la demostración del sistema funcionando, las pruebas de aceptación formales, la entrega del dossier, la capacitación concluida y la designación de quién asume la operación desde esa fecha."
        ]
      }
    ]
  },
  18: {
    mapaConceptual: {
      ubicacion: "El sistema empieza a degradarse el día en que se entrega.",
      recorrido: "Mantenimiento preventivo, operación del centro de control y gestión del ciclo de vida.",
      resultado: "Podrás seguir MTBF y uptime, negociar un SLA y sostener la contingencia operacional.",
    },
    subsub: [
      {
        titulo: "1. Mantenimiento Preventivo y Correctivo",
        puntos: [
          "Mantenimiento preventivo: actúa antes de la falla — limpieza de lentes, verificación de baterías de respaldo, prueba de sensores, lubricación de mecanismos, revisión de conexiones. Se programa por calendario o por horas de uso.",
          "Mantenimiento correctivo: actúa después de la falla, para restaurar el servicio. Siempre existirá, pero un programa cuyo grueso es correctivo indica que el preventivo no se está ejecutando.",
          "Plan de mantenimiento preventivo: define cada componente y su frecuencia — por ejemplo baterías del panel de alarmas cada seis meses, limpieza de cámaras exteriores según el entorno, prueba integral de sensores según el riesgo del área — junto con el procedimiento, el responsable y el registro.",
          "Deuda de mantenimiento: cada intervención omitida acumula degradación silenciosa. Una batería no reemplazada en su ciclo fallará durante un corte de energía, es decir, exactamente cuando el sistema debía responder.",
          "Pruebas periódicas del IDS: se verifican en campo sensor por sensor. Que el panel no muestre alarma de falla no prueba que el sensor detecte — un sensor desalineado o con el lente obstruido reporta estado normal y no detecta nada.",
          "MTBF (tiempo medio entre fallas): herramienta de planificación. Si una batería tiene un MTBF de unas 50.000 horas, equivalente a unos 5,7 años, el reemplazo se programa antes de ese horizonte en lugar de esperar la falla."
        ]
      },
      {
        titulo: "2. Operación del Centro de Control",
        puntos: [
          "Vigilancia pasiva frente a activa: la pasiva graba sin monitoreo en tiempo real y solo sirve después del hecho, para investigación; la activa monitorea en vivo y permite prevenir e intervenir durante el evento. Ambas tienen lugar, pero no deben confundirse al justificar la inversión.",
          "Proceso de respuesta a incidentes: alerta recibida en el centro de control → verificación de si es incidente real o falsa alarma → clasificación del nivel de respuesta → despacho y ejecución → notificación y escalamiento → documentación y cierre.",
          "Rondas de seguridad: capa operacional que complementa a la tecnología. Detectan lo que el sensor no ve — una ventana abierta cuyo contacto magnético falló, una puerta bloqueada con una cuña, material acumulado en una ruta de evacuación — y además generan presencia visible.",
          "Informe operacional del centro de control: herramienta de comunicación con la gerencia. Documenta los eventos y alarmas del período, cómo respondió el equipo y en qué tiempos, los incidentes relevantes y el estado de disponibilidad de los sistemas.",
          "Escalada de privilegios operacional: el administrador concede accesos de forma informal para ser servicial, y multiplicado por cientos de solicitudes al año el resultado es acumulación de credenciales sin respaldo documental. Se contiene con solicitud formal, aprobación del responsable del área y recertificación periódica."
        ]
      },
      {
        titulo: "3. Métricas e Indicadores",
        puntos: [
          "Sin métricas el programa se gestiona por intuición y no se puede demostrar su valor ante la dirección.",
          "Indicadores operacionales útiles: tasa de incidentes, tiempo promedio de respuesta, tasa de falsas alarmas y disponibilidad del sistema.",
          "Uptime: porcentaje de tiempo en que el sistema está operativo. Un sistema fuera de servicio el 5 % del tiempo tiene ventanas de vulnerabilidad periódicas y predecibles.",
          "KPIs del programa de mantenimiento: cumplimiento del plan preventivo, tiempo medio de reparación, proporción entre correctivo y preventivo, y recurrencia de fallas por componente.",
          "Uso de las métricas: identificar tendencias y sustentar decisiones de inversión, no premiar o castigar al personal; una métrica usada como instrumento disciplinario deja de reportarse con honestidad."
        ]
      },
      {
        titulo: "4. Contratos de Soporte y Gestión de Terceros",
        puntos: [
          "Contrato de soporte y mantenimiento: debe definir con precisión el nivel de servicio de respuesta, porque para un sistema de alto riesgo un plazo de 72 horas para reparar puede ser inaceptable.",
          "Contenido necesario: alcance de lo cubierto y lo excluido, tiempos de respuesta y de resolución, disponibilidad de repuestos, cobertura horaria, escalamiento y penalidades.",
          "Acceso de contratistas de mantenimiento: es una amenaza interna potencial, porque el técnico conoce el sistema en detalle y accede a componentes críticos. Se gestiona con verificación de antecedentes, acceso acotado al área y al horario del trabajo, acompañamiento en zonas críticas y registro de cada intervención.",
          "Gestión de actualizaciones de firmware: no toda versión nueva es segura de aplicar de inmediato, porque puede introducir fallas o romper compatibilidades. El proceso correcto es evaluar el cambio, probar en ambiente controlado, programar una ventana autorizada y mantener la posibilidad de revertir.",
          "Log de mantenimiento: memoria operacional del sistema. Registra fecha, técnico, trabajo realizado, componentes reemplazados y resultado de las pruebas posteriores, lo que permite detectar componentes que fallan de forma recurrente y sustentar reclamos de garantía."
        ]
      },
      {
        titulo: "5. Ciclo de Vida, Retención y Contingencia",
        puntos: [
          "Gestión del ciclo de vida: los sistemas tienen vida útil estimada y una cámara de hace quince años no produce imágenes útiles para identificación aunque siga encendida. La planificación proactiva presupuesta el reemplazo antes de que el equipo sea irrecuperable o quede sin soporte.",
          "Señales de fin de vida: fin de soporte del fabricante, repuestos descontinuados, incompatibilidad con las versiones actuales del software y costo de mantenimiento creciente frente al de reposición.",
          "Retención y eliminación de grabaciones: la política de días por área debe implementarse de forma automática en el VMS, con eliminación al vencer el plazo, excepción documentada para material bajo investigación y registro de las eliminaciones.",
          "Por qué automatizarlo: la eliminación manual produce o bien conservación indefinida, que es un riesgo legal, o bien borrado de material que debía preservarse.",
          "Plan de contingencia operacional: equivalente del plan de continuidad aplicado al sistema de seguridad. Responde qué se hace si cae el VMS y no hay monitoreo, si falla el control de accesos y las puertas quedan liberadas, o si el centro de control queda inoperativo, definiendo medidas compensatorias y responsables.",
          "Auditorías operacionales periódicas: verifican que los procedimientos estén documentados y se cumplan en la práctica, que el sistema funcione según lo especificado, que el mantenimiento se ejecute conforme al plan y que los registros estén completos."
        ]
      }
    ]
  },
  19: {
    mapaConceptual: {
      ubicacion: "Dos dimensiones: la competencia del personal de seguridad y la conciencia de toda la organización.",
      recorrido: "El modelo teoría, demostración, práctica y evaluación, y el aprendizaje experiencial.",
      resultado: "Podrás diseñar una inducción, conducir un tabletop o un simulacro y medir su resultado.",
    },
    subsub: [
      {
        titulo: "1. Las Dos Dimensiones de la Capacitación",
        puntos: [
          "Primera dimensión: desarrollar las competencias del personal de seguridad —guardias, operadores del centro de control, administradores de sistemas— para que ejecuten sus funciones correctamente.",
          "Segunda dimensión: generar conciencia de seguridad en toda la organización, porque el empleado común es parte del sistema de protección aunque no pertenezca al área.",
          "Formación (training) frente a educación: la formación produce competencia en tareas específicas y es lo que necesita el personal operativo para ejecutar procedimientos; la educación desarrolla criterio y comprensión conceptual, y es lo que necesita quien debe decidir en situaciones no previstas.",
          "Inducción general frente a capacitación especializada: la inducción cubre lo que cualquier persona de la organización debe saber — dónde están las salidas, a quién reportar un incidente, qué no hacer; la especializada forma al personal de seguridad en su función concreta.",
          "Programa de conciencia para empleados generales: debe ser accesible y relevante. No necesitan entender cómo funciona el IDS, pero sí saber que no deben sostener la puerta de acceso a un desconocido, cómo reportar algo inusual y qué hacer ante una evacuación.",
          "Tipos de capacitación según el momento: inducción para quien se incorpora, capacitación de actualización periódica, capacitación por cambio de sistema o procedimiento y capacitación correctiva tras un incidente."
        ]
      },
      {
        titulo: "2. Cómo se Enseña: Modelos de Aprendizaje",
        puntos: [
          "Modelo combinado recomendado: conocimiento teórico que entrega el marco conceptual y explica por qué se hace así, demostración por el instructor que muestra cómo se hace, práctica supervisada donde el participante ejecuta con corrección inmediata, y evaluación que verifica el resultado.",
          "Por qué la teoría sola no basta: en una emergencia el razonamiento deliberado es lento, y lo que responde es el procedimiento practicado.",
          "Aprendizaje experiencial: se apoya en el ciclo de experiencia concreta, reflexión, conceptualización y aplicación. Aplicado a seguridad, el simulacro es la experiencia, el debriefing posterior es la reflexión, la lección documentada es la conceptualización y el procedimiento corregido es la aplicación.",
          "El debriefing es la parte que más se omite y la que produce el aprendizaje: sin él, el simulacro solo confirma que la gente sabe caminar hacia la salida.",
          "Comunidades de práctica: organizaciones profesionales, grupos de trabajo y redes de colegas son fuentes de aprendizaje continuo que complementan la capacitación formal, porque transmiten cómo se resolvió un problema real antes de que aparezca en un manual."
        ]
      },
      {
        titulo: "3. Ejercicios: Tabletop y Simulacros",
        puntos: [
          "Ejercicios de mesa (tabletop): el facilitador presenta un escenario —incendio con sospecha de sabotaje, intrusión activa, amenaza de artefacto— y el equipo discute qué haría, paso a paso. Son eficientes porque no interrumpen la operación y revelan vacíos de procedimiento y de coordinación.",
          "Limitación del tabletop: verifica el conocimiento y la coordinación, no la ejecución bajo estrés. Por eso no sustituye al ejercicio en terreno.",
          "Simulacros de emergencia efectivos: tienen objetivos específicos de aprendizaje definidos antes del ejercicio, nivel de realismo apropiado al objetivo, observadores designados, medición de tiempos y un debriefing estructurado con acciones correctivas asignadas.",
          "Qué no es un simulacro efectivo: evacuar el edificio y contar cuánto se tardó, sin objetivos previos ni análisis posterior.",
          "Capacitación en respuesta a emergencias: requiere ejercicios simulados y no solo teoría, precisamente porque las emergencias son situaciones de alto estrés donde se ejecuta lo entrenado y no lo leído."
        ]
      },
      {
        titulo: "4. Evaluación y Medición de Efectividad",
        puntos: [
          "Evaluación de competencias: cierra la brecha entre 'fue capacitado' y 'puede hacer el trabajo', porque asistir a una sesión no garantiza que el aprendizaje ocurrió. Puede ser teórica mediante prueba de conocimiento, práctica mediante demostración de la tarea, o ambas.",
          "Medición de la efectividad del programa: se mide por resultados y no por insumos. Las horas dictadas no indican nada; los indicadores útiles son si el personal ejecuta correctamente los procedimientos en evaluación, si los tiempos de respuesta mejoraron, si disminuyeron los errores operacionales y si los hallazgos de auditoría se redujeron.",
          "Documentación del programa: sirve a la gestión —saber quién está capacitado para qué función y quién requiere actualización—, a la auditoría y al cumplimiento, y a la defensa de la organización si se cuestiona la idoneidad del personal tras un incidente.",
          "Evaluación posterior al incidente: además de analizar qué falló en lo técnico y en el procedimiento, pregunta si el personal tenía la capacitación necesaria para responder como se esperaba. La respuesta alimenta el programa en lugar de quedarse en el informe.",
          "Capacitación en sistemas nuevos: es parte integral del proyecto de implementación y no un complemento opcional. Incluirla en la planificación garantiza que esté presupuestada, programada antes de la puesta en servicio y considerada en la aceptación."
        ]
      },
      {
        titulo: "5. Continuidad y Desarrollo Profesional",
        puntos: [
          "Por qué la capacitación debe ser continua: el entorno de amenazas cambia con nuevas tácticas y nuevos perfiles de adversario, los sistemas se actualizan, el personal rota y las habilidades no practicadas se deterioran.",
          "Actualización proactiva del programa: si el análisis de amenazas detecta un patrón nuevo —por ejemplo más intentos de ingeniería social en recepción—, el contenido se actualiza antes de que el patrón produzca un incidente, no después.",
          "Plan de desarrollo profesional: conecta las competencias que el programa de seguridad necesita con las que cada persona ya tiene, identificando la brecha y la ruta para cerrarla.",
          "Certificación profesional: es la validación independiente de competencias ante terceros — demuestra que el profesional posee el conocimiento y la experiencia necesarios y exige educación continua para mantenerse vigente.",
          "Relación con la organización: un equipo certificado y en formación continua reduce la dependencia de personas concretas y hace sostenible el programa cuando alguien se va."
        ]
      }
    ]
  }
};

export default function SecurePathPSP() {
  const [session, setSession] = useState(null);
  const [nombreUsuario, setNombreUsuario] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState("");
  
  const [vista, setVista] = useState("dashboard");
  const [banco, setBanco] = useState(BANCO_MAESTRO_FALLBACK);
  const [mapaSubtemas, setMapaSubtemas] = useState({});
  const [historialUsuario, setHistorialUsuario] = useState([]);
  const [subtemasCompletados, setSubtemasCompletados] = useState([]);

  // Simulacro states
  const [simulacroPantalla, setSimulacroPantalla] = useState("inicio");
  const [modoConfig, setModoConfig] = useState({ tipo: "rapido", cantidad: 10, dominio: 0, prometric: false });
  const [preguntasSimulacro, setPreguntasSimulacro] = useState([]);
  const [indiceActual, setIndiceActual] = useState(0);
  const [respuestasUsuario, setRespuestasUsuario] = useState({});
  const [resultadoFinal, setResultadoFinal] = useState(null);
  const [desplegadoSim, setDesplegadoSim] = useState(null);
  const [desplegadoPromedios, setDesplegadoPromedios] = useState(false);
  const [desplegadoSubtemasProgreso, setDesplegadoSubtemasProgreso] = useState(false);
  const [segundosTranscurridos, setSegundosTranscurridos] = useState(0);
  const [feedbackInmediato, setFeedbackInmediato] = useState(null);

  // Curso states
  const [subtemaActivo, setSubtemaActivo] = useState(null); 
  const [pestanaCursoActiva, setPestanaCursoActiva] = useState("teoria");
  const [indiceTeoriaPaso, setIndiceTeoriaPaso] = useState(0);
  const [quizActivoSubtema, setQuizActivoSubtema] = useState(null);
  const [respuestasQuizCurso, setRespuestasQuizCurso] = useState({});
  const [resultadoQuizCurso, setResultadoQuizCurso] = useState(null);

  // Tutor IA
  const [mensajesTutor, setMensajesTutor] = useState(() => {
    try {
      const saved = localStorage.getItem("sp_tutor_history");
      if (saved) { const parsed = JSON.parse(saved); if (Array.isArray(parsed) && parsed.length > 0) return parsed; }
    } catch (e) {}
    return [{ role: "assistant", content: "Hola 👋 Soy tu tutor de IA para la preparación de tu certificación. Puedo generarte preguntas de práctica, explicarte conceptos o armarte casos de estudio. Elige un dominio arriba o escríbeme tu consulta." }];
  });
  const [inputTutor, setInputTutor] = useState("");
  const [loadingTutor, setLoadingTutor] = useState(false);

  // Ruta dosificada y primer ingreso
  const [datosCargados, setDatosCargados] = useState(false);
  const [onbPaso, setOnbPaso] = useState(null);
  const [dominioRutaAbierto, setDominioRutaAbierto] = useState(null);
  const [temaRutaAbierto, setTemaRutaAbierto] = useState(null);

  const extraerNombreUsuario = (user) => {
    if (!user) return;
    let nombre = user.user_metadata?.full_name || user.user_metadata?.name || user.user_metadata?.nombre;
    if (!nombre && user.email) {
      const parteLocal = user.email.split('@')[0];
      nombre = parteLocal.split('.').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
    }
    setNombreUsuario(nombre || "Usuario");
  };

  useEffect(() => {
    const v = localStorage.getItem("sp_v");
    if (v !== APP_VERSION) localStorage.setItem("sp_v", APP_VERSION);
    
    try {
      const stored = JSON.parse(localStorage.getItem("sp_session") || "null");
      if (stored?.access_token) {
        setSession(stored);
        extraerNombreUsuario(stored.user);
        cargarDatos(stored.user.id, stored.access_token);
      }
    } catch {}
  }, []);

  // Bienvenida: solo la primera vez y solo si aún no hay avance
  useEffect(() => {
    if (!datosCargados || !session?.user?.id) return;
    const sinAvance = (Array.isArray(subtemasCompletados) ? subtemasCompletados.length : 0) === 0
      && (Array.isArray(historialUsuario) ? historialUsuario.length : 0) === 0;
    let visto = false;
    try { visto = localStorage.getItem(`sp_onb_${session.user.id}`) === "1"; } catch {}
    if (sinAvance && !visto) setOnbPaso(0);
  }, [datosCargados]);

  useEffect(() => {
    try { localStorage.setItem("sp_tutor_history", JSON.stringify(Array.isArray(mensajesTutor) ? mensajesTutor : [])); } catch {}
  }, [mensajesTutor]);

  useEffect(() => {
    let timer = null;
    if (simulacroPantalla === "activo" && !resultadoFinal) {
      timer = setInterval(() => setSegundosTranscurridos(s => s + 1), 1000);
    }
    return () => clearInterval(timer);
  }, [simulacroPantalla, resultadoFinal]);

  const handleAuth = async () => {
    setAuthError("");
    try {
      const data = await authSignIn(authEmail, authPassword);
      localStorage.setItem("sp_session", JSON.stringify(data));
      setSession(data);
      extraerNombreUsuario(data.user);
      cargarDatos(data.user.id, data.access_token);
    } catch (err) {
      setAuthError("Correo o contraseña incorrectos.");
    }
  };

  const handleLogout = async () => {
    try { await authSignOut(session.access_token); } catch {}
    localStorage.removeItem("sp_session");
    setSession(null);
    setDatosCargados(false);
    setOnbPaso(null);
  };

  const cargarDatos = async (userId, token) => {
    // El banco y el mapa de subtemas se piden por separado: si falla uno, el otro
    // igual carga. Antes compartían try y un 401 en preguntas dejaba la app
    // sirviendo el banco de respaldo sin forma de filtrar por subtema.
    try {
      const bancoRes = await dbGet("preguntas", "select=*&activa=eq.true", token);
      if (Array.isArray(bancoRes) && bancoRes.length > 0) {
        setBanco(bancoRes);
      } else {
        console.error("El banco de preguntas llegó vacío; se mantiene el respaldo local.");
      }
    } catch (err) {
      console.error("No se pudo cargar el banco de preguntas:", err);
    }

    try {
      // Mapa codigo -> id de subtema, para que el quiz pregunte solo del tema abierto
      const subRes = await dbGet("subtemas", "select=id,codigo", token);
      if (Array.isArray(subRes) && subRes.length > 0) {
        setMapaSubtemas(Object.fromEntries(subRes.map(s => [s.codigo, s.id])));
      }
    } catch (err) {
      console.error("No se pudo cargar el mapa de subtemas:", err);
    }

    try {
      const localKey = `sp_historial_detallado_${userId}`;
      const localHist = JSON.parse(localStorage.getItem(localKey) || "[]");

      const histRes = await dbGet("sesiones_simulacro", `select=*&usuario_id=eq.${userId}&order=created_at.desc`, token);
      
      if (Array.isArray(histRes) && histRes.length > 0) {
        setHistorialUsuario(histRes);
        localStorage.setItem(localKey, JSON.stringify(histRes));
      } else {
        setHistorialUsuario(localHist);
      }

      const progRes = await dbGet("progreso_curso", `select=*&usuario_id=eq.${userId}`, token);
      const cursoLocalKey = `sp_curso_comps_${userId}`;
      if (Array.isArray(progRes) && progRes.length > 0 && Array.isArray(progRes[0].subtemas_completados)) {
        setSubtemasCompletados(progRes[0].subtemas_completados);
        localStorage.setItem(cursoLocalKey, JSON.stringify(progRes[0].subtemas_completados));
      } else {
        const localComps = JSON.parse(localStorage.getItem(cursoLocalKey) || "[]");
        setSubtemasCompletados(localComps);
      }
    } catch (err) { 
      console.error("Error cargando datos de Supabase, usando respaldo local/maestro:", err);
      // Mantiene BANCO_MAESTRO_FALLBACK si falla la tabla preguntas
      const localKey = `sp_historial_detallado_${userId}`;
      const localHist = JSON.parse(localStorage.getItem(localKey) || "[]");
      if (localHist.length > 0) setHistorialUsuario(localHist);
    } finally {
      setDatosCargados(true);
    }
  };

  const actualizarProgresoCurso = async (nuevoArrayCompletados) => {
    setSubtemasCompletados(nuevoArrayCompletados);
    if (!session?.user?.id) return;
    
    const cursoLocalKey = `sp_curso_comps_${session.user.id}`;
    localStorage.setItem(cursoLocalKey, JSON.stringify(nuevoArrayCompletados));

    try {
      await dbPost("progreso_curso", {
        usuario_id: session.user.id,
        subtemas_completados: nuevoArrayCompletados,
        updated_at: new Date().toISOString()
      }, session.access_token);
    } catch (err) {
      console.error("Error sincronizando curso con Supabase:", err);
    }
  };

  const getPreguntasPorDominio = (d) => {
    const fuenteBanco = banco.length > 0 ? banco : BANCO_MAESTRO_FALLBACK;
    return fuenteBanco.filter(p => {
      const valDom = obtenerValorBD(p, ['dominio', 'domain', 'id_dominio', 'categoria', 'dom']);
      if (valDom !== null && valDom !== undefined) {
        const strVal = String(valDom).toLowerCase();
        if (d === 1 && (strVal.includes('1') || strVal.includes('assessment'))) return true;
        if (d === 2 && (strVal.includes('2') || strVal.includes('design'))) return true;
        if (d === 3 && (strVal.includes('3') || strVal.includes('implementation'))) return true;
      }
      return Object.values(p).some(v => {
        if (v === null || v === undefined) return false;
        const str = String(v).toLowerCase().trim();
        if (str.length > 50) return false; 
        if (d === 1 && (str === '1' || str.includes('assessment') || str === 'dominio 1' || str === 'domain 1')) return true;
        if (d === 2 && (str === '2' || str.includes('design') || str === 'dominio 2' || str === 'domain 2')) return true;
        if (d === 3 && (str === '3' || str.includes('implementation') || str === 'dominio 3' || str === 'domain 3')) return true;
        return false;
      });
    });
  };

  const obtenerSubtemaDePregunta = (p, index) => {
    const subVal = obtenerValorBD(p, ['subtema', 'sub_tema', 'subtask', 'tema', 'subdomain']);
    if (subVal) {
      const match = SUBTEMAS_LISTA.find(s => s.toLowerCase().includes(String(subVal).toLowerCase()));
      if (match) return match;
    }
    return SUBTEMAS_LISTA[index % SUBTEMAS_LISTA.length];
  };

  const iniciarSimulacro = (tipo, cantidad, dominio = 0, prometric = false) => {
    let filtradas = banco.length > 0 ? [...banco] : [...BANCO_MAESTRO_FALLBACK];
    if (dominio > 0) filtradas = getPreguntasPorDominio(dominio);
    
    const totalAUsar = dominio > 0 ? Math.min(25, filtradas.length) : Math.min(cantidad, filtradas.length);
    const seleccionadas = mezclarConOpciones(filtradas).slice(0, totalAUsar);
    
    setModoConfig({ tipo, cantidad: seleccionadas.length, dominio, prometric });
    setPreguntasSimulacro(seleccionadas);
    setIndiceActual(0);
    setRespuestasUsuario({});
    setResultadoFinal(null);
    setSegundosTranscurridos(0);
    setFeedbackInmediato(null);
    setSimulacroPantalla("activo");
  };

  const enviarTutorConPrompt = async (textoPrompt) => {
    const arraySeguro = Array.isArray(mensajesTutor) ? mensajesTutor : [];
    const nuevos = [...arraySeguro, { role: "user", content: textoPrompt }];
    setMensajesTutor(nuevos);
    setLoadingTutor(true);
    try {
      const res = await fetch("/.netlify/functions/tutor", { method: "POST", body: JSON.stringify({ messages: nuevos, dominio: 0 }) });
      const data = await res.json();
      setMensajesTutor([...nuevos, { role: "assistant", content: data.text }]);
    } catch (err) {
      setMensajesTutor([...nuevos, { role: "assistant", content: "Error de conexión con la IA. Intenta de nuevo." }]);
    }
    setLoadingTutor(false);
  };

  // Renderiza markdown ligero (negritas, titulos, listas, codigo) a JSX.
  // Evita que el tutor muestre # y ** en crudo.
  const renderMarkdown = (texto) => {
    if (!texto) return null;
    const lineas = String(texto).split("\n");
    const bloques = [];
    let lista = [];
    const flushLista = (key) => {
      if (lista.length) {
        bloques.push(<ul key={"ul" + key} style={{ margin: "6px 0", paddingLeft: 20 }}>{lista}</ul>);
        lista = [];
      }
    };
    const inline = (s) => {
      // **negrita**, *cursiva*, `codigo`
      const partes = [];
      let resto = s, k = 0;
      const re = /(\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`)/;
      let m;
      while ((m = resto.match(re))) {
        if (m.index > 0) partes.push(resto.slice(0, m.index));
        if (m[2] != null) partes.push(<strong key={k++} style={{ color: C.white }}>{m[2]}</strong>);
        else if (m[3] != null) partes.push(<em key={k++}>{m[3]}</em>);
        else if (m[4] != null) partes.push(<code key={k++} style={{ background: C.black, padding: "1px 5px", borderRadius: 4, fontSize: "0.92em", color: C.gold }}>{m[4]}</code>);
        resto = resto.slice(m.index + m[0].length);
      }
      if (resto) partes.push(resto);
      return partes;
    };
    lineas.forEach((ln, i) => {
      const t = ln.trim();
      if (t === "" || /^[-*_]{3,}$/.test(t)) { flushLista(i); return; }
      const h = t.match(/^(#{1,4})\s+(.*)$/);
      if (h) { flushLista(i); const lvl = h[1].length; bloques.push(<div key={i} style={{ fontWeight: 700, fontSize: lvl <= 2 ? "1.05em" : "1em", color: C.gold, margin: "10px 0 4px" }}>{inline(h[2])}</div>); return; }
      const li = t.match(/^[-*]\s+(.*)$/) || t.match(/^\d+\.\s+(.*)$/);
      if (li) { lista.push(<li key={i} style={{ margin: "3px 0" }}>{inline(li[1])}</li>); return; }
      flushLista(i);
      bloques.push(<p key={i} style={{ margin: "6px 0" }}>{inline(t)}</p>);
    });
    flushLista("end");
    return bloques;
  };

  // Avatar androide del tutor IA (SVG inline, con "pulso" de actividad).
  const AndroideAvatar = ({ size = 40, pensando = false }) => (
    <div style={{ width: size, height: size, flex: "none", position: "relative" }}>
      <div style={{ position: "absolute", inset: -3, borderRadius: "50%", background: `radial-gradient(circle, ${C.purple}55, transparent 70%)`, animation: pensando ? "spPulse 1s ease-in-out infinite" : "none" }} />
      <svg viewBox="0 0 48 48" width={size} height={size} style={{ position: "relative" }}>
        <defs>
          <linearGradient id="andro" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={C.blue} /><stop offset="1" stopColor={C.purple} />
          </linearGradient>
        </defs>
        <rect x="10" y="12" width="28" height="24" rx="8" fill="url(#andro)" />
        <rect x="13" y="15" width="22" height="18" rx="6" fill={C.black} opacity="0.85" />
        <circle cx="19" cy="24" r="3" fill={C.green}>
          {pensando && <animate attributeName="opacity" values="1;0.3;1" dur="0.8s" repeatCount="indefinite" />}
        </circle>
        <circle cx="29" cy="24" r="3" fill={C.green}>
          {pensando && <animate attributeName="opacity" values="0.3;1;0.3" dur="0.8s" repeatCount="indefinite" />}
        </circle>
        <rect x="21" y="29" width="6" height="2" rx="1" fill={C.blue} opacity="0.6" />
        <line x1="24" y1="7" x2="24" y2="12" stroke="url(#andro)" strokeWidth="2" />
        <circle cx="24" cy="6" r="2" fill={C.green} />
      </svg>
    </div>
  );

  if (!session) {
    return (
      <div style={{ minHeight: "100vh", background: C.black, color: C.white, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
        <div style={{ width: "100%", maxWidth: 420, background: C.dark, padding: 30, borderRadius: 12, border: `1px solid ${C.border}` }}>
          <h2 style={{ color: C.gold, marginBottom: 8, fontSize: 28, fontWeight: 800 }}>SecurePath</h2>
          <p style={{ color: C.muted, marginBottom: 24, fontSize: 14 }}>Plataforma de preparación para la certificación</p>
          <input type="email" placeholder="Correo" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} style={{ width: "100%", padding: 12, marginBottom: 12, background: C.black, color: C.white, border: `1px solid ${C.border}`, borderRadius: 6 }} />
          <input type="password" placeholder="Contraseña" value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} style={{ width: "100%", padding: 12, marginBottom: 16, background: C.black, color: C.white, border: `1px solid ${C.border}`, borderRadius: 6 }} />
          {authError && <div style={{ color: C.red, marginBottom: 16, fontSize: 13 }}>{authError}</div>}
          <button onClick={handleAuth} style={{ width: "100%", padding: 14, background: C.gold, border: "none", fontWeight: "bold", color: C.white, borderRadius: 6, cursor: "pointer" }}>Iniciar sesión</button>
        </div>
      </div>
    );
  }

  const safeHistorial = Array.isArray(historialUsuario) ? historialUsuario : [];
  const totalSims = safeHistorial.length;
  const promedioGral = totalSims > 0 ? Math.round(safeHistorial.reduce((acc, s) => acc + Number(s.puntaje_porcentaje || s.porcentaje || s.puntaje || 0), 0) / totalSims) : 0;
  
  const totalPreguntasRealizadas = safeHistorial.reduce((acc, s) => acc + (s.total_preguntas || 0), 0);
  const totalAciertos = safeHistorial.reduce((acc, s) => acc + Math.round(((s.puntaje_porcentaje || 0) / 100) * (s.total_preguntas || 0)), 0);

  const getPromedioPorDominio = (domNum) => {
    let totalPreg = 0; 
    let totalAcertadas = 0;
    const prefijo = `D${domNum}-`;

    safeHistorial.forEach(s => {
      if (s.desglose_subtemas) {
        Object.entries(s.desglose_subtemas).forEach(([subNombre, data]) => {
          if (subNombre.startsWith(prefijo)) {
            totalPreg += data.total || 0;
            totalAcertadas += data.correctas || 0;
          }
        });
      }
    });

    if (totalPreg === 0) {
      const simsDom = safeHistorial.filter(s => String(s.dominio || "").trim() === String(domNum));
      if (simsDom.length > 0) {
        const prom = Math.round(simsDom.reduce((acc, s) => acc + Number(s.puntaje_porcentaje || 0), 0) / simsDom.length);
        return { prom, cant: simsDom.length * 10 };
      }
      return { prom: 0, cant: 0 };
    }

    return { prom: Math.round((totalAcertadas / totalPreg) * 100), cant: totalPreg };
  };

  const getPromedioPorSubtema = (subNombre) => {
    let totalPreg = 0; let totalAcertadas = 0;
    safeHistorial.forEach(s => {
      if (s.desglose_subtemas && s.desglose_subtemas[subNombre]) {
        totalPreg += s.desglose_subtemas[subNombre].total;
        totalAcertadas += s.desglose_subtemas[subNombre].correctas;
      }
    });
    if (totalPreg === 0) return { prom: 0, cant: 0 };
    return { prom: Math.round((totalAcertadas / totalPreg) * 100), cant: totalPreg };
  };

  let colorPromedio = C.blue;
  if (promedioGral >= 80) colorPromedio = C.green;
  else if (promedioGral >= 60) colorPromedio = C.gold;
  else if (promedioGral > 0) colorPromedio = C.red;

  const compsCount = Array.isArray(subtemasCompletados) ? subtemasCompletados.length : 0;
  const avanceSubtemas = `${compsCount}/${SUBTEMAS_LISTA.length}`;
  const porcentajeCurso = Math.round((compsCount / SUBTEMAS_LISTA.length) * 100);

  // Ruta: el tema "En curso" es el primero sin completar
  const compsSafe = Array.isArray(subtemasCompletados) ? subtemasCompletados : [];
  const idxEnCurso = SUBTEMAS_LISTA.findIndex((_, i) => !compsSafe.includes(i));
  const esNuevo = datosCargados && compsCount === 0 && totalSims === 0;
  const primerNombre = String(nombreUsuario || "").split(" ")[0];
  const NOMBRES_DOMINIO = { 1: "Evaluación", 2: "Diseño", 3: "Implementación" };
  const partirTema = (txt) => { const i = txt.indexOf(" "); return { codigo: txt.slice(0, i), nombre: txt.slice(i + 1) }; };

  // Preguntas del subtema abierto. La app numera D1-T3 y la base D1-ST3.
  // La base identifica el subtema por subtema_id; el banco de respaldo, por el
  // texto "D1-T3 ..." del campo subtema. Se aceptan las dos formas.
  // Nunca devuelve el banco completo: antes que servir preguntas de otro tema,
  // devuelve vacío y la vista avisa que el banco no cargó.
  const preguntasDelSubtema = (idx) => {
    const fuente = banco.length > 0 ? banco : BANCO_MAESTRO_FALLBACK;
    const codigoApp = String(SUBTEMAS_LISTA[idx] || "").split(" ")[0];
    const codigoDb = codigoApp.replace(/^D(\d+)-T/, "D$1-ST");
    const sid = mapaSubtemas[codigoDb];
    return fuente.filter(p =>
      (sid && p.subtema_id === sid) ||
      (p.subtema && String(p.subtema).split(" ")[0] === codigoApp)
    );
  };
  const temaEnCurso = idxEnCurso >= 0 ? partirTema(SUBTEMAS_LISTA[idxEnCurso]) : null;

  const abrirTema = (idx) => {
    setVista("curso");
    setSubtemaActivo(idx);
    setPestanaCursoActiva("teoria");
    setIndiceTeoriaPaso(0);
    setQuizActivoSubtema(null);
    setResultadoQuizCurso(null);
    window.scrollTo(0, 0);
  };

  const cerrarBienvenida = () => {
    try { if (session?.user?.id) localStorage.setItem(`sp_onb_${session.user.id}`, "1"); } catch {}
    setOnbPaso(null);
  };

  const PASOS_BIENVENIDA = [
    { icono: "🧭", titulo: "Un tema a la vez", texto: "No tienes que verlo todo hoy. La plataforma te muestra solo el tema que te toca y guarda el resto para después." },
    { icono: "📘", titulo: "Lee, practica y desbloquea", texto: "Cada tema tiene teoría corta y un quiz. Al aprobarlo se abre el siguiente. Así avanzas sin perderte." },
    { icono: "🤖", titulo: "Tu tutor te acompaña", texto: "Si algo no queda claro, el Tutor IA te lo explica o te arma preguntas de práctica cuando quieras." }
  ];

  const formatearTiempo = (seg) => {
    const mins = Math.floor(seg / 60);
    const secs = seg % 60;
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  return (
    <div style={{ minHeight: "100vh", background: C.black, color: C.white, fontFamily: "sans-serif", paddingBottom: 40 }}>
      <nav style={{ background: C.dark, borderBottom: `1px solid ${C.border}`, padding: "12px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 100, flexWrap: "wrap", gap: 12 }}>
        <span onClick={() => { setVista("dashboard"); setSimulacroPantalla("inicio"); }} style={{ fontSize: 20, fontWeight: 800, color: C.gold, cursor: "pointer" }}>
          Secure<span style={{ color: C.white, fontWeight: 400 }}>Path</span>
        </span>

        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          {[["dashboard", "Inicio"], ["simulacro", "Simulacro"], ["curso", "Curso"], ["progreso", "Progreso"], ["tutor", "Tutor IA"]].map(([v, l]) => (
            <button key={v} onClick={() => { setVista(v); if (v === "simulacro") setSimulacroPantalla("inicio"); }}
              style={{ padding: "8px 14px", background: vista === v ? C.goldD : "transparent", border: `1px solid ${vista === v ? C.goldB : "transparent"}`, color: vista === v ? C.gold : C.muted, borderRadius: 6, fontSize: 14, cursor: "pointer", fontWeight: 600 }}>
              {l}
            </button>
          ))}
          <button onClick={handleLogout} style={{ padding: "8px 14px", background: "transparent", border: `1px solid ${C.border}`, color: C.muted, borderRadius: 6, cursor: "pointer", marginLeft: 8 }}>Salir</button>
        </div>
      </nav>

      {onbPaso !== null && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(5,14,22,0.82)", zIndex: 300, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <div role="dialog" aria-modal="true" aria-label="Bienvenida" style={{ background: C.dark, border: `1px solid ${C.goldB}`, borderRadius: 16, padding: "32px 28px 24px", maxWidth: 440, width: "100%", textAlign: "center" }}>
            <div style={{ fontSize: 12, letterSpacing: ".14em", textTransform: "uppercase", color: C.gold, fontWeight: 700, marginBottom: 18 }}>
              {onbPaso === 0 ? `Bienvenido${primerNombre ? ", " + primerNombre : ""}` : `Paso ${onbPaso + 1} de ${PASOS_BIENVENIDA.length}`}
            </div>
            <div style={{ fontSize: 44, marginBottom: 10 }}>{PASOS_BIENVENIDA[onbPaso].icono}</div>
            <h2 style={{ fontSize: 22, margin: "0 0 10px", color: C.white }}>{PASOS_BIENVENIDA[onbPaso].titulo}</h2>
            <p style={{ color: C.muted, fontSize: 15, lineHeight: 1.6, margin: "0 0 22px" }}>{PASOS_BIENVENIDA[onbPaso].texto}</p>
            <div style={{ display: "flex", justifyContent: "center", gap: 6, marginBottom: 22 }}>
              {PASOS_BIENVENIDA.map((_, i) => (
                <span key={i} style={{ width: i === onbPaso ? 22 : 8, height: 8, borderRadius: 8, background: i === onbPaso ? C.gold : C.border, transition: "all .2s" }} />
              ))}
            </div>
            {onbPaso < PASOS_BIENVENIDA.length - 1 ? (
              <button onClick={() => setOnbPaso(onbPaso + 1)} style={{ width: "100%", padding: "13px 18px", background: C.gold, border: "none", color: "#fff", fontWeight: 700, fontSize: 15, borderRadius: 10, cursor: "pointer" }}>Siguiente</button>
            ) : (
              <button onClick={() => { cerrarBienvenida(); abrirTema(0); }} style={{ width: "100%", padding: "13px 18px", background: C.gold, border: "none", color: "#fff", fontWeight: 700, fontSize: 15, borderRadius: 10, cursor: "pointer" }}>Empezar mi primer tema →</button>
            )}
            <button onClick={cerrarBienvenida} style={{ marginTop: 12, background: "none", border: "none", color: C.muted, fontSize: 13, cursor: "pointer" }}>
              {onbPaso < PASOS_BIENVENIDA.length - 1 ? "Saltar" : "Prefiero explorar primero"}
            </button>
          </div>
        </div>
      )}

      <div style={{ maxWidth: 1200, margin: "30px auto", padding: "0 20px" }}>
        
        {vista === "dashboard" && esNuevo && (
          <div style={{ maxWidth: 620, margin: "20px auto 0" }}>
            <div style={{ background: `linear-gradient(180deg, ${C.card}, ${C.dark})`, border: `1px solid ${C.goldB}`, borderRadius: 16, padding: "34px 28px", textAlign: "center" }}>
              <div style={{ fontSize: 12, letterSpacing: ".14em", textTransform: "uppercase", color: C.gold, fontWeight: 700, marginBottom: 10 }}>Tu primer paso</div>
              <h1 style={{ fontSize: 28, fontWeight: 800, margin: "0 0 10px" }}>Hola {primerNombre || nombreUsuario}, empecemos por aquí</h1>
              <p style={{ color: C.muted, fontSize: 16, lineHeight: 1.6, margin: "0 auto 24px", maxWidth: 440 }}>
                Hoy solo necesitas una cosa: abrir tu primer tema. Lo demás se irá abriendo a medida que avances.
              </p>
              <button onClick={() => abrirTema(0)} style={{ width: "100%", maxWidth: 420, padding: "16px 20px", background: C.gold, border: "none", color: "#fff", fontWeight: 800, fontSize: 17, borderRadius: 12, cursor: "pointer" }}>
                Empezar: {partirTema(SUBTEMAS_LISTA[0]).nombre} →
              </button>
              <div style={{ marginTop: 16 }}>
                <button onClick={() => { setVista("simulacro"); iniciarSimulacro("rapido", 3); }} style={{ background: "none", border: "none", color: C.blue, fontSize: 14, fontWeight: 600, cursor: "pointer" }}>
                  ¿Prefieres calentar? Responde 3 preguntas (2 min)
                </button>
              </div>
            </div>
            <p style={{ color: C.muted, fontSize: 13, textAlign: "center", marginTop: 18, lineHeight: 1.6 }}>
              Simulacros, Tutor IA y Progreso están en el menú de arriba. No hace falta usarlos hoy.
            </p>
          </div>
        )}

        {vista === "dashboard" && !datosCargados && (
          <p style={{ color: C.muted, textAlign: "center", marginTop: 60 }}>Cargando tu ruta…</p>
        )}

        {vista === "dashboard" && datosCargados && !esNuevo && (
          <div>
            <div style={{ marginBottom: 22 }}>
              <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 8 }}>Hola {nombreUsuario}</h1>
              <p style={{ color: C.muted, fontSize: 16 }}>{idxEnCurso >= 0 ? <>Llevas <strong>{compsCount} de {SUBTEMAS_LISTA.length} temas</strong>. Sigue donde lo dejaste.</> : <>Completaste los <strong>{SUBTEMAS_LISTA.length} temas</strong>. Ahora toca practicar con simulacros.</>}</p>
            </div>

            {temaEnCurso && (
              <div style={{ background: `linear-gradient(90deg, ${C.goldD}, ${C.dark})`, border: `1px solid ${C.goldB}`, borderRadius: 12, padding: "20px 22px", marginBottom: 28, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
                <div style={{ minWidth: 0, flex: "1 1 260px" }}>
                  <div style={{ fontSize: 11, letterSpacing: ".12em", textTransform: "uppercase", color: C.gold, fontWeight: 700, marginBottom: 4 }}>En curso · {temaEnCurso.codigo}</div>
                  <div style={{ fontSize: 20, fontWeight: 800, marginBottom: 10 }}>{temaEnCurso.nombre}</div>
                  <div style={{ height: 6, background: C.black, borderRadius: 6, overflow: "hidden", maxWidth: 360 }}>
                    <div style={{ width: `${porcentajeCurso}%`, height: "100%", background: C.green }} />
                  </div>
                </div>
                <button onClick={() => abrirTema(idxEnCurso)} style={{ padding: "13px 22px", background: C.gold, border: "none", color: "#fff", fontWeight: 800, fontSize: 15, borderRadius: 10, cursor: "pointer", whiteSpace: "nowrap" }}>Continuar →</button>
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 20, marginBottom: 40 }}>
              <div style={{ background: C.dark, padding: 24, borderRadius: 12, border: `1px solid ${C.border}` }}>
                <div style={{ color: C.muted, fontSize: 14, marginBottom: 8, textTransform: "uppercase" }}>Simulacros Realizados</div>
                <div style={{ fontSize: 36, fontWeight: 800, color: C.gold }}>{totalSims}</div>
              </div>
              <div style={{ background: C.dark, padding: 24, borderRadius: 12, border: `1px solid ${C.border}` }}>
                <div style={{ color: C.muted, fontSize: 14, marginBottom: 8, textTransform: "uppercase" }}>Promedio Global</div>
                <div style={{ fontSize: 36, fontWeight: 800, color: colorPromedio }}>{promedioGral}%</div>
              </div>
              <div style={{ background: C.dark, padding: 24, borderRadius: 12, border: `1px solid ${C.border}` }}>
                <div style={{ color: C.muted, fontSize: 14, marginBottom: 8, textTransform: "uppercase" }}>TOTAL DE PREGUNTAS REALIZADAS</div>
                <div style={{ fontSize: 36, fontWeight: 800, color: C.white }}>{totalPreguntasRealizadas}</div>
              </div>
              <div style={{ background: C.dark, padding: 24, borderRadius: 12, border: `1px solid ${C.border}` }}>
                <div style={{ color: C.muted, fontSize: 14, marginBottom: 8, textTransform: "uppercase" }}>TOTAL DE PREGUNTAS ACERTADAS</div>
                <div style={{ fontSize: 36, fontWeight: 800, color: C.green }}>{totalAciertos}</div>
              </div>
            </div>

            <h3 style={{ fontSize: 20, marginBottom: 16 }}>Accesos Rápidos</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
              <button onClick={() => { setVista("simulacro"); setSimulacroPantalla("inicio"); }} style={{ background: C.card, border: `1px solid ${C.border}`, padding: 20, borderRadius: 10, textAlign: "left", cursor: "pointer", color: C.white }}>
                <div style={{ fontSize: 18, fontWeight: 700, color: C.gold, marginBottom: 6 }}>Ir a Simulacros</div>
                <div style={{ fontSize: 13, color: C.muted }}>Rápido (10), Estándar (25), Largo (50) o Examen (50).</div>
              </button>
              <button onClick={() => setVista("curso")} style={{ background: C.card, border: `1px solid ${C.border}`, padding: 20, borderRadius: 10, textAlign: "left", cursor: "pointer", color: C.white }}>
                <div style={{ fontSize: 18, fontWeight: 700, color: C.blue, marginBottom: 6 }}>Curso</div>
                <div style={{ fontSize: 13, color: C.muted }}>Accede al plan de estudios estructurado.</div>
              </button>
              <button onClick={() => setVista("tutor")} style={{ background: C.card, border: `1px solid ${C.border}`, padding: 20, borderRadius: 10, textAlign: "left", cursor: "pointer", color: C.white }}>
                <div style={{ fontSize: 18, fontWeight: 700, color: C.purple, marginBottom: 6 }}>Tutor IA</div>
                <div style={{ fontSize: 13, color: C.muted }}>Genera práctica guiada por dominio al instante.</div>
              </button>
              <button onClick={() => setVista("progreso")} style={{ background: C.card, border: `1px solid ${C.border}`, padding: 20, borderRadius: 10, textAlign: "left", cursor: "pointer", color: C.white }}>
                <div style={{ fontSize: 18, fontWeight: 700, color: C.green, marginBottom: 6 }}>Ver Progreso</div>
                <div style={{ fontSize: 13, color: C.muted }}>Revisa tu historial detallado.</div>
              </button>
            </div>
          </div>
        )}

        {vista === "simulacro" && (
          <div>
            {simulacroPantalla === "inicio" && (
              <div style={{ background: C.dark, padding: 30, borderRadius: 12, border: `1px solid ${C.border}` }}>
                <h2 style={{ fontSize: 24, marginBottom: 8 }}>Módulo de Simulacros</h2>
                <p style={{ color: C.muted, marginBottom: 24 }}>Banco total disponible: {banco.length > 0 ? banco.length : BANCO_MAESTRO_FALLBACK.length} preguntas</p>
                
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16, marginBottom: 24 }}>
                  <button onClick={() => iniciarSimulacro("rapido", 10, 0, false)} style={{ background: C.card, border: `1px solid ${C.border}`, padding: 20, borderRadius: 10, textAlign: "left", cursor: "pointer", color: C.white }}>
                    <div style={{ fontSize: 18, fontWeight: 700, color: C.gold, marginBottom: 6 }}>Simulacro Rápido</div>
                    <div style={{ fontSize: 13, color: C.muted }}>10 preguntas con retroalimentación inmediata.</div>
                  </button>
                  <button onClick={() => iniciarSimulacro("estandar", 25, 0, false)} style={{ background: C.card, border: `1px solid ${C.border}`, padding: 20, borderRadius: 10, textAlign: "left", cursor: "pointer", color: C.white }}>
                    <div style={{ fontSize: 18, fontWeight: 700, color: C.blue, marginBottom: 6 }}>Simulacro Estándar</div>
                    <div style={{ fontSize: 13, color: C.muted }}>25 preguntas mezcladas.</div>
                  </button>
                  <button onClick={() => iniciarSimulacro("prometric", 50, 0, true)} style={{ background: C.card, border: `1px solid ${C.border}`, padding: 20, borderRadius: 10, textAlign: "left", cursor: "pointer", color: C.white }}>
                    <div style={{ fontSize: 18, fontWeight: 700, color: C.green, marginBottom: 6 }}>Modo Examen</div>
                    <div style={{ fontSize: 13, color: C.muted }}>50 preguntas, sin retroalimentación hasta el final.</div>
                  </button>
                </div>

                <div style={{ background: C.black, padding: 20, borderRadius: 8, border: `1px solid ${C.border}` }}>
                  <h4 style={{ marginBottom: 12, fontSize: 16 }}>Filtrar por Dominio Específico (Genera muestra de 25):</h4>
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                    {[ [1, "Evaluación"], [2, "Diseño"], [3, "Implementación"] ].map(([d, label]) => {
                      const cantDominio = getPreguntasPorDominio(d).length;
                      return (
                        <button key={d} onClick={() => iniciarSimulacro("dominio", 25, d, false)} style={{ padding: "10px 16px", background: C.card, border: `1px solid ${C.border}`, color: C.white, borderRadius: 6, cursor: "pointer", fontSize: 14 }}>
                          Dominio {d}: {label} ({cantDominio} preg.)
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {simulacroPantalla === "activo" && preguntasSimulacro.length > 0 && !resultadoFinal && (
              <div style={{ background: C.dark, padding: 30, borderRadius: 12, border: `1px solid ${C.border}` }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, color: C.muted, fontSize: 14 }}>
                  <span>Pregunta {indiceActual + 1} de {preguntasSimulacro.length} {modoConfig.prometric ? "· [Modo Examen]" : ""}</span>
                  <span style={{ background: C.black, padding: "4px 10px", borderRadius: 4, fontFamily: "monospace", color: C.gold }}>⏱ {formatearTiempo(segundosTranscurridos)}</span>
                </div>

                <h3 style={{ fontSize: 18, marginBottom: 20, lineHeight: 1.5, color: C.white }}>
                  {getTextoPregunta(preguntasSimulacro[indiceActual])}
                </h3>

                <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 24 }}>
                  {(preguntasSimulacro[indiceActual].opcionesExtraidas || []).map((op) => {
                    const sel = respuestasUsuario[indiceActual] === op.key;
                    return (
                      <div key={op.key} onClick={() => {
                        if (!modoConfig.prometric && feedbackInmediato !== null) return;
                        setRespuestasUsuario({ ...respuestasUsuario, [indiceActual]: op.key });
                      }}
                        style={{ padding: 14, background: sel ? C.goldD : C.card, border: `1px solid ${sel ? C.goldB : C.border}`, borderRadius: 8, cursor: "pointer", display: "flex", gap: 12, alignItems: "center" }}>
                        <span style={{ fontWeight: "bold", color: sel ? C.gold : C.muted }}>{op.key})</span>
                        <span style={{ fontSize: 15 }}>{op.texto}</span>
                      </div>
                    );
                  })}
                </div>

                {!modoConfig.prometric && feedbackInmediato !== null && (
                  <div style={{ background: feedbackInmediato.esCorrecta ? C.greenD : C.redD, border: `1px solid ${feedbackInmediato.esCorrecta ? C.green : C.red}`, padding: 16, borderRadius: 8, marginBottom: 20 }}>
                    <div style={{ fontWeight: "bold", color: feedbackInmediato.esCorrecta ? C.green : C.red, marginBottom: 6 }}>
                      {feedbackInmediato.esCorrecta ? "¡Correcto!" : `Incorrecto. La respuesta correcta era la opción: ${feedbackInmediato.correcta}`}
                    </div>
                    <div style={{ fontSize: 14, color: C.white, lineHeight: 1.4 }}>{feedbackInmediato.explicacion}</div>
                  </div>
                )}

                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <button disabled={indiceActual === 0} onClick={() => { setIndiceActual(indiceActual - 1); setFeedbackInmediato(null); }} style={{ padding: "10px 20px", background: C.card, border: `1px solid ${C.border}`, color: C.white, borderRadius: 6, cursor: "pointer" }}>Anterior</button>

                  {!modoConfig.prometric && feedbackInmediato === null ? (
                    <button onClick={() => {
                      const respUsr = respuestasUsuario[indiceActual];
                      if (!respUsr) { alert("Selecciona una alternativa antes de verificar."); return; }
                      const p = preguntasSimulacro[indiceActual];
                      const respCorr = obtenerValorBD(p, ['respuesta_correcta', 'correcta', 'answer', 'respuesta']);
                      const explicacion = obtenerValorBD(p, ['explicacion', 'explanation', 'justificacion']) || "Sin explicación disponible en la BD.";
                      setFeedbackInmediato({ esCorrecta: respUsr === respCorr, correcta: respCorr, explicacion });
                    }} style={{ padding: "10px 24px", background: C.gold, border: "none", color: C.white, fontWeight: "bold", borderRadius: 6, cursor: "pointer" }}>Verificar Respuesta</button>
                  ) : (
                    indiceActual < preguntasSimulacro.length - 1 ? (
                      <button onClick={() => { setIndiceActual(indiceActual + 1); setFeedbackInmediato(null); }} style={{ padding: "10px 24px", background: C.gold, border: "none", color: C.white, fontWeight: "bold", borderRadius: 6, cursor: "pointer" }}>Siguiente</button>
                    ) : (
                      <button onClick={async () => {
                        let correctas = 0;
                        let erroresDetalle = [];
                        let desgloseSubtemas = {};
                        let respuestasDetalle = [];

                        preguntasSimulacro.forEach((p, idx) => {
                          const respUsr = respuestasUsuario[idx];
                          const respCorr = obtenerValorBD(p, ['respuesta_correcta', 'correcta', 'answer', 'respuesta']);
                          const textoPreguntaFinal = getTextoPregunta(p);
                          const expFinal = obtenerValorBD(p, ['explicacion', 'explanation', 'justificacion']) || "Sin explicación.";
                          const subName = obtenerSubtemaDePregunta(p, idx);

                          if (!desgloseSubtemas[subName]) desgloseSubtemas[subName] = { total: 0, correctas: 0 };
                          desgloseSubtemas[subName].total++;

                          const opcionesArray = p.opcionesExtraidas || [];
                          const textoUsr = opcionesArray.find(o => o.key === respUsr)?.texto || "Sin responder";
                          const textoCorr = opcionesArray.find(o => o.key === respCorr)?.texto || "No especificada";
                          const esCorrecta = respUsr === respCorr;

                          if (esCorrecta) {
                            correctas++;
                            desgloseSubtemas[subName].correctas++;
                          } else {
                            erroresDetalle.push({
                              pregunta: textoPreguntaFinal,
                              tu_respuesta: respUsr ? `${respUsr}) ${textoUsr}` : "Sin responder",
                              correcta: respCorr ? `${respCorr}) ${textoCorr}` : "No especificada",
                              explicacion: expFinal
                            });
                          }

                          // Detalle por pregunta para la tabla respuestas_sesion (diagnóstico por dominio).
                          // Solo se incluye cuando hay un pregunta_id UUID real y una opción válida A-D.
                          const preguntaIdBD = obtenerValorBD(p, ['id', 'pregunta_id']);
                          const esUuid = typeof preguntaIdBD === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(preguntaIdBD);
                          if (esUuid && ['A','B','C','D'].includes(respUsr)) {
                            respuestasDetalle.push({
                              pregunta_id: preguntaIdBD,
                              opcion_elegida: respUsr,
                              es_correcta: esCorrecta,
                              orden_en_sesion: idx + 1
                            });
                          }
                        });

                        const pct = Math.round((correctas / preguntasSimulacro.length) * 100);

                        const nuevoIntento = {
                          usuario_id: session.user.id,
                          puntaje_porcentaje: pct,
                          pct_total: pct,
                          correctas: correctas,
                          completada: true,
                          total_preguntas: preguntasSimulacro.length,
                          dominio: modoConfig.dominio || 0,
                          modo: modoConfig.tipo || "general",
                          detalle_errores: erroresDetalle,
                          desglose_subtemas: desgloseSubtemas
                        };

                        const actualizado = [{ ...nuevoIntento, created_at: new Date().toISOString() }, ...historialUsuario];
                        setHistorialUsuario(actualizado);

                        const localKey = `sp_historial_detallado_${session.user.id}`;
                        localStorage.setItem(localKey, JSON.stringify(actualizado));

                        try {
                          const sesionCreada = await dbPost("sesiones_simulacro", nuevoIntento, session.access_token);
                          // Guardar el detalle por pregunta, ligado al id de la sesión recién creada.
                          const sesionId = Array.isArray(sesionCreada) ? sesionCreada[0]?.id : sesionCreada?.id;
                          if (sesionId && respuestasDetalle.length > 0) {
                            try {
                              await dbPost("respuestas_sesion",
                                respuestasDetalle.map(r => ({ ...r, sesion_id: sesionId })),
                                session.access_token);
                            } catch (eDet) { console.error("No se pudo guardar el detalle de respuestas:", eDet); }
                          }
                        } catch (err) {
                          try {
                            await dbPost("sesiones_simulacro", {
                              usuario_id: nuevoIntento.usuario_id,
                              puntaje_porcentaje: nuevoIntento.puntaje_porcentaje,
                              pct_total: nuevoIntento.pct_total,
                              correctas: nuevoIntento.correctas,
                              completada: true,
                              total_preguntas: nuevoIntento.total_preguntas,
                              dominio: nuevoIntento.dominio,
                              modo: modoConfig.tipo || "general"
                            }, session.access_token);
                          } catch (e2) {}
                        }

                        setResultadoFinal({ correctas, total: preguntasSimulacro.length, pct, erroresDetalle });
                      }} style={{ padding: "10px 24px", background: C.green, border: "none", color: C.black, fontWeight: "bold", borderRadius: 6, cursor: "pointer" }}>Finalizar Simulacro</button>
                    )
                  )}
                </div>
              </div>
            )}

            {resultadoFinal && (
              <div style={{ background: C.dark, padding: 30, borderRadius: 12, border: `1px solid ${C.border}`, textAlign: "center" }}>
                <h2 style={{ fontSize: 28, marginBottom: 10 }}>¡Simulacro Completado!</h2>
                <div style={{ fontSize: 48, fontWeight: 800, color: resultadoFinal.pct >= 80 ? C.green : C.gold, margin: "20px 0" }}>{resultadoFinal.pct}%</div>
                <p style={{ color: C.muted, marginBottom: 24 }}>Acertaste {resultadoFinal.correctas} de {resultadoFinal.total} preguntas en un tiempo de {formatearTiempo(segundosTranscurridos)}.</p>
                <button onClick={() => { setResultadoFinal(null); setSimulacroPantalla("inicio"); }} style={{ padding: "12px 24px", background: C.gold, border: "none", color: C.white, fontWeight: "bold", borderRadius: 6, cursor: "pointer" }}>Volver al Menú</button>
              </div>
            )}
          </div>
        )}

        {/* CURSO */}
        {vista === "curso" && (
          <div>
            {subtemaActivo === null ? (
              <div style={{ background: C.dark, padding: 30, borderRadius: 12, border: `1px solid ${C.border}` }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, flexWrap: "wrap", gap: 15 }}>
                  <div>
                    <h2 style={{ fontSize: 26, marginBottom: 6 }}>Curso de preparación</h2>
                    <p style={{ color: C.muted, fontSize: 14 }}>Avanza de forma progresiva: cada subtema desbloquea al siguiente al aprobar su quiz.</p>
                  </div>
                  <div style={{ background: C.black, padding: "12px 20px", borderRadius: 8, border: `1px solid ${C.border}`, textAlign: "right" }}>
                    <div style={{ fontSize: 12, color: C.muted, textTransform: "uppercase", marginBottom: 4 }}>Progreso General del Curso</div>
                    <div style={{ fontSize: 22, fontWeight: 800, color: C.green }}>{porcentajeCurso}% <span style={{ fontSize: 14, color: C.muted, fontWeight: 400 }}>({avanceSubtemas})</span></div>
                  </div>
                </div>

                <div style={{ width: "100%", height: 8, background: C.black, borderRadius: 4, overflow: "hidden", marginBottom: 30, border: `1px solid ${C.border}` }}>
                  <div style={{ width: `${porcentajeCurso}%`, height: "100%", background: C.green, transition: "width 0.4s ease" }}></div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                  {DOMINIOS_CURSO.map((dom) => (
                    <div key={dom.id} style={{ background: C.black, padding: 22, borderRadius: 10, border: `1px solid ${C.border}` }}>
                      <h3 style={{ color: C.gold, fontSize: 17, marginBottom: 16, display: "flex", alignItems: "center", gap: 8 }}>
                        <span>📂</span> {dom.nombre}
                      </h3>
                      {dom.subtemas.every((t) => { const i = SUBTEMAS_LISTA.indexOf(t); return !compsSafe.includes(i) && !(i === 0 || compsSafe.includes(i - 1)); }) ? (
                        <div style={{ color: C.muted, fontSize: 14 }}>🔒 {dom.subtemas.length} temas. Se abre al terminar el dominio anterior.</div>
                      ) : (
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 14 }}>
                        {dom.subtemas.map((subText) => {
                          const idxGlobal = SUBTEMAS_LISTA.findIndex(s => s === subText);
                          const completado = Array.isArray(subtemasCompletados) && subtemasCompletados.includes(idxGlobal);
                          const esAccesible = idxGlobal === 0 || (Array.isArray(subtemasCompletados) && subtemasCompletados.includes(idxGlobal - 1));
                          
                          let estadoTexto = "Bloqueado";
                          let colorEstado = C.muted;
                          let bgCard = C.black;

                          if (completado) {
                            estadoTexto = "Completado";
                            colorEstado = C.green;
                            bgCard = "rgba(61,220,132,0.03)";
                          } else if (esAccesible) {
                            estadoTexto = idxGlobal === idxEnCurso ? "En curso" : "Disponible";
                            colorEstado = C.gold;
                            bgCard = C.card;
                          }
                          
                          return (
                            <div key={idxGlobal} 
                              onClick={() => { 
                                if (!esAccesible) {
                                  alert("Este tema aún está bloqueado. Termina primero el que tienes en curso.");
                                  return;
                                }
                                setSubtemaActivo(idxGlobal); 
                                setPestanaCursoActiva("teoria"); 
                                setIndiceTeoriaPaso(0);
                                setQuizActivoSubtema(null);
                                setResultadoQuizCurso(null);
                              }} 
                              style={{ 
                                background: bgCard, 
                                padding: 16, 
                                borderRadius: 8, 
                                border: `1px solid ${completado ? C.green : (esAccesible ? C.goldB : C.border)}`, 
                                cursor: esAccesible ? "pointer" : "not-allowed",
                                opacity: esAccesible ? 1 : 0.6,
                                transition: "all 0.2s ease",
                                display: "flex",
                                flexDirection: "column",
                                justifyContent: "space-between",
                                gap: 10
                              }}>
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
                                <span style={{ fontWeight: 700, fontSize: 14, color: C.white, lineHeight: 1.4 }}>{subText}</span>
                                <span style={{ fontSize: 11, padding: "3px 8px", background: completado ? C.greenD : (esAccesible ? C.goldD : C.dark), color: colorEstado, borderRadius: 4, fontWeight: "bold", whiteSpace: "nowrap" }}>
                                  {estadoTexto}
                                </span>
                              </div>
                              <div style={{ fontSize: 12, color: esAccesible ? C.blue : C.muted, fontWeight: 600 }}>
                                {esAccesible ? "Estudiar submódulos y quiz →" : "🔒 Bloqueado"}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div style={{ background: C.dark, padding: 30, borderRadius: 12, border: `1px solid ${C.border}` }}>
                <button onClick={() => setSubtemaActivo(null)} style={{ background: "none", border: "none", color: C.blue, cursor: "pointer", marginBottom: 16, fontSize: 14, fontWeight: "bold" }}>← Volver al Índice General</button>
                
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 15, marginBottom: 20 }}>
                  <h2 style={{ fontSize: 22, color: C.gold, margin: 0 }}>{SUBTEMAS_LISTA[subtemaActivo]}</h2>
                  <button onClick={() => {
                    const comps = Array.isArray(subtemasCompletados) ? subtemasCompletados : [];
                    const yaCompletado = comps.includes(subtemaActivo);
                    const nuevo = yaCompletado ? comps.filter(i => i !== subtemaActivo) : [...comps, subtemaActivo];
                    actualizarProgresoCurso(nuevo);
                  }} style={{ padding: "8px 16px", background: subtemasCompletados.includes(subtemaActivo) ? C.greenD : C.card, border: `1px solid ${subtemasCompletados.includes(subtemaActivo) ? C.green : C.border}`, color: subtemasCompletados.includes(subtemaActivo) ? C.green : C.white, borderRadius: 6, cursor: "pointer", fontWeight: "bold" }}>
                    {subtemasCompletados.includes(subtemaActivo) ? "✓ Subtema Completado" : "Marcar como Completado"}
                  </button>
                </div>

                <div style={{ display: "flex", gap: 10, marginBottom: 24, borderBottom: `1px solid ${C.border}`, paddingBottom: 15, flexWrap: "wrap" }}>
                  {[
                    ["teoria", "📖 1. Teoría & Carrusel Conceptual"], 
                    ["video", "🎥 2. Videoclase"],
                    ...(ACTIVIDADES_MAP[subtemaActivo] ? [["actividad", "📋 3. Actividad Práctica"]] : []),
                    ["quiz", ACTIVIDADES_MAP[subtemaActivo] ? "📝 4. Quiz Condicionante" : "📝 3. Quiz Condicionante"]
                  ].map(([key, label]) => (
                    <button key={key} onClick={() => setPestanaCursoActiva(key)} style={{ padding: "10px 18px", background: pestanaCursoActiva === key ? C.goldD : C.card, border: `1px solid ${pestanaCursoActiva === key ? C.goldB : C.border}`, color: pestanaCursoActiva === key ? C.gold : C.white, borderRadius: 6, cursor: "pointer", fontWeight: 600 }}>{label}</button>
                  ))}
                </div>
                
                {/* TEORÍA EN CARRUSEL / PESTAÑAS INTERACTIVAS */}
                {pestanaCursoActiva === "teoria" && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 20, marginBottom: 24 }}>
                    {HANDBOOK_TEORIA[subtemaActivo]?.mapaConceptual && (
                      <div style={{ background: "rgba(95, 184, 224, 0.08)", border: `1px solid rgba(95, 184, 224, 0.3)`, padding: 16, borderRadius: 8 }}>
                        <h4 style={{ color: C.blue, marginBottom: 2, fontSize: 14 }}>🗺️ Ruta de este subtema</h4>
                        <p style={{ color: C.muted, fontSize: 12, lineHeight: 1.4, margin: "0 0 14px" }}>Dónde encaja lo que vas a estudiar y con qué sales al terminar.</p>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
                          {[
                            { n: 1, etiqueta: "Dónde estás", texto: HANDBOOK_TEORIA[subtemaActivo].mapaConceptual.ubicacion },
                            { n: 2, etiqueta: "Qué vas a recorrer", texto: HANDBOOK_TEORIA[subtemaActivo].mapaConceptual.recorrido },
                            { n: 3, etiqueta: "Con qué sales", texto: HANDBOOK_TEORIA[subtemaActivo].mapaConceptual.resultado },
                          ].map((paso) => (
                            <div key={paso.n} style={{ background: "rgba(11, 29, 42, 0.45)", border: `1px solid rgba(95, 184, 224, 0.18)`, borderRadius: 6, padding: "10px 12px" }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 5 }}>
                                <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 18, height: 18, borderRadius: "50%", background: C.blue, color: C.black, fontSize: 11, fontWeight: 700, flexShrink: 0 }}>{paso.n}</span>
                                <span style={{ color: C.blue, fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.4 }}>{paso.etiqueta}</span>
                              </div>
                              <p style={{ color: C.white, fontSize: 13, lineHeight: 1.45, margin: 0 }}>{paso.texto}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {(() => {
                      const modulosTeoria = HANDBOOK_TEORIA[subtemaActivo]?.subsub || [{ titulo: "Conceptos Fundamentales", puntos: ["Revisión general de la guía teórica y normativas aplicables."] }];
                      const maxPaso = modulosTeoria.length - 1;
                      const moduloActual = modulosTeoria[indiceTeoriaPaso] || modulosTeoria[0];
                      const esUltimoBloque = indiceTeoriaPaso === maxPaso;

                      return (
                        <div style={{ background: C.black, padding: 26, borderRadius: 10, border: `1px solid ${C.border}`, display: "flex", flexDirection: "column", gap: 16 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: `1px solid ${C.border}`, paddingBottom: 12 }}>
                            <h4 style={{ color: C.gold, margin: 0, fontSize: 17 }}>{moduloActual.titulo}</h4>
                            <span style={{ fontSize: 13, color: C.muted, background: C.dark, padding: "4px 10px", borderRadius: 4 }}>
                              Módulo {indiceTeoriaPaso + 1} de {modulosTeoria.length}
                            </span>
                          </div>

                          <ul style={{ paddingLeft: 20, margin: 0, display: "flex", flexDirection: "column", gap: 10, minHeight: 140 }}>
                            {moduloActual.puntos.map((punto, pIdx) => (
                              <li key={pIdx} style={{ color: C.white, fontSize: 15, lineHeight: 1.6 }}>{punto}</li>
                            ))}
                          </ul>

                          {/* LLAMADO A LA ACCIÓN EN EL ÚLTIMO BLOQUE */}
                          {esUltimoBloque && (
                            <div style={{ background: C.greenD, border: `1px solid ${C.green}`, padding: 16, borderRadius: 8, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginTop: 8 }}>
                              <div>
                                <div style={{ fontWeight: "bold", color: C.green, fontSize: 14, marginBottom: 2 }}>🎉 ¡Has finalizado la lectura de este subtema!</div>
                                <div style={{ fontSize: 13, color: C.white }}>Continúa con la videoclase o realiza el quiz correspondiente.</div>
                              </div>
                              <button onClick={() => setPestanaCursoActiva("video")} style={{ padding: "10px 20px", background: C.green, color: C.black, border: "none", fontWeight: "bold", borderRadius: 6, cursor: "pointer" }}>
                                Ir a Videoclase 🎥 →
                              </button>
                            </div>
                          )}

                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10, borderTop: `1px solid ${C.border}`, paddingTop: 16 }}>
                            <button 
                              disabled={indiceTeoriaPaso === 0}
                              onClick={() => setIndiceTeoriaPaso(p => Math.max(0, p - 1))}
                              style={{ padding: "8px 18px", background: indiceTeoriaPaso === 0 ? C.dark : C.card, border: `1px solid ${C.border}`, color: indiceTeoriaPaso === 0 ? C.muted : C.white, borderRadius: 6, cursor: indiceTeoriaPaso === 0 ? "not-allowed" : "pointer", fontWeight: "bold" }}>
                              ← Anterior Bloque
                            </button>

                            <div style={{ display: "flex", gap: 6 }}>
                              {modulosTeoria.map((_, dotIdx) => (
                                <span key={dotIdx} onClick={() => setIndiceTeoriaPaso(dotIdx)} style={{ width: 10, height: 10, borderRadius: "50%", background: indiceTeoriaPaso === dotIdx ? C.gold : C.muted, cursor: "pointer", display: "inline-block" }}></span>
                              ))}
                            </div>

                            <button 
                              disabled={indiceTeoriaPaso === maxPaso}
                              onClick={() => setIndiceTeoriaPaso(p => Math.min(maxPaso, p + 1))}
                              style={{ padding: "8px 18px", background: indiceTeoriaPaso === maxPaso ? C.dark : C.gold, border: `1px solid ${C.border}`, color: indiceTeoriaPaso === maxPaso ? C.muted : C.white, borderRadius: 6, cursor: indiceTeoriaPaso === maxPaso ? "not-allowed" : "pointer", fontWeight: "bold" }}>
                              Siguiente Bloque →
                            </button>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}

                {pestanaCursoActiva === "video" && (
                  <div style={{ background: C.black, padding: 30, borderRadius: 8, marginBottom: 24, textAlign: "center", border: `1px solid ${C.border}` }}>
                    <h3 style={{ fontSize: 18, marginBottom: 16, color: C.white }}>Videoclase del Subtema</h3>
                    
                    {VIDEOS_MAP[subtemaActivo] ? (
                      <div style={{ display: "flex", flexDirection: "column", gap: 16, alignItems: "center" }}>
                        <div style={{ position: "relative", width: "100%", paddingBottom: "56.25%", height: 0, borderRadius: 8, overflow: "hidden", border: `1px solid ${C.border}` }}>
                          <iframe 
                            src={VIDEOS_MAP[subtemaActivo]} 
                            title="Videoclase" 
                            style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", border: 0 }}
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                            allowFullScreen
                          />
                        </div>
                        {VIDEOS_VIEW_MAP[subtemaActivo] && (
                          <a href={VIDEOS_VIEW_MAP[subtemaActivo]} target="_blank" rel="noopener noreferrer" style={{ display: "inline-block", padding: "12px 24px", background: C.gold, color: C.white, borderRadius: 6, fontWeight: "bold", textDecoration: "none" }}>
                            🔗 Abrir video directamente ↗
                          </a>
                        )}
                      </div>
                    ) : (
                      <div style={{ padding: 30, background: C.card, borderRadius: 6, color: C.muted, fontSize: 14, border: `1px solid ${C.border}` }}>
                        🎥 Próximamente: El video para este subtema estará disponible muy pronto.
                      </div>
                    )}
                  </div>
                )}

                {pestanaCursoActiva === "actividad" && ACTIVIDADES_MAP[subtemaActivo] && (
                  <div style={{ background: C.black, padding: 30, borderRadius: 8, marginBottom: 24, textAlign: "center", border: `1px solid ${C.border}` }}>
                    <h3 style={{ fontSize: 18, marginBottom: 16, color: C.white }}>Actividad / Material Práctico (PDF / PPT)</h3>
                    <div style={{ display: "flex", flexDirection: "column", gap: 16, alignItems: "center" }}>
                      <div style={{ position: "relative", width: "100%", paddingBottom: "60%", height: 0, borderRadius: 8, overflow: "hidden", border: `1px solid ${C.border}` }}>
                        <iframe 
                          src={ACTIVIDADES_MAP[subtemaActivo]} 
                          title="Actividad Práctica" 
                          style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", border: 0 }}
                          allowFullScreen
                        />
                      </div>
                      {ACTIVIDADES_VIEW_MAP[subtemaActivo] && (
                        <a href={ACTIVIDADES_VIEW_MAP[subtemaActivo]} target="_blank" rel="noopener noreferrer" style={{ display: "inline-block", padding: "12px 24px", background: C.gold, color: C.white, borderRadius: 6, fontWeight: "bold", textDecoration: "none" }}>
                          🔗 Abrir Actividad / Presentación en Google Drive ↗
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {pestanaCursoActiva === "quiz" && (
                  <div style={{ background: C.black, padding: 24, borderRadius: 8, border: `1px solid ${C.border}` }}>
                    <h3 style={{ color: C.blue, marginBottom: 12, fontSize: 18 }}>Quiz Condicionante del Subtema</h3>
                    <p style={{ color: C.muted, marginBottom: 20, fontSize: 14 }}>
                      ⚠️ <em>Nota importante:</em> Este quiz evalúa exclusivamente este subtema, <strong>no afecta tu promedio global de simulacros</strong> y es requisito aprobarlo para completar la subtarea y desbloquear la siguiente.
                    </p>

                    {!quizActivoSubtema ? (
                      preguntasDelSubtema(subtemaActivo).length < 3 ? (
                        <div style={{ background: C.dark, padding: 16, borderRadius: 8, border: `1px solid ${C.border}` }}>
                          <div style={{ fontWeight: 700, marginBottom: 8, fontSize: 15 }}>No se pudieron cargar las preguntas de este subtema</div>
                          <p style={{ color: C.muted, fontSize: 14, marginBottom: 12 }}>
                            El quiz no se muestra porque las preguntas de este subtema no están disponibles en este momento. No te damos preguntas de otro tema para rellenar. Vuelve a entrar en unos minutos; si sigue igual, cierra sesión y vuelve a iniciarla.
                          </p>
                          <button onClick={() => window.location.reload()} style={{ padding: "10px 20px", background: C.dark, border: `1px solid ${C.border}`, color: C.white, borderRadius: 6, cursor: "pointer", fontSize: 14 }}>
                            Reintentar
                          </button>
                        </div>
                      ) : (
                      <button onClick={() => {
                        const seleccion = mezclarConOpciones(preguntasDelSubtema(subtemaActivo)).slice(0, 3);
                        setQuizActivoSubtema(seleccion);
                        setRespuestasQuizCurso({});
                        setResultadoQuizCurso(null);
                      }} style={{ padding: "12px 24px", background: C.gold, border: "none", color: C.white, fontWeight: "bold", borderRadius: 6, cursor: "pointer" }}>
                        Iniciar Quiz del Subtema (3 Preguntas)
                      </button>
                      )
                    ) : (
                      <div>
                        {quizActivoSubtema.map((p, pIdx) => (
                          <div key={pIdx} style={{ background: C.dark, padding: 18, borderRadius: 8, marginBottom: 16, border: `1px solid ${C.border}` }}>
                            <div style={{ fontWeight: 700, marginBottom: 12, fontSize: 15 }}>{pIdx + 1}. {getTextoPregunta(p)}</div>
                            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                              {(p.opcionesExtraidas || []).map((op) => {
                                const sel = respuestasQuizCurso[pIdx] === op.key;
                                return (
                                  <div key={op.key} onClick={() => {
                                    if (resultadoQuizCurso !== null) return;
                                    setRespuestasQuizCurso({ ...respuestasQuizCurso, [pIdx]: op.key });
                                  }} style={{ padding: 10, background: sel ? C.goldD : C.black, border: `1px solid ${sel ? C.goldB : C.border}`, borderRadius: 6, cursor: "pointer", fontSize: 14 }}>
                                    <strong>{op.key})</strong> {op.texto}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ))}

                        {resultadoQuizCurso === null ? (
                          <button onClick={() => {
                            if (Object.keys(respuestasQuizCurso).length < quizActivoSubtema.length) {
                              alert("Responde todas las preguntas antes de enviar.");
                              return;
                            }
                            let correctas = 0;
                            quizActivoSubtema.forEach((p, idx) => {
                              const corr = obtenerValorBD(p, ['respuesta_correcta', 'correcta', 'answer', 'respuesta']);
                              if (respuestasQuizCurso[idx] === corr) correctas++;
                            });
                            const pct = Math.round((correctas / quizActivoSubtema.length) * 100);
                            setResultadoQuizCurso(pct);

                            if (pct >= 60) {
                              const comps = Array.isArray(subtemasCompletados) ? subtemasCompletados : [];
                              if (!comps.includes(subtemaActivo)) {
                                actualizarProgresoCurso([...comps, subtemaActivo]);
                              }
                            }
                          }} style={{ padding: "12px 24px", background: C.green, border: "none", color: C.black, fontWeight: "bold", borderRadius: 6, cursor: "pointer" }}>
                            Calificar Quiz
                          </button>
                        ) : (
                          <div style={{ background: resultadoQuizCurso >= 60 ? C.greenD : C.redD, border: `1px solid ${resultadoQuizCurso >= 60 ? C.green : C.red}`, padding: 20, borderRadius: 8, textAlign: "center" }}>
                            <div style={{ fontSize: 24, fontWeight: 800, color: resultadoQuizCurso >= 60 ? C.green : C.red, marginBottom: 8 }}>
                              {resultadoQuizCurso >= 60 ? `¡Aprobado con ${resultadoQuizCurso}%!` : `Resultado: ${resultadoQuizCurso}% (No aprobado)`}
                            </div>
                            <p style={{ color: C.white, fontSize: 14, marginBottom: 16 }}>
                              {resultadoQuizCurso >= 60 ? "¡Subtema aprobado con éxito y sincronizado en la nube! Ya puedes pasar al siguiente." : "Necesitas al menos 60% para aprobar este subtema."}
                            </p>
                            <button onClick={() => setQuizActivoSubtema(null)} style={{ padding: "10px 20px", background: C.card, border: `1px solid ${C.border}`, color: C.white, fontWeight: "bold", borderRadius: 6, cursor: "pointer" }}>
                              Reintentar / Volver
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* PROGRESO */}
        {vista === "progreso" && (
          <div>
            <div style={{ marginBottom: 18 }}>
              <h2 style={{ fontSize: 26, margin: "0 0 6px" }}>Mi ruta de estudio</h2>
              <p style={{ color: C.muted, fontSize: 15, margin: 0 }}>
                {esNuevo ? "Tu ruta te espera. Empieza por el primer tema y el resto se irá abriendo." : idxEnCurso >= 0 ? "Un tema a la vez. Termina el que está en curso y se abre el siguiente." : "Completaste toda la ruta. Sigue practicando con simulacros."}
              </p>
            </div>

            <div style={{ background: C.dark, border: `1px solid ${C.border}`, borderRadius: 12, padding: "16px 18px", marginBottom: 22, display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
              <div style={{ position: "relative", width: 62, height: 62, flex: "none" }}>
                <svg width="62" height="62" viewBox="0 0 62 62" style={{ transform: "rotate(-90deg)" }}>
                  <circle cx="31" cy="31" r="27" fill="none" stroke={C.black} strokeWidth="7" />
                  <circle cx="31" cy="31" r="27" fill="none" stroke={C.green} strokeWidth="7" strokeLinecap="round" strokeDasharray={2 * Math.PI * 27} strokeDashoffset={2 * Math.PI * 27 * (1 - porcentajeCurso / 100)} />
                </svg>
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 15 }}>{porcentajeCurso}%</div>
              </div>
              <div style={{ flex: "1 1 160px", minWidth: 0 }}>
                <div style={{ fontWeight: 800, fontSize: 17 }}>{esNuevo ? "Todo listo para empezar" : `${compsCount} de ${SUBTEMAS_LISTA.length} temas`}</div>
                <div style={{ color: C.muted, fontSize: 13 }}>{esNuevo ? "Tu primer tema toma pocos minutos." : "Tu avance se guarda automáticamente."}</div>
              </div>
              {temaEnCurso && (
                <button onClick={() => abrirTema(idxEnCurso)} style={{ padding: "11px 18px", background: C.gold, border: "none", color: "#fff", fontWeight: 700, fontSize: 14, borderRadius: 10, cursor: "pointer" }}>
                  {esNuevo ? "Empezar →" : "Continuar →"}
                </button>
              )}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 14, marginBottom: 34 }}>
              {DOMINIOS_CURSO.map((dom) => {
                const idxs = dom.subtemas.map((t) => SUBTEMAS_LISTA.indexOf(t));
                const hechos = idxs.filter((i) => compsSafe.includes(i)).length;
                const contieneEnCurso = idxs.includes(idxEnCurso);
                const domBloqueado = hechos === 0 && !contieneEnCurso;
                const abierto = !domBloqueado && (dominioRutaAbierto === null ? contieneEnCurso : dominioRutaAbierto === dom.id);
                const pctDom = Math.round((hechos / idxs.length) * 100);
                return (
                  <div key={dom.id} style={{ background: C.dark, border: `1px solid ${contieneEnCurso ? C.goldB : C.border}`, borderRadius: 12, opacity: domBloqueado ? 0.7 : 1 }}>
                    <button onClick={() => { if (!domBloqueado) setDominioRutaAbierto(abierto ? 0 : dom.id); }} aria-expanded={abierto}
                      style={{ width: "100%", background: "none", border: "none", color: C.white, textAlign: "left", padding: "16px 18px", cursor: domBloqueado ? "default" : "pointer", display: "flex", alignItems: "center", gap: 14 }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
                          <span style={{ color: C.gold, fontWeight: 800, fontSize: 13 }}>DOMINIO {dom.id}</span>
                          <span style={{ fontWeight: 700, fontSize: 17 }}>{NOMBRES_DOMINIO[dom.id]}</span>
                        </div>
                        {domBloqueado ? (
                          <div style={{ color: C.muted, fontSize: 13, marginTop: 4 }}>🔒 {idxs.length} temas. Se abre al terminar el Dominio {dom.id - 1}.</div>
                        ) : (
                          <>
                            <div style={{ height: 6, background: C.black, borderRadius: 6, overflow: "hidden", margin: "9px 0 5px" }}>
                              <div style={{ width: `${pctDom}%`, height: "100%", background: C.green, transition: "width .4s ease" }} />
                            </div>
                            <div style={{ color: C.muted, fontSize: 12 }}>{hechos} de {idxs.length} temas{hechos === idxs.length ? " · completado" : ""}</div>
                          </>
                        )}
                      </div>
                      {!domBloqueado && <span style={{ color: C.muted, fontSize: 18, transform: abierto ? "rotate(90deg)" : "none", transition: "transform .2s" }}>›</span>}
                    </button>

                    {abierto && (
                      <ol style={{ listStyle: "none", margin: 0, padding: "0 18px 14px" }}>
                        {idxs.map((idx, pos) => {
                          const t = partirTema(SUBTEMAS_LISTA[idx]);
                          const hecho = compsSafe.includes(idx);
                          const enCurso = idx === idxEnCurso;
                          const accesible = hecho || enCurso || idx === 0 || compsSafe.includes(idx - 1);
                          const detalleAbierto = temaRutaAbierto === null ? enCurso : temaRutaAbierto === idx;
                          const stats = hecho ? getPromedioPorSubtema(SUBTEMAS_LISTA[idx]) : null;
                          const colorNodo = hecho ? C.green : enCurso ? C.gold : C.muted;
                          return (
                            <li key={idx} style={{ position: "relative", paddingLeft: 40, paddingBottom: pos === idxs.length - 1 ? 0 : 10 }}>
                              {pos < idxs.length - 1 && <span style={{ position: "absolute", left: 11, top: 26, bottom: -14, width: 2, background: hecho ? C.green : C.border }} />}
                              <span style={{ position: "absolute", left: 0, top: 12, width: 24, height: 24, borderRadius: "50%", boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800, background: hecho ? C.green : C.dark, border: `2px solid ${accesible ? colorNodo : C.border}`, color: hecho ? C.black : colorNodo, boxShadow: enCurso ? `0 0 0 5px ${C.goldD}` : "none", zIndex: 1 }}>
                                {hecho ? "✓" : enCurso ? <span style={{ width: 8, height: 8, borderRadius: "50%", background: C.gold }} /> : accesible ? "" : "🔒"}
                              </span>
                              <button onClick={() => setTemaRutaAbierto(detalleAbierto ? -1 : idx)} aria-expanded={detalleAbierto}
                                style={{ width: "100%", textAlign: "left", background: enCurso ? C.card : C.black, border: `1px solid ${enCurso ? C.goldB : C.border}`, borderRadius: 10, padding: "11px 14px", color: C.white, cursor: "pointer", display: "flex", alignItems: "center", gap: 10, opacity: accesible ? 1 : 0.65 }}>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <div style={{ fontSize: 11, color: C.muted, fontWeight: 700, letterSpacing: ".04em" }}>{t.codigo}</div>
                                  <div style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.3 }}>{t.nombre}</div>
                                </div>
                                <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: ".06em", textTransform: "uppercase", padding: "3px 8px", borderRadius: 20, whiteSpace: "nowrap", background: hecho ? C.greenD : enCurso ? C.goldD : "transparent", color: colorNodo, border: hecho || enCurso ? "none" : `1px solid ${C.border}` }}>
                                  {hecho ? "Completado" : enCurso ? "En curso" : accesible ? "Disponible" : "Bloqueado"}
                                </span>
                              </button>
                              {detalleAbierto && (
                                <div style={{ padding: "10px 4px 4px", fontSize: 14, color: C.muted, lineHeight: 1.55 }}>
                                  {hecho ? (
                                    <>
                                      <div style={{ marginBottom: 8 }}>{stats && stats.cant > 0 ? <>Tu acierto en simulacros: <strong style={{ color: C.white }}>{stats.prom}%</strong> ({stats.cant} preguntas).</> : "Tema completado. Puedes repasarlo cuando quieras."}</div>
                                      <button onClick={() => abrirTema(idx)} style={{ padding: "8px 14px", background: "transparent", border: `1px solid ${C.goldB}`, color: C.gold, fontWeight: 700, fontSize: 13, borderRadius: 8, cursor: "pointer" }}>Repasar</button>
                                    </>
                                  ) : accesible ? (
                                    <>
                                      <div style={{ marginBottom: 8 }}>Lee la teoría y aprueba el quiz. Al terminar se abre el siguiente tema.</div>
                                      <button onClick={() => abrirTema(idx)} style={{ padding: "9px 16px", background: C.gold, border: "none", color: "#fff", fontWeight: 700, fontSize: 13, borderRadius: 8, cursor: "pointer" }}>{compsCount === 0 && idx === 0 ? "Empezar tema →" : "Continuar tema →"}</button>
                                    </>
                                  ) : (
                                    <em>Se abre al terminar el tema anterior.</em>
                                  )}
                                </div>
                              )}
                            </li>
                          );
                        })}
                      </ol>
                    )}
                  </div>
                );
              })}
            </div>

            {esNuevo ? null : (<>
            <h2 style={{ fontSize: 22, marginBottom: 14 }}>Rendimiento en simulacros</h2>
            
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 20, marginBottom: 20 }}>
              <div style={{ background: C.dark, padding: 24, borderRadius: 12, border: `1px solid ${C.border}` }}>
                <div style={{ color: C.muted, fontSize: 14, marginBottom: 8, textTransform: "uppercase" }}>Promedio General</div>
                <div style={{ fontSize: 36, fontWeight: 800, color: colorPromedio }}>{promedioGral}%</div>
              </div>
              <div style={{ background: C.dark, padding: 24, borderRadius: 12, border: `1px solid ${C.border}` }}>
                <div style={{ color: C.muted, fontSize: 14, marginBottom: 8, textTransform: "uppercase" }}>Avance Teórico (Curso)</div>
                <div style={{ fontSize: 36, fontWeight: 800, color: C.green }}>{avanceSubtemas}</div>
              </div>
              <div style={{ background: C.dark, padding: 24, borderRadius: 12, border: `1px solid ${C.border}` }}>
                <div style={{ color: C.muted, fontSize: 14, marginBottom: 8, textTransform: "uppercase" }}>Simulacros Totales</div>
                <div style={{ fontSize: 36, fontWeight: 800, color: C.white }}>{totalSims}</div>
              </div>
            </div>

            <div style={{ background: C.black, padding: 20, borderRadius: 12, border: `1px solid ${C.border}`, marginBottom: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }} onClick={() => setDesplegadoPromedios(!desplegadoPromedios)}>
                <h3 style={{ fontSize: 18, color: C.gold, margin: 0 }}>Ver promedios por Dominio</h3>
                <span style={{ color: C.white, fontWeight: "bold" }}>{desplegadoPromedios ? "▲" : "▼"}</span>
              </div>
              
              {desplegadoPromedios && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16, marginTop: 20 }}>
                  {[1, 2, 3].map(d => {
                    const stats = getPromedioPorDominio(d);
                    return (
                      <div key={d} style={{ background: C.card, padding: 16, borderRadius: 8, border: `1px solid ${C.border}` }}>
                        <div style={{ color: C.muted, fontSize: 13, marginBottom: 6 }}>Dominio {d}</div>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
                          <span style={{ fontSize: 24, fontWeight: "bold", color: stats.prom >= 80 ? C.green : (stats.prom >= 60 ? C.gold : C.red) }}>{stats.cant > 0 ? `${stats.prom}%` : "0%"}</span>
                          <span style={{ fontSize: 12, color: C.white }}>{stats.cant} preg. testeadas</span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            <div style={{ background: C.black, padding: 20, borderRadius: 12, border: `1px solid ${C.border}`, marginBottom: 30 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }} onClick={() => setDesplegadoSubtemasProgreso(!desplegadoSubtemasProgreso)}>
                <h3 style={{ fontSize: 18, color: C.blue, margin: 0 }}>Desglose de Rendimiento por Subtarea (20 Subtemas)</h3>
                <span style={{ color: C.white, fontWeight: "bold" }}>{desplegadoSubtemasProgreso ? "▲" : "▼"}</span>
              </div>
              
              {desplegadoSubtemasProgreso && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 12, marginTop: 20 }}>
                  {SUBTEMAS_LISTA.map((sub, idx) => {
                    const stats = getPromedioPorSubtema(sub);
                    return (
                      <div key={idx} style={{ background: C.card, padding: 14, borderRadius: 8, border: `1px solid ${C.border}` }}>
                        <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 6 }}>{sub}</div>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: C.muted }}>
                          <span>Acierto: <strong style={{ color: stats.cant > 0 ? C.green : C.white }}>{stats.cant > 0 ? `${stats.prom}%` : "Sin evaluar"}</strong></span>
                          <span>Preguntas testeadas: {stats.cant}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <h3 style={{ fontSize: 20, marginBottom: 16 }}>Historial Detallado de Simulacros</h3>
            {safeHistorial.length === 0 ? (
              <p style={{ color: C.muted }}>Aún no tienes simulacros registrados.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {safeHistorial.map((sim, index) => {
                  const notaSim = Number(sim.puntaje_porcentaje || sim.porcentaje || sim.puntaje || 0);
                  const isEspecial = sim.dominio && sim.dominio !== 0 && sim.dominio !== "0";
                  return (
                    <div key={sim.id || index} style={{ background: C.dark, padding: 20, borderRadius: 10, border: `1px solid ${C.border}` }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                        <div>
                          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Simulacro #{safeHistorial.length - index} · Dominio: {isEspecial ? sim.dominio : "General"}</div>
                          <div style={{ fontSize: 13, color: C.muted }}>Fecha: {sim.created_at ? new Date(sim.created_at).toLocaleDateString() : "Reciente"} | Preguntas: {sim.total_preguntas || 10}</div>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                          <span style={{ fontSize: 22, fontWeight: 800, color: notaSim >= 80 ? C.green : (notaSim >= 60 ? C.gold : C.red) }}>{notaSim}%</span>
                          <button onClick={() => setDesplegadoSim(desplegadoSim === index ? null : index)} style={{ padding: "6px 12px", background: C.card, border: `1px solid ${C.border}`, color: C.white, borderRadius: 6, cursor: "pointer" }}>{desplegadoSim === index ? "Ocultar errores" : "Ver errores"}</button>
                        </div>
                      </div>
                      
                      {desplegadoSim === index && (
                        <div style={{ marginTop: 16, paddingTop: 16, borderTop: `1px solid ${C.border}` }}>
                          {sim.detalle_errores && sim.detalle_errores.length > 0 ? (
                            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                              {sim.detalle_errores.map((err, errIdx) => (
                                <div key={errIdx} style={{ background: C.black, padding: 12, borderRadius: 6, fontSize: 13, borderLeft: `3px solid ${C.red}` }}>
                                  <div style={{ fontWeight: "bold", marginBottom: 8, color: C.white }}>{err.pregunta}</div>
                                  <div style={{ color: C.red, marginBottom: 4 }}><strong>Tu respuesta:</strong> {err.tu_respuesta}</div>
                                  <div style={{ color: C.green, marginBottom: 8 }}><strong>Correcta:</strong> {err.correcta}</div>
                                  <div style={{ color: C.muted, fontStyle: "italic" }}>{err.explicacion}</div>
                                </div>
                              ))}
                            </div>
                          ) : <p style={{ fontSize: 13, color: C.green }}>¡Perfecto! No tuviste errores en este simulacro.</p>}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            </>)}
          </div>
        )}

        {/* TUTOR IA */}
        {vista === "tutor" && (
          <div style={{ background: `linear-gradient(180deg, ${C.dark}, ${C.black})`, padding: 24, borderRadius: 14, border: `1px solid ${C.border}`, position: "relative", overflow: "hidden" }}>
            <style>{`
              @keyframes spPulse { 0%,100% { transform: scale(1); opacity: .6 } 50% { transform: scale(1.25); opacity: 1 } }
              @keyframes spGlow { 0%,100% { opacity: .25 } 50% { opacity: .5 } }
              @keyframes spBlink { 0%,100% { opacity: 1 } 50% { opacity: .3 } }
            `}</style>
            {/* Resplandor de fondo */}
            <div style={{ position: "absolute", top: -80, right: -60, width: 280, height: 280, borderRadius: "50%", background: `radial-gradient(circle, ${C.purple}, transparent 70%)`, filter: "blur(60px)", opacity: 0.3, animation: "spGlow 4s ease-in-out infinite", pointerEvents: "none" }} />

            {/* Cabecera con androide */}
            <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 6, position: "relative" }}>
              <AndroideAvatar size={52} pensando={loadingTutor} />
              <div>
                <h2 style={{ fontSize: 22, margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
                  Tutor IA
                  <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: ".08em", textTransform: "uppercase", color: C.green, border: `1px solid ${C.green}`, borderRadius: 20, padding: "2px 8px" }}>En línea</span>
                </h2>
                <p style={{ color: C.muted, margin: "2px 0 0", fontSize: 13 }}>
                  {loadingTutor ? "Analizando y preparando tu respuesta…" : "Tu asistente experto en preparación para tu certificación, disponible 24/7"}
                </p>
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, margin: "16px 0", flexWrap: "wrap", position: "relative" }}>
              {temaEnCurso && (
                <button onClick={() => enviarTutorConPrompt(`Explícame de forma sencilla y breve el tema "${temaEnCurso.nombre}" y luego hazme una pregunta para comprobar que lo entendí.`)} disabled={loadingTutor} style={{ padding: "8px 14px", background: C.greenD, border: `1px solid ${C.green}66`, color: C.green, borderRadius: 20, cursor: "pointer", fontWeight: 600, fontSize: 13 }}>
                  📘 Explícame mi tema en curso
                </button>
              )}
              <button onClick={() => enviarTutorConPrompt("Genérame una pregunta de opción múltiple del Dominio 1 (Evaluación) estilo examen.")} style={{ padding: "8px 14px", background: C.goldD, border: `1px solid ${C.goldB}`, color: C.gold, borderRadius: 8, cursor: "pointer", fontSize: 13, fontWeight: 600 }}>
                ⚡ Pregunta D1
              </button>
              <button onClick={() => enviarTutorConPrompt("Genérame una pregunta de opción múltiple del Dominio 2 (Diseño) estilo examen.")} style={{ padding: "8px 14px", background: "rgba(95,184,224,0.12)", border: `1px solid ${C.blue}66`, color: C.blue, borderRadius: 8, cursor: "pointer", fontSize: 13, fontWeight: 600 }}>
                ⚡ Pregunta D2
              </button>
              <button onClick={() => enviarTutorConPrompt("Genérame una pregunta de opción múltiple del Dominio 3 (Implementación) estilo examen.")} style={{ padding: "8px 14px", background: "rgba(157,122,255,0.12)", border: `1px solid ${C.purple}66`, color: C.purple, borderRadius: 8, cursor: "pointer", fontSize: 13, fontWeight: 600 }}>
                ⚡ Pregunta D3
              </button>
            </div>

            <div style={{ height: 400, overflowY: "auto", marginBottom: 16, padding: 16, background: C.black, borderRadius: 10, border: `1px solid ${C.border}`, display: "flex", flexDirection: "column", gap: 14, position: "relative" }}>
              {(Array.isArray(mensajesTutor) ? mensajesTutor : []).map((m, i) => (
                <div key={i} style={{ display: "flex", gap: 10, alignSelf: m.role === "user" ? "flex-end" : "flex-start", maxWidth: "92%", flexDirection: m.role === "user" ? "row-reverse" : "row" }}>
                  {m.role !== "user" && <AndroideAvatar size={34} />}
                  <div style={{ padding: "12px 15px", borderRadius: 12, background: m.role === "user" ? C.goldD : C.dark, border: `1px solid ${m.role === "user" ? C.goldB : C.border}`, fontSize: 15, lineHeight: 1.6 }}>
                    <div style={{ fontSize: 11, color: m.role === "user" ? C.gold : C.blue, marginBottom: 4, fontWeight: 700, letterSpacing: ".03em" }}>
                      {m.role === "user" ? "Tú" : "Tutor IA"}
                    </div>
                    <div>{m.role === "user" ? <span style={{ whiteSpace: "pre-wrap" }}>{m.content}</span> : renderMarkdown(i === 0 && primerNombre && String(m.content).startsWith("Hola 👋") ? String(m.content).replace("Hola 👋", `Hola ${primerNombre} 👋`) : m.content)}</div>
                  </div>
                </div>
              ))}
              {loadingTutor && (
                <div style={{ display: "flex", gap: 10, alignSelf: "flex-start", alignItems: "center" }}>
                  <AndroideAvatar size={34} pensando={true} />
                  <div style={{ padding: "12px 16px", borderRadius: 12, background: C.dark, border: `1px solid ${C.border}`, display: "flex", gap: 5 }}>
                    {[0, 1, 2].map(d => <span key={d} style={{ width: 7, height: 7, borderRadius: "50%", background: C.blue, animation: "spBlink 1s ease-in-out infinite", animationDelay: `${d * 0.2}s` }} />)}
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: "flex", gap: 10, position: "relative" }}>
              <input
                value={inputTutor || ""}
                onChange={(e) => setInputTutor(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && inputTutor.trim()) { enviarTutorConPrompt(inputTutor); setInputTutor(""); } }}
                placeholder="Escribe tu consulta o pide un caso práctico…"
                style={{ flex: 1, padding: 13, background: C.black, color: C.white, border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 15 }}
              />
              <button
                onClick={() => { if (inputTutor.trim()) { enviarTutorConPrompt(inputTutor); setInputTutor(""); } }}
                disabled={loadingTutor}
                style={{ padding: "0 26px", background: `linear-gradient(135deg, ${C.gold}, #d64a1e)`, border: "none", color: C.white, fontWeight: 700, borderRadius: 8, cursor: loadingTutor ? "default" : "pointer", opacity: loadingTutor ? 0.6 : 1 }}
              >
                {loadingTutor ? "Pensando…" : "Enviar →"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}