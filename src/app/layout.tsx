import type { Metadata } from 'next';
import { Anton, IBM_Plex_Sans } from 'next/font/google';
import './globals.css';
import { Header } from '@/components/Header';
import Footer from '@/components/Footer';

const anton = Anton({
  subsets: ['latin'],
  variable: '--font-display',
  weight: ['400'],
});

const ibmPlex = IBM_Plex_Sans({
  subsets: ['latin'],
  variable: '--font-body',
  weight: ['400', '500', '600', '700'],
});

export const metadata: Metadata = {
  title: 'Fulbo Quiz — Juegos, Partidos en Vivo y Mercado',
  description:
    'Trivias de fútbol (Bingo, Nacionalidad, Edades, Estadísticas, Preguntas y Box2Box), partidos de hoy vía Promiedos y mercado de pases de Transfermarkt.',
  icons: {
    icon: '/pelota.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${anton.variable} ${ibmPlex.variable}`}>
      <body className="min-h-screen flex flex-col antialiased selection:bg-[#f4f2ec] selection:text-[#0c0f0e]">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
