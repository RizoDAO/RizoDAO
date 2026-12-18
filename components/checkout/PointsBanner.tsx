export function PointsBanner({ totalTokens }: { totalTokens: number }) {
  return (
    <div className="bg-gradient-to-br from-[#EFEBE9] to-[#D7CCC8] rounded-2xl p-5 border border-[#BCAAA4]">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-[#6D4C41] mb-1">Ganarás en esta compra</p>
          <p
            className="text-2xl font-bold text-[#8D6E63]"
            style={{ fontFamily: "var(--font-playfair)" }}
          >
            +{totalTokens} puntos RIZO
          </p>
          <p className="text-xs text-[#A1887F] mt-0.5">
            500 puntos = 10% · 1,000 puntos = envio gratis
          </p>
        </div>
        <span className="text-4xl">🎁</span>
      </div>
    </div>
  );
}
