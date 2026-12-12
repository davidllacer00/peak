import type { Metadata } from "next";
import { DemoSection } from "@/components/DemoSection";
import { Hero } from "@/components/Hero";
import { Pagina } from "@/components/Pagina";
import { ChatExample, Features, HowItWorks, Problem, Roadmap } from "@/components/Sections";

export const metadata: Metadata = { title: "¿Qué es PEAK?" };

export default function QueEs() {
  return (
    <Pagina>
      <Hero />
      <Problem />
      <HowItWorks />
      <ChatExample />
      <DemoSection />
      <Features />
      <Roadmap />
    </Pagina>
  );
}
