export const SITE = {
  name: "PEAK",
  title: "PEAK · El consejo de quien ya ha hecho la ruta",
  description:
    "Te recomienda rutas de senderismo por la Comunitat Valenciana, mira el tiempo y te dice cuándo salir y qué meter en la mochila. Como ese tío que se las sabe todas.",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  repoUrl: process.env.NEXT_PUBLIC_REPO_URL || "",
} as const;

export const AGENT_ID = process.env.NEXT_PUBLIC_ELEVENLABS_AGENT_ID?.trim() ?? "";

export const ASESOR_AGENT_ID = process.env.NEXT_PUBLIC_ELEVENLABS_ASESOR_ID ?? "";
