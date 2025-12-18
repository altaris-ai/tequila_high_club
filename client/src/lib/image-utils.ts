const BRAND_PLACEHOLDER = "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&h=200";
const TEQUILA_PLACEHOLDER = "https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&h=400";
const DISTILLERY_PLACEHOLDER = "https://images.unsplash.com/photo-1516684669134-de6f7c473a2a?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=300";

export function getBrandImageUrl(imageUrl: string | null | undefined): string {
  if (!imageUrl || imageUrl === '' || imageUrl.includes('/api/placeholder')) {
    return BRAND_PLACEHOLDER;
  }
  return imageUrl;
}

export function getTequilaImageUrl(imageUrl: string | null | undefined): string {
  if (!imageUrl || imageUrl === '' || imageUrl.includes('/api/placeholder')) {
    return TEQUILA_PLACEHOLDER;
  }
  return imageUrl;
}

export function getDistilleryImageUrl(imageUrl: string | null | undefined): string {
  if (!imageUrl || imageUrl === '' || imageUrl.includes('/api/placeholder')) {
    return DISTILLERY_PLACEHOLDER;
  }
  return imageUrl;
}

export function handleImageError(event: React.SyntheticEvent<HTMLImageElement>, fallbackUrl: string) {
  const target = event.currentTarget;
  if (target.src !== fallbackUrl) {
    target.src = fallbackUrl;
    target.onerror = null;
  }
}

export const IMAGE_PLACEHOLDERS = {
  brand: BRAND_PLACEHOLDER,
  tequila: TEQUILA_PLACEHOLDER,
  distillery: DISTILLERY_PLACEHOLDER,
};
