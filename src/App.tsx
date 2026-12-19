import { useEffect, useRef, useState } from 'react';
import {
  CalendarCheck,
  ClipboardList,
  Clock,
  Info,
  MapPin,
  RotateCcw,
  SendHorizontal,
  Stethoscope,
  Wallet,
  X,
} from 'lucide-react';
import { ChatBubble } from './components/ChatBubble';
import { DoctorInfoPanel } from './components/DoctorInfoPanel';
import {
  buildSlotBookingMessage,
  buildSlotTakenMessage,
  buildWelcomeMessage,
  createUserMessage,
  findSelectedSlot,
  handleQuickAction,
  isReplyUnavailable,
  processUserInput,
  slotChoiceText,
  type SabadoInfo,
} from './lib/receptionEngine';
import type {
  ChatMessage,
  DoctorAssistantConfig,
  QuickActionId,
} from './types/clinic';

// =============================================================================
// CONFIGURACIÓN DEL ASISTENTE DEL DR. JULIO BARRANTES — EDITE LOS DATOS AQUÍ
// =============================================================================
export const DOCTOR_CONFIG: DoctorAssistantConfig = {
  doctorName: 'Dr. Julio Barrantes',
  specialtyLine: 'Diabetología - Control del Azúcar',
  clinicName: 'Clínica Seniors',
  city: 'Managua',
  welcomeGreeting:
    'Hola, soy el asistente del Dr. Julio Barrantes. ¿En qué le puedo ayudar?',

  // Horario y precio de consulta presencial
  inPersonHours: 'Solo sábados de 8:30 a.m. a 12:00 p.m.',
  appointmentOnlyNotice: 'Únicamente previa cita.',
  inPersonPrice: 'C$750',
  remotePriceNotice:
    'El precio de la consulta a domicilio y en línea no se publica aquí; se brinda por mensaje de WhatsApp al (505) 8588-2998.',

  // Ubicación consulta presencial
  address: 'De Tica Bus, media cuadra al norte, Managua.',
  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Tica+Bus+Managua+Nicaragua',

  // Contacto de Clínica Seniors (citas presenciales) y WhatsApp del doctor (domicilio y en línea)
  clinicPhoneDisplay: '2222-3467',
  clinicWhatsappNumber: '50577421553',
  clinicWhatsappDisplay: '(505) 7742-1553',
  doctorWhatsappNumber: '50585882998',
  doctorWhatsappDisplay: '(505) 8588-2998',

  // Servicios de la consulta de diabetes
  services: [
    'Control del azúcar',
    'Revisión y ajuste del tratamiento',
    'Repaso de medicinas',
    'Revisión de los pies',
    'Detección de complicaciones del azúcar (ojos, riñón, corazón y nervios)',
  ],

  // Modalidades de consulta disponibles
  modalities: [
    {
      id: 'presencial',
      label: 'Consulta presencial en Clínica Seniors',
      shortLabel: 'Presencial',
      description:
        'Consulta de diabetes en Clínica Seniors (De Tica Bus, media cuadra al norte, Managua).',
      priceNote: 'C$750',
      coordinationNote:
        'Solo sábados de 8:30 a.m. a 12:00 p.m., únicamente previa cita por WhatsApp al (505) 7742-1553 / (505) 8588-2998.',
    },
    {
      id: 'domicilio',
      label: 'Consulta a domicilio',
      shortLabel: 'A domicilio',
      description: 'Consulta de diabetes en la comodidad de su hogar.',
      priceNote: 'Precio por WhatsApp',
      coordinationNote:
        'Se coordina directamente por WhatsApp al (505) 8588-2998.',
    },
    {
      id: 'en_linea',
      label: 'Consulta en línea',
      shortLabel: 'En línea',
      description: 'Consulta de diabetes a distancia sin salir de casa.',
      priceNote: 'Precio por WhatsApp',
      coordinationNote:
        'Se coordina directamente por WhatsApp al (505) 8588-2998.',
    },
  ],

  // Números de emergencia en Nicaragua
  emergencyContacts: [
    { label: 'Emergencias Nacional (Policía / Ambulancia)', number: '118 / 911' },
    { label: 'Cruz Roja Nicaragüense', number: '128' },
    { label: 'Bomberos / Rescate', number: '115' },
  ],
};

