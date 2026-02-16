export interface Venue {
  id: number;
  name: string;
  address: string;
  city: string;
  country: string;
  countryCode?: string;
  latitude?: string;
  longitude?: string;
  logo?: string;
  isActive: boolean;
  isFeatured: boolean;
}

export interface VenueMenuItem {
  id: number;
  venueId: number;
  tequilaId?: number;
  customName: string;
  price: number;
  isAvailable: boolean;
  category: string;
  description?: string;
}

export interface ShotOption {
  id: string;
  name: string;
  description: string;
  price: number;
  tier: 'house' | 'premium' | 'top-shelf';
  category: 'shots' | 'cocktails' | 'bottles';
}

export interface CartItem {
  item: ShotOption;
  quantity: number;
}

export interface RecipientUser {
  id: number;
  username: string;
  firstName: string;
  profileImage?: string;
}

export type DrinkCategory = 'shots' | 'cocktails' | 'bottles';
export type OccasionTag = 'none' | 'birthday' | 'celebration' | 'congrats' | 'thank-you' | 'just-because';
export type CheckoutStep = 'menu' | 'review' | 'confirmed';
