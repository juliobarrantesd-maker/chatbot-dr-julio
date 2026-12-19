import type {
  ChatMessage,
  DoctorAssistantConfig,
  QuickActionId,
} from '../types/clinic';

/** Normalize Spanish text: lowercase, strip diacritics, collapse punctuation/spaces */
function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[¿?¡!.,;:()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function formatCurrentTime(): string {
  return new Intl.DateTimeFormat('es-NI', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date());
}

function createId(): string {
  return `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function matchesAnyPhrase(normalized: string, phrases: string[]): boolean {
  return phrases.some((phrase) => normalized.includes(phrase));
}

function matchesAnyWord(normalized: string, words: string[]): boolean {
  const padded = ` ${normalized} `;
  return words.some((word) => padded.includes(` ${word} `));
}

function buildWhatsAppUrl(rawNumber: string, text: string): string {
  const cleanNumber = rawNumber.replace(/\D/g, '');
  return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(text)}`;
}

/** Priority 1: Severe / red-flag medical emergency symptoms */
const EMERGENCY_PHRASES = [
  'dolor de pecho',
  'dolor en el pecho',
  'me duele el pecho',
  'le duele el pecho',
  'opresion en el pecho',
  'presion en el pecho',
  'pecho apretado',
  'punzada en el pecho',
  'dolor toracico',
  'infarto',
  'ataque al corazon',
  'ataque cardiaco',
  'dificultad para respirar',
  'problemas para respirar',
  'cuesta respirar',
  'no puedo respirar',
  'no puede respirar',
  'falta de aire',
  'falta el aire',
  'sin aire',
  'me ahogo',
  'se ahoga',
  'asfixia',
  'sangrado',
  'sangrando',
  'hemorragia',
  'vomitando sangre',
  'vomita sangre',
  'tosiendo sangre',
  'mucha sangre',
  'no deja de sangrar',
  'perdida de conciencia',
  'perdio la conciencia',
  'perdio el conocimiento',
  'desmayo',
  'desmayado',
  'desmayada',
  'se desmayo',
  'inconsciente',
  'no responde',
  'no despierta',
  'convulsion',
  'convulsiones',
  'derrame cerebral',
  'paralisis',
  'boca torcida',
  'no puede hablar',
  'emergencia medica',
];

const EMERGENCY_SINGLE_WORDS = [
  'emergencia',
  'emergencias',
  'urgencia',
  'urgencias',
  'desmayo',
  'hemorragia',
  'infarto',
  'asfixia',
];

const EMERGENCY_PATTERNS: RegExp[] = [
  /(dolor|duele|opresion|presion|aprieta|punzada|ardor).{0,25}\bpecho\b/,
  /\bpecho\b.{0,20}(duel|dolor|apret|oprim|ard)/,
  /(dificultad|cuesta|problema|no\s+pued\w*|sin).{0,20}\b(respirar|aire)\b/,
  /(falt\w+|qued\w*\s+sin).{0,15}\baire\b/,
  /(perdi\w*|sin).{0,15}\b(conciencia|conocimiento)\b/,
  /\bsangr(ado|ando|a\s+mucho|e\s+abundante)\b/,
];

/** Priority 2: Medical questions, values, symptom descriptions, diagnosis or medication requests */
const MEDICATION_PHRASES = [
  'que puedo tomar',
  'que debo tomar',
  'que tomo',
  'que le doy',
  'que pastilla',
  'que medicamento',
  'que medicina',
  'recomienda una medicina',
  'recomienda algun medicamento',
  'recomendar medicamento',
  'puede recetar',
  'me receta',
  'receta medica',
  'dosis de',
  'cuanto tomar',
  'cada cuantas horas',
  'automedicar',
  'tratamiento para',
  'remedio para',
  'curar con',
  'subir la dosis',
  'bajar la dosis',
  'cambiar la pastilla',
  'suspender la medicina',
];

const MEDICATION_WORDS = [
  'causa',
  'causas',
  'sintoma',
  'sintomas',
  'hipoglucemia',
  'hiperglucemia',
  'hipoglicemia',
  'hiperglicemia',
  'enfermedad',
  'enfermedades',
  'complicaciones',
  'neuropatia',
  'retinopatia',
  'metformina',
  'sitagliptina',
  'empagliflozina',
  'dapagliflozina',
  'gliclazida',
  'enalapril',
  'atorvastatina',
  'insulina',
  'tomar',
  'tomo',
  'medicamento',
  'medicamentos',
  'medicina',
  'medicinas',
  'pastilla',
  'pastillas',
  'tableta',
  'tabletas',
  'jarabe',
  'antibiotico',
  'antibioticos',
  'analgesico',
  'ibuprofeno',
  'acetaminofen',
  'paracetamol',
  'aspirina',
  'losartan',
  'metformina',
  'insulina',
  'glibenclamida',
  'omeprazol',
  'amoxicilina',
  'recetar',
  'dosis',
  'farmaco',
];

const HEALTH_PROBLEM_PHRASES = [
  'que tengo',
  'que puede ser',
  'que sera',
  'sera diabetes',
  'es diabetes',
  'no es diabetes',
  'tengo diabetes',
  'tiene diabetes',
  'soy diabetico',
  'soy diabetica',
  'pre diabetes',
  'prediabetes',
  'sera dengue',
  'sera covid',
  'sera gripe',
  'sera infeccion',
  'me puede diagnosticar',
  'diagnostico',
  'diagnosticar',
  'que enfermedad',
  'por que me duele',
  'a que se debe',
  'es grave tener',
  'es normal tener',
  'es alto',
  'es normal',
  'tengo fiebre',
  'tiene fiebre',
  'tengo tos',
  'tiene tos',
  'tengo mareo',
  'tengo mareos',
  'tiene mareos',
  'tengo nauseas',
  'tengo diarrea',
  'tengo dolor',
  'tiene dolor',
  'me duele',
  'le duele',
  'me siento mal',
  'se siente mal',
  'presion alta',
  'presion baja',
  'azucar alta',
  'azucar baja',
  'azucar en',
  'glucosa alta',
  'glucosa baja',
  'glucosa en',
  'glicemia en',
  'hemoglobina glicosilada',
  'me subio el azucar',
  'me bajo el azucar',
  'me subio la presion',
  'tengo el azucar',
  'tiene el azucar',
  'tengo una herida',
  'herida en el pie',
  'pies dormidos',
  'hormigueo',
  'vision borrosa',
  'mucha sed',
  'orino mucho',
  'orinar mucho',
  'tengo infeccion',
  'tengo alergia',
  'sarpullido',
  'hinchazon',
  'pies hinchados',
  'ardor al orinar',
  'problemas de salud',
  'problema de salud',
  'problema medico',
  'mis sintomas',
  'tengo sintomas',
  'me salio alto',
  'me salio en',
  'me salio',
  'resultado de examen',
  'resultados de examen',
  'me hice unos examenes',
  'me hice un examen',
  'interpretar examen',
  'ando con',
  'estoy enfermo',
  'estoy enferma',
  'me diagnosticaron',
  'duda medica',
  'consejo medico',
  'que puedo comer',
  'puedo comer',
  'me arde',
  'me pica',
  'tengo calambres',
  'me mareo',
  'se me duermen',
  'tengo cansancio',
  'mucha fatiga',
  'cual es la causa',
  'cuales son las causas',
  'cual es el motivo',
  'por que se baja',
  'por que se sube',
  'por que baja',
  'por que sube',
  'baja el azucar',
  'sube el azucar',
  'se me baja',
  'se me sube',
  'puedo tomar',
  'debo tomar',
  'puedo usar',
  'es malo tomar',
  'es bueno tomar',
  'es peligroso',
  'que hago si',
  'que hacer si',
  'que hago con',
  'como bajar',
  'como subir',
  'como controlar',
  'como curar',
  'se cura',
  'tiene cura',
  'efectos secundarios',
  'interaccion',
  'embarazo y diabetes',
];

const MEDICAL_VALUE_PATTERNS: RegExp[] = [
  /\b(azucar|glucosa|glicemia|hemoglobina|a1c|presion)\b.{0,22}\b\d{2,3}\b/,
  /\b\d{2,3}\s*(mg|mg\/dl|de azucar|de glucosa|en ayunas)\b/,
  /\b(tengo|salio|sali|marca|marco|amaneci|amanecio)\b.{0,18}\b\d{2,3}\b/,
];

function detectEmergency(normalized: string): boolean {
  return (
    matchesAnyPhrase(normalized, EMERGENCY_PHRASES) ||
    matchesAnyWord(normalized, EMERGENCY_SINGLE_WORDS) ||
    EMERGENCY_PATTERNS.some((pattern) => pattern.test(normalized))
  );
}

function detectServicesQuestion(normalized: string): boolean {
  return (
    matchesAnyPhrase(normalized, [
      'que consulta es',
      'que servicios ofrece',
      'que servicios tiene',
      'que servicios dan',
      'que servicios hay',
      'de que trata la consulta',
      'de que se trata la consulta',
      'que incluye la consulta',
      'que hace en la consulta',
      'que revisa',
      'que atiende',
      'que ve el doctor',
      'que especialidad es',
      'consulta de diabetes',
    ]) || matchesAnyWord(normalized, ['servicio', 'servicios'])
  );
}

function detectHealthProblemOrAdvice(normalized: string): boolean {
  if (
    detectServicesQuestion(normalized) &&
    !matchesAnyPhrase(normalized, MEDICATION_PHRASES) &&
    !MEDICAL_VALUE_PATTERNS.some((pattern) => pattern.test(normalized))
  ) {
    return false;
  }

  return (
    matchesAnyPhrase(normalized, MEDICATION_PHRASES) ||
    matchesAnyWord(normalized, MEDICATION_WORDS) ||
    matchesAnyPhrase(normalized, HEALTH_PROBLEM_PHRASES) ||
    MEDICAL_VALUE_PATTERNS.some((pattern) => pattern.test(normalized))
  );
}

function detectRemoteModalityInquiry(
  normalized: string
): 'domicilio' | 'en_linea' | null {
  const asksDomicilio =
    matchesAnyPhrase(normalized, [
      'a domicilio',
      'en casa',
      'en mi casa',
      'visita domiciliar',
    ]) || matchesAnyWord(normalized, ['domicilio']);
  const asksEnLinea =
    matchesAnyPhrase(normalized, ['en linea', 'videollamada', 'consulta virtual']) ||
    matchesAnyWord(normalized, ['online', 'virtual', 'telemedicina']);

  const asksToBook =
    matchesAnyPhrase(normalized, [
      'agendar',
      'sacar cita',
      'apartar cita',
      'quiero una cita',
      'reservar',
    ]) || matchesAnyWord(normalized, ['agendar', 'cita', 'reservar']);

  if (asksToBook) return null;

  if (asksDomicilio) return 'domicilio';
  if (asksEnLinea) return 'en_linea';
  return null;
}

function detectExplicitFaqIntent(
  normalized: string
): QuickActionId | 'contacto' | 'domicilio_info' | 'en_linea_info' | null {
  if (
    matchesAnyPhrase(normalized, [
      'agendar',
      'sacar cita',
      'apartar cita',
      'reservar cita',
      'quiero una cita',
      'quiero agendar',
      'necesito una cita',
      'pedir cita',
      'como agendar',
      'programar cita',
      'quiero cita',
    ]) ||
    matchesAnyWord(normalized, ['cita', 'citas', 'agendar', 'reservar', 'turno'])
  ) {
    return 'agendar';
  }

  if (detectServicesQuestion(normalized)) {
    return 'servicios';
  }

  const remoteInquiry = detectRemoteModalityInquiry(normalized);
  if (remoteInquiry === 'domicilio') return 'domicilio_info';
  if (remoteInquiry === 'en_linea') return 'en_linea_info';

  if (
    matchesAnyPhrase(normalized, [
      'cuanto cuesta',
      'cuanto vale',
      'precio de',
      'valor de la consulta',
      'cuanto cobra',
    ]) ||
    matchesAnyWord(normalized, [
      'precio',
      'precios',
      'costo',
      'costos',
      'tarifa',
      'tarifas',
      'cobran',
      'cobra',
      'pago',
      'cordobas',
      'dolares',
    ])
  ) {
    return 'precio';
  }

  if (
    matchesAnyPhrase(normalized, [
      'a que hora',
      'que dias atiende',
      'que dia atiende',
      'horario de atencion',
      'cuando atiende',
    ]) ||
    matchesAnyWord(normalized, [
      'horario',
      'horarios',
      'hora',
      'horas',
      'atiende',
      'sabado',
      'sabados',
      'domingo',
      'lunes',
      'martes',
      'miercoles',
      'jueves',
      'viernes',
      'dias',
    ])
  ) {
    return 'horario';
  }

  if (
    matchesAnyPhrase(normalized, [
      'donde queda',
      'donde esta',
      'donde atiende',
      'como llegar',
      'cual es la direccion',
      'tica bus',
    ]) ||
    matchesAnyWord(normalized, ['ubicacion', 'direccion', 'donde', 'mapa', 'managua', 'clinica'])
  ) {
    return 'ubicacion';
  }

  if (
    matchesAnyPhrase(normalized, [
      'modalidades de consulta',
      'tipos de consulta',
      'como son las consultas',
      'que consultas',
    ]) ||
    matchesAnyWord(normalized, ['modalidad', 'modalidades'])
  ) {
    return 'modalidades';
  }

  if (
    matchesAnyWord(normalized, [
      'telefono',
      'numero',
      'numeros',
      'llamar',
      'whatsapp',
      'contacto',
      'celular',
    ])
  ) {
    return 'contacto';
  }

  return null;
}

function buildEmergencyMessage(config: DoctorAssistantConfig): ChatMessage {
  return {
    id: createId(),
    sender: 'assistant',
    variant: 'emergency',
    title: 'Acuda de inmediato a emergencias',
    text: 'Si usted o alguien cerca presenta dolor de pecho, dificultad para respirar, sangrado abundante o pérdida de conciencia, por favor acuda de inmediato al área de emergencias del hospital más cercano o llame a los números de emergencia.',
    listRows: config.emergencyContacts.map((item) => ({
      label: item.label,
      value: item.number,
    })),
    footnote:
      'Este chat es solo informativo y no atiende emergencias médicas.',
    timestamp: formatCurrentTime(),
  };
}

export const BOOKING_SLOTS = [
  '8:30 a.m.',
  '9:00 a.m.',
  '9:30 a.m.',
  '10:00 a.m.',
  '10:30 a.m.',
  '11:00 a.m.',
  '11:30 a.m.',
];

export const REMOTE_BOOKING_LABEL = 'Domicilio o en línea';
const NEXT_SATURDAY_PREFIX = 'Próximo sábado · ';
const OTHER_MONTH_LABEL = 'Otro mes';
const OTHER_SATURDAY_LABEL = 'Otro sábado';

export interface SabadoInfo {
  /** yyyy-MM-dd */
  fecha: string;
  taken: string[];
  cerrado: boolean;
}

const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];
const MESES_CORTO = [
  'ene', 'feb', 'mar', 'abr', 'may', 'jun',
  'jul', 'ago', 'sep', 'oct', 'nov', 'dic',
];

