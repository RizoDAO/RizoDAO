/**
 * Tests for store/cartStore.ts — migrated from scripts/cart.test.cjs.
 *
 * Zustand's persist middleware reads/writes localStorage. We use the
 * jsdom environment (declared below via the vitest docblock) so that
 * window and localStorage exist when the module is first imported.
 *
 * @vitest-environment jsdom
 */
import { describe, it, expect, beforeEach } from "vitest";

// ── localStorage mock ─────────────────────────────────────────────────
// jsdom provides window and localStorage — use them as-is.
// We just reference window.localStorage in our persistence tests.

import { useCartStore, catalogToCart, CartItem } from "@/store/cartStore";

// ── helpers ───────────────────────────────────────────────────────────

function makeProduct(id: string) {
  return catalogToCart({
    id,
    name: id,
    brandName: "Rizo",
    price: 10,
    tokenPrice: 5,
    imageUrl: null,
  });
}

// ── catalogToCart ─────────────────────────────────────────────────────

describe("catalogToCart", () => {
  it("maps catalog fields to cart fields", () => {
    const item = catalogToCart({
      id: "shampoo",
      name: "Shampoo Test",
      brandName: "Rizo",
      price: 10,
      tokenPrice: 5,
      imageUrl: "https://example.com/img.jpg",
    });
    expect(item.id).toBe("shampoo");
    expect(item.nombre).toBe("Shampoo Test");
    expect(item.marca).toBe("Rizo");
    expect(item.precioUSDC).toBe(10);
    expect(item.precioMXN).toBe(190); // Math.round(10 * 19)
    expect(item.tokens).toBe(5);
    expect(item.quantity).toBe(1);
    expect(item.imagen).toBe("https://example.com/img.jpg");
  });

  it("falls back to empty string when imageUrl is null", () => {
    const item = catalogToCart({ id: "x", name: "X", brandName: "B", price: 5, tokenPrice: 1, imageUrl: null });
    expect(item.imagen).toBe("");
  });
});

// ── cart operations ───────────────────────────────────────────────────

describe("cart operations", () => {
  beforeEach(() => {
    useCartStore.getState().clearCart();
    window.localStorage.clear();
  });

  it("starts with an empty cart", () => {
    expect(useCartStore.getState().items).toHaveLength(0);
  });

  it("addItem adds a product with quantity 1", () => {
    useCartStore.getState().addItem(makeProduct("a"));
    expect(useCartStore.getState().items).toHaveLength(1);
    expect(useCartStore.getState().items[0].quantity).toBe(1);
  });

  it("addItem increments quantity for an existing id", () => {
    useCartStore.getState().addItem(makeProduct("a"));
    useCartStore.getState().addItem(makeProduct("a"));
    const items = useCartStore.getState().items;
    expect(items).toHaveLength(1);
    expect(items[0].quantity).toBe(2);
  });

  it("removeItem removes the product", () => {
    useCartStore.getState().addItem(makeProduct("a"));
    useCartStore.getState().removeItem("a");
    expect(useCartStore.getState().items).toHaveLength(0);
  });

  it("clearCart empties all items", () => {
    useCartStore.getState().addItem(makeProduct("a"));
    useCartStore.getState().addItem(makeProduct("b"));
    useCartStore.getState().clearCart();
    expect(useCartStore.getState().items).toHaveLength(0);
  });

  it("updateQuantity changes the quantity", () => {
    useCartStore.getState().addItem(makeProduct("a"));
    useCartStore.getState().updateQuantity("a", 5);
    expect(useCartStore.getState().items[0].quantity).toBe(5);
  });

  it("updateQuantity(id, 0) removes the item", () => {
    useCartStore.getState().addItem(makeProduct("a"));
    useCartStore.getState().updateQuantity("a", 0);
    expect(useCartStore.getState().items).toHaveLength(0);
  });

  it("updateQuantity ignores NaN", () => {
    useCartStore.getState().addItem(makeProduct("a"));
    useCartStore.getState().updateQuantity("a", 3);
    useCartStore.getState().updateQuantity("a", NaN);
    expect(useCartStore.getState().items[0].quantity).toBe(3);
  });

  it("updateQuantity ignores negative values", () => {
    useCartStore.getState().addItem(makeProduct("a"));
    useCartStore.getState().updateQuantity("a", 3);
    useCartStore.getState().updateQuantity("a", -1);
    expect(useCartStore.getState().items[0].quantity).toBe(3);
  });

  it("updateQuantity ignores floats", () => {
    useCartStore.getState().addItem(makeProduct("a"));
    useCartStore.getState().updateQuantity("a", 3);
    useCartStore.getState().updateQuantity("a", 1.5);
    expect(useCartStore.getState().items[0].quantity).toBe(3);
  });
});

