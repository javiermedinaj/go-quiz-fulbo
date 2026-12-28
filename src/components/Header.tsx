'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';

const menuItems = [
  { href: '/', label: 'Portada' },
  { href: '/partidos', label: 'Hoy', live: true },
  { href: '/bingo-game', label: 'Bingo' },
  { href: '/nationality-quiz', label: 'Nacionalidad' },
  { href: '/age-quiz', label: 'Edades' },
  { href: '/stats-quiz', label: 'Stats' },
  { href: '/questions', label: 'Preguntas' },
  { href: '/b2b-game', label: 'Box2Box' },
];

export function Header() {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const isActive = (href: string) => pathname === href;

  return (
    <header className="sticky top-0 z-50 border-b border-[rgba(244,242,236,0.14)] bg-[#0c0f0e]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-[#f4f2ec] transition-opacity hover:opacity-80"
          onClick={() => setIsMenuOpen(false)}
        >
          <img
            src="/pelota.png"
            alt="Fulbo Quiz"
            className="h-7 w-7 rounded-full bg-[#f4f2ec] p-0.5"
          />
          <span className="font-display text-xl uppercase leading-none tracking-wide">
            Fulbo Quiz
          </span>
        </Link>

        <nav className="hidden lg:flex items-center">
          {menuItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex items-center gap-1.5 px-3 py-4 text-xs font-semibold uppercase tracking-wider transition-colors ${
                isActive(item.href)
                  ? 'text-[#f4f2ec]'
                  : 'text-[#9a9e99] hover:text-[#f4f2ec]'
              }`}
            >
              {item.live && <span className="live-dot h-1.5 w-1.5 rounded-full bg-[#e11d48]" />}
              <span>{item.label}</span>
              {isActive(item.href) && (
                <span className="absolute inset-x-3 bottom-0 h-[2px] bg-[#22c55e]" />
              )}
            </Link>
          ))}
        </nav>

        <button
          onClick={() => setIsMenuOpen((prev) => !prev)}
          className="lg:hidden border border-[rgba(244,242,236,0.18)] p-1.5 text-[#f4f2ec] hover:bg-white/5"
          aria-label={isMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
        >
          {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {isMenuOpen && (
        <nav className="lg:hidden border-t border-[rgba(244,242,236,0.14)] bg-[#0c0f0e] px-4 py-2">
          {menuItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setIsMenuOpen(false)}
              className={`flex items-center gap-2 border-b border-[rgba(244,242,236,0.08)] py-3 text-xs font-semibold uppercase tracking-wider last:border-none ${
                isActive(item.href) ? 'text-[#22c55e]' : 'text-[#c7cbc5]'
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
