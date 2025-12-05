import { useState, useEffect, useCallback } from 'react';
import { findCountryByCode, regions, type Country } from '@/data/countries';

interface LocationState {
  countryCode: string | null;
  countryName: string | null;
  city: string | null;
  isLoading: boolean;
  error: string | null;
  isSupported: boolean;
}

interface GeolocationResult {
  latitude: number;
  longitude: number;
}

async function reverseGeocode(lat: number, lng: number): Promise<{ countryCode: string; city: string } | null> {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&accept-language=en`
    );
    
    if (!response.ok) {
      throw new Error('Geocoding failed');
    }
    
    const data = await response.json();
    const address = data.address || {};
    
    return {
      countryCode: address.country_code?.toUpperCase() || '',
      city: address.city || address.town || address.village || address.municipality || ''
    };
  } catch (error) {
    console.error('Reverse geocoding error:', error);
    return null;
  }
}

function getCountryFromTimezone(): string | null {
  try {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    
    const timezoneToCountry: Record<string, string> = {
      'America/New_York': 'US',
      'America/Chicago': 'US',
      'America/Denver': 'US',
      'America/Los_Angeles': 'US',
      'America/Phoenix': 'US',
      'America/Anchorage': 'US',
      'Pacific/Honolulu': 'US',
      'America/Toronto': 'CA',
      'America/Vancouver': 'CA',
      'America/Montreal': 'CA',
      'America/Mexico_City': 'MX',
      'America/Cancun': 'MX',
      'America/Tijuana': 'MX',
      'Europe/London': 'GB',
      'Europe/Paris': 'FR',
      'Europe/Berlin': 'DE',
      'Europe/Madrid': 'ES',
      'Europe/Rome': 'IT',
      'Europe/Amsterdam': 'NL',
      'Europe/Brussels': 'BE',
      'Europe/Vienna': 'AT',
      'Europe/Zurich': 'CH',
      'Europe/Stockholm': 'SE',
      'Europe/Oslo': 'NO',
      'Europe/Copenhagen': 'DK',
      'Europe/Helsinki': 'FI',
      'Europe/Dublin': 'IE',
      'Europe/Lisbon': 'PT',
      'Europe/Warsaw': 'PL',
      'Europe/Prague': 'CZ',
      'Europe/Budapest': 'HU',
      'Europe/Athens': 'GR',
      'Europe/Istanbul': 'TR',
      'Asia/Tokyo': 'JP',
      'Asia/Seoul': 'KR',
      'Asia/Shanghai': 'CN',
      'Asia/Hong_Kong': 'HK',
      'Asia/Singapore': 'SG',
      'Asia/Bangkok': 'TH',
      'Asia/Jakarta': 'ID',
      'Asia/Kuala_Lumpur': 'MY',
      'Asia/Manila': 'PH',
      'Asia/Ho_Chi_Minh': 'VN',
      'Asia/Dubai': 'AE',
      'Asia/Kolkata': 'IN',
      'Asia/Taipei': 'TW',
      'Australia/Sydney': 'AU',
      'Australia/Melbourne': 'AU',
      'Australia/Brisbane': 'AU',
      'Australia/Perth': 'AU',
      'Pacific/Auckland': 'NZ',
      'Pacific/Fiji': 'FJ',
      'Africa/Johannesburg': 'ZA',
      'Africa/Cairo': 'EG',
      'Africa/Lagos': 'NG',
      'Africa/Nairobi': 'KE',
      'America/Sao_Paulo': 'BR',
      'America/Buenos_Aires': 'AR',
      'America/Bogota': 'CO',
      'America/Lima': 'PE',
      'America/Santiago': 'CL',
      'America/Caracas': 'VE',
      'Indian/Maldives': 'MV',
      'Indian/Mauritius': 'MU',
    };
    
    if (timezone.includes('/')) {
      const directMatch = timezoneToCountry[timezone];
      if (directMatch) return directMatch;
      
      const region = timezone.split('/')[0];
      const regionDefaults: Record<string, string> = {
        'America': 'US',
        'Europe': 'GB',
        'Asia': 'SG',
        'Africa': 'ZA',
        'Australia': 'AU',
        'Pacific': 'AU',
        'Indian': 'IN'
      };
      return regionDefaults[region] || null;
    }
    
    return null;
  } catch {
    return null;
  }
}

export function useLocation() {
  const [state, setState] = useState<LocationState>({
    countryCode: null,
    countryName: null,
    city: null,
    isLoading: true,
    error: null,
    isSupported: typeof navigator !== 'undefined' && 'geolocation' in navigator
  });

  const detectLocation = useCallback(async () => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));
    
    const timezoneCountry = getCountryFromTimezone();
    if (timezoneCountry) {
      const country = findCountryByCode(timezoneCountry);
      if (country) {
        setState({
          countryCode: timezoneCountry,
          countryName: country.name,
          city: null,
          isLoading: false,
          error: null,
          isSupported: true
        });
      }
    }
    
    if (!navigator.geolocation) {
      if (!timezoneCountry) {
        setState(prev => ({
          ...prev,
          isLoading: false,
          error: 'Location services not available',
          countryCode: 'US',
          countryName: 'United States'
        }));
      }
      return;
    }
    
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: false,
          timeout: 10000,
          maximumAge: 300000
        });
      });
      
      const result = await reverseGeocode(
        position.coords.latitude,
        position.coords.longitude
      );
      
      if (result && result.countryCode) {
        const country = findCountryByCode(result.countryCode);
        setState({
          countryCode: result.countryCode,
          countryName: country?.name || result.countryCode,
          city: result.city || null,
          isLoading: false,
          error: null,
          isSupported: true
        });
      } else if (!timezoneCountry) {
        setState(prev => ({
          ...prev,
          isLoading: false,
          error: 'Could not determine country'
        }));
      }
    } catch (error) {
      if (!timezoneCountry) {
        setState(prev => ({
          ...prev,
          isLoading: false,
          error: 'Location access denied',
          countryCode: 'US',
          countryName: 'United States'
        }));
      } else {
        setState(prev => ({ ...prev, isLoading: false }));
      }
    }
  }, []);

  useEffect(() => {
    detectLocation();
  }, [detectLocation]);

  const setCountry = useCallback((countryCode: string) => {
    const country = findCountryByCode(countryCode);
    if (country) {
      setState(prev => ({
        ...prev,
        countryCode,
        countryName: country.name,
        city: null
      }));
    }
  }, []);

  return {
    ...state,
    detectLocation,
    setCountry
  };
}

export function getRegionForCountry(countryCode: string): string | null {
  for (const region of regions) {
    if (region.countries.some(c => c.code === countryCode)) {
      return region.id;
    }
  }
  return null;
}
