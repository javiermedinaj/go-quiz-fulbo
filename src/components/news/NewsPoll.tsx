'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';

interface PollProps {
  slug: string;
  question: string;
  options: { id: string; label: string }[];
}

export default function NewsPoll({ slug, question, options }: PollProps) {
  const storageKey = `fulboquiz_poll_${slug}`;
  const [choice, setChoice] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) setChoice(saved);
    } catch {
      // ignore storage errors
    }
  }, [storageKey]);

  const vote = (optionId: string) => {
    setChoice(optionId);
    try {
      window.localStorage.setItem(storageKey, optionId);
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div className="rounded-lg border border-[#1f1f1f] bg-[#0a0a0a] p-5">
      <div className="font-mono text-[11px] uppercase tracking-wider text-[#888888]">
        Debate · Tu voto
      </div>
      <h3 className="mt-1.5 text-base font-semibold text-[#ededed]">{question}</h3>

      <div className="mt-4 space-y-2">
        {options.map((opt) => {
          const selected = choice === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => vote(opt.id)}
              className={`flex w-full items-center justify-between rounded-md border px-3.5 py-2.5 text-left text-sm transition-colors ${
                selected
                  ? 'border-[#22c55e]/50 bg-[#0d1f15] text-white'
                  : 'border-[#222222] bg-black text-[#c4c4c4] hover:border-[#444444] hover:text-white'
              }`}
            >
              <span>{opt.label}</span>
              {selected && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#22c55e]" />}
            </button>
          );
        })}
      </div>

      {choice && (
        <p className="mt-3 font-mono text-[11px] text-[#666666]">
          Voto guardado en tu navegador.
        </p>
      )}
    </div>
  );
}
