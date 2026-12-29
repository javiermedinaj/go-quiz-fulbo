import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { NEWS_ARTICLES } from '@/data/news';

export default function NewsSection() {
  const featured = NEWS_ARTICLES[0];
  if (!featured) return null;

  return (
    <section className="border-b border-[#1f1f1f] bg-black">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="mb-5 flex items-baseline justify-between gap-4">
          <h2 className="text-xl font-semibold tracking-tight text-[#ededed]">
            Noticias y rumores
          </h2>
          <span className="font-mono text-xs text-[#666666]">Mercado</span>
        </div>

        <Link
          href={`/noticias/${featured.slug}`}
          className="group grid grid-cols-1 overflow-hidden rounded-lg border border-[#1f1f1f] bg-[#0a0a0a] transition-colors hover:border-[#3a3a3a] md:grid-cols-12"
        >
          <div className="relative h-64 overflow-hidden border-b border-[#1f1f1f] md:col-span-5 md:h-auto md:border-b-0 md:border-r">
            <img
              src={featured.image}
              alt={featured.title}
              className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
            />
            <span className="absolute bottom-2 left-2 rounded border border-[#2a2a2a] bg-black/80 px-1.5 py-0.5 font-mono text-[10px] text-[#a1a1a1]">
              {featured.imageCredit}
            </span>
          </div>

          <div className="flex flex-col justify-between p-6 md:col-span-7">
            <div>
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#888888]">
                <span className="rounded border border-[#2a2a2a] bg-[#111111] px-2 py-0.5 text-[#ededed]">
                  {featured.tag}
                </span>
                <span>{featured.date}</span>
                <span>·</span>
                <span>{featured.readTime}</span>
              </div>

              <h3 className="mt-3 text-xl font-semibold leading-snug tracking-tight text-[#ededed] sm:text-2xl">
                {featured.title}
              </h3>

              <p className="mt-2.5 text-sm leading-relaxed text-[#888888]">
                {featured.excerpt}
              </p>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-[#1a1a1a] pt-4 text-xs">
              <span className="font-mono text-[#666666]">Incluye encuesta de debate</span>
              <span className="inline-flex items-center gap-1 font-medium text-[#ededed] group-hover:text-white">
                Leer nota
                <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </div>
        </Link>
      </div>
    </section>
  );
}
