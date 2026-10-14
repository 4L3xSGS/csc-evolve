import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Deloitte | EVOLVE | Transformação contínua", description: "Portal de evolução contínua de processos, operações e valor." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="pt-BR"><body>{children}</body></html>; }
