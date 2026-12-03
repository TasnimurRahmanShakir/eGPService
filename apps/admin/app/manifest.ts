import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'e-GP Tender BD Admin Portal',
    short_name: 'eGP Admin',
    description: 'Enterprise Administrative Portal for eGP Client & Tender Operations',
    start_url: '/',
    display: 'standalone',
    background_color: '#F8FAFC',
    theme_color: '#047857',
    orientation: 'portrait-primary',
    icons: [
      {
        src: '/e-GP Tender BD Identity-20.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/e-GP Tender BD Identity-19.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  };
}
