import { businessInfo } from "@/lib/content";
import { BrandMark } from "./Navbar";

export default function Footer() {
  return (
    <footer className="bg-[var(--color-ink)] px-4 py-12 text-white md:px-8">
      <div className="mx-auto flex max-w-[1320px] flex-col gap-8 md:flex-row md:items-end md:justify-between">
        <div>
          <BrandMark />
          <p className="mt-3 max-w-[320px] text-[13.5px] text-white/60">{businessInfo.tagline}. {businessInfo.addressStreet}.</p>
        </div>
        <div className="flex flex-wrap gap-x-8 gap-y-2 text-[13.5px] text-white/70">
          <a href={businessInfo.phoneHref} className="hover:text-white">{businessInfo.phoneDisplay}</a>
          <a href={`mailto:${businessInfo.email}`} className="hover:text-white">{businessInfo.email}</a>
          <a href={businessInfo.facebook} target="_blank" rel="noopener noreferrer" className="hover:text-white">Facebook</a>
        </div>
        <p className="text-[12.5px] text-white/40">© {new Date().getFullYear()} Hojra Restaurant</p>
      </div>
    </footer>
  );
}
