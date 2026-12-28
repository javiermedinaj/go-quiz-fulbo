import HeroSection from '@/components/home/HeroSection';
import LiveMatchdaySection from '@/components/home/LiveMatchdaySection';
import QuizGrid from '@/components/home/QuizGrid';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#0c0f0e]">
      <HeroSection />
      <LiveMatchdaySection compact />
      <QuizGrid />
    </div>
  );
}
