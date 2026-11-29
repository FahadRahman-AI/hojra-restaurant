import type { Metadata } from "next";
import { isStaff } from "@/lib/reservations/staffAuth";
import StaffLogin from "@/components/staff/StaffLogin";
import StaffDashboard from "@/components/staff/StaffDashboard";

export const metadata: Metadata = {
  title: "Reservations · Hojra Staff",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function StaffPage() {
  return (await isStaff()) ? <StaffDashboard /> : <StaffLogin />;
}
