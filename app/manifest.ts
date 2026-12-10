import type { MetadataRoute } from 'next';
import { BRAND_DESCRIPTION, BRAND_NAME } from '@/src/shared/constants/brand';

/**
 * Manifest gerado a partir da marca configurada. O antigo `public/site.webmanifest`
 * tinha `name`/`short_name` vazios e não acompanhava o rebrand.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: BRAND_NAME,
    short_name: BRAND_NAME,
    description: BRAND_DESCRIPTION,
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#ffffff',
    icons: [
      { src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
      { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
