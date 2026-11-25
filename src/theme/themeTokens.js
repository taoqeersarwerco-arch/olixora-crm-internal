/**
 * OlixoraCRM — Centralized Presentation Theme Tokens (UI-Only)
 *
 * Strict architectural boundary:
 * This module governs ONLY visual presentation tokens (colors, borders, shadows).
 * Zero backend services, API calls, database schemas, or business logic are altered.
 *
 * Three-Color Design Contract:
 * 1. Crema Ivory (#FDFBF7) — Whole CRM background & warm surface hierarchy
 * 2. Pine Velvet (#163E2B) — Primary buttons & all headings / primary ink
 * 3. Coral Rocket (#FF6F59) — Exclusively for graphs, indications, and icons
 */

export const OLIXORA_THEME = Object.freeze({
  cremaIvory: {
    canvas: '#FDFBF7',
    surfaceSoft: '#F7F3EA',
    surfaceElevated: '#FFFDF9',
    border: '#E6DFD1',
    borderHover: '#D4CBB8',
  },
  pineVelvet: {
    primary: '#163E2B',
    hover: '#0F2B1D',
    dark: '#0B2217',
    soft: '#E8F0EC',
    inkSoft: '#2F4C3D',
    inkMuted: '#6B8074',
  },
  coralRocket: {
    primary: '#FF6F59',
    hover: '#E65A45',
    soft: '#FFEBE7',
    border: '#FFC6BC',
  },
});

export default OLIXORA_THEME;
