import type { CardThemePreset } from "@/types/expense";

export interface CardThemeConfig {
  id: CardThemePreset;
  name: string;
  background: string;
  swatch: string;
  isLight: boolean;
  accentBorder: string;
}

export const CARD_THEMES: Record<Exclude<CardThemePreset, "custom">, CardThemeConfig> = {
  pearl: {
    id: "pearl",
    name: "Pearl Frost",
    background: "linear-gradient(135deg, #FFFFFF 0%, #F4F5F8 55%, #ECE9FE 100%)",
    swatch: "#F3F2FA",
    isLight: true,
    accentBorder: "rgba(108, 71, 255, 0.14)",
  },
  violet: {
    id: "violet",
    name: "Royal Violet",
    background: "linear-gradient(135deg, #7C5DFA 0%, #5B3DF5 50%, #3E24B8 100%)",
    swatch: "#6C47FF",
    isLight: false,
    accentBorder: "rgba(255, 255, 255, 0.18)",
  },
  obsidian: {
    id: "obsidian",
    name: "Midnight Slate",
    background: "linear-gradient(135deg, #272B3A 0%, #161822 60%, #0D0E14 100%)",
    swatch: "#1B1E29",
    isLight: false,
    accentBorder: "rgba(255, 255, 255, 0.14)",
  },
  emerald: {
    id: "emerald",
    name: "Emerald Mint",
    background: "linear-gradient(135deg, #10B981 0%, #059669 55%, #065F46 100%)",
    swatch: "#059669",
    isLight: false,
    accentBorder: "rgba(255, 255, 255, 0.18)",
  },
  ocean: {
    id: "ocean",
    name: "Ocean Sapphire",
    background: "linear-gradient(135deg, #3B82F6 0%, #1D4ED8 55%, #1E3A8A 100%)",
    swatch: "#2563EB",
    isLight: false,
    accentBorder: "rgba(255, 255, 255, 0.18)",
  },
  coral: {
    id: "coral",
    name: "Sunset Coral",
    background: "linear-gradient(135deg, #FB7185 0%, #F43F5E 48%, #BE123C 100%)",
    swatch: "#F43F5E",
    isLight: false,
    accentBorder: "rgba(255, 255, 255, 0.18)",
  },
  gold: {
    id: "gold",
    name: "Champagne Gold",
    background: "linear-gradient(135deg, #FEF3C7 0%, #FDE68A 55%, #F59E0B 100%)",
    swatch: "#F59E0B",
    isLight: true,
    accentBorder: "rgba(146, 64, 14, 0.18)",
  },
};

function isHexLight(hex: string): boolean {
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6 && clean.length !== 3) return false;
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return false;
  // Relative luminance heuristic
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.65;
}

export function resolveCardTheme(
  preset: CardThemePreset,
  customColor?: string
): CardThemeConfig {
  if (preset === "custom" && customColor) {
    const light = isHexLight(customColor);
    return {
      id: "custom",
      name: "Custom",
      background: `linear-gradient(135deg, ${customColor} 0%, ${customColor}dd 100%)`,
      swatch: customColor,
      isLight: light,
      accentBorder: light ? "rgba(15, 23, 42, 0.14)" : "rgba(255, 255, 255, 0.2)",
    };
  }
  return CARD_THEMES[preset === "custom" ? "violet" : preset] ?? CARD_THEMES.pearl;
}
