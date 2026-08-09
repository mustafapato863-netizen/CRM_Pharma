import Image from "next/image";
import { Box } from "@mui/material";
import { sapphireClinicalColors } from "@/shared/theme/tokens";

export type BrandLogoVariant = "lockup" | "mark";

type BrandLogoProps = {
  variant?: BrandLogoVariant;
  width?: number | string;
  height?: number | string;
  alt?: string;
  priority?: boolean;
};

const assets = {
  lockup: {
    src: "/brand/zgen-user-lockup.png",
    width: 968,
    height: 395,
  },
  mark: {
    src: "/brand/zgen-user-mark.png",
    width: 459,
    height: 395,
  },
} as const;

export function BrandLogo({
  variant = "lockup",
  width,
  height,
  alt = "ZGen multi-industry business platform",
  priority = false,
}: BrandLogoProps) {
  const asset = assets[variant];

  return (
    <Box
      sx={{
        position: "relative",
        display: "inline-flex",
        flex: "0 1 auto",
        minWidth: 0,
        maxWidth: "100%",
        width: width ?? asset.width,
        height: height ?? asset.height,
        boxSizing: "border-box",
        overflow: "hidden",
        borderRadius: variant === "lockup" ? 1.5 : 1,
        backgroundColor: "transparent",
        boxShadow:
          variant === "lockup"
            ? `0 8px 22px color-mix(in srgb, ${sapphireClinicalColors.brand.primary.main} 16%, transparent)`
            : "none",
      }}
    >
      <Image
        src={asset.src}
        alt={alt}
        fill
        priority={priority}
        sizes={variant === "lockup" ? "(max-width: 600px) 220px, 320px" : "48px"}
        style={{ objectFit: "contain", display: "block" }}
      />
    </Box>
  );
}

const industryAccentKeys = [
  "pharmacy",
  "foodManufacturing",
  "generalManufacturing",
  "wholesale",
  "retail",
  "restaurant",
  "general",
] as const;

export function BrandSpectrum() {
  return (
    <Box
      component="span"
      aria-hidden="true"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: 0.65,
        height: 8,
      }}
    >
      {industryAccentKeys.map((key) => (
        <Box
          key={key}
          component="span"
          sx={{
            width: 22,
            height: 4,
            borderRadius: 999,
            backgroundColor: sapphireClinicalColors.industries[key].main,
            boxShadow: `0 0 12px color-mix(in srgb, ${sapphireClinicalColors.industries[key].main} 30%, transparent)`,
          }}
        />
      ))}
    </Box>
  );
}
