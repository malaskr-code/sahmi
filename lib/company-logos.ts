const logosByTicker: Record<string, { src: string; background: string }> = {
  NBK: { src: "/company-logos/nbk.png", background: "#f0f3fa" },
  KFH: { src: "/company-logos/kfh.png", background: "#ffffff" },
  ZAIN: { src: "/company-logos/zain.png", background: "#020c4b" },
  GBK: { src: "/company-logos/gulf-bank.png", background: "#ffffff" },
  MKHZN: { src: "/company-logos/agility.png", background: "#ffffff" },
  BOUBYAN: { src: "/company-logos/boubyan.png", background: "#ffffff" },
  MABANEE: { src: "/company-logos/mabanee.png", background: "#ffffff" },
  HUMANSOFT: { src: "/company-logos/humansoft.png", background: "#fbfbfb" },
  BOURSA: { src: "/company-logos/boursa-kuwait.png", background: "#cda468" },
  OOREDOO: { src: "/company-logos/ooredoo.png", background: "#ffffff" },
  WARBABANK: { src: "/company-logos/warba-bank.png", background: "#ffffff" },
  CBK: { src: "/company-logos/commercial-bank.png", background: "#ffffff" },
  ABK: { src: "/company-logos/abk.png", background: "#ffffff" },
  BURG: { src: "/company-logos/burgan-bank.png", background: "#ffffff" },
  KIB: { src: "/company-logos/kib.png", background: "#ffffff" },
  NIND: { src: "/company-logos/nig.png", background: "#ffffff" },
  CABLE: { src: "/company-logos/gulf-cable.png", background: "#ffffff" },
  KCEM: { src: "/company-logos/kuwait-cement.png", background: "#ffffff" },
  KRE: { src: "/company-logos/kuwait-real-estate.png", background: "#ffffff" },
  SRE: { src: "/company-logos/salhia.png", background: "#ffffff" },
  MEZZAN: { src: "/company-logos/mezzan.png", background: "#ffffff" },
  STC: { src: "/company-logos/stc-kuwait.png", background: "#ffffff" },
  BPCC: { src: "/company-logos/boubyan-petrochemical.png", background: "#ffffff" },
  JAZEERA: { src: "/company-logos/jazeera-airways.png", background: "#014892" },
  NRE: { src: "/company-logos/national-real-estate.png", background: "#0f2944" },
  GINS: { src: "/company-logos/gig.png", background: "#ffffff" },
  ALG: { src: "/company-logos/alghanim-automotive.png", background: "#ffffff" },
  XAU: { src: "/metals/gold.svg", background: "#f4ecda" },
  XAG: { src: "/metals/silver.svg", background: "#e8edf1" },
};

export function companyLogoFor(ticker: string, fallback = "") {
  return fallback || logosByTicker[ticker.trim().toUpperCase()]?.src || "";
}

export function companyLogoBgFor(ticker: string, fallback = "") {
  return fallback || logosByTicker[ticker.trim().toUpperCase()]?.background || "#ffffff";
}
