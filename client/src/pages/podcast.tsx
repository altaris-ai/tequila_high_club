import { Link } from "wouter";
import { ArrowLeft, Play, ExternalLink, Youtube, Headphones } from "lucide-react";
import { usePlatform } from "@/lib/platform";
import DesktopLayout from "@/components/desktop-layout";

const YOUTUBE_CHANNEL = "https://www.youtube.com/@tequilahighclub";
const YOUTUBE_VIDEOS = "https://www.youtube.com/@tequilahighclub/videos";

const episodes = [
  {
    id: "UbWqISMIbk0",
    title: "Dan Bilzerian's SHOCKING Texts REVEALED: Brand vs. Real Life",
    guest: "Featured Episode",
    description: "Exploring the gap between public image and true self, using Dan Bilzerian as a case study. How do we reconcile outward perception with reality?",
    thumbnail: "https://i.ytimg.com/vi/UbWqISMIbk0/hqdefault.jpg",
    videoId: "UbWqISMIbk0"
  },
  {
    id: "Bs7Tbx7Ktes",
    title: "King's Decree: The Secret Behind Mexico's Oldest Tequila!",
    guest: "Tequila History",
    description: "Discover the origins and traditions of tequila production in Mexico, from King Fernand VI's land grants to the family traditions.",
    thumbnail: "https://i.ytimg.com/vi/Bs7Tbx7Ktes/hqdefault.jpg",
    videoId: "Bs7Tbx7Ktes"
  },
  {
    id: "QEdmOI1v6OA",
    title: "Don't Live a Life of MEDIOCRITY! Take the LEAP!",
    guest: "Motivation",
    description: "The host confronts his fear of not pursuing his podcast, driven by the desire to avoid a mediocre life and support his family.",
    thumbnail: "https://i.ytimg.com/vi/QEdmOI1v6OA/hqdefault.jpg",
    videoId: "QEdmOI1v6OA"
  },
  {
    id: "D0zZJwGqeGY",
    title: "Unlock Tequila's Flavor: The Mind-Blowing Breath Technique!",
    guest: "Tequila Tasting",
    description: "Enhance your tequila tasting experience with a simple deep breath. Focus on the aroma, unlock the nuanced flavors, and elevate your experience.",
    thumbnail: "https://i.ytimg.com/vi/D0zZJwGqeGY/hqdefault.jpg",
    videoId: "D0zZJwGqeGY"
  },
  {
    id: "KI4V7cVj0Ps",
    title: "Best Tequila EVER? This Drink Is Out Of This World!",
    guest: "Tequila Review",
    description: "A man and a woman sample and review tequila, offering high praise for its quality. One describes it as a unique and otherworldly experience.",
    thumbnail: "https://i.ytimg.com/vi/KI4V7cVj0Ps/hqdefault.jpg",
    videoId: "KI4V7cVj0Ps"
  },
  {
    id: "ZPlbzY3uChE",
    title: "Start Your Passion NOW! Don't Wait, The Time Is Always Today!",
    guest: "Lifestyle",
    description: "Guest speaker urges viewers to dive in headfirst and chase their passions without delay. Don't wait for the perfect moment; create it.",
    thumbnail: "https://i.ytimg.com/vi/ZPlbzY3uChE/hqdefault.jpg",
    videoId: "ZPlbzY3uChE"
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
