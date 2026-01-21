import { useState } from "react";
import { Link } from "wouter";
import { Calendar, Clock, ChevronRight, ArrowLeft } from "lucide-react";
import { usePlatform } from "@/lib/platform";
import DesktopLayout from "@/components/desktop-layout";

interface NewsArticle {
  id: number;
  title: string;
  excerpt: string;
  category: string;
  date: string;
  readTime: string;
  image: string;
  featured?: boolean;
}

const newsArticles: NewsArticle[] = [
  {
    id: 1,
    title: "The Rise of Cristalino: Why This Tequila Category is Taking Over",
    excerpt: "Cristalino tequila has exploded in popularity over the past few years. We explore the filtration process and why connoisseurs are embracing this smooth, clear aged tequila.",
    category: "Trends",
    date: "January 20, 2026",
    readTime: "5 min read",
    image: "https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=800&h=500&fit=crop",
    featured: true
  },
  {
    id: 2,
    title: "Meet the Women Shaping Mexico's Tequila Industry",
    excerpt: "From master distillers to brand founders, women are making their mark in the traditionally male-dominated tequila world.",
    category: "People",
    date: "January 18, 2026",
    readTime: "7 min read",
    image: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=800&h=500&fit=crop"
  },
  {
    id: 3,
    title: "Understanding NOM Numbers: Your Guide to Tequila Authenticity",
    excerpt: "Every bottle of authentic tequila carries a NOM number. Learn what these numbers mean and how to use them to trace your tequila's origins.",
    category: "Education",
    date: "January 15, 2026",
    readTime: "4 min read",
    image: "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=800&h=500&fit=crop"
  },
  {
    id: 4,
    title: "Tequila High Club Podcast: Episode 50 Special",
    excerpt: "Blake celebrates 50 episodes of the Tequila High Club podcast with a special retrospective featuring favorite moments and guest highlights.",
    category: "Podcast",
    date: "January 12, 2026",
    readTime: "3 min read",
    image: "https://images.unsplash.com/photo-1478737270239-2f02b77fc618?w=800&h=500&fit=crop"
  },
  {
    id: 5,
    title: "Highland vs Lowland: The Great Terroir Debate",
    excerpt: "Does where agave grows really affect the taste of tequila? We dive deep into the science and tradition behind tequila terroir.",
    category: "Education",
    date: "January 10, 2026",
    readTime: "6 min read",
    image: "https://images.unsplash.com/photo-1519611103964-90f61a50d3e6?w=800&h=500&fit=crop"
  },
  {
    id: 6,
    title: "New Distillery Alert: Casa Del Sol Expands Production",
    excerpt: "The celebrity-backed brand announces a major expansion to meet growing demand for their premium añejo expressions.",
    category: "Industry News",
    date: "January 8, 2026",
    readTime: "4 min read",
    image: "https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=800&h=500&fit=crop"
  }
];

function NewsCard({ article, featured = false }: { article: NewsArticle; featured?: boolean }) {
  if (featured) {
    return (
      <article className="relative rounded-2xl overflow-hidden bg-white shadow-lg group cursor-pointer">
        <div className="relative h-80 md:h-96">
          <img 
            src={article.image} 
            alt={article.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8 text-white">
            <span className="inline-block px-3 py-1 bg-brand-red rounded-full text-sm font-medium mb-3">
              {article.category}
            </span>
            <h2 className="text-2xl md:text-3xl font-bold mb-3 group-hover:text-brand-red transition-colors">
              {article.title}
            </h2>
            <p className="text-gray-200 mb-4 line-clamp-2">{article.excerpt}</p>
            <div className="flex items-center gap-4 text-sm text-gray-300">
              <span className="flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                {article.date}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                {article.readTime}
              </span>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow group cursor-pointer">
      <div className="relative h-48">
        <img 
          src={article.image} 
          alt={article.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <span className="absolute top-3 left-3 px-2 py-1 bg-white/90 rounded-full text-xs font-medium text-gray-700">
          {article.category}
        </span>
      </div>
      <div className="p-5">
        <h3 className="text-lg font-semibold text-gray-900 mb-2 group-hover:text-brand-red transition-colors line-clamp-2">
          {article.title}
        </h3>
        <p className="text-gray-600 text-sm mb-4 line-clamp-2">{article.excerpt}</p>
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span className="flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            {article.date}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {article.readTime}
          </span>
        </div>
      </div>
    </article>
  );
}

function ClubNewsContent() {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const categories = ["All", "Trends", "People", "Education", "Podcast", "Industry News"];
  
  const filteredArticles = selectedCategory === "All" 
    ? newsArticles 
    : newsArticles.filter(a => a.category === selectedCategory);
  
  const featuredArticle = filteredArticles.find(a => a.featured) || filteredArticles[0];
  const regularArticles = filteredArticles.filter(a => a.id !== featuredArticle?.id);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b">
        <div className="max-w-6xl mx-auto px-4 py-8 md:py-12">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">Club News</h1>
          <p className="text-gray-600 text-lg">Stories, insights, and updates from the world of tequila</p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-6">
        <div className="flex gap-2 overflow-x-auto pb-2 mb-8">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                selectedCategory === cat
                  ? "bg-brand-red text-white"
                  : "bg-white text-gray-700 hover:bg-gray-100"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {featuredArticle && (
          <div className="mb-8">
            <NewsCard article={featuredArticle} featured />
          </div>
        )}

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {regularArticles.map(article => (
            <NewsCard key={article.id} article={article} />
          ))}
        </div>

        <div className="mt-12 text-center">
          <button className="px-8 py-3 bg-brand-red text-white rounded-lg font-semibold hover:bg-brand-red-dark transition-colors">
            Load More Articles
          </button>
        </div>
      </div>
    </div>
  );
}

function MobileClubNews() {
  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <div className="sticky top-0 z-10 bg-white border-b px-4 py-3">
        <div className="flex items-center gap-3">
          <Link href="/">
            <button className="p-2 -ml-2">
              <ArrowLeft className="w-5 h-5 text-gray-700" />
            </button>
          </Link>
          <h1 className="text-xl font-bold">Club News</h1>
        </div>
      </div>
      <ClubNewsContent />
    </div>
  );
}

export default function ClubNews() {
  const { platform } = usePlatform();
  
  if (platform === "web") {
    return (
      <DesktopLayout>
        <ClubNewsContent />
      </DesktopLayout>
    );
  }
  
  return <MobileClubNews />;
}
