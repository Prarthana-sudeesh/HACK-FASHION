// The studio's print library: original, hand-drawn SVG prints coloured by the
// current room's theme. Used for room banners, cards, swatches and the backdrop.

export const PRINTS = [
  { id: "leopard", name: "Leopard" },
  { id: "cheetah", name: "Cheetah" },
  { id: "zebra", name: "Zebra" },
  { id: "snakeskin", name: "Snakeskin" },
  { id: "polka", name: "Polka dot" },
  { id: "gingham", name: "Gingham" },
  { id: "tartan", name: "Tartan flannel" },
  { id: "houndstooth", name: "Houndstooth" },
  { id: "windowpane", name: "Windowpane check" },
  { id: "breton", name: "Breton stripe" },
  { id: "pinstripe", name: "Pinstripe" },
  { id: "herringbone", name: "Herringbone" },
  { id: "chevron", name: "Chevron" },
  { id: "argyle", name: "Argyle" },
  { id: "floral", name: "Ditsy floral" },
  { id: "denim", name: "Denim twill" },
] as const;

export type PrintId = (typeof PRINTS)[number]["id"];

export const isPrintId = (v: unknown): v is PrintId => PRINTS.some((p) => p.id === v);
export const printName = (id: PrintId) => PRINTS.find((p) => p.id === id)?.name ?? id;
