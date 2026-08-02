"use server";

import { revalidatePath } from "next/cache";
import { Prisma, ProductType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { requirePermission } from "@/lib/permissions";
import { productDetailsSchema } from "../schemas/product.schema";
import { nextProductCodeFromCodes } from "../utils/code";

async function ensureProductsAccess(
  permission: "productsView" | "productsCreate" | "productsEdit" | "productsDelete"
) {
  const session = await auth();
  await requirePermission(session, permission);
  return session;
}

export async function createProductAction(_: unknown, formData: FormData) {
  await ensureProductsAccess("productsCreate");
  const parsed = productDetailsSchema.safeParse({
    name: String(formData.get("name") ?? ""),
    searchName: String(formData.get("searchName") ?? ""),
    type: String(formData.get("type") ?? ""),
    unit: String(formData.get("unit") ?? ""),
    isActive: formData.get("isActive") === "on",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid product data." };
  }

  const searchName = (parsed.data.searchName || parsed.data.name).trim().replace(/\s+/g, " ").toLowerCase();

  try {
    await prisma.$transaction(async (tx) => {
      const code = await reserveNextProductCode(tx);

      await tx.product.create({
        data: {
          code,
          name: parsed.data.name,
          searchName,
          type: parsed.data.type as ProductType,
          unit: parsed.data.unit,
          isActive: parsed.data.isActive,
        },
      });
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: "Product code must be unique." };
    }
    throw error;
  }

  revalidatePath("/products");
  return { success: true };
}

export async function updateProductAction(_: unknown, formData: FormData) {
  await ensureProductsAccess("productsEdit");
  const id = String(formData.get("id") ?? "");
  const parsed = productDetailsSchema.safeParse({
    name: String(formData.get("name") ?? ""),
    searchName: String(formData.get("searchName") ?? ""),
    type: String(formData.get("type") ?? ""),
    unit: String(formData.get("unit") ?? ""),
    isActive: formData.get("isActive") === "on",
  });

  if (!id) return { error: "Product id is required." };
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid product data." };
  }

  try {
    await prisma.product.update({
      where: { id },
      data: {
        name: parsed.data.name,
        searchName: (parsed.data.searchName || parsed.data.name).trim().replace(/\s+/g, " ").toLowerCase(),
        type: parsed.data.type as ProductType,
        unit: parsed.data.unit,
        isActive: parsed.data.isActive,
      },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: "Product code must be unique." };
    }
    throw error;
  }

  revalidatePath("/products");
  revalidatePath(`/products/${id}/edit`);
  return { success: true };
}

export async function deleteProductAction(formData: FormData) {
  await ensureProductsAccess("productsDelete");
  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Product id is required." };

  await prisma.product.update({
    where: { id },
    data: { isActive: false },
  });

  revalidatePath("/products");
  return { success: true };
}

async function reserveNextProductCode(tx: Prisma.TransactionClient) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('pharmacy-crm:product-code'))`;

  const existingProducts = await tx.product.findMany({
    where: { code: { startsWith: "PRD-" } },
    select: { code: true },
  });

  return nextProductCodeFromCodes(existingProducts.map((product) => product.code));
}
