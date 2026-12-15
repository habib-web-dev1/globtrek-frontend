import Hero from "@/components/ui/Hero";
import FeaturedGrid from "@/components/ui/FeaturedGrid";
import AIChatPreview from "@/components/ui/AIChatPreview";
import CategoryExplorer from "@/components/ui/CategoryExplorer";
import HowItWorks from "@/components/ui/HowItWorks";
import Testimonials from "@/components/ui/Testimonials";
import Newsletter from "@/components/ui/Newsletter";
import TravelInsights from "@/components/ui/TravelInsights";
import "./home.css";

export default function Home() {
  return (
    <div className="home">
      <Hero />
      <CategoryExplorer />
      <FeaturedGrid />
      <AIChatPreview />
      <HowItWorks />
      <TravelInsights />
      <Testimonials />
      <Newsletter />
    </div>
  );
}
