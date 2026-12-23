import Link from 'next/link';
import { Clock, ArrowUpRight } from 'lucide-react';

export interface QuizType {
  id: string;
  title: string;
  description: string;
  image: string;
  estimatedTime: string;
  badge?: string;
  featured?: boolean;
}

interface QuizCardProps {
  quiz: QuizType;
}

const QuizCard = ({ quiz }: QuizCardProps) => {
  return (
    <Link
      href={`/${quiz.id}`}
      className={`group surface-card relative flex flex-col overflow-hidden rounded-3xl transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-emerald-950/50 ${
        quiz.featured ? 'md:col-span-2 lg:col-span-2 min-h-[360px]' : 'min-h-[300px]'
      }`}
    >
      <div className="relative h-52 flex-1 overflow-hidden sm:h-56">
        <img
          src={quiz.image}
          alt={quiz.title}
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#09120e] via-[#09120e]/35 to-transparent"
          aria-hidden="true"
        />

        {quiz.badge && (
          <span className="absolute left-4 top-4 rounded-full border border-emerald-400/35 bg-[#07110d]/85 px-3 py-1 text-xs font-semibold text-emerald-300 backdrop-blur-sm">
            {quiz.badge}
          </span>
        )}
      </div>

      <div className="relative flex flex-col justify-between gap-4 p-6">
        <div>
          <h3 className="font-display text-2xl font-bold tracking-tight text-[#eef5f0] transition-colors group-hover:text-emerald-300">
            {quiz.title}
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#9cb2a6]">
            {quiz.description}
          </p>
        </div>

        <div className="flex items-center justify-between border-t border-white/10 pt-4">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8ba195]">
            <Clock className="h-3.5 w-3.5" />
            <span>{quiz.estimatedTime}</span>
          </div>
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-emerald-300 transition-all duration-200 group-hover:border-emerald-400 group-hover:bg-emerald-500 group-hover:text-[#04110b]">
            <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        </div>
      </div>
    </Link>
  );
};

export default QuizCard;
