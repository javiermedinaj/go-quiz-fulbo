'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';

const menuItems = [
  { href: '/', label: 'Inicio' },
  { href: '/bingo-game', label: 'Bingo' },
  { href: '/nationality-quiz', label: 'Nacionalidad' },
  { href: '/age-quiz', label: 'Edades' },
  { href: '/stats-quiz', label: 'Estadísticas' },
  { href: '/questions', label: 'Preguntas' },
  { href: '/b2b-game', label: 'Box2Box' },
];

export function Header() {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const isActive = (href: string) => pathname === href;

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#070c0a]/85 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2.5 group transition-opacity hover:opacity-90"
            onClick={() => setIsMenuOpen(false)}
          >
            <img
              src="/pelota.png"
              alt="Fulbo Quiz"
              className="h-8 w-8 rounded-full bg-[#eef5f0] p-0.5 transition-transform duration-300 group-hover:rotate-12"
            />
            <span className="font-display text-lg font-bold tracking-tight text-[#eef5f0]">
              Fulbo <span className="text-emerald-400">Quiz</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1 rounded-full border border-white/10 bg-[#0e1713]/80 p-1">
            {menuItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-all duration-200 ${
                  isActive(item.href)
                    ? 'bg-emerald-500 text-[#04110b] shadow-sm shadow-emerald-500/30'
                    : 'text-[#a8beb2] hover:bg-white/5 hover:text-[#eef5f0]'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <button
            onClick={() => setIsMenuOpen((prev) => !prev)}
            className="md:hidden rounded-xl border border-white/10 p-2 text-[#eef5f0] hover:bg-white/5 transition-colors"
            aria-label={isMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
          >
            {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {isMenuOpen && (
        <div className="md:hidden border-t border-white/10 bg-[#09110d]/95 backdrop-blur-md">
          <nav className="mx-auto max-w-7xl space-y-1 px-4 py-3">
            {menuItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsMenuOpen(false)}
                className={`block rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
                  isActive(item.href)
                    ? 'bg-emerald-500 text-[#04110b]'
                    : 'text-[#b7cbc0] hover:bg-white/5 hover:text-[#eef5f0]'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
