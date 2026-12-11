import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { DEFAULT_WHATSAPP_TEXT, WHATSAPP_NUMBER } from "@/lib/brand";

export function WhatsAppButton({ text = DEFAULT_WHATSAPP_TEXT, aboveBar = false }: { text?: string; aboveBar?: boolean }) {
  return (
    <a
      href={buildWhatsAppUrl(WHATSAPP_NUMBER, text)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Écrire sur WhatsApp"
      className={`fixed right-5 z-50 ${aboveBar ? "bottom-24 md:bottom-28" : "bottom-6 md:bottom-8"} flex h-14 w-14 items-center justify-center rounded-full border border-champagne/40 bg-graphite/90 text-champagne shadow-lg backdrop-blur transition hover:border-champagne hover:bg-smoke md:right-8`}
    >
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
        <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.8-1.2.2-.6.2-1.1.1-1.2l-.5-.2Z" />
      </svg>
    </a>
  );
}
