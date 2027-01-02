import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Format a number as BRL currency (R$ 1.234,56). */
export function formatCurrency(value: number): string {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function imageFromClipboard(e: { clipboardData: DataTransfer }): File | null {
  const file = e.clipboardData.files[0];
  return file && file.type.startsWith("image/") ? file : null;
}