function dateParts(fecha: string): { y: number; m: number; d: number } {
  const [y, m, d] = fecha.split('-').map((n) => parseInt(n, 10));
  return { y, m, d };
}

function mesKey(fecha: string): string {
  return fecha.slice(0, 7);
}

function sabadoLabel(fecha: string): string {
  const { m, d } = dateParts(fecha);
  return `Sáb ${d} ${MESES_CORTO[m - 1]}`;
}

function fechaLarga(fecha: string): string {
  const { m, d } = dateParts(fecha);
  return `sábado ${d} de ${MESES[m - 1]}`;
}

function mesLabel(key: string): string {
  const m = parseInt(key.slice(5, 7), 10);
  const name = MESES[m - 1];
  return name.charAt(0).toUpperCase() + name.slice(1);
}

function isSabadoLleno(s: SabadoInfo): boolean {
  return s.cerrado || s.taken.length >= BOOKING_SLOTS.length;
}

function mesesDisponibles(agenda: SabadoInfo[]): string[] {
  const keys: string[] = [];
  agenda.forEach((s) => {
    const k = mesKey(s.fecha);
    if (!keys.includes(k)) keys.push(k);
  });
  return keys;
}

function proximoSabadoAbierto(agenda: SabadoInfo[]): SabadoInfo | undefined {
  return agenda.find((s) => !isSabadoLleno(s));
}

