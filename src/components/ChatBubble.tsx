import {
  AlertTriangle,
  ExternalLink,
  MapPin,
  MessageCircle,
  Phone,
  ShieldAlert,
} from 'lucide-react';
import type { ChatMessage } from '../types/clinic';

interface ChatBubbleProps {
  message: ChatMessage;
  onSelectSuggestion: (replyText: string) => void;
  /** Dice si un botón de agenda está ocupado (sale tachado y sin poder tocarse) */
  isUnavailable?: (reply: string) => boolean;
}

export function ChatBubble({
  message,
  onSelectSuggestion,
  isUnavailable,
}: ChatBubbleProps) {
  const isUser = message.sender === 'user';
  const isEmergency = message.variant === 'emergency';
  const isSafety = message.variant === 'safety';

  if (isUser) {
    return (
      <div className="flex flex-col items-end animate-message-enter">
        <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-br-md bg-[#165BB8] px-4 py-3 text-[15.5px] leading-relaxed text-white shadow-xs">
          <p className="whitespace-pre-line break-words">{message.text}</p>
        </div>
        <span className="mt-1.5 px-1 text-xs text-[#5B728A] tabular-nums">
          Usted · {message.timestamp}
        </span>
      </div>
    );
  }

  const bubbleContainerStyles = isEmergency
    ? 'bg-[#FEF2F2] border border-[#FECACA] text-[#7F1D1D]'
    : isSafety
      ? 'bg-[#F0F6FD] border border-[#C7DCF3] text-[#0F243D]'
      : 'bg-white border border-[#DCE7F2] text-[#0F243D]';

  const hasValidMapsLink =
    Boolean(message.mapsUrl) && /^https?:\/\//i.test(message.mapsUrl!);

  return (
    <div className="flex items-start gap-2.5 sm:gap-3 animate-message-enter">
      {/* Assistant avatar */}
      <div
        className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full ${
          isEmergency
            ? 'bg-[#DC2626] text-white'
            : 'border border-[#DCE7F2] bg-white p-0.5 shadow-2xs'
        }`}
      >
        {isEmergency ? (
          <AlertTriangle className="h-4.5 w-4.5" strokeWidth={2.2} aria-hidden="true" />
        ) : (
          <img
            src={`${import.meta.env.BASE_URL}assets/aistudio/937446252_122140153257415038_8040776205223912750_n_e216c27a.jpg`}
            alt="Asistente del Dr. Julio Barrantes"
            referrerPolicy="no-referrer"
            className="h-full w-full rounded-full object-contain"
          />
        )}
      </div>

      <div className="flex min-w-0 max-w-[86%] sm:max-w-[80%] flex-col items-start">
        <div
          className={`w-full rounded-2xl rounded-tl-md px-4 py-3.5 text-[15.5px] leading-relaxed shadow-[0_1px_2px_rgba(15,36,61,0.04)] ${bubbleContainerStyles}`}
          role={isEmergency ? 'alert' : undefined}
        >
          {/* Optional semantic header */}
          {message.title && (
            <div className="mb-2 flex items-center gap-2">
              {isEmergency && (
                <AlertTriangle
                  className="h-4.5 w-4.5 shrink-0 text-[#B91C1C]"
                  aria-hidden="true"
                />
              )}
              {isSafety && (
                <ShieldAlert
                  className="h-4.5 w-4.5 shrink-0 text-[#165BB8]"
                  aria-hidden="true"
                />
              )}
              <h3
                className={`text-[15.5px] font-semibold tracking-tight ${
                  isEmergency ? 'text-[#991B1B]' : 'text-[#0F243D]'
                }`}
              >
                {message.title}
              </h3>
            </div>
          )}

          {/* Primary text */}
          <p className="whitespace-pre-line break-words">{message.text}</p>

          {/* Structured list */}
          {message.listRows && message.listRows.length > 0 && (
            <dl
              className={`mt-3 divide-y ${
                isEmergency
                  ? 'divide-[#FECACA] border-t border-[#FECACA]'
                  : 'divide-[#E8F0F8] border-t border-[#E8F0F8]'
              }`}
            >
              {message.listRows.map((row, index) => (
                <div
                  key={`${row.label}-${index}`}
                  className="py-2.5 first:pt-2.5 last:pb-0.5"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                    <dt
                      className={`font-medium ${
                        isEmergency ? 'text-[#7F1D1D]' : 'text-[#0F243D]'
                      }`}
                    >
                      {row.label}
                    </dt>
                    {row.value && (
                      <dd
                        className={`text-[15px] font-semibold tabular-nums ${
                          isEmergency ? 'text-[#B91C1C]' : 'text-[#165BB8]'
                        }`}
                      >
                        {isEmergency ? (
                          <a
                            href={`tel:${row.value.replace(/[^\d+]/g, '')}`}
                            className="inline-flex items-center gap-1 underline decoration-[#DC2626]/50 underline-offset-2 hover:text-[#7F1D1D]"
                          >
                            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{row.value}</span>
                          </a>
                        ) : (
                          row.value
                        )}
                      </dd>
                    )}
                  </div>
                  {row.detail && (
                    <dd
                      className={`mt-0.5 text-[14px] leading-snug ${
                        isEmergency ? 'text-[#991B1B]' : 'text-[#445B74]'
                      }`}
                    >
                      {row.detail}
                    </dd>
                  )}
                </div>
              ))}
            </dl>
          )}

          {/* Optional direct WhatsApp link */}
          {message.directWhatsAppLink && (
            <div className="mt-3 border-t border-[#E8F0F8] pt-3">
              <a
                href={message.directWhatsAppLink.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 py-2.5 text-[14.5px] font-semibold text-white transition-colors hover:bg-[#166534] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] sm:w-auto"
              >
                <MessageCircle className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
                <span>{message.directWhatsAppLink.label}</span>
              </a>
            </div>
          )}

          {/* Optional map link */}
          {message.mapsUrl && hasValidMapsLink && (
            <div className="mt-3 border-t border-[#E8F0F8] pt-3">
              <a
                href={message.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#EEF5FC] px-4 py-2 text-sm font-semibold text-[#124B99] transition-colors hover:bg-[#DCEBFB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#165BB8]"
              >
                <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Abrir ubicación en Google Maps</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
            </div>
          )}

          {/* Two large direct WhatsApp booking buttons */}
          {message.whatsappOptions && message.whatsappOptions.length > 0 && (
            <div className="mt-3.5 space-y-2.5 border-t border-[#E8F0F8] pt-3.5">
              {message.whatsappOptions.map((option) => (
                <a
                  key={option.id}
                  href={option.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[58px] w-full items-center gap-3 rounded-xl bg-[#15803D] px-4 py-3 text-white shadow-xs transition-colors hover:bg-[#166534] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D]"
                >
                  <MessageCircle className="h-5.5 w-5.5 shrink-0" aria-hidden="true" />
                  <span className="min-w-0 flex-1 text-left">
                    <span className="block text-[15.5px] font-semibold leading-snug">
                      {option.label}
                    </span>
                    <span className="block text-[13px] font-normal text-white/90 tabular-nums">
                      {option.subtitle}
                    </span>
                  </span>
                  <ExternalLink className="h-4 w-4 shrink-0 text-white/80" aria-hidden="true" />
                </a>
              ))}
            </div>
          )}

          {/* Quiet footnote */}
          {message.footnote && (
            <p
              className={`mt-3 border-t pt-2.5 text-[13px] leading-snug ${
                isEmergency
                  ? 'border-[#FECACA] text-[#991B1B]'
                  : 'border-[#E8F0F8] text-[#5B728A]'
              }`}
            >
              {message.footnote}
            </p>
          )}
        </div>

        {/* Inline follow-up quick replies */}
        {message.suggestedReplies && message.suggestedReplies.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-2">
            {message.suggestedReplies.map((reply) => {
              const isTaken =
                Boolean(message.picker) && Boolean(isUnavailable?.(reply));
              return (
                <button
                  key={reply}
                  type="button"
                  disabled={isTaken}
                  aria-label={isTaken ? `${reply} (ocupada)` : reply}
                  onClick={() => onSelectSuggestion(reply)}
                  className={
                    isTaken
                      ? 'min-h-[42px] cursor-not-allowed rounded-xl border border-[#E3EAF1] bg-[#F1F4F7] px-3.5 py-2 text-[14px] font-medium text-[#9AA9B8] line-through'
                      : 'min-h-[42px] rounded-xl border border-[#C7DCF3] bg-white px-3.5 py-2 text-[14px] font-medium text-[#124B99] transition-colors hover:border-[#165BB8] hover:bg-[#EEF5FC] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#165BB8]'
                  }
                >
                  {reply}
                </button>
              );
            })}
          </div>
        )}

        <span className="mt-1.5 px-1 text-xs text-[#5B728A] tabular-nums">
          Asistente · {message.timestamp}
        </span>
      </div>
    </div>
  );
}
