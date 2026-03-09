# Product Catalog – Practice Starter

A **minimal** project to practice how **products**, **options**, **materials**, and **pricing** connect in one clear flow. No backend, no Firebase—just a small React app with a single source of truth for pricing.

## Run it

```bash
npm install
npm run dev
```

Open the app, pick a product, change options, and watch the price update. All price logic lives in **one place**: `src/domain/pricing.ts`.

---

## How it’s structured

```
src/
  domain/           ← "Back-end" style layer (no UI)
    types.ts        ← What is a Product, Option, Material, Selections
    data/
      products.ts   ← Which products exist, which option keys they use
      materials.ts  ← Shared material library
      options.ts    ← Option definitions (size, material, quantity) + links to materials
    pricing.ts      ← ONE function: computePrice(product, selections) → total + breakdown
    index.ts        ← Barrel export
  components/       ← UI only: display data, call domain
  App.tsx
  main.tsx
```

**Data flow:**

1. **Products** define `optionKeys` (e.g. `["size", "material", "quantity"]`).
2. **Options** are defined once in `options.ts`; `material` options use the **materials** array.
3. User choices are stored as **Selections** (e.g. `{ size: "8.5x11", material: "mat-80", quantity: "500" }`).
4. **Pricing** is only in `pricing.ts`: it takes `(product, selections)` and returns `{ total, breakdown }`. The UI never does math.

---

## What to try next (practice)

- Add a **third product** with different options (e.g. "Sided": single/double with different modifiers).
- Add a **quantity tier** so price per unit goes down at 500+ (change `pricing.ts` only).
- Introduce a **new option type** (e.g. "finish": none / gloss / matte) and wire it in `options.ts` and `pricing.ts`.
- Replace `products.ts` / `materials.ts` with **JSON files** and load them in the same shape—same types, same `computePrice`, so you see how "data source" can change without breaking the flow.
- Later: imagine moving `domain/` + `computePrice` to a **small backend** (e.g. Cloud Function); the UI would only send `productId` + `selections` and get back `{ total, breakdown }`.

---

## Translating back to your main project

- **Domain first:** Write down Product, Option, Material, PricingRule in one `types` (or doc). Who references whom?
- **One pricing function:** Where does "base + size + material + quantity tier" live? Aim for one module or backend endpoint, not scattered in the UI.
- **Options and materials:** Either options reference a material library (like here) or they’re inline; pick one and keep it consistent.
- **UI:** Only displays options and selections and calls something like `getPrice(productId, selections)`; it doesn’t implement the rules.

This starter is deliberately tiny so you can see the whole path: **data → options → selections → one pricing function → UI**. Once that feels clear, you can map the same ideas onto your real catalog and Firebase.