/** Botones que salen tachados: sin horas, sábado lleno/cerrado o mes lleno */
export function isReplyUnavailable(
  message: ChatMessage,
  reply: string,
  agenda: SabadoInfo[]
): boolean {
  const picker = message.picker;
  if (!picker) return false;
  if (picker.kind === 'hour') {
    const s = agenda.find((x) => x.fecha === picker.date);
    return s ? s.cerrado || s.taken.includes(reply) : false;
  }
  if (picker.kind === 'saturday') {
    const s = agenda.find((x) => sabadoLabel(x.fecha) === reply);
    return s ? isSabadoLleno(s) : false;
  }
  const key = mesesDisponibles(agenda).find((k) => mesLabel(k) === reply);
  if (!key) return false;
  return agenda.filter((x) => mesKey(x.fecha) === key).every(isSabadoLleno);
}

export function findSelectedSlot(rawText: string): string | null {
  const found = BOOKING_SLOTS.find((slot) => slot === rawText.trim());
  return found ?? null;
}

export function slotChoiceText(date: string | undefined, slot: string): string {
  return date ? `${sabadoLabel(date)} · ${slot}` : slot;
}

function buildAskHourMessage(
  config: DoctorAssistantConfig,
  agenda: SabadoInfo[],
  date?: string,
  intro?: string
): ChatMessage {
  const replies = [...BOOKING_SLOTS];
  if (date) replies.push(OTHER_SATURDAY_LABEL);
  const encabezado = date
    ? `${fechaLarga(date).replace(/^./, (c) => c.toUpperCase())}, de 8:30 a.m. a 12:00 m., en ${config.clinicName}.`
    : `Las citas presenciales con el ${config.doctorName} son los sábados de 8:30 a.m. a 12:00 m., en ${config.clinicName}.`;
  void agenda;
  return {
    id: createId(),
    sender: 'assistant',
    variant: 'default',
    text: `${intro ?? 'Con gusto.'} ${encabezado}\n\n¿A qué hora le queda mejor? Las horas tachadas ya están ocupadas.`,
    suggestedReplies: replies,
    picker: { kind: 'hour', date },
    timestamp: formatCurrentTime(),
  };
}

