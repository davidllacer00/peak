import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { TripList } from "@/components/TripList";
import { AreaTabs } from "@/components/ui/AreaTabs";

export const metadata: Metadata = { title: "Mis viajes", robots: { index: false } };

export default function Page() {
  return (
    <>
      <Header />
      <main className="mx-auto w-full min-w-0 max-w-5xl px-4 py-10">
        <div className="solo-dentro">
          <AreaTabs area="mipeak" />
          <h1 className="my-6 text-4xl">Mis viajes</h1>
        </div>
        <TripList />
      </main>
    </>
  );
}
