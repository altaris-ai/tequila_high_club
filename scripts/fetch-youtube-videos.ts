import fetch from 'node-fetch';

const YOUTUBE_API_KEY = process.env.GOOGLE_API_KEY;
const CHANNEL_HANDLE = '@tequilahighclub';

interface YouTubeVideo {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  publishedAt: string;
  duration?: string;
}

async function getChannelId(handle: string): Promise<string | null> {
  const cleanHandle = handle.replace('@', '');
  const url = `https://www.googleapis.com/youtube/v3/channels?part=snippet&forHandle=${cleanHandle}&key=${YOUTUBE_API_KEY}`;
  
  console.log('Trying forHandle API...');
  const response = await fetch(url);
  const data = await response.json() as any;
  
  console.log('Response:', JSON.stringify(data, null, 2));
  
  if (data.items && data.items.length > 0) {
    return data.items[0].id;
  }
  
  console.log('Trying search API...');
  const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=channel&q=${cleanHandle}&key=${YOUTUBE_API_KEY}`;
  const searchResponse = await fetch(searchUrl);
  const searchData = await searchResponse.json() as any;
  
  console.log('Search Response:', JSON.stringify(searchData, null, 2));
  
  if (searchData.items && searchData.items.length > 0) {
    return searchData.items[0].snippet.channelId;
  }
  
  return null;
}

async function getChannelVideos(channelId: string): Promise<YouTubeVideo[]> {
  const allVideos: YouTubeVideo[] = [];
  
  // Get medium duration videos (4-20 minutes)
  const mediumUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=${channelId}&maxResults=50&order=date&type=video&videoDuration=medium&key=${YOUTUBE_API_KEY}`;
  const mediumResponse = await fetch(mediumUrl);
  const mediumData = await mediumResponse.json() as any;
  
  if (mediumData.items) {
    allVideos.push(...mediumData.items.map((item: any) => ({
      id: item.id.videoId,
      title: item.snippet.title,
      description: item.snippet.description,
      thumbnail: item.snippet.thumbnails.high?.url || item.snippet.thumbnails.medium?.url || item.snippet.thumbnails.default?.url,
      publishedAt: item.snippet.publishedAt,
    })));
  }
  
  // Get long duration videos (20+ minutes)
  const longUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=${channelId}&maxResults=50&order=date&type=video&videoDuration=long&key=${YOUTUBE_API_KEY}`;
  const longResponse = await fetch(longUrl);
  const longData = await longResponse.json() as any;
  
  if (longData.items) {
    allVideos.push(...longData.items.map((item: any) => ({
      id: item.id.videoId,
      title: item.snippet.title,
      description: item.snippet.description,
      thumbnail: item.snippet.thumbnails.high?.url || item.snippet.thumbnails.medium?.url || item.snippet.thumbnails.default?.url,
      publishedAt: item.snippet.publishedAt,
    })));
  }
  
  // Sort by date descending
  allVideos.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  
  return allVideos;
}

async function main() {
  if (!YOUTUBE_API_KEY) {
    console.error('GOOGLE_API_KEY environment variable is not set');
    process.exit(1);
  }

  console.log('Fetching channel ID for', CHANNEL_HANDLE, '...');
  const channelId = await getChannelId(CHANNEL_HANDLE);
  
  if (!channelId) {
    console.error('Could not find channel');
    process.exit(1);
  }
  
  console.log('Found channel ID:', channelId);
  console.log('Fetching videos...\n');
  
  const videos = await getChannelVideos(channelId);
  
  if (videos.length === 0) {
    console.log('No videos found on this channel.');
    return;
  }
  
  console.log(`Found ${videos.length} videos:\n`);
  console.log('='.repeat(80));
  
  videos.forEach((video, index) => {
    console.log(`\n${index + 1}. ${video.title}`);
    console.log(`   ID: ${video.id}`);
    console.log(`   Published: ${new Date(video.publishedAt).toLocaleDateString()}`);
    console.log(`   Thumbnail: ${video.thumbnail}`);
    console.log(`   Description: ${video.description.substring(0, 150)}...`);
    console.log(`   Link: https://www.youtube.com/watch?v=${video.id}`);
  });
  
  console.log('\n' + '='.repeat(80));
  console.log('\nJSON output for use in the app:\n');
  console.log(JSON.stringify(videos, null, 2));
}

main().catch(console.error);
