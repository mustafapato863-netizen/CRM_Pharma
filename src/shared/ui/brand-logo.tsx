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
    src: "/brand/zainx-lockup.png",
    width: 900,
    height: 179,
  },
  mark: {
    src: "/brand/zainx-mark.png",
    width: 512,
    height: 371,
  },
} as const;

export function BrandLogo({
  variant = "lockup",
  width,
  height,
  alt = "ZainX — smarter business. One system.",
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
        borderRadius: 0,
        backgroundColor: "transparent",
        boxShadow: "none",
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
      {variant === "lockup" ? (
        <Box
          component="span"
          aria-hidden="true"
          className="zainx-dark-lockup"
          sx={{
            position: "absolute",
            inset: 0,
            display: "none",
            alignItems: "center",
            gap: 1.25,
            px: 0.5,
            color: "#F8FAFC",
            zIndex: 1,
            backgroundColor: "#0D1B3D",
            fontFamily: '"Sora", "Segoe UI", sans-serif',
            fontSize: "clamp(1.05rem, 2.5vw, 1.45rem)",
            fontWeight: 700,
            letterSpacing: "-0.055em",
            lineHeight: 1,
            whiteSpace: "nowrap",
            "[data-mui-color-scheme='dark'] &": { display: "flex" },
          }}
        >
          <Box
            component="span"
            sx={{
              position: "relative",
              flex: "0 0 auto",
              width: "25%",
              maxWidth: 52,
              aspectRatio: "512 / 371",
            }}
          >
            <Image
              src={assets.mark.src}
              alt=""
              fill
              sizes="52px"
              style={{ objectFit: "contain" }}
            />
          </Box>
          <Box component="span">
            Zain<span style={{ color: "#00E0C6" }}>X</span>
          </Box>
        </Box>
      ) : null}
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
