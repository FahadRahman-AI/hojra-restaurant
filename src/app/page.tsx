"use client";

import { useState } from "react";
import { useLenisGsap } from "@/hooks/useLenisGsap";
import Navbar from "@/components/site/Navbar";
import Hero from "@/components/site/Hero";
import Statement from "@/components/site/Statement";
import Craft from "@/components/site/Craft";
import Signatures from "@/components/site/Signatures";
import ParchmentMenu from "@/components/site/ParchmentMenu";
import Reviews from "@/components/site/Reviews";
import Visit from "@/components/site/Visit";
import Footer from "@/components/site/Footer";
import ReservationDrawer from "@/components/reservation/ReservationDrawer";

export default function HomePage() {
  useLenisGsap();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const openReserve = () => setDrawerOpen(true);

  return (
    <>
      <Navbar onReserve={openReserve} />
      <main>
        <Hero onReserve={openReserve} />
        <Statement />
        <Craft />
        <Signatures onReserve={openReserve} />
        <ParchmentMenu />
        <Reviews />
        <Visit onReserve={openReserve} />
      </main>
      <Footer />
      <ReservationDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </>
  );
}
