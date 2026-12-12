"use client";

import { useEffect } from "react";
import { usePreferencias } from "@/lib/preferencias";

/** Lleva a <html> los ajustes de apariencia elegidos. */
export function Apariencia() {
  const { preferencias: { menosTransparencia, menosMovimiento } } = usePreferencias();
  useEffect(() => {
    document.documentElement.toggleAttribute("data-solido", menosTransparencia);
    document.documentElement.toggleAttribute("data-quieto", menosMovimiento);
  }, [menosTransparencia, menosMovimiento]);
  return null;
}
