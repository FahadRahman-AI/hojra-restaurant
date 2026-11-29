import { getLenis } from "@/hooks/useLenisGsap";

export function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const lenis = getLenis();
  if (lenis) lenis.scrollTo(el, { offset: id === "top" ? 0 : -68, duration: 1.4 });
  else el.scrollIntoView({ behavior: "smooth", block: "start" });
}
