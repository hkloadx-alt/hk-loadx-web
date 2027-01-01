/**
 * HK LOADX mobile design tokens.
 * Shared visual foundation for Android and iOS; presentation only.
 * Keep semantic states distinct from workflow/authorization decisions.
 */
export const HKX_COLORS = {
  navy: "#071426",
  navyDeep: "#050E1B",
  panel: "#10233B",
  panelElevated: "#142B45",
  panelSoft: "#0B1B2D",
  gold: "#D4AF57",
  goldLight: "#F0D58B",
  electricBlue: "#36B8F4",
  electricBlueSoft: "#163D58",
  textPrimary: "#FFFFFF",
  textSecondary: "#B6C0CD",
  textMuted: "#8798AA",
  success: "#70D6A0",
  warning: "#F3D27A",
  danger: "#FF9B91",
  info: "#7CCBFA",
  borderSubtle: "#D4AF5720",
  borderDefault: "#D4AF5730",
  borderStrong: "#D4AF5745",
} as const;

export const HKX_SPACE = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
} as const;

export const HKX_RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
} as const;

export const HKX_MOTION = {
  quickMs: 140,
  standardMs: 220,
  emphasisMs: 320,
} as const;

// Compatibility aliases keep the existing App.tsx styles stable.
export const GOLD = HKX_COLORS.gold;
export const NAVY = HKX_COLORS.navy;
export const PANEL = HKX_COLORS.panel;
