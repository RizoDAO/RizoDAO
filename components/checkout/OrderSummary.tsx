import type { CartItem } from "@/store/cartStore";

const FALLBACK_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='96' fill='%23EFEBE9'%3E%3Crect width='96' height='96'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-size='28'%3E%F0%9F%A7%B4%3C/text%3E%3C/svg%3E";

export function OrderSummary({ items }: { items: CartItem[] }) {
  return (
    <div className="bg-white rounded-2xl border border-[#D7CCC8] p-5">
      <h3
        className="text-base font-semibold text-[#3E2723] mb-4"
        style={{ fontFamily: "var(--font-playfair)" }}
      >
        Resumen de compra
      </h3>
      {items.map(producto => <div key={producto.id} className="flex gap-4 mb-4">
        <div className="w-24 h-24 rounded-xl bg-[#EFEBE9] overflow-hidden flex-shrink-0">
          <img
            src={producto.imagen}
            alt={producto.nombre}
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).src = FALLBACK_IMAGE;
            }}
          />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs text-[#A1887F] mb-0.5">{producto.marca}</p>
          <h4
            className="text-sm font-semibold text-[#3E2723] leading-snug mb-2"
            style={{ fontFamily: "var(--font-playfair)" }}
          >
            {producto.nombre}
          </h4>
          <p className="text-xl font-bold text-[#8D6E63]">${producto.precioMXN * producto.quantity} MXN <span className="text-sm">x{producto.quantity}</span></p>
        </div>
      </div>)}
    </div>
  );
}
