'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';

const menuItems = [
  { href: '/', label: 'Inicio' },
  { href: '/partidos', label: 'Partidos', live: true },
  // Modos de juego pausados temporalmente (no borrados)
  // { href: '/bingo-game', label: 'Bingo' },
  // { href: '/nationality-quiz', label: 'Nacionalidad' },
  // { href: '/age-quiz', label: 'Edades' },
  // { href: '/stats-quiz', label: 'Estadísticas' },
  // { href: '/questions', label: 'Preguntas' },
  // { href: '/b2b-game', label: 'Box2Box' },
  // { href: '/missing-11', label: 'Missing 11' },
];

export function Header() {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const isActive = (href: string) => pathname === href;

  return (
    <header className="sticky top-0 z-50 border-b border-[#1f1f1f] bg-black/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 text-[#ededed] transition-opacity hover:opacity-80"
          onClick={() => setIsMenuOpen(false)}
        >
          <img
            src="/pelota.png"
            alt="Fulbo Quiz"
            className="h-6 w-6 rounded-full bg-white p-0.5"
          />
          <span className="text-sm font-semibold tracking-tight">Fulbo Quiz</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {menuItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors ${
                isActive(item.href)
                  ? 'bg-[#171717] text-[#ededed]'
                  : 'text-[#888888] hover:text-[#ededed]'
              }`}
            >
              {item.live && <span className="live-dot h-1.5 w-1.5 rounded-full bg-[#e11d48]" />}
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <button
          onClick={() => setIsMenuOpen((prev) => !prev)}
          className="md:hidden rounded-md border border-[#222222] p-1.5 text-[#ededed] hover:bg-[#111111]"
          aria-label={isMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
        >
          {isMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {isMenuOpen && (
        <nav className="md:hidden border-t border-[#1f1f1f] bg-black px-4 py-2">
          {menuItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setIsMenuOpen(false)}
              className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium ${
                isActive(item.href) ? 'bg-[#171717] text-[#ededed]' : 'text-[#888888]'
              }`}
            >
              {item.live && <span className="live-dot h-1.5 w-1.5 rounded-full bg-[#e11d48]" />}
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
