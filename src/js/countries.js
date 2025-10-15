// Full ISO country loader with REST Countries API and local caching
const CACHE_KEY = 'flagguesser.countries.v1';
const CACHE_EXPIRY = 24 * 60 * 60 * 1000; // 24 hours

let COUNTRIES = [];

export async function loadCountries() {
  // Check cache first
  const cached = getCachedCountries();
  if (cached) {
    COUNTRIES = cached;
    return COUNTRIES;
  }

  try {
    // Load from REST Countries API
    const response = await fetch('https://restcountries.com/v3.1/all?fields=name,cca2,region,subregion');
    const data = await response.json();
    
    COUNTRIES = data.map(country => ({
      code: country.cca2,
      name: country.name.common,
      region: country.region,
      subregion: country.subregion,
      hints: [
        country.region || '',
        country.subregion || '',
        country.name.common.split(' ').slice(0, 2).join(' ') // First two words as hint
      ].filter(Boolean)
    }));

    // Cache the result
    setCachedCountries(COUNTRIES);
    return COUNTRIES;
  } catch (error) {
    console.error('Failed to load countries from API:', error);
    
    // Fallback to local data
    try {
      const response = await fetch('assets/data/countries.json');
      const data = await response.json();
      COUNTRIES = data.map(c => ({
        code: c.code,
        name: c.name,
        region: c.continent,
        hints: [c.continent || '']
      }));
      return COUNTRIES;
    } catch (fallbackError) {
      console.error('Failed to load local countries:', fallbackError);
      // Ultimate fallback
      COUNTRIES = [
        { code: "US", name: "United States", region: "Americas", hints: ["North America"] },
        { code: "GB", name: "United Kingdom", region: "Europe", hints: ["Europe"] },
        { code: "CA", name: "Canada", region: "Americas", hints: ["North America"] },
        { code: "JP", name: "Japan", region: "Asia", hints: ["Asia"] }
      ];
      return COUNTRIES;
    }
  }
}

function getCachedCountries() {
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (!cached) return null;
    
    const { data, timestamp } = JSON.parse(cached);
    if (Date.now() - timestamp > CACHE_EXPIRY) {
      localStorage.removeItem(CACHE_KEY);
      return null;
    }
    
    return data;
  } catch {
    return null;
  }
}

function setCachedCountries(countries) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({
      data: countries,
      timestamp: Date.now()
    }));
  } catch (error) {
    console.warn('Failed to cache countries:', error);
  }
}

export function getCountries() {
  return COUNTRIES;
}

export function getRandomCountry(excludeCode) {
  const pool = excludeCode ? COUNTRIES.filter(c => c.code !== excludeCode) : COUNTRIES;
  return pool[Math.floor(Math.random() * pool.length)];
}
