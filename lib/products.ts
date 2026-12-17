import type { Product } from "./product-types";
import { filsToKwd, serviceFeeFils } from "./money";
import { multiplyFilsByQuantity, quantityToMilli } from "./metal-units";
export type { Product } from "./product-types";

export class ProductRequestError extends Error {
 constructor(public status: number) { super("Products could not be loaded."); }
}
async function request<T>(path: string, signal?: AbortSignal): Promise<T> {
 const response = await fetch(path, { signal, cache: "no-store" });
 if (!response.ok) throw new ProductRequestError(response.status);
 return response.json();
}
export function getProducts(signal?: AbortSignal): Promise<Product[]> {
 return request("/api/products", signal);
}
export function getProduct(id: string, signal?: AbortSignal): Promise<Product> {
 return request(`/api/products/${encodeURIComponent(id)}`, signal);
}
// Same maths as the server checkout: unit price in fils × quantity, then the percentage fee.
export function giftPricing(lines: Array<{ price: number; quantity: number }>) {
 const subtotalFils = lines.reduce((sum, line) => quantityToMilli(line.quantity) === null ? sum : sum + multiplyFilsByQuantity(Math.round(line.price * 1000), line.quantity), 0);
 const feeFils = serviceFeeFils(subtotalFils);
 return { subtotal: filsToKwd(subtotalFils), fee: filsToKwd(feeFils), total: filsToKwd(subtotalFils + feeFils) };
}
export function formatKwd(value:number,lang:"en"|"ar"="en") {
 return new Intl.NumberFormat(lang==="ar"?"ar-KW":"en-KW",{minimumFractionDigits:3,maximumFractionDigits:3}).format(value)+" "+(lang==="ar"?"د.ك":"KWD");
}
