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
      className="group flex flex-col overflow-hidden rounded-lg border border-[#1f1f1f] bg-[#0a0a0a] transition-colors hover:border-[#3a3a3a] hover:bg-[#0f0f0f]"
    >
      <div className="relative h-40 overflow-hidden border-b border-[#1f1f1f]">
        <img
          src={quiz.image}
          alt={quiz.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <span className="absolute left-2.5 top-2.5 rounded border border-[#2a2a2a] bg-black/80 px-1.5 py-0.5 font-mono text-[10px] text-[#a1a1a1] backdrop-blur-sm">
          {quiz.index} · {quiz.tag}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <h3 className="text-[15px] font-semibold tracking-tight text-[#ededed]">
            {quiz.title}
          </h3>
          <p className="mt-1 text-[13px] leading-relaxed text-[#888888]">
            {quiz.description}
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[#1a1a1a] pt-3 font-mono text-[11px] text-[#666666]">
          <span>{quiz.estimatedTime}</span>
          <span className="inline-flex items-center gap-1 text-[#a1a1a1] transition-colors group-hover:text-white">
            Jugar
            <ArrowUpRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    </Link>
  );
};

export default QuizCard;
