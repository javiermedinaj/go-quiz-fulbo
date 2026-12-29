import HeroSection from '@/components/home/HeroSection';
import LiveMatchdaySection from '@/components/home/LiveMatchdaySection';
import NewsSection from '@/components/home/NewsSection';
// import QuizGrid from '@/components/home/QuizGrid';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-black">
      <HeroSection />
      <LiveMatchdaySection compact />
      <NewsSection />
      {/* Modos de juego pausados temporalmente (no borrados) */}
      {/* <QuizGrid /> */}
    </div>
  );
}