function buildAskSaturdayMessage(
  config: DoctorAssistantConfig,
  agenda: SabadoInfo[],
  key: string
): ChatMessage {
  const sabados = agenda.filter((s) => mesKey(s.fecha) === key);
  return {
    id: createId(),
    sender: 'assistant',
    variant: 'default',
    text: `Estos son los sábados de ${mesLabel(key).toLowerCase()} con el ${config.doctorName}. Los tachados no tienen espacio.\n\n¿Qué sábado le queda mejor?`,
    suggestedReplies: [...sabados.map((s) => sabadoLabel(s.fecha)), OTHER_MONTH_LABEL],
    picker: { kind: 'saturday', date: key },
    timestamp: formatCurrentTime(),
  };
}

function buildAskMonthMessage(
  config: DoctorAssistantConfig,
  agenda: SabadoInfo[],
  intro?: string
): ChatMessage {
  if (agenda.length === 0) {
    return buildAskHourMessage(config, agenda, undefined, intro);
  }
  const next = proximoSabadoAbierto(agenda);
  const replies: string[] = [];
  if (next) {
    const { m, d } = dateParts(next.fecha);
    replies.push(`${NEXT_SATURDAY_PREFIX}${d} ${MESES_CORTO[m - 1]}`);
  }
  mesesDisponibles(agenda).forEach((k) => replies.push(mesLabel(k)));
  replies.push(REMOTE_BOOKING_LABEL);
  return {
    id: createId(),
    sender: 'assistant',
    variant: 'default',
    text: `${intro ?? 'Con gusto.'} Las citas presenciales con el ${config.doctorName} son los sábados de 8:30 a.m. a 12:00 m., en ${config.clinicName}.\n\n¿Para qué mes quiere su cita?`,
    suggestedReplies: replies,
    picker: { kind: 'month' },
    timestamp: formatCurrentTime(),
  };
}

