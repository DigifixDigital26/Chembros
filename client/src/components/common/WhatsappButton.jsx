import { MessageCircle } from 'lucide-react';

const WhatsAppButton = () => {
  const WHATSAPP_NUMBER = import.meta.env.VITE_WHATSAPP_NUMBER;

  const message = encodeURIComponent(
    'Hello Chembros, I would like to know more about your products.'
  );

  if (!WHATSAPP_NUMBER) {
    console.error('WhatsApp number is missing from environment variables');
    return null;
  }

  const cleanNumber = WHATSAPP_NUMBER.replace(/\D/g, '');

  const whatsappLink = `https://wa.me/${cleanNumber}?text=${message}`;

  return (
    <a
      href={whatsappLink}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Chembros on WhatsApp"
      className="fixed bottom-6 right-6 z-[9999] group flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg shadow-green-900/20 transition-all duration-300 hover:scale-110 hover:shadow-xl hover:shadow-green-900/30 active:scale-95"
    >
      <MessageCircle size={28} strokeWidth={2.2} />

      <span className="pointer-events-none absolute right-[70px] whitespace-nowrap rounded-lg bg-white px-4 py-2 text-sm font-semibold text-gray-800 opacity-0 shadow-lg transition-all duration-300 group-hover:opacity-100">
        Chat with our team
        <span className="absolute right-[-5px] top-1/2 h-3 w-3 -translate-y-1/2 rotate-45 bg-white" />
      </span>
    </a>
  );
};

export default WhatsAppButton;