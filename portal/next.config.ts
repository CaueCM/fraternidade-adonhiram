import type { NextConfig } from "next";

// Quase todas as páginas dependem de quem está logado (visibilidade por grau),
// então usamos renderização dinâmica comum em vez de Cache Components.
const nextConfig: NextConfig = {};

export default nextConfig;
