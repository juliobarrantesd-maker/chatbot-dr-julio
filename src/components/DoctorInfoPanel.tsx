import {
  CalendarCheck,
  ChevronRight,
  ClipboardList,
  Clock,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Stethoscope,
  Wallet,
} from 'lucide-react';
import type { DoctorAssistantConfig, QuickActionId } from '../types/clinic';

interface DoctorInfoPanelProps {
  config: DoctorAssistantConfig;
  onQuickAction: (action: QuickActionId) => void;
}

export function DoctorInfoPanel({ config, onQuickAction }: DoctorInfoPanelProps) {
  const quickTopics: Array<{
    id: QuickActionId;
    label: string;
    subtitle: string;
    icon: typeof Stethoscope;
  }> = [
    {
      id: 'servicios',
      label: 'Servicios',
      subtitle: 'Consulta de diabetes y qué incluye',
      icon: ClipboardList,
    },
    {
      id: 'precio',
      label: 'Precio',
      subtitle: `Presencial ${config.inPersonPrice} · Domicilio/en línea por WhatsApp`,
      icon: Wallet,
    },
    {
      id: 'horario',
      label: 'Horario de atención',
      subtitle: config.inPersonHours,
      icon: Clock,
    },
    {
      id: 'ubicacion',
      label: 'Ubicación',
      subtitle: `${config.clinicName}, Managua`,
      icon: MapPin,
    },
    {
      id: 'modalidades',
      label: 'Modalidades de consulta',
      subtitle: 'Presencial, domicilio y en línea',
      icon: Stethoscope,
    },
  ];

  return (
    <div className="flex h-full flex-col justify-between">
      <div className="space-y-6">
        {/* Doctor identity header */}
        <div className="border-b border-[#E5EEF7] pb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#DCE7F2] bg-white p-0.5 shadow-2xs">
              <img
                src={`${import.meta.env.BASE_URL}assets/aistudio/937446252_122140153257415038_8040776205223912750_n_e216c27a.jpg`}
                alt="Logo Dr. Julio Barrantes — Consulta de Diabetes"
                referrerPolicy="no-referrer"
                className="h-full w-full rounded-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-lg font-bold tracking-tight text-[#0F243D]">
                {config.doctorName}
              </h1>
              <p className="text-[13.5px] font-medium text-[#165BB8]">
                {config.specialtyLine}
              </p>
            </div>
          </div>

          <p className="mt-3 rounded-xl bg-[#F0F6FD] px-3.5 py-2.5 text-[13.5px] leading-snug text-[#103A73]">
            Consulta presencial en {config.clinicName} solo sábados de 8:00 a.m. a 12:00 p.m., únicamente previa cita.
          </p>

          <button
            type="button"
            onClick={() => onQuickAction('agendar')}
            className="mt-3.5 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#165BB8] px-4 py-2.5 text-[15px] font-semibold text-white transition-colors hover:bg-[#124B99] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#165BB8]"
          >
            <CalendarCheck className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">Agendar una cita</span>
          </button>
        </div>

        {/* Interactive FAQ topics */}
        <div>
          <h2 className="mb-2 text-[13px] font-semibold text-[#4E6780]">
            Consultas rápidas
          </h2>
          <div className="divide-y divide-[#EDF3F9]">
            {quickTopics.map((topic) => {
              const Icon = topic.icon;
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => onQuickAction(topic.id)}
                  className="group -mx-2 flex min-h-[54px] w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-[#F5F9FC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#165BB8]"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EEF5FC] text-[#165BB8] transition-colors group-hover:bg-[#DCEBFB]">
                    <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14.5px] font-semibold text-[#0F243D]">
                      {topic.label}
                    </p>
                    <p className="truncate text-[13px] text-[#5B728A]">
                      {topic.subtitle}
                    </p>
                  </div>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-[#8CA2B8] transition-transform group-hover:translate-x-0.5 group-hover:text-[#165BB8]"
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Direct contact details */}
        <div className="space-y-3 border-t border-[#E5EEF7] pt-5 text-[14px]">
          <h2 className="text-[13px] font-semibold text-[#4E6780]">
            Contacto
          </h2>

          <div className="flex items-start gap-2.5 text-[#263E57]">
            <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
            <div className="min-w-0 flex-1 space-y-2">
              <p className="leading-snug">
                <span className="text-[#4E6780]">WhatsApp presencial:</span>{' '}
                <span className="font-medium tabular-nums text-[#0F243D]">
                  <span className="whitespace-nowrap">{config.clinicWhatsappDisplay}</span>
                  {' / '}
                  <span className="whitespace-nowrap">{config.doctorWhatsappDisplay}</span>
                </span>
              </p>
              <p className="leading-snug">
                <span className="text-[#4E6780]">WhatsApp domicilio y en línea:</span>{' '}
                <span className="whitespace-nowrap font-medium tabular-nums text-[#0F243D]">
                  {config.doctorWhatsappDisplay}
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Privacy & medical safety notice */}
      <div className="mt-6 border-t border-[#E5EEF7] pt-4">
        <div className="flex items-start gap-2.5 text-[13px] leading-snug text-[#4E6780]">
          <ShieldCheck
            className="mt-0.5 h-4 w-4 shrink-0 text-[#165BB8]"
            aria-hidden="true"
          />
          <p>
            Asistente informativo. No da diagnósticos ni recomienda medicamentos, y no guarda datos médicos. En emergencias, acuda de inmediato al hospital más cercano.
          </p>
        </div>
      </div>
    </div>
  );
}
