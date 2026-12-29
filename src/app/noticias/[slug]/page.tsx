import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { NEWS_ARTICLES, getArticleBySlug } from '@/data/news';
import NewsPoll from '@/components/news/NewsPoll';

export function generateStaticParams() {
  return NEWS_ARTICLES.map((a) => ({ slug: a.slug }));
}

export default async function NewsArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  if (!article) notFound();

  return (
    <article className="min-h-screen bg-black px-4 py-12 text-[#ededed] sm:px-6">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 text-xs text-[#888888] transition-colors hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Volver al inicio
        </Link>

        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#888888]">
          <span className="rounded border border-[#2a2a2a] bg-[#111111] px-2 py-0.5 text-[#ededed]">
            {article.tag}
          </span>
          <span>{article.date}</span>
          <span>·</span>
          <span>{article.readTime} de lectura</span>
        </div>

        <h1 className="mt-4 text-3xl font-semibold leading-tight tracking-[-0.03em] text-[#ededed] sm:text-4xl">
          {article.title}
        </h1>

        <p className="mt-4 text-base leading-relaxed text-[#a1a1a1]">
          {article.excerpt}
        </p>

        <div className="mt-6 overflow-hidden rounded-lg border border-[#1f1f1f] bg-[#0a0a0a]">
          <img
            src={article.image}
            alt={article.title}
            className="max-h-[520px] w-full object-cover object-top"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1f1f1f] px-4 py-2 font-mono text-[10px] text-[#666666]">
            <span>{article.imageCredit}</span>
            <span>{article.disclaimer}</span>
          </div>
        </div>

        <div className="mt-8 space-y-6">
          {article.sections.map((s) => (
            <section key={s.heading}>
              <h2 className="text-lg font-semibold tracking-tight text-[#ededed]">
                {s.heading}
              </h2>
              <p className="mt-2 text-[15px] leading-relaxed text-[#b4b4b4]">
                {s.body}
              </p>
            </section>
          ))}
        </div>

        {/* Timeline */}
        <div className="mt-8 overflow-hidden rounded-lg border border-[#1f1f1f] bg-[#0a0a0a]">
          <div className="border-b border-[#1f1f1f] bg-[#0f0f0f] px-4 py-2 font-mono text-[11px] text-[#888888]">
            Recorrido
          </div>
          <div className="divide-y divide-[#1a1a1a]">
            {article.timeline.map((item) => (
              <div
                key={item.period}
                className="flex flex-col gap-1 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3">
                  <span className="w-24 shrink-0 font-mono text-xs text-[#888888]">
                    {item.period}
                  </span>
                  <span className="font-medium text-[#ededed]">{item.club}</span>
                </div>
                <span className="text-xs text-[#888888]">{item.detail}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Poll */}
        <div className="mt-8">
          <NewsPoll
            slug={article.slug}
            question={article.poll.question}
            options={article.poll.options}
          />
        </div>
      </div>
    </article>
  );
}
