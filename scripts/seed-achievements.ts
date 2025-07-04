import { db } from "../server/db";
import { achievements } from "../shared/schema";

async function seedAchievements() {
  console.log("Seeding achievements...");

  const achievementData = [
    // Scanning achievements
    {
      name: "First Scan",
      description: "Scan your first tequila bottle",
      icon: "🔍",
      xpReward: 50,
      category: "scanning",
      requirement: 1,
    },
    {
      name: "Scanner Pro",
      description: "Scan 10 different tequila bottles",
      icon: "📸",
      xpReward: 100,
      category: "scanning",
      requirement: 10,
    },
    {
      name: "Scanning Master",
      description: "Scan 50 different tequila bottles",
      icon: "🎯",
      xpReward: 250,
      category: "scanning",
      requirement: 50,
    },
    
    // Rating achievements
    {
      name: "First Review",
      description: "Rate your first tequila",
      icon: "⭐",
      xpReward: 25,
      category: "rating",
      requirement: 1,
    },
    {
      name: "Critic",
      description: "Rate 10 different tequilas",
      icon: "✨",
      xpReward: 75,
      category: "rating",
      requirement: 10,
    },
    {
      name: "Master Taster",
      description: "Rate 100 different tequilas",
      icon: "🏆",
      xpReward: 500,
      category: "rating",
      requirement: 100,
    },
    
    // Social achievements
    {
      name: "First Post",
      description: "Share your first community post",
      icon: "📝",
      xpReward: 25,
      category: "social",
      requirement: 1,
    },
    {
      name: "Influencer",
      description: "Get 50 likes on your posts",
      icon: "❤️",
      xpReward: 100,
      category: "social",
      requirement: 50,
    },
    {
      name: "Community Leader",
      description: "Create 25 posts",
      icon: "👑",
      xpReward: 200,
      category: "social",
      requirement: 25,
    },
    
    // Collection achievements
    {
      name: "Collector",
      description: "Add 5 tequilas to your collection",
      icon: "📚",
      xpReward: 50,
      category: "collection",
      requirement: 5,
    },
    {
      name: "Connoisseur",
      description: "Collect 25 different tequilas",
      icon: "🥃",
      xpReward: 150,
      category: "collection",
      requirement: 25,
    },
    {
      name: "Tequila Library",
      description: "Collect 100 different tequilas",
      icon: "🗄️",
      xpReward: 500,
      category: "collection",
      requirement: 100,
    },
    
    // Regional achievements
    {
      name: "Highland Explorer",
      description: "Try 5 tequilas from Los Altos region",
      icon: "⛰️",
      xpReward: 75,
      category: "regional",
      requirement: 5,
    },
    {
      name: "Valley Venturer",
      description: "Try 5 tequilas from Los Valles region",
      icon: "🌄",
      xpReward: 75,
      category: "regional",
      requirement: 5,
    },
    {
      name: "Tequila Tourist",
      description: "Try tequilas from 5 different regions",
      icon: "🗺️",
      xpReward: 150,
      category: "regional",
      requirement: 5,
    },
    
    // Type achievements
    {
      name: "Blanco Beginner",
      description: "Try 5 Blanco tequilas",
      icon: "⚪",
      xpReward: 50,
      category: "type",
      requirement: 5,
    },
    {
      name: "Reposado Regular",
      description: "Try 5 Reposado tequilas",
      icon: "🟡",
      xpReward: 50,
      category: "type",
      requirement: 5,
    },
    {
      name: "Añejo Aficionado",
      description: "Try 5 Añejo tequilas",
      icon: "🟤",
      xpReward: 50,
      category: "type",
      requirement: 5,
    },
    
    // Streak achievements
    {
      name: "Getting Started",
      description: "Maintain a 3-day streak",
      icon: "🔥",
      xpReward: 50,
      category: "streak",
      requirement: 3,
    },
    {
      name: "Dedicated",
      description: "Maintain a 7-day streak",
      icon: "💪",
      xpReward: 100,
      category: "streak",
      requirement: 7,
    },
    {
      name: "Unstoppable",
      description: "Maintain a 30-day streak",
      icon: "🚀",
      xpReward: 300,
      category: "streak",
      requirement: 30,
    },
  ];

  try {
    await db.insert(achievements).values(achievementData);
    console.log(`Successfully seeded ${achievementData.length} achievements!`);
  } catch (error) {
    console.error("Error seeding achievements:", error);
  }

  process.exit(0);
}

seedAchievements();