// ── addItems (batch merge) ────────────────────────────────────────────

describe("addItems – batch merge", () => {
  beforeEach(() => {
    useCartStore.getState().clearCart();
    window.localStorage.clear();
  });

  it("merges atomically and fires a single notification", () => {
    useCartStore.getState().addItem(makeProduct("existing"));
    let notifications = 0;
    const unsubscribe = useCartStore.subscribe(() => notifications++);
    useCartStore.getState().addItems([makeProduct("a"), makeProduct("b"), makeProduct("a")]);
    unsubscribe();
    expect(notifications).toBe(1);
  });

  it("preserves existing products and accumulates quantities", () => {
    useCartStore.getState().addItem(makeProduct("existing"));
    useCartStore.getState().addItems([makeProduct("a"), makeProduct("b"), makeProduct("a")]);
    const items = useCartStore.getState().items;
    expect(items.map(({ id, quantity }) => [id, quantity])).toEqual([
      ["existing", 1],
      ["a", 2],
      ["b", 1],
    ]);
  });

  it("computes the correct MXN total", () => {
    useCartStore.getState().addItem(makeProduct("existing"));
    useCartStore.getState().addItems([makeProduct("a"), makeProduct("b"), makeProduct("a")]);
    const total = useCartStore.getState().items.reduce(
      (sum, item) => sum + item.precioMXN * item.quantity,
      0
    );
    // 4 items × 190 MXN each = 760
    expect(total).toBe(760);
  });

  it("ignores items with invalid quantities (0, negative, float)", () => {
    const invalid: CartItem[] = [
      { ...makeProduct("bad1"), quantity: 0 },
      { ...makeProduct("bad2"), quantity: -1 },
      { ...makeProduct("bad3"), quantity: 1.5 },
    ];
    useCartStore.getState().addItems(invalid);
    expect(useCartStore.getState().items).toHaveLength(0);
  });
});

// ── persistence ───────────────────────────────────────────────────────

describe("persistence", () => {
  beforeEach(() => {
    useCartStore.getState().clearCart();
    window.localStorage.clear();
  });

  it("persists items to localStorage", () => {
    useCartStore.getState().addItem(makeProduct("a"));
    expect(window.localStorage.getItem("cart-storage")).not.toBeNull();
  });

  it("restores cart after rehydrate", () => {
    useCartStore.getState().addItems([makeProduct("a"), { ...makeProduct("b"), quantity: 3 }]);
    const saved = window.localStorage.getItem("cart-storage")!;
    useCartStore.getState().clearCart();
    window.localStorage.setItem("cart-storage", saved);
    useCartStore.persist.rehydrate();
    expect(useCartStore.getState().items).toHaveLength(2);
  });

  it("migrates legacy productoSeleccionado to a cart line", () => {
    window.localStorage.setItem(
      "cart-storage",
      JSON.stringify({ version: 0, state: { productoSeleccionado: makeProduct("legacy") } })
    );
    useCartStore.persist.rehydrate();
    expect(useCartStore.getState().items).toEqual([makeProduct("legacy")]);
  });
});

// ── pagoExitoso ───────────────────────────────────────────────────────

describe("pagoExitoso", () => {
  beforeEach(() => {
    useCartStore.getState().clearCart();
    useCartStore.getState().setPagoExitoso(null);
  });

  it("starts as null", () => {
    expect(useCartStore.getState().pagoExitoso).toBeNull();
  });

  it("stores payment result after setPagoExitoso", () => {
    useCartStore.getState().setPagoExitoso({
      txHash: "hash123",
      txOnChain: true,
      producto: "shampoo",
      precioMXN: 190,
      tokens: 5,
    });
    expect(useCartStore.getState().pagoExitoso?.txHash).toBe("hash123");
  });

  it("survives clearCart", () => {
    useCartStore.getState().addItem(makeProduct("a"));
    useCartStore.getState().setPagoExitoso({
      txHash: "test",
      txOnChain: false,
      producto: "a",
      precioMXN: 190,
      tokens: 5,
    });
    useCartStore.getState().clearCart();
    expect(useCartStore.getState().items).toHaveLength(0);
    expect(useCartStore.getState().pagoExitoso?.txHash).toBe("test");
  });
});
