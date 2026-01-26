import { Link } from "wouter";
import { ArrowLeft, Play, ExternalLink, Youtube, Headphones } from "lucide-react";
import { usePlatform } from "@/lib/platform";
import DesktopLayout from "@/components/desktop-layout";

const YOUTUBE_CHANNEL = "https://www.youtube.com/@tequilahighclub";
const YOUTUBE_VIDEOS = "https://www.youtube.com/@tequilahighclub/videos";

const episodes = [
  {
    id: "pP58YfGbyu4",
    title: "Launching a Tequila Brand? (WATCH THIS FIRST)",
    guest: "Season 2 Premiere",
    description: "Season Two is bigger and better where we continue the podcast but we have now partnered with Ignite to launch their tequila into Indonesia.",
    thumbnail: "https://i.ytimg.com/vi/pP58YfGbyu4/hqdefault.jpg",
    videoId: "pP58YfGbyu4"
  },
  {
    id: "9B_Py0AvciQ",
    title: "Ranking the World's Worst Tequila with Blake's Twin Brother Montano",
    guest: "EP.18 - Season Finale",
    description: "On the final episode of Season One, Blake's twin brother Montano stops by to take over the tequila show and interview Blake.",
    thumbnail: "https://i.ytimg.com/vi/9B_Py0AvciQ/hqdefault.jpg",
    videoId: "9B_Py0AvciQ"
  },
  {
    id: "BxlkCB5Il_Y",
    title: "How Eddie Manifests Success FAST: Law of Attraction Secrets",
    guest: "Eddie",
    description: "We dive into the Law of Attraction and talk about how we can attract everything we ever dreamed of. Also we taste some wild tequila.",
    thumbnail: "https://i.ytimg.com/vi/BxlkCB5Il_Y/hqdefault.jpg",
    videoId: "BxlkCB5Il_Y"
  },
  {
    id: "ySVKwEIIfJM",
    title: "From Bali to Dubai: DJ Alice Deren's Journey to Global Domination",
    guest: "DJ Alice Deren",
    description: "Alice Deren is an up and coming DJ who started in Bali and is now a resident in Dubai. The struggles with a Russian passport and incredible hustle.",
    thumbnail: "https://i.ytimg.com/vi/ySVKwEIIfJM/hqdefault.jpg",
    videoId: "ySVKwEIIfJM"
  },
  {
    id: "O3WtBt-0MOk",
    title: "How Alexandra Gets Paid to Travel the World",
    guest: "Alexandra",
    description: "We learn about Avion Tequila that is one of the best tasting tequilas and it comes with an insane story of hustle to success.",
    thumbnail: "https://i.ytimg.com/vi/O3WtBt-0MOk/hqdefault.jpg",
    videoId: "O3WtBt-0MOk"
  },
  {
    id: "yYIwNl19lUM",
    title: "Love Island's Gabby Allen Spills Wild Drama, Money & Love Secrets",
    guest: "Gabby Allen",
    description: "On this pilot episode we dive into the taste of 1800 Reposado Tequila with Love Island star Gabby Allen sharing wild stories.",
    thumbnail: "https://i.ytimg.com/vi/yYIwNl19lUM/hqdefault.jpg",
    videoId: "yYIwNl19lUM"
  },
  {
    id: "PzMg6CPz504",
    title: "How to Make Money as a Tour Manager for MIGOS",
    guest: "Garrett Cagni",
    description: "We get to taste smooth El Espolon Tequila while we hear about the life of a tour manager for one of the biggest hip-hop groups.",
    thumbnail: "https://i.ytimg.com/vi/PzMg6CPz504/hqdefault.jpg",
    videoId: "PzMg6CPz504"
  },
  {
    id: "oNEb3DQwy_0",
    title: "How She Got FAMOUS as a Playboy Model",
    guest: "Sarah Harris",
    description: "The beautiful Sarah Harris shares her incredible journey to becoming a Playboy model while we taste premium tequila.",
    thumbnail: "https://i.ytimg.com/vi/oNEb3DQwy_0/hqdefault.jpg",
    videoId: "oNEb3DQwy_0"
  },
  {
    id: "RRNqdtZThl8",
    title: "Edward Maradona's $1M Fashion Blueprint: From Concept to Cashflow",
    guest: "Edward Maradona",
    description: "Fashion Mogul and Co-Founder of Tequila High Club flies to Bali to share his blueprint for building a million-dollar fashion brand.",
    thumbnail: "https://i.ytimg.com/vi/RRNqdtZThl8/hqdefault.jpg",
    videoId: "RRNqdtZThl8"
  }
];

