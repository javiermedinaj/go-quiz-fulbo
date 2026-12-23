import HeroSection from '@/components/home/HeroSection';
import QuizGrid from '@/components/home/QuizGrid';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#070c0a]">
      <HeroSection />
      <QuizGrid />
    </div>
  );
}