export function buildSlotTakenMessage(
  config: DoctorAssistantConfig,
  agenda: SabadoInfo[],
  date?: string
): ChatMessage {
  return buildAskHourMessage(
    config,
    agenda,
    date,
    'Esa hora se acaba de ocupar. Escoja otra de las que quedan.'
  );
}

export function buildSlotBookingMessage(
  config: DoctorAssistantConfig,
  slot: string,
  date?: string,
  fechaTexto?: string
): ChatMessage {
  const diaTexto = date
    ? `el ${fechaLarga(date)}`
    : fechaTexto
      ? `el sábado ${fechaTexto}`
      : 'el sábado';
  const presencialMsg = `Hola, quiero agendar una cita presencial de diabetes con el Dr. Julio Barrantes ${diaTexto} a las ${slot} en Clínica Seniors.`;
  const botonDia = date ? sabadoLabel(date) : 'Sábado';

  return {
    id: createId(),
    sender: 'assistant',
    variant: 'whatsapp',
    text: `Perfecto, ${diaTexto} a las ${slot} Esa hora ya le quedó apartada. Toque el botón para escribirnos por WhatsApp y le confirmamos su cita.`,
    whatsappOptions: [
      {
        id: 'presencial-doctor',
        label: `${botonDia} ${slot} · Escribir al Dr. Julio`,
        subtitle: `WhatsApp ${config.doctorName} · ${config.doctorWhatsappDisplay}`,
        whatsappUrl: buildWhatsAppUrl(config.doctorWhatsappNumber, presencialMsg),
      },
      {
        id: 'presencial-clinica',
        label: `${botonDia} ${slot} · Escribir a la clínica`,
        subtitle: `WhatsApp ${config.clinicName} · ${config.clinicWhatsappDisplay}`,
        whatsappUrl: buildWhatsAppUrl(config.clinicWhatsappNumber, presencialMsg),
      },
    ],
    timestamp: formatCurrentTime(),
  };
}

