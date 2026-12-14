"use client";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CompanyLogo } from "@/components/CompanyLogo";
import type { Product } from "@/lib/product-types";
import { formatKwd } from "@/lib/products";
import { useStore } from "@/lib/store";
import { sectorLabel } from "@/data/sectors";
import { usePointerTilt } from "@/components/ui/usePointerTilt";
export function ProductCard({product}:{product:Product}){
  const {lang,t}=useStore(), name=lang==="ar"?product.nameAr:product.name, sector=sectorLabel(product.sectorKey,lang);
  const tiltRef=usePointerTilt<HTMLElement>({max:11});
 return <article ref={tiltRef} className="card tilt-surface card-3d group block p-5 hover:border-[var(--gold)]">
    <span aria-hidden="true" className="tilt-sheen"/>
    <Link href={`/products/${product.id}`} className="tilt-layer block rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--gold)]">
      <div className="tilt-layer flex items-start justify-between"><span className="tilt-pop tilt-z-lg block rounded-xl"><CompanyLogo src={product.image} name={name} logoBg={product.logoBg} className="h-14 w-14 rounded-xl"/></span><span className="pill tilt-pop tilt-z-md">{sector}</span></div>
      <div className="tilt-pop tilt-z-md mt-5 flex items-start justify-between gap-2"><h3 className="min-h-[48px] text-[16px] font-semibold leading-6">{name}</h3><ArrowUpRight size={16} className="mt-1 shrink-0 text-[var(--muted)] transition group-hover:text-[var(--gold-dark)]"/></div>
      <p className="tilt-pop tilt-z-lg mt-3 text-lg font-bold tracking-tight">{formatKwd(product.price,lang)}{product.type === "metal" && <span dir="ltr" className="ms-1 text-xs font-medium text-[var(--muted)]">{lang === "ar" ? "/ غ" : "/ g"}</span>}</p>
      {product.type !== "metal" && <p className={`tilt-pop tilt-z-sm mt-1 text-xs font-semibold ${product.change>=0?"text-[var(--green)]":"text-[var(--red)]"}`}>{product.change>=0?"+":""}{product.change.toFixed(2)}% <span className="font-normal text-[var(--muted)]">{t.common.change}</span></p>}
    </Link>
  </article>
}
