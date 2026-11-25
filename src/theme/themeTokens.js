/**
 * OlixoraCRM — Centralized Presentation Theme Tokens (UI-Only)
 *
 * Three-Color Design Contract:
 * 1. Crema Ivory (#FDFBF7) — Whole CRM canvas, elevated cards (#FFFFFF), soft trays (#F5EFE4)
 * 2. Pine Velvet (#163E2B) — Primary buttons & all headings / KPI hero numbers
 * 3. Coral Rocket (#FF6F59) — Exclusively for graphs, indications, and icons
 *
 * Body copy uses warm neutral espresso-stone (#5C584F / #8C857B) so Pine Velvet
 * headings and KPI numbers visibly anchor every screen.
 */

export const OLIXORA_THEME = Object.freeze({
  cremaIvory: {
    canvas: '#FDFBF7',
    surfaceSoft: '#F5EFE4',
    surfaceElevated: '#FFFFFF',
    border: '#E2D9C8',
    borderHover: '#CFC4AE',
  },
  pineVelvet: {
    primary: '#163E2B',
    hover: '#0F2B1D',
    dark: '#0B2217',
    soft: '#E8F0EC',
    inkBody: '#5C584F',
    inkMuted: '#8C857B',
  },
  coralRocket: {
    primary: '#FF6F59',
    hover: '#E65A45',
    soft: '#FFEBE7',
    border: '#FFC6BC',
  },
});

export default OLIXORA_THEME;