function buildSafetyBoundaryMessage(
  config: DoctorAssistantConfig,
  agenda: SabadoInfo[]
): ChatMessage {
  const picker = buildAskMonthMessage(config, agenda);
  return {
    id: createId(),
    sender: 'assistant',
    variant: 'safety',
    title: 'Esto necesita valoración presencial',
    text: `No puedo responder eso, porque es un caso que necesita valoración presencial de un médico.\n\nSi quiere, le ayudo a agendar su cita con el ${config.doctorName}. Las citas presenciales son los sábados de 8:30 a.m. a 12:00 m.\n\n${agenda.length === 0 ? '¿A qué hora le queda mejor?' : '¿Para qué mes quiere su cita?'}`,
    footnote:
      'Por este medio no brindamos consejos médicos, diagnósticos ni recomendaciones de medicamentos. Si es una emergencia, vaya al hospital más cercano.',
    suggestedReplies: picker.suggestedReplies,
    picker: picker.picker,
    timestamp: formatCurrentTime(),
  };
}

function resolveBookingNavigation(
  trimmed: string,
  config: DoctorAssistantConfig,
  agenda: SabadoInfo[]
): ChatMessage | null {
  if (trimmed === REMOTE_BOOKING_LABEL) return buildRemoteBookingMessage(config);
  if (trimmed === OTHER_MONTH_LABEL || trimmed === OTHER_SATURDAY_LABEL) {
    return buildAskMonthMessage(config, agenda, 'Claro.');
  }
  if (agenda.length === 0) return null;

  if (trimmed.startsWith(NEXT_SATURDAY_PREFIX)) {
    const next = proximoSabadoAbierto(agenda);
    if (next) return buildAskHourMessage(config, agenda, next.fecha, 'Perfecto.');
  }
  const monthKey = mesesDisponibles(agenda).find((k) => mesLabel(k) === trimmed);
  if (monthKey) return buildAskSaturdayMessage(config, agenda, monthKey);
  const sabado = agenda.find((s) => sabadoLabel(s.fecha) === trimmed);
  if (sabado) return buildAskHourMessage(config, agenda, sabado.fecha, 'Perfecto.');
  return null;
}

function buildServicesMessage(config: DoctorAssistantConfig): ChatMessage {
  const serviceLines = config.services.map((item) => `• ${item}`).join('\n');

  return {
    id: createId(),
    sender: 'assistant',
    variant: 'info',
    title: 'Servicios · Consulta de diabetes',
    text: `La atención del ${config.doctorName} es consulta de diabetes. Los servicios que se ofrecen en consulta son:\n\n${serviceLines}\n\nSi usted desea valoración o seguimiento, con mucho gusto le invitamos a agendar su cita.`,
    footnote:
      'Esta es información general sobre lo que ofrece la consulta; cualquier evaluación o duda médica se atiende directamente en consulta.',
    suggestedReplies: ['Agendar una cita', 'Precio', 'Modalidades de consulta'],
    timestamp: formatCurrentTime(),
  };
}

function buildPriceMessage(config: DoctorAssistantConfig): ChatMessage {
  const remoteInquiryUrl = buildWhatsAppUrl(
    config.doctorWhatsappNumber,
    `Hola, ${config.doctorName}. Quisiera consultar el precio de la consulta de diabetes a domicilio o en línea. ¡Muchas gracias!`
  );

  return {
    id: createId(),
    sender: 'assistant',
    variant: 'info',
    title: 'Precio de consulta',
    text: 'Aquí tiene la información de precios de la consulta de diabetes:',
    listRows: [
      {
        label: `Consulta presencial (${config.clinicName})`,
        value: config.inPersonPrice,
        detail: `${config.inPersonHours}. ${config.appointmentOnlyNotice}`,
      },
      {
        label: 'Consulta a domicilio y en línea',
        value: 'Por WhatsApp',
        detail: config.remotePriceNotice,
      },
    ],
    directWhatsAppLink: {
      label: `Consultar precio a domicilio o en línea (${config.doctorWhatsappDisplay})`,
      url: remoteInquiryUrl,
    },
    suggestedReplies: ['Agendar una cita', 'Horario de atención', 'Ubicación'],
    timestamp: formatCurrentTime(),
  };
}

function buildHoursMessage(config: DoctorAssistantConfig): ChatMessage {
  return {
    id: createId(),
    sender: 'assistant',
    variant: 'info',
    title: 'Horario de atención',
    text: `El ${config.doctorName} atiende su consulta de diabetes presencial en ${config.clinicName} en el siguiente horario:`,
    listRows: [
      {
        label: 'Consulta presencial',
        value: config.inPersonHours,
        detail: config.appointmentOnlyNotice,
      },
      {
        label: 'Consulta a domicilio y en línea',
        detail: `Se coordina directamente por WhatsApp al ${config.doctorWhatsappDisplay}.`,
      },
    ],
    suggestedReplies: ['Agendar una cita', 'Precio', 'Ubicación'],
    timestamp: formatCurrentTime(),
  };
}

