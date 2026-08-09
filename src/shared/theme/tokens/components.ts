import { elevationTokens } from "./elevation";
import { motionTokens } from "./motion";
import { radiiTokens } from "./radii";

export const componentTokens = {
  // Radius values are CSS strings because MUI's `sx` treats numeric values
  // as multipliers of theme.shape.borderRadius rather than raw pixels.
  button: { height: 44, radius: `${radiiTokens.md}px`, minTouchTarget: 44 },
  input: { height: 44, radius: `${radiiTokens.md}px`, gap: 12 },
  card: { radius: `${radiiTokens.lg}px`, padding: 24, compactPadding: 16, elevation: elevationTokens.raised },
  hero: { radius: `${radiiTokens.xl}px`, padding: 32, elevation: elevationTokens.hero },
  filter: { radius: `${radiiTokens.lg}px`, padding: 20, gap: 16 },
  section: { radius: `${radiiTokens.lg}px`, headerPadding: 20, contentPadding: 24 },
  actionBar: { radius: `${radiiTokens.lg}px`, padding: 16, elevation: elevationTokens.sticky },
  table: { rowHeight: 52, headerHeight: 44, compactRowHeight: 44 },
  navigation: { itemHeight: 44, radius: `${radiiTokens.md}px` },
  transition: motionTokens.interactive,
} as const;