function PodcastContent() {
  const openYouTube = () => {
    window.open(YOUTUBE_VIDEOS, '_blank');
  };

  return (
    <div className="min-h-screen bg-white">
      <div className="relative h-72 md:h-96 bg-gradient-to-br from-brand-red to-orange-600 overflow-hidden">
        <div className="absolute inset-0 opacity-30">
          <img 
            src="https://images.unsplash.com/photo-1478737270239-2f02b77fc618?w=1200&h=600&fit=crop"
            alt="Podcast studio"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <div className="relative h-full flex flex-col justify-center items-center text-center text-white px-4">
          <div className="w-20 h-20 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center mb-6">
            <Headphones className="w-10 h-10" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Tequila High Club Podcast</h1>
          <p className="text-xl md:text-2xl text-white/90 max-w-2xl mb-8">
            Real stories behind tequila. Raw human conversations. All told over a pour.
          </p>
          <button
            onClick={openYouTube}
            className="flex items-center gap-3 bg-white text-brand-red px-8 py-4 rounded-xl font-bold text-lg hover:bg-gray-100 transition-colors shadow-lg"
          >
            <Youtube className="w-6 h-6" />
            Watch on YouTube
          </button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-12 md:py-16">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">Latest Episodes</h2>
          <p className="text-gray-600 text-lg max-w-2xl mx-auto">
            From influencers and creatives to founders, operators, and cultural leaders — 
            blending tequila conversations with raw, human stories.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {episodes.map((episode) => (
            <button
              key={episode.id}
              onClick={() => window.open(`https://www.youtube.com/watch?v=${episode.videoId}`, '_blank')}
              className="group bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 hover:shadow-xl hover:border-brand-red/20 transition-all duration-300 text-left"
            >
              <div className="relative aspect-video overflow-hidden">
                <img 
                  src={episode.thumbnail}
                  alt={episode.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <div className="w-16 h-16 bg-brand-red rounded-full flex items-center justify-center">
                    <Play className="w-8 h-8 text-white ml-1" fill="white" />
                  </div>
                </div>
              </div>
              <div className="p-5">
                <div className="text-brand-red text-sm font-medium mb-2">{episode.guest}</div>
                <h3 className="text-lg font-bold text-gray-900 mb-2 group-hover:text-brand-red transition-colors">
                  {episode.title}
                </h3>
                <p className="text-gray-600 text-sm line-clamp-2">
                  {episode.description}
                </p>
              </div>
            </button>
          ))}
        </div>

        <div className="text-center">
          <button
            onClick={openYouTube}
            className="inline-flex items-center gap-3 bg-brand-red text-white px-8 py-4 rounded-xl font-bold text-lg hover:bg-red-600 transition-colors"
          >
            <ExternalLink className="w-5 h-5" />
            View All Episodes on YouTube
          </button>
        </div>

        <div className="mt-16 bg-gray-50 rounded-2xl p-8 md:p-12">
          <div className="flex flex-col md:flex-row items-center gap-8">
            <div className="flex-1">
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Never Miss an Episode</h3>
              <p className="text-gray-600 text-lg mb-6">
                Subscribe to the Tequila High Club YouTube channel and join thousands of tequila enthusiasts 
                who tune in for authentic conversations and behind-the-scenes stories.
              </p>
              <button
                onClick={() => window.open(YOUTUBE_CHANNEL, '_blank')}
                className="flex items-center gap-3 bg-[#FF0000] text-white px-6 py-3 rounded-xl font-semibold hover:bg-red-700 transition-colors"
              >
                <Youtube className="w-5 h-5" />
                Subscribe Now
              </button>
            </div>
            <div className="flex-shrink-0">
              <div className="w-48 h-48 bg-gradient-to-br from-brand-red to-orange-500 rounded-2xl flex items-center justify-center">
                <Headphones className="w-24 h-24 text-white" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Podcast() {
  const { isApp } = usePlatform();

  if (isApp) {
    return (
      <div className="pb-20">
        <div className="sticky top-0 z-50 bg-white border-b border-gray-100 px-4 py-3">
          <div className="flex items-center gap-3">
            <Link href="/">
              <button className="p-2 -ml-2 hover:bg-gray-100 rounded-full transition-colors">
                <ArrowLeft className="w-5 h-5 text-gray-700" />
              </button>
            </Link>
            <h1 className="text-lg font-semibold text-gray-900">Podcast</h1>
          </div>
        </div>
        <PodcastContent />
      </div>
    );
  }

  return (
    <DesktopLayout>
      <PodcastContent />
    </DesktopLayout>
  );
}
