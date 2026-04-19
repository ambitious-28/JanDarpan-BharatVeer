/**
 * Single shared loader for the Maps JavaScript API (same script id/URL as CampaignGeoMap).
 */
declare global {
  interface Window {
    __gmapsLoader?: Promise<void>;
  }
}

export function loadGoogleMapsScript(apiKey: string): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.resolve();
  }
  if (window.google?.maps) {
    return Promise.resolve();
  }
  if (window.__gmapsLoader) {
    return window.__gmapsLoader;
  }

  window.__gmapsLoader = new Promise<void>((resolve, reject) => {
    const existing = document.getElementById('google-maps-script');
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Unable to load Google Maps script.')));
      return;
    }

    const script = document.createElement('script');
    script.id = 'google-maps-script';
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=visualization&v=weekly`;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Unable to load Google Maps script.'));
    document.head.appendChild(script);
  });

  return window.__gmapsLoader;
}
