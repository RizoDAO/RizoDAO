"use client";
import Link from "next/link";
import { useState } from "react";
import { useAccesly } from "accesly";
import AuthModal from "@/components/layout/AuthModal";
import { useSession, signOut } from "next-auth/react";
import { ShoppingCart } from "lucide-react";
import { useCartStore } from "@/store/cartStore";

const linksBase = [
  { label: "Comunidad", href: "/comunidad" },
  { label: "Tienda", href: "/tienda" },
  { label: "Diagnóstico", href: "/diagnostico" },
  { label: "Profesionales", href: "/estilistas" },
];

const linksAuth = [
  { label: "Mi perfil",    href: "/perfil" },
  { label: "Recompensas",  href: "/recompensas" },
  { label: "Mi agenda",    href: "/agenda" },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const { wallet, disconnect } = useAccesly();
  const { data: session } = useSession();

  const estaLogueado = !!wallet || !!session?.user;
  const userInicial = wallet?.email?.[0]?.toUpperCase()
    || session?.user?.name?.[0]?.toUpperCase()
    || "U";
  const cartCount = useCartStore(
    (state) =>
      state.items.reduce((sum, item) => sum + item.quantity, 0)
  );

  const handleDesconectar = () => {
    setDropdownOpen(false);
    if (wallet) disconnect();
    if (session?.user) signOut({ callbackUrl: "/" });
  };

  return (
    <>
      <nav aria-label="Principal" className="w-full bg-[#FAF8F5] border-b border-[#D7CCC8] sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">

          {/* Logo */}
          <Link href="/" aria-label="RIZO, inicio" className="flex items-center gap-2">
            <span aria-hidden="true" className="text-[#8D6E63] text-lg">◎</span>
            <span className="text-xl font-bold text-[#3E2723] tracking-tight"
              style={{ fontFamily: "var(--font-playfair)" }}>
              RIZO
            </span>
          </Link>

          {/* Links desktop */}
          <div className="hidden md:flex items-center gap-8">
            {linksBase.map((item) => (
              <Link key={item.label} href={item.href}
                className="text-sm text-[#4E342E] hover:text-[#8D6E63] transition-colors">
                {item.label}
              </Link>
            ))}
            {estaLogueado && linksAuth.map((item) => (
              <Link key={item.label} href={item.href}
                className="text-sm text-[#4E342E] hover:text-[#8D6E63] transition-colors">
                {item.label}
              </Link>
            ))}
          </div>

          {/* Derecha */}
          <div className="hidden md:flex items-center gap-3">
            {/* Cart icon */}
            <Link href="/carrito"
              aria-label={cartCount > 0 ? `Carrito, ${cartCount} productos` : "Carrito"}
              className="relative w-10 h-10 flex items-center justify-center rounded-full text-[#4E342E] hover:text-[#8D6E63] transition-colors">
              <ShoppingCart className="w-5 h-5" aria-hidden="true" />
              {cartCount > 0 && (
                <span aria-hidden="true" className="absolute top-0 right-0 w-4 h-4 rounded-full bg-[#8D6E63] text-white text-[9px] font-bold flex items-center justify-center">
                  {cartCount > 9 ? "9+" : cartCount}
                </span>
              )}
            </Link>
            {estaLogueado ? (
              <div className="relative">
                <button
                  onClick={() => setDropdownOpen((o) => !o)}
                  aria-label="Menú de usuario"
                  aria-expanded={dropdownOpen}
                  className="w-8 h-8 rounded-full bg-[#8D6E63] flex items-center justify-center cursor-pointer">
                  <span aria-hidden="true" className="text-xs font-bold text-white">{userInicial}</span>
                </button>
                {dropdownOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setDropdownOpen(false)} />
                    <div className="absolute right-0 top-10 bg-white border border-[#D7CCC8] rounded-xl shadow-md py-2 min-w-44 z-50">
                      <div className="px-4 py-2 border-b border-[#FAF8F5] mb-1">
                        <p className="text-xs font-semibold text-[#3E2723]">
                          {session?.user?.name || wallet?.email?.split("@")[0] || "Usuario"}
                        </p>
                        <p className="text-xs text-[#7D645C]">
                          {session?.user?.email || wallet?.email || ""}
                        </p>
                      </div>
                      <button onClick={handleDesconectar}
                        className="w-full text-left px-4 py-2 text-xs text-[#8D6E63] hover:bg-[#EFEBE9]">
                        Cerrar sesion
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <button onClick={() => setModalOpen(true)}
                className="text-sm bg-[#8D6E63] text-white px-5 py-2 rounded-full hover:bg-[#6D4C41] transition-colors">
                Entrar
              </button>
            )}
          </div>

          {/* Menú móvil — hamburguesa */}
          <button className="md:hidden w-10 h-10 -mr-2 flex items-center justify-center rounded-full text-[#4E342E]"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={menuOpen}
            aria-controls="menu-movil">
            <span aria-hidden="true">{menuOpen ? "✕" : "☰"}</span>
          </button>
        </div>

        {/* Menú móvil desplegable */}
        {menuOpen && (
          <div id="menu-movil" className="md:hidden bg-[#FAF8F5] border-t border-[#D7CCC8] px-6 py-4 flex flex-col gap-4">
            {linksBase.map((item) => (
              <Link key={item.label} href={item.href}
                className="text-sm text-[#4E342E]"
                onClick={() => setMenuOpen(false)}>
                {item.label}
              </Link>
            ))}
            {estaLogueado && linksAuth.map((item) => (
              <Link key={item.label} href={item.href}
                className="text-sm text-[#4E342E]"
                onClick={() => setMenuOpen(false)}>
                {item.label}
              </Link>
            ))}
            {estaLogueado ? (
              <button onClick={handleDesconectar}
                className="text-sm text-[#6D4C41] text-left">
                Cerrar sesion
              </button>
            ) : (
              <button onClick={() => { setMenuOpen(false); setModalOpen(true); }}
                className="text-sm bg-[#8D6E63] text-white px-5 py-2 rounded-full text-center">
                Entrar
              </button>
            )}
            <Link href="/carrito" onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2 text-sm text-[#4E342E]">
              <ShoppingCart className="w-4 h-4" aria-hidden="true" />
              Carrito {cartCount > 0 && <span className="bg-[#8D6E63] text-white text-xs px-1.5 py-0.5 rounded-full">{cartCount}</span>}
            </Link>
          </div>
        )}
      </nav>

      {modalOpen && <AuthModal onClose={() => setModalOpen(false)} />}
    </>
  );
}
