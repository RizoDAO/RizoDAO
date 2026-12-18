import { ArrowLeft } from "lucide-react";

export function CheckoutHeader({ onBack }: { onBack: () => void }) {
  return (
    <header className="bg-white border-b border-[#D7CCC8] px-6 py-4 sticky top-0 z-10">
      <div className="max-w-lg mx-auto flex items-center gap-3">
        <button
          onClick={onBack}
          className="w-8 h-8 rounded-full border border-[#D7CCC8] flex items-center justify-center hover:bg-[#EFEBE9] transition-colors"
        >
          <ArrowLeft className="w-4 h-4 text-[#6D4C41]" />
        </button>
        <h1
          className="text-lg font-semibold text-[#3E2723]"
          style={{ fontFamily: "var(--font-playfair)" }}
        >
          Confirmar compra
        </h1>
      </div>
    </header>
  );
}