// Puente de agenda (Google Apps Script + hoja de Google "Citas chatbot Dr. Julio")
const AGENDA_URL =
  'https://script.google.com/macros/s/AKfycbzabK8B0ooEadvdHpqXG77nzyO1uSTm7gvG1Wi_knMNnwsl0NaFkuOFtt6y1sNJL6Tjng/exec';

const VISIT_ID = Math.random().toString(36).slice(2, 10);

/** Anota en la hoja "Uso" qué hace el paciente (no guarda nombres ni números) */
function logUso(ev: string, d = '') {
  try {
    void fetch(
      `${AGENDA_URL}?action=log&sid=${VISIT_ID}&ev=${encodeURIComponent(ev)}&d=${encodeURIComponent(d.slice(0, 120))}`,
      { keepalive: true }
    ).catch(() => undefined);
  } catch {
    /* sin registro */
  }
}

/** Hoy en Managua (yyyy-MM-dd). El mismo día ya no se agenda. */
function hoyManagua(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Managua',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function soloFuturos(list: SabadoInfo[]): SabadoInfo[] {
  const hoy = hoyManagua();
  return list.filter((x) => x.fecha > hoy);
}

interface AgendaReply {
  ok: boolean;
  fecha?: string;
  taken?: string[];
  cerrado?: boolean;
  sabados?: SabadoInfo[];
}

async function callAgenda(query: string): Promise<AgendaReply | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const res = await fetch(`${AGENDA_URL}${query}`, { signal: controller.signal });
    clearTimeout(timer);
    return (await res.json()) as AgendaReply;
  } catch {
    return null;
  }
}

// =============================================================================
// BOTONES DE PREGUNTAS RÁPIDAS
// =============================================================================
const QUICK_ACTIONS: Array<{
  id: QuickActionId;
  label: string;
  userPrompt: string;
  icon: typeof Wallet;
  emphasis?: 'primary';
}> = [
  {
    id: 'servicios',
    label: 'Servicios',
    userPrompt: '¿De qué trata la consulta y qué servicios ofrece?',
    icon: ClipboardList,
  },
  {
    id: 'precio',
    label: 'Precio',
    userPrompt: '¿Cuál es el precio de la consulta?',
    icon: Wallet,
  },
  {
    id: 'horario',
    label: 'Horario de atención',
    userPrompt: '¿Cuál es el horario de atención?',
    icon: Clock,
  },
  {
    id: 'ubicacion',
    label: 'Ubicación',
    userPrompt: '¿Dónde atiende el doctor?',
    icon: MapPin,
  },
  {
    id: 'modalidades',
    label: 'Modalidades de consulta',
    userPrompt: '¿Cuáles son las modalidades de consulta?',
    icon: Stethoscope,
  },
  {
    id: 'agendar',
    label: 'Agendar una cita',
    userPrompt: 'Quisiera agendar una cita',
    icon: CalendarCheck,
    emphasis: 'primary',
  },
];

