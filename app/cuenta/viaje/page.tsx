import type { Metadata } from "next";
import { Suspense } from "react";
import { Header } from "@/components/Header";
import { TripView } from "@/components/TripView";

export const metadata: Metadata = { title: "Mi viaje · PEAK", robots: { index: false } };

export default function Page() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="sr-only">Mi viaje</h1>
        <Suspense fallback={<p>Un momento…</p>}>
          <TripView />
        </Suspense>
      </main>
    </>
  );
}
