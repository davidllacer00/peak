import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { TripList } from "@/components/TripList";

export const metadata: Metadata = { title: "Mi PEAK", robots: { index: false } };

export default function Page() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="mb-6 text-4xl">Mi PEAK</h1>
        <TripList />
      </main>
    </>
  );
}
