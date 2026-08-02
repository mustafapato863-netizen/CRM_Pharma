import { z } from "zod";
import { ProductType } from "@prisma/client";

export const productDetailsSchema = z.object({
  name: z.string().min(1, "Product name is required."),
  searchName: z.string().optional().default(""),
  type: z.nativeEnum(ProductType, {
    message: "Select a valid product type.",
  }),
  unit: z.string().min(1, "Unit is required."),
  isActive: z.boolean(),
});

export const productSchema = productDetailsSchema.extend({
  code: z.string().min(1, "Product code is required."),
});

export const productSearchSchema = z.object({
  q: z.string().optional().default(""),
  type: z.string().optional().default("all"),
  status: z.string().optional().default("all"),
});
