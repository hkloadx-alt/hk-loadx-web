"use client";

const HK_LOADX_WHATSAPP = "918830599625";

export default function WhatsAppChatLink({ message, label = "Chat with HK LOADX on WhatsApp" }: { message: string; label?: string }) {
  const href = `https://wa.me/${HK_LOADX_WHATSAPP}?text=${encodeURIComponent(message)}`;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex w-full items-center justify-center rounded-xl border border-emerald-400/50 bg-emerald-500/10 px-4 py-3 text-center text-sm font-bold text-emerald-200 transition hover:bg-emerald-500/20">
      {label}
    </a>
  );
}
