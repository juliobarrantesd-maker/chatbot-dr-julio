export type ConsultationModality = 'presencial' | 'domicilio' | 'en_linea';

export interface ModalityOption {
  id: ConsultationModality;
  label: string;
  shortLabel: string;
  description: string;
  priceNote: string;
  coordinationNote: string;
}

export interface EmergencyContactItem {
  label: string;
  number: string;
}

export interface DoctorAssistantConfig {
  doctorName: string;
  specialtyLine: string;
  clinicName: string;
  city: string;
  welcomeGreeting: string;
  inPersonHours: string;
  appointmentOnlyNotice: string;
  inPersonPrice: string;
  remotePriceNotice: string;
  address: string;
  mapsUrl: string;
  clinicPhoneDisplay: string;
  /** WhatsApp de Clínica Seniors (citas presenciales) - solo dígitos con 505 */
  clinicWhatsappNumber: string;
  clinicWhatsappDisplay: string;
  /** WhatsApp del Dr. Julio Barrantes (domicilio y en línea) - solo dígitos con 505 */
  doctorWhatsappNumber: string;
  doctorWhatsappDisplay: string;
  modalities: ModalityOption[];
  services: string[];
  emergencyContacts: EmergencyContactItem[];
}

export type MessageVariant = 'default' | 'emergency' | 'safety' | 'whatsapp' | 'info';

export interface WhatsAppBookingOption {
  id: string;
  label: string;
  subtitle: string;
  whatsappUrl: string;
}

export interface StructuredListRow {
  label: string;
  value?: string;
  detail?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'assistant' | 'user';
  text: string;
  timestamp: string;
  variant?: MessageVariant;
  title?: string;
  listRows?: StructuredListRow[];
  footnote?: string;
  whatsappOptions?: WhatsAppBookingOption[];
  directWhatsAppLink?: {
    label: string;
    url: string;
  };
  mapsUrl?: string;
  suggestedReplies?: string[];
  /** Mensaje con botones de agenda (mes, sábado u hora): lo ocupado sale tachado */
  picker?: { kind: 'month' | 'saturday' | 'hour'; date?: string };
}

export type QuickActionId =
  | 'servicios'
  | 'precio'
  | 'horario'
  | 'ubicacion'
  | 'modalidades'
  | 'agendar';
