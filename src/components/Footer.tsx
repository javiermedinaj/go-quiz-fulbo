import { FaInstagram } from 'react-icons/fa';

const Footer = () => {
  return (
    <footer className="border-t border-[rgba(244,242,236,0.14)] bg-[#090c0b]">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-8 text-xs text-[#9a9e99] sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="font-display text-base uppercase tracking-wide text-[#f4f2ec]">
            Fulbo Quiz
          </span>
          <span>Datos en vivo vía Promiedos, Transfermarkt y Wikimedia Commons.</span>
        </div>

        <a
          href="https://instagram.com"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 border border-[rgba(244,242,236,0.18)] px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#f4f2ec] transition-colors hover:bg-[#f4f2ec] hover:text-[#0c0f0e]"
        >
          <FaInstagram size={14} />
          <span>Instagram</span>
        </a>
      </div>
    </footer>
  );
};

export default Footer;