function buildLocationMessage(config: DoctorAssistantConfig): ChatMessage {
  return {
    id: createId(),
    sender: 'assistant',
    variant: 'info',
    title: 'Ubicación de consulta presencial',
    text: `La consulta de diabetes presencial del ${config.doctorName} se realiza en ${config.clinicName}:`,
    listRows: [
      { label: 'Dirección', detail: `${config.clinicName}, ${config.address}` },
      {
        label: 'Horario presencial',
        value: config.inPersonHours,
        detail: config.appointmentOnlyNotice,
      },
      {
        label: 'WhatsApp presencial',
        value: `${config.clinicWhatsappDisplay} / ${config.doctorWhatsappDisplay}`,
      },
    ],
    mapsUrl: config.mapsUrl,
    suggestedReplies: ['Agendar una cita', 'Horario de atención', 'Precio'],
    timestamp: formatCurrentTime(),
  };
}

function buildModalitiesMessage(config: DoctorAssistantConfig): ChatMessage {
  return {
    id: createId(),
    sender: 'assistant',
    variant: 'info',
    title: 'Modalidades de consulta',
    text: `El ${config.doctorName} ofrece su consulta de diabetes en tres modalidades:`,
    listRows: config.modalities.map((mod) => ({
      label: mod.label,
      value: mod.priceNote,
      detail: `${mod.description} ${mod.coordinationNote}`,
    })),
    suggestedReplies: ['Agendar una cita', 'Servicios', 'Precio'],
    timestamp: formatCurrentTime(),
  };
}

function buildRemoteModalityInfoMessage(
  config: DoctorAssistantConfig,
  kind: 'domicilio' | 'en_linea'
): ChatMessage {
  const isDomicilio = kind === 'domicilio';
  const title = isDomicilio ? 'Consulta a domicilio' : 'Consulta en línea';
  const whatsappText = isDomicilio
    ? `Hola, ${config.doctorName}. Quisiera información y coordinar una consulta de diabetes a domicilio. ¡Muchas gracias!`
    : `Hola, ${config.doctorName}. Quisiera información y coordinar una consulta de diabetes en línea. ¡Muchas gracias!`;

  return {
    id: createId(),
    sender: 'assistant',
    variant: 'info',
    title,
    text: `La ${title.toLowerCase()} de diabetes con el ${config.doctorName} se coordina directamente por WhatsApp. El precio no se publica aquí y se le brinda por mensaje al ${config.doctorWhatsappDisplay}.`,
    listRows: [
      {
        label: 'WhatsApp del doctor',
        value: config.doctorWhatsappDisplay,
        detail: 'Para coordinar día, hora y consultar el precio.',
      },
    ],
    directWhatsAppLink: {
      label: `Escribir por WhatsApp (${config.doctorWhatsappDisplay})`,
      url: buildWhatsAppUrl(config.doctorWhatsappNumber, whatsappText),
    },
    suggestedReplies: ['Agendar una cita', 'Modalidades de consulta', 'Servicios'],
    timestamp: formatCurrentTime(),
  };
}

function buildContactMessage(config: DoctorAssistantConfig): ChatMessage {
  return {
    id: createId(),
    sender: 'assistant',
    variant: 'info',
    title: 'Contacto',
    text: 'Aquí tiene nuestros números de WhatsApp:',
    listRows: [
      {
        label: 'WhatsApp presencial',
        value: `${config.clinicWhatsappDisplay} / ${config.doctorWhatsappDisplay}`,
      },
      {
        label: 'WhatsApp domicilio y en línea',
        value: config.doctorWhatsappDisplay,
      },
    ],
    suggestedReplies: ['Agendar una cita', 'Horario de atención', 'Ubicación'],
    timestamp: formatCurrentTime(),
  };
}

function buildRemoteBookingMessage(config: DoctorAssistantConfig): ChatMessage {
  const remoteMsg =
    'Hola, quiero agendar una cita de diabetes con el Dr. Julio Barrantes (domicilio o en línea).';

  return {
    id: createId(),
    sender: 'assistant',
    variant: 'whatsapp',
    text: 'Con gusto. La consulta a domicilio o en línea se coordina por WhatsApp, con día y hora. Toque el botón y le confirmamos.',
    whatsappOptions: [
      {
        id: 'remota',
        label: 'Cita a domicilio o en línea',
        subtitle: `WhatsApp ${config.doctorName} · ${config.doctorWhatsappDisplay}`,
        whatsappUrl: buildWhatsAppUrl(config.doctorWhatsappNumber, remoteMsg),
      },
    ],
    timestamp: formatCurrentTime(),
  };
}

