import { FaInstagram } from 'react-icons/fa';

const Footer = () => {
  return (
    <footer className="border-t border-white/10 bg-[#060a08]">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <img src="/pelota.png" alt="Fulbo Quiz" className="h-6 w-6 rounded-full bg-[#eef5f0] p-0.5" />
          <span className="font-display text-sm font-semibold text-[#eef5f0]">
            Fulbo <span className="text-emerald-400">Quiz</span>
          </span>
          <span className="text-xs text-[#738a7e]">• Hecho en Argentina</span>
        </div>

        <a
          href="https://instagram.com"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-1.5 text-xs font-medium text-[#a8beb2] transition-all hover:border-emerald-500/40 hover:text-[#eef5f0]"
        >
          <FaInstagram size={14} />
          <span>Seguinos en Instagram</span>
        </a>
      </div>
    </footer>
  );
};

export default Footer;
