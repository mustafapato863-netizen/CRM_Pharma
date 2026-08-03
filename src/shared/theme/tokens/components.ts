import { elevationTokens } from "./elevation";
import { motionTokens } from "./motion";
import { radiiTokens } from "./radii";

export const componentTokens = {
  // Radius values are CSS strings because MUI's `sx` treats numeric values
  // as multipliers of theme.shape.borderRadius rather than raw pixels.
  button: { height: 40, radius: `${radiiTokens.md}px`, minTouchTarget: 44 },
  input: { height: 44, radius: `${radiiTokens.md}px` },
  card: { radius: `${radiiTokens.lg}px`, padding: 24, elevation: elevationTokens.raised },
  hero: { radius: `${radiiTokens.xl}px`, padding: 32, elevation: elevationTokens.hero },
  table: { rowHeight: 48, headerHeight: 44 },
  navigation: { itemHeight: 44, radius: `${radiiTokens.md}px` },
  transition: motionTokens.interactive,
} as const;
