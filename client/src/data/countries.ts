export interface Country {
  code: string;
  name: string;
  flag: string;
  cities?: string[];
}

export interface Region {
  id: string;
  name: string;
  emoji: string;
  countries: Country[];
}

export const regions: Region[] = [
  {
    id: 'north-america',
    name: 'North America',
    emoji: '🌎',
    countries: [
      { code: 'US', name: 'United States', flag: '🇺🇸', cities: ['New York', 'Los Angeles', 'Miami', 'Chicago', 'Las Vegas', 'San Francisco', 'Houston', 'Dallas', 'Austin', 'Denver', 'Seattle', 'Boston', 'Phoenix', 'San Diego', 'Nashville', 'New Orleans', 'Scottsdale'] },
      { code: 'CA', name: 'Canada', flag: '🇨🇦', cities: ['Toronto', 'Vancouver', 'Montreal', 'Calgary', 'Ottawa', 'Edmonton'] },
      { code: 'MX', name: 'Mexico', flag: '🇲🇽', cities: ['Mexico City', 'Guadalajara', 'Cancun', 'Playa del Carmen', 'Tulum', 'Puerto Vallarta', 'Cabo San Lucas', 'Oaxaca', 'Monterrey', 'Tijuana', 'Tequila'] },
    ]
  },
  {
    id: 'central-america',
    name: 'Central America',
    emoji: '🌴',
    countries: [
      { code: 'BZ', name: 'Belize', flag: '🇧🇿', cities: ['Belize City', 'San Pedro', 'Placencia'] },
      { code: 'GT', name: 'Guatemala', flag: '🇬🇹', cities: ['Guatemala City', 'Antigua', 'Flores'] },
      { code: 'SV', name: 'El Salvador', flag: '🇸🇻', cities: ['San Salvador', 'El Tunco'] },
      { code: 'HN', name: 'Honduras', flag: '🇭🇳', cities: ['Tegucigalpa', 'Roatán', 'San Pedro Sula'] },
      { code: 'NI', name: 'Nicaragua', flag: '🇳🇮', cities: ['Managua', 'Granada', 'San Juan del Sur'] },
      { code: 'CR', name: 'Costa Rica', flag: '🇨🇷', cities: ['San José', 'Tamarindo', 'Manuel Antonio', 'La Fortuna'] },
      { code: 'PA', name: 'Panama', flag: '🇵🇦', cities: ['Panama City', 'Bocas del Toro', 'David'] },
    ]
  },
  {
    id: 'caribbean',
    name: 'Caribbean',
    emoji: '🏝️',
    countries: [
      { code: 'DO', name: 'Dominican Republic', flag: '🇩🇴', cities: ['Santo Domingo', 'Punta Cana', 'Puerto Plata'] },
      { code: 'JM', name: 'Jamaica', flag: '🇯🇲', cities: ['Kingston', 'Montego Bay', 'Negril', 'Ocho Rios'] },
      { code: 'CU', name: 'Cuba', flag: '🇨🇺', cities: ['Havana', 'Varadero', 'Trinidad'] },
      { code: 'BS', name: 'Bahamas', flag: '🇧🇸', cities: ['Nassau', 'Freeport', 'Exuma'] },
      { code: 'BB', name: 'Barbados', flag: '🇧🇧', cities: ['Bridgetown'] },
      { code: 'PR', name: 'Puerto Rico', flag: '🇵🇷', cities: ['San Juan', 'Ponce', 'Vieques'] },
      { code: 'AW', name: 'Aruba', flag: '🇦🇼', cities: ['Oranjestad', 'Palm Beach'] },
      { code: 'CW', name: 'Curaçao', flag: '🇨🇼', cities: ['Willemstad'] },
      { code: 'TT', name: 'Trinidad & Tobago', flag: '🇹🇹', cities: ['Port of Spain', 'Tobago'] },
      { code: 'LC', name: 'St. Lucia', flag: '🇱🇨', cities: ['Castries', 'Soufrière'] },
      { code: 'KY', name: 'Cayman Islands', flag: '🇰🇾', cities: ['George Town', 'Seven Mile Beach'] },
      { code: 'VI', name: 'US Virgin Islands', flag: '🇻🇮', cities: ['Charlotte Amalie', 'St. John'] },
      { code: 'VG', name: 'British Virgin Islands', flag: '🇻🇬', cities: ['Road Town', 'Tortola'] },
      { code: 'TC', name: 'Turks and Caicos', flag: '🇹🇨', cities: ['Providenciales', 'Grace Bay'] },
    ]
  },
  {
    id: 'south-america',
    name: 'South America',
    emoji: '🌎',
    countries: [
      { code: 'BR', name: 'Brazil', flag: '🇧🇷', cities: ['São Paulo', 'Rio de Janeiro', 'Salvador', 'Florianópolis', 'Brasília', 'Recife', 'Fortaleza'] },
      { code: 'AR', name: 'Argentina', flag: '🇦🇷', cities: ['Buenos Aires', 'Mendoza', 'Córdoba', 'Bariloche'] },
      { code: 'CO', name: 'Colombia', flag: '🇨🇴', cities: ['Bogotá', 'Medellín', 'Cartagena', 'Cali', 'Barranquilla'] },
      { code: 'PE', name: 'Peru', flag: '🇵🇪', cities: ['Lima', 'Cusco', 'Arequipa'] },
      { code: 'CL', name: 'Chile', flag: '🇨🇱', cities: ['Santiago', 'Valparaíso', 'Viña del Mar'] },
      { code: 'EC', name: 'Ecuador', flag: '🇪🇨', cities: ['Quito', 'Guayaquil', 'Cuenca'] },
      { code: 'VE', name: 'Venezuela', flag: '🇻🇪', cities: ['Caracas', 'Maracaibo'] },
      { code: 'UY', name: 'Uruguay', flag: '🇺🇾', cities: ['Montevideo', 'Punta del Este'] },
      { code: 'PY', name: 'Paraguay', flag: '🇵🇾', cities: ['Asunción'] },
      { code: 'BO', name: 'Bolivia', flag: '🇧🇴', cities: ['La Paz', 'Santa Cruz'] },
    ]
  },
  {
    id: 'western-europe',
    name: 'Western Europe',
    emoji: '🇪🇺',
    countries: [
      { code: 'GB', name: 'United Kingdom', flag: '🇬🇧', cities: ['London', 'Manchester', 'Edinburgh', 'Birmingham', 'Liverpool', 'Bristol', 'Glasgow', 'Brighton'] },
      { code: 'FR', name: 'France', flag: '🇫🇷', cities: ['Paris', 'Nice', 'Lyon', 'Marseille', 'Bordeaux', 'Cannes', 'Monaco'] },
      { code: 'DE', name: 'Germany', flag: '🇩🇪', cities: ['Berlin', 'Munich', 'Frankfurt', 'Hamburg', 'Düsseldorf', 'Cologne'] },
      { code: 'ES', name: 'Spain', flag: '🇪🇸', cities: ['Madrid', 'Barcelona', 'Ibiza', 'Marbella', 'Valencia', 'Seville', 'Mallorca', 'San Sebastián'] },
      { code: 'PT', name: 'Portugal', flag: '🇵🇹', cities: ['Lisbon', 'Porto', 'Algarve', 'Cascais'] },
      { code: 'IT', name: 'Italy', flag: '🇮🇹', cities: ['Rome', 'Milan', 'Florence', 'Venice', 'Naples', 'Amalfi', 'Capri', 'Sardinia'] },
      { code: 'NL', name: 'Netherlands', flag: '🇳🇱', cities: ['Amsterdam', 'Rotterdam', 'The Hague'] },
      { code: 'BE', name: 'Belgium', flag: '🇧🇪', cities: ['Brussels', 'Antwerp', 'Bruges'] },
      { code: 'CH', name: 'Switzerland', flag: '🇨🇭', cities: ['Zurich', 'Geneva', 'Basel', 'Zermatt', 'St. Moritz'] },
      { code: 'AT', name: 'Austria', flag: '🇦🇹', cities: ['Vienna', 'Salzburg', 'Innsbruck'] },
      { code: 'IE', name: 'Ireland', flag: '🇮🇪', cities: ['Dublin', 'Cork', 'Galway'] },
      { code: 'LU', name: 'Luxembourg', flag: '🇱🇺', cities: ['Luxembourg City'] },
      { code: 'MC', name: 'Monaco', flag: '🇲🇨', cities: ['Monte Carlo'] },
    ]
  },
  {
    id: 'northern-europe',
    name: 'Northern Europe',
    emoji: '❄️',
    countries: [
      { code: 'SE', name: 'Sweden', flag: '🇸🇪', cities: ['Stockholm', 'Gothenburg', 'Malmö'] },
      { code: 'NO', name: 'Norway', flag: '🇳🇴', cities: ['Oslo', 'Bergen', 'Tromsø'] },
      { code: 'DK', name: 'Denmark', flag: '🇩🇰', cities: ['Copenhagen', 'Aarhus'] },
      { code: 'FI', name: 'Finland', flag: '🇫🇮', cities: ['Helsinki', 'Tampere', 'Rovaniemi'] },
      { code: 'IS', name: 'Iceland', flag: '🇮🇸', cities: ['Reykjavik'] },
    ]
  },
  {
    id: 'eastern-europe',
    name: 'Eastern Europe',
    emoji: '🏰',
    countries: [
      { code: 'PL', name: 'Poland', flag: '🇵🇱', cities: ['Warsaw', 'Kraków', 'Gdańsk', 'Wrocław'] },
      { code: 'CZ', name: 'Czech Republic', flag: '🇨🇿', cities: ['Prague', 'Brno'] },
      { code: 'HU', name: 'Hungary', flag: '🇭🇺', cities: ['Budapest'] },
      { code: 'RO', name: 'Romania', flag: '🇷🇴', cities: ['Bucharest', 'Cluj-Napoca'] },
      { code: 'BG', name: 'Bulgaria', flag: '🇧🇬', cities: ['Sofia', 'Plovdiv'] },
      { code: 'SK', name: 'Slovakia', flag: '🇸🇰', cities: ['Bratislava'] },
      { code: 'HR', name: 'Croatia', flag: '🇭🇷', cities: ['Zagreb', 'Dubrovnik', 'Split', 'Hvar'] },
      { code: 'SI', name: 'Slovenia', flag: '🇸🇮', cities: ['Ljubljana', 'Bled'] },
      { code: 'RS', name: 'Serbia', flag: '🇷🇸', cities: ['Belgrade', 'Novi Sad'] },
      { code: 'BA', name: 'Bosnia & Herzegovina', flag: '🇧🇦', cities: ['Sarajevo', 'Mostar'] },
      { code: 'ME', name: 'Montenegro', flag: '🇲🇪', cities: ['Podgorica', 'Kotor', 'Budva'] },
      { code: 'AL', name: 'Albania', flag: '🇦🇱', cities: ['Tirana', 'Saranda'] },
      { code: 'MK', name: 'North Macedonia', flag: '🇲🇰', cities: ['Skopje', 'Ohrid'] },
      { code: 'EE', name: 'Estonia', flag: '🇪🇪', cities: ['Tallinn'] },
      { code: 'LV', name: 'Latvia', flag: '🇱🇻', cities: ['Riga'] },
      { code: 'LT', name: 'Lithuania', flag: '🇱🇹', cities: ['Vilnius', 'Kaunas'] },
      { code: 'UA', name: 'Ukraine', flag: '🇺🇦', cities: ['Kyiv', 'Lviv', 'Odesa'] },
    ]
  },
  {
    id: 'mediterranean',
    name: 'Mediterranean',
    emoji: '🌊',
    countries: [
      { code: 'GR', name: 'Greece', flag: '🇬🇷', cities: ['Athens', 'Mykonos', 'Santorini', 'Thessaloniki', 'Crete', 'Rhodes', 'Corfu'] },
      { code: 'TR', name: 'Turkey', flag: '🇹🇷', cities: ['Istanbul', 'Bodrum', 'Antalya', 'Ankara', 'Izmir', 'Cappadocia'] },
      { code: 'CY', name: 'Cyprus', flag: '🇨🇾', cities: ['Nicosia', 'Limassol', 'Paphos', 'Ayia Napa'] },
      { code: 'MT', name: 'Malta', flag: '🇲🇹', cities: ['Valletta', 'St. Julian\'s', 'Mdina'] },
    ]
  },
  {
    id: 'middle-east',
    name: 'Middle East',
    emoji: '🕌',
    countries: [
      { code: 'AE', name: 'United Arab Emirates', flag: '🇦🇪', cities: ['Dubai', 'Abu Dhabi', 'Sharjah'] },
      { code: 'SA', name: 'Saudi Arabia', flag: '🇸🇦', cities: ['Riyadh', 'Jeddah', 'Al Khobar'] },
      { code: 'QA', name: 'Qatar', flag: '🇶🇦', cities: ['Doha'] },
      { code: 'BH', name: 'Bahrain', flag: '🇧🇭', cities: ['Manama'] },
      { code: 'KW', name: 'Kuwait', flag: '🇰🇼', cities: ['Kuwait City'] },
      { code: 'OM', name: 'Oman', flag: '🇴🇲', cities: ['Muscat'] },
      { code: 'JO', name: 'Jordan', flag: '🇯🇴', cities: ['Amman', 'Aqaba', 'Petra'] },
      { code: 'LB', name: 'Lebanon', flag: '🇱🇧', cities: ['Beirut'] },
      { code: 'IL', name: 'Israel', flag: '🇮🇱', cities: ['Tel Aviv', 'Jerusalem', 'Haifa', 'Eilat'] },
    ]
  },
  {
    id: 'east-asia',
    name: 'East Asia',
    emoji: '🏯',
    countries: [
      { code: 'JP', name: 'Japan', flag: '🇯🇵', cities: ['Tokyo', 'Osaka', 'Kyoto', 'Fukuoka', 'Okinawa', 'Sapporo', 'Nagoya', 'Yokohama'] },
      { code: 'KR', name: 'South Korea', flag: '🇰🇷', cities: ['Seoul', 'Busan', 'Incheon', 'Jeju', 'Gangnam'] },
      { code: 'CN', name: 'China', flag: '🇨🇳', cities: ['Shanghai', 'Beijing', 'Shenzhen', 'Hong Kong', 'Macau', 'Guangzhou', 'Chengdu'] },
      { code: 'HK', name: 'Hong Kong', flag: '🇭🇰', cities: ['Central', 'Wan Chai', 'Tsim Sha Tsui', 'Lan Kwai Fong'] },
      { code: 'TW', name: 'Taiwan', flag: '🇹🇼', cities: ['Taipei', 'Taichung', 'Kaohsiung'] },
      { code: 'MN', name: 'Mongolia', flag: '🇲🇳', cities: ['Ulaanbaatar'] },
    ]
  },
  {
    id: 'southeast-asia',
    name: 'Southeast Asia',
    emoji: '🌺',
    countries: [
      { code: 'ID', name: 'Indonesia', flag: '🇮🇩', cities: ['Jakarta', 'Bali', 'Ubud', 'Seminyak', 'Canggu', 'Lombok', 'Yogyakarta', 'Bandung', 'Surabaya'] },
      { code: 'TH', name: 'Thailand', flag: '🇹🇭', cities: ['Bangkok', 'Phuket', 'Chiang Mai', 'Pattaya', 'Koh Samui', 'Krabi', 'Hua Hin'] },
      { code: 'VN', name: 'Vietnam', flag: '🇻🇳', cities: ['Ho Chi Minh City', 'Hanoi', 'Da Nang', 'Hoi An', 'Nha Trang'] },
      { code: 'SG', name: 'Singapore', flag: '🇸🇬', cities: ['Singapore'] },
      { code: 'MY', name: 'Malaysia', flag: '🇲🇾', cities: ['Kuala Lumpur', 'Penang', 'Langkawi', 'Johor Bahru', 'Kota Kinabalu'] },
      { code: 'PH', name: 'Philippines', flag: '🇵🇭', cities: ['Manila', 'Cebu', 'Boracay', 'Palawan', 'Siargao'] },
      { code: 'KH', name: 'Cambodia', flag: '🇰🇭', cities: ['Phnom Penh', 'Siem Reap', 'Sihanoukville'] },
      { code: 'MM', name: 'Myanmar', flag: '🇲🇲', cities: ['Yangon', 'Bagan', 'Mandalay'] },
      { code: 'LA', name: 'Laos', flag: '🇱🇦', cities: ['Vientiane', 'Luang Prabang'] },
      { code: 'BN', name: 'Brunei', flag: '🇧🇳', cities: ['Bandar Seri Begawan'] },
      { code: 'TL', name: 'Timor-Leste', flag: '🇹🇱', cities: ['Dili'] },
    ]
  },
  {
    id: 'south-asia',
    name: 'South Asia',
    emoji: '🏔️',
    countries: [
      { code: 'IN', name: 'India', flag: '🇮🇳', cities: ['Mumbai', 'Delhi', 'Bangalore', 'Goa', 'Jaipur', 'Hyderabad', 'Chennai', 'Kolkata'] },
      { code: 'LK', name: 'Sri Lanka', flag: '🇱🇰', cities: ['Colombo', 'Kandy', 'Galle'] },
      { code: 'MV', name: 'Maldives', flag: '🇲🇻', cities: ['Malé', 'Maafushi', 'Hulhumalé'] },
      { code: 'NP', name: 'Nepal', flag: '🇳🇵', cities: ['Kathmandu', 'Pokhara'] },
      { code: 'BD', name: 'Bangladesh', flag: '🇧🇩', cities: ['Dhaka', 'Chittagong'] },
      { code: 'PK', name: 'Pakistan', flag: '🇵🇰', cities: ['Karachi', 'Lahore', 'Islamabad'] },
    ]
  },
  {
    id: 'oceania',
    name: 'Oceania',
    emoji: '🦘',
    countries: [
      { code: 'AU', name: 'Australia', flag: '🇦🇺', cities: ['Sydney', 'Melbourne', 'Brisbane', 'Perth', 'Gold Coast', 'Adelaide', 'Cairns', 'Byron Bay'] },
      { code: 'NZ', name: 'New Zealand', flag: '🇳🇿', cities: ['Auckland', 'Queenstown', 'Wellington', 'Christchurch', 'Rotorua'] },
      { code: 'FJ', name: 'Fiji', flag: '🇫🇯', cities: ['Suva', 'Nadi', 'Denarau'] },
      { code: 'PF', name: 'French Polynesia', flag: '🇵🇫', cities: ['Papeete', 'Bora Bora', 'Moorea'] },
      { code: 'GU', name: 'Guam', flag: '🇬🇺', cities: ['Hagåtña', 'Tumon'] },
    ]
  },
  {
    id: 'africa',
    name: 'Africa',
    emoji: '🌍',
    countries: [
      { code: 'ZA', name: 'South Africa', flag: '🇿🇦', cities: ['Cape Town', 'Johannesburg', 'Durban', 'Pretoria', 'Stellenbosch'] },
      { code: 'MA', name: 'Morocco', flag: '🇲🇦', cities: ['Marrakech', 'Casablanca', 'Fez', 'Tangier', 'Agadir'] },
      { code: 'EG', name: 'Egypt', flag: '🇪🇬', cities: ['Cairo', 'Alexandria', 'Sharm El Sheikh', 'Hurghada', 'Luxor'] },
      { code: 'KE', name: 'Kenya', flag: '🇰🇪', cities: ['Nairobi', 'Mombasa', 'Diani Beach'] },
      { code: 'TZ', name: 'Tanzania', flag: '🇹🇿', cities: ['Dar es Salaam', 'Zanzibar', 'Arusha'] },
      { code: 'GH', name: 'Ghana', flag: '🇬🇭', cities: ['Accra', 'Kumasi'] },
      { code: 'NG', name: 'Nigeria', flag: '🇳🇬', cities: ['Lagos', 'Abuja'] },
      { code: 'MU', name: 'Mauritius', flag: '🇲🇺', cities: ['Port Louis', 'Grand Baie'] },
      { code: 'SC', name: 'Seychelles', flag: '🇸🇨', cities: ['Victoria', 'Mahé', 'Praslin'] },
      { code: 'RW', name: 'Rwanda', flag: '🇷🇼', cities: ['Kigali'] },
      { code: 'SN', name: 'Senegal', flag: '🇸🇳', cities: ['Dakar'] },
      { code: 'TN', name: 'Tunisia', flag: '🇹🇳', cities: ['Tunis', 'Sousse', 'Hammamet'] },
    ]
  }
];

export function getAllCountries(): Country[] {
  return regions.flatMap(region => region.countries);
}

export function findCountryByCode(code: string): Country | undefined {
  return getAllCountries().find(c => c.code === code);
}

export function findRegionByCountryCode(code: string): Region | undefined {
  return regions.find(region => 
    region.countries.some(c => c.code === code)
  );
}

export function searchCountries(query: string): Country[] {
  const lowerQuery = query.toLowerCase();
  return getAllCountries().filter(country => 
    country.name.toLowerCase().includes(lowerQuery) ||
    country.code.toLowerCase() === lowerQuery ||
    country.cities?.some(city => city.toLowerCase().includes(lowerQuery))
  );
}

export function searchCities(countryCode: string, query: string): string[] {
  const country = findCountryByCode(countryCode);
  if (!country?.cities) return [];
  const lowerQuery = query.toLowerCase();
  return country.cities.filter(city => 
    city.toLowerCase().includes(lowerQuery)
  );
}
