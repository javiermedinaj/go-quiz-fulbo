import { FaInstagram } from 'react-icons/fa';

const Footer = () => {
  return (
    <footer className="border-t border-[#1f1f1f] bg-black">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 text-xs text-[#888888] sm:flex-row sm:items-center sm:px-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-semibold text-[#ededed]">Fulbo Quiz</span>
          <span>·</span>
          <span>Promiedos, Transfermarkt y Wikimedia Commons.</span>
        </div>

        <a
          href="https://instagram.com"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-md border border-[#222222] bg-[#0a0a0a] px-3 py-1.5 text-xs font-medium text-[#ededed] transition-colors hover:border-[#444444] hover:bg-[#111111]"
        >
          <FaInstagram size={13} />
          <span>Instagram</span>
        </a>
      </div>
    </footer>
  );
};

export default Footer;
