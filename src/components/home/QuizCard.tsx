import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

export interface QuizType {
  id: string;
  index: string;
  title: string;
  description: string;
  image: string;
  estimatedTime: string;
  tag: string;
}

const QuizCard = ({ quiz }: { quiz: QuizType }) => {
  return (
    <Link
      href={`/${quiz.id}`}
      className="group flex flex-col border border-[rgba(244,242,236,0.12)] bg-[#131816] transition-colors hover:border-[#f4f2ec]"
    >
      <div className="relative h-44 overflow-hidden border-b border-[rgba(244,242,236,0.12)]">
        <img
          src={quiz.image}
          alt={quiz.title}
          className="h-full w-full object-cover grayscale-[35%] transition-all duration-500 group-hover:scale-105 group-hover:grayscale-0"
        />
        <div className="absolute left-3 top-3 bg-[#0c0f0e]/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#f4f2ec]">
          {quiz.index} · {quiz.tag}
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <h3 className="font-display text-2xl uppercase tracking-wide text-[#f4f2ec] transition-colors group-hover:text-[#22c55e]">
            {quiz.title}
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#9a9e99]">
            {quiz.description}
          </p>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-[rgba(244,242,236,0.1)] pt-3 text-[11px] font-bold uppercase tracking-wider text-[#9a9e99]">
          <span className="tabular-nums">{quiz.estimatedTime}</span>
          <span className="inline-flex items-center gap-1 text-[#f4f2ec] group-hover:text-[#22c55e]">
            Jugar
            <ArrowUpRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    </Link>
  );
};

export default QuizCard;
