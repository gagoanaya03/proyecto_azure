import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/AppShell';
import './globals.css';

export const metadata: Metadata = {
  title: 'J&S Periféricos S.A.C. — Gestión Predictiva de Actividades con IA',
  description:
    'Sistema de planificación temprana y seguimiento preventivo de actividades con Azure Machine Learning y Microsoft Foundry.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