export default function App() {
  // Todo el estado vive únicamente en memoria: no se guarda ningún dato médico
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    buildWelcomeMessage(DOCTOR_CONFIG),
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isInfoSheetOpen, setIsInfoSheetOpen] = useState(false);

  const [sabados, setSabados] = useState<SabadoInfo[]>([]);
  const [isBooking, setIsBooking] = useState(false);
  const lastMessageRef = useRef<HTMLDivElement | null>(null);

  const refreshAgenda = async () => {
    const data = await callAgenda('');
    if (data?.ok && data.sabados) setSabados(soloFuturos(data.sabados));
  };

  useEffect(() => {
    void refreshAgenda();
    logUso('abrió');
  }, []);

  // Al llegar una respuesta nueva, la pantalla se acomoda al INICIO de esa
  // respuesta (no al final), para que se lea completa sin tener que subir.
  useEffect(() => {
    if (messages.length <= 1) return;
    lastMessageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [messages]);

  const sendMessage = (text: string, from?: ChatMessage) => {
    const trimmed = text.trim();
    if (!trimmed || isBooking) return;
    logUso(from ? 'botón' : 'escribió', trimmed);

    // El paciente escogió una hora: se aparta en la agenda antes de mostrar WhatsApp
    const slot = findSelectedSlot(trimmed);
    if (slot && from?.picker?.kind === 'hour') {
      const date = from.picker.date;
      const entry = sabados.find((x) => x.fecha === date);
      if (entry && (entry.cerrado || entry.taken.includes(slot))) return;
      setMessages((prev) => [
        ...prev,
        createUserMessage(slotChoiceText(date, slot)),
      ]);
      setInputValue('');
      setIsBooking(true);
      void (async () => {
        const query = date
          ? `?action=book&date=${date}&slot=${encodeURIComponent(slot)}`
          : `?action=book&slot=${encodeURIComponent(slot)}`;
        const data = await callAgenda(query);
        let agendaNow = sabados;
        if (data?.sabados) {
          agendaNow = soloFuturos(data.sabados);
        } else if (data && date && data.taken) {
          agendaNow = sabados.map((x) =>
            x.fecha === date
              ? { ...x, taken: data.taken ?? x.taken, cerrado: Boolean(data.cerrado) }
              : x
          );
        }
        setSabados(agendaNow);
        logUso(data && !data.ok ? 'hora ocupada' : 'apartó hora', slotChoiceText(date, slot));
        const reply =
          data && !data.ok
            ? buildSlotTakenMessage(DOCTOR_CONFIG, agendaNow, date)
            : buildSlotBookingMessage(
                DOCTOR_CONFIG,
                slot,
                date,
                date ? undefined : data?.fecha
              );
        setMessages((prev) => [...prev, reply]);
        setIsBooking(false);
      })();
      return;
    }

    const userMsg = createUserMessage(trimmed);
    const assistantMsg = processUserInput(trimmed, DOCTOR_CONFIG, sabados);

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setInputValue('');
    if (assistantMsg.picker) void refreshAgenda();
  };

  const triggerQuickAction = (actionId: QuickActionId) => {
    const actionMeta = QUICK_ACTIONS.find((item) => item.id === actionId);
    const userLabel = actionMeta?.userPrompt ?? actionId;
    logUso('botón', userLabel);
    const userMsg = createUserMessage(userLabel);
    const assistantMsg = handleQuickAction(actionId, DOCTOR_CONFIG, sabados);

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setIsInfoSheetOpen(false);
    if (assistantMsg.picker) void refreshAgenda();
  };

  const handleResetChat = () => {
    setMessages([buildWelcomeMessage(DOCTOR_CONFIG)]);
    setInputValue('');
    setIsInfoSheetOpen(false);
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    sendMessage(inputValue);
  };

  return (
    <div className="mx-auto flex h-[100dvh] w-full max-w-[640px] flex-col overflow-hidden border-x border-[#DCE7F2] bg-[#F5F9FC] text-[#0F243D]">
      {/* Desktop Info Sidebar (Left Column) */}
      <aside
        aria-label="Información del Dr. Julio Barrantes"
        className="hidden h-full w-[350px] shrink-0 overflow-y-auto border-r border-[#DCE7F2] bg-white px-6 py-6 nolg:block nolg:w-[380px]"
      >
        <DoctorInfoPanel
          config={DOCTOR_CONFIG}
          onQuickAction={triggerQuickAction}
        />
      </aside>

      {/* Primary Chat Workspace */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* Compact Top Bar (<= 56px on mobile) */}
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[#DCE7F2] bg-white/95 px-4 backdrop-blur-md nolg:h-16 nolg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#DCE7F2] bg-white p-0.5 shadow-2xs nolg:hidden">
              <img
                src={`${import.meta.env.BASE_URL}assets/aistudio/937446252_122140153257415038_8040776205223912750_n_e216c27a.jpg`}
                alt="Logo Dr. Julio Barrantes — Consulta de Diabetes"
                referrerPolicy="no-referrer"
                className="h-full w-full rounded-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <p className="truncate font-[var(--font-display)] text-[16px] font-bold leading-tight text-[#0F243D] nolg:hidden">
                {DOCTOR_CONFIG.doctorName}
              </p>
              <p className="hidden truncate font-[var(--font-display)] text-[17px] font-bold leading-tight text-[#0F243D] nolg:block">
                Asistente · {DOCTOR_CONFIG.doctorName}
              </p>
              <p className="truncate text-[12.5px] text-[#5B728A]">
                <span className="nolg:hidden">{DOCTOR_CONFIG.specialtyLine}</span>
                <span className="hidden nolg:inline">
                  {DOCTOR_CONFIG.specialtyLine} · No guardamos datos médicos
                </span>
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsInfoSheetOpen(true)}
              aria-label="Ver datos de contacto y horario"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-[13.5px] font-medium text-[#165BB8] transition-colors hover:bg-[#EEF5FC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#165BB8] nolg:hidden"
            >
              <Info className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">Info</span>
            </button>

            <button
              type="button"
              onClick={handleResetChat}
              aria-label="Iniciar nueva conversación"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-[13.5px] font-medium text-[#445B74] transition-colors hover:bg-[#F0F6FD] hover:text-[#165BB8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#165BB8]"
            >
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden whitespace-nowrap sm:inline">
                Nueva conversación
              </span>
            </button>
          </div>
        </header>

        {/* Scrollable Chat Conversation Area */}
        <main
          aria-label="Conversación con el asistente del Dr. Julio Barrantes"
          className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6 nolg:px-8 nolg:py-7"
        >
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 pb-2">
            {messages.map((msg, index) => (
              <div
                key={msg.id}
                ref={index === messages.length - 1 ? lastMessageRef : undefined}
                className="scroll-mt-2"
              >
                <ChatBubble
                  message={msg}
                  onSelectSuggestion={(reply) => sendMessage(reply, msg)}
                  isUnavailable={(reply) => isReplyUnavailable(msg, reply, sabados)}
                />
              </div>
            ))}
          </div>
        </main>

        {/* Bottom Thumb-Zone: Quick Questions + Message Composer */}
        <footer className="shrink-0 border-t border-[#DCE7F2] bg-white px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 nolg:px-8">
          <div className="mx-auto w-full max-w-3xl">
            {/* Quick-question horizontal button rail */}
            <div
              role="region"
              aria-label="Opciones rápidas"
              className="no-scrollbar mb-2.5 flex items-center gap-2 overflow-x-auto pb-0.5"
            >
              {QUICK_ACTIONS.map((action) => {
                const Icon = action.icon;
                const buttonClasses =
                  action.emphasis === 'primary'
                    ? 'border-[#165BB8] bg-[#165BB8] text-white hover:bg-[#124B99]'
                    : 'border-[#DCE7F2] bg-[#F5F9FC] text-[#103A73] hover:border-[#B6D2EE] hover:bg-[#EEF5FC]';

                return (
                  <button
                    key={action.id}
                    type="button"
                    onClick={() => triggerQuickAction(action.id)}
                    className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-3.5 py-2 text-[13.5px] font-medium transition-colors active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#165BB8] ${buttonClasses}`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{action.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Text input form */}
            <form
              onSubmit={handleFormSubmit}
              className="flex items-center gap-2"
            >
              <label htmlFor="chat-input" className="sr-only">
                Escriba su mensaje para el asistente del Dr. Julio Barrantes
              </label>
              <input
                id="chat-input"
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Escriba su consulta aquí..."
                autoComplete="off"
                className="min-h-[48px] min-w-0 flex-1 rounded-xl border border-[#CBDCEB] bg-[#F8FBFE] px-4 py-2.5 text-[16px] text-[#0F243D] placeholder:text-[#6B8299] transition-colors focus:border-[#165BB8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#165BB8]/20"
              />
              <button
                type="submit"
                disabled={!inputValue.trim()}
                aria-label="Enviar mensaje"
                className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#165BB8] text-white transition-colors hover:bg-[#124B99] active:scale-[0.97] disabled:cursor-not-allowed disabled:bg-[#B8CEE6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#165BB8]"
              >
                <SendHorizontal className="h-5 w-5" aria-hidden="true" />
              </button>
            </form>
          </div>
        </footer>
      </div>

      {/* Mobile Bottom Sheet for Doctor & Contact Info */}
      {isInfoSheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-[#0F243D]/45 backdrop-blur-xs nolg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Información del Dr. Julio Barrantes"
          onClick={() => setIsInfoSheetOpen(false)}
        >
          <div
            className="max-h-[86dvh] w-full overflow-y-auto rounded-t-3xl bg-white px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#CBDCEB]" />
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[14px] font-semibold text-[#4E6780]">
                Información de consulta
              </span>
              <button
                type="button"
                onClick={() => setIsInfoSheetOpen(false)}
                aria-label="Cerrar panel de información"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#445B74] hover:bg-[#F0F6FD]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <DoctorInfoPanel
              config={DOCTOR_CONFIG}
              onQuickAction={triggerQuickAction}
            />
          </div>
        </div>
      )}
    </div>
  );
}
