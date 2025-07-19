import { parse } from 'node-html-parser';

async function testScraping() {
  const url = 'https://bottleraiders.com/archive/?variety=agave';
  console.log('Fetching:', url);
  
  try {
    const response = await fetch(url);
    const html = await response.text();
    console.log('Response status:', response.status);
    console.log('HTML length:', html.length);
    
    // Check if we're getting the right content
    const root = parse(html);
    
    // Look for different possible table structures
    const tables = root.querySelectorAll('table');
    console.log('Found tables:', tables.length);
    
    // Look for spirit archive containers
    const spiritArchive = root.querySelector('.spirit-archive');
    console.log('Found .spirit-archive:', !!spiritArchive);
    
    // Look for grid layouts
    const grids = root.querySelectorAll('.spirit-grid, .archive-grid, .grid');
    console.log('Found grids:', grids.length);
    
    // Look for any links to spirit pages
    const spiritLinks = root.querySelectorAll('a[href*="/spirit/"]');
    console.log('Found spirit links:', spiritLinks.length);
    
    if (spiritLinks.length > 0) {
      console.log('\nFirst 5 spirit links:');
      spiritLinks.slice(0, 5).forEach(link => {
        console.log('- ', link.text.trim(), ':', link.getAttribute('href'));
      });
    }
    
    // Check for JavaScript rendered content indicators
    const scriptTags = root.querySelectorAll('script');
    console.log('\nScript tags:', scriptTags.length);
    
    // Look for React/Vue/Angular indicators
    const hasReact = html.includes('react') || html.includes('React');
    const hasVue = html.includes('vue') || html.includes('Vue');
    console.log('Has React indicators:', hasReact);
    console.log('Has Vue indicators:', hasVue);
    
    // Save a sample of the HTML for inspection
    await import('fs').then(fs => 
      fs.promises.writeFile('bottle-raiders-sample.html', html.slice(0, 10000))
    );
    console.log('\nSaved first 10KB of HTML to bottle-raiders-sample.html');
    
  } catch (error) {
    console.error('Error:', error);
  }
}

testScraping();