export function buildWelcomeMessage(config: DoctorAssistantConfig): ChatMessage {
  return {
    id: createId(),
    sender: 'assistant',
    variant: 'default',
    text: config.welcomeGreeting,
    suggestedReplies: [
      'Servicios',
      'Precio',
      'Horario de atención',
      'Ubicación',
      'Modalidades de consulta',
      'Agendar una cita',
    ],
    footnote:
      'Asistente informativo de consulta de diabetes: no damos respuestas médicas ni diagnósticos, y no guardamos datos médicos.',
    timestamp: formatCurrentTime(),
  };
}

export function createUserMessage(text: string): ChatMessage {
  return {
    id: createId(),
    sender: 'user',
    text: text.trim(),
    timestamp: formatCurrentTime(),
  };
}

export function handleQuickAction(
  actionId: QuickActionId,
  config: DoctorAssistantConfig,
  agenda: SabadoInfo[] = []
): ChatMessage {
  switch (actionId) {
    case 'servicios':
      return buildServicesMessage(config);
    case 'precio':
      return buildPriceMessage(config);
    case 'horario':
      return buildHoursMessage(config);
    case 'ubicacion':
      return buildLocationMessage(config);
    case 'modalidades':
      return buildModalitiesMessage(config);
    case 'agendar':
      return buildAskMonthMessage(config, agenda);
  }
}

export function processUserInput(
  rawText: string,
  config: DoctorAssistantConfig,
  agenda: SabadoInfo[] = []
): ChatMessage {
  const trimmed = rawText.trim();
  const normalized = normalizeText(trimmed);

  // 0. Navegación de los botones de agendar (mes, sábado, otro mes)
  const navigation = resolveBookingNavigation(trimmed, config, agenda);
  if (navigation) return navigation;

  // 1. Emergency triage ALWAYS overrides everything
  if (detectEmergency(normalized)) {
    return buildEmergencyMessage(config);
  }

  // 2. Medical question, values, symptom description or medication request
  if (detectHealthProblemOrAdvice(normalized)) {
    return buildSafetyBoundaryMessage(config, agenda);
  }

  // 3. Standard FAQ & direct booking intents
  const intent = detectExplicitFaqIntent(normalized);
  if (intent === 'contacto') {
    return buildContactMessage(config);
  }
  if (intent === 'domicilio_info') {
    return buildRemoteModalityInfoMessage(config, 'domicilio');
  }
  if (intent === 'en_linea_info') {
    return buildRemoteModalityInfoMessage(config, 'en_linea');
  }
  if (intent) {
    return handleQuickAction(intent, config, agenda);
  }

  // 4. Greetings & polite closing
  if (
    matchesAnyPhrase(normalized, ['buenos dias', 'buenas tardes', 'buenas noches', 'como esta', 'que tal']) ||
    matchesAnyWord(normalized, ['hola', 'buenas', 'saludos'])
  ) {
    return {
      id: createId(),
      sender: 'assistant',
      text: `¡Hola! Qué gusto saludarle. Soy el asistente del ${config.doctorName}. ¿En qué le puedo ayudar hoy?`,
      suggestedReplies: [
        'Servicios',
        'Precio',
        'Horario de atención',
        'Ubicación',
        'Modalidades de consulta',
        'Agendar una cita',
      ],
      timestamp: formatCurrentTime(),
    };
  }

  if (
    matchesAnyPhrase(normalized, ['muchas gracias', 'mil gracias', 'hasta luego', 'que pase buen dia']) ||
    matchesAnyWord(normalized, ['gracias', 'adios', 'perfecto', 'excelente', 'entendido', 'listo'])
  ) {
    return {
      id: createId(),
      sender: 'assistant',
      text: `¡Con mucho gusto! Cuando usted necesite consultar algo más o agendar su consulta de diabetes con el ${config.doctorName}, aquí estoy para servirle.`,
      suggestedReplies: ['Agendar una cita', 'Servicios', 'Horario de atención'],
      timestamp: formatCurrentTime(),
    };
  }

  // 5. Friendly fallback
  return {
    id: createId(),
    sender: 'assistant',
    text: `Con gusto le ayudo con información general sobre servicios de la consulta de diabetes, precio, horario de atención, ubicación, modalidades o para agendar una cita con el ${config.doctorName}. Puede tocar cualquiera de las opciones de abajo.`,
    footnote:
      'Recuerde que cualquier consulta médica, valor o síntoma se ve directamente en consulta.',
    suggestedReplies: [
      'Servicios',
      'Precio',
      'Horario de atención',
      'Ubicación',
      'Modalidades de consulta',
      'Agendar una cita',
    ],
    timestamp: formatCurrentTime(),
  };
}
