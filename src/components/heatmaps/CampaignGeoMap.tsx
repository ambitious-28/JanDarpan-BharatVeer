import { useEffect, useMemo, useRef, useState } from 'react';
import { loadGoogleMapsScript } from '../../lib/googleMapsLoader';
import { useLanguage } from '../../i18n/LanguageContext';

type MapMode = 'hotspotMesh' | 'windField';

export interface GeoConstituency {
  id: string;
  name: string;
  lat: number;
  lng: number;
  indexValue: number;
  color: string;
  voters: number;
  leadingIssue: string;
}

export interface GroundIncidentPoint {
  id: string;
  lat: number;
  lng: number;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  constituencyId: string;
  label: string;
}

interface CampaignGeoMapProps {
  constituencies: GeoConstituency[];
  selectedId: string;
  onSelect: (id: string) => void;
  mapMode: MapMode;
  incidentPoints: GroundIncidentPoint[];
  selectedIncidentId: string | null;
  onIncidentSelect: (id: string) => void;
  showIncidentLayer: boolean;
}

declare global {
  interface Window {
    google?: any;
  }
}

const mapStyle = [
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ saturation: -30 }] },
  { featureType: 'administrative.land_parcel', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ saturation: -25 }, { lightness: 5 }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#9fc5f8' }, { saturation: -20 }] },
] as const;

const zoneOffsets = [
  [-0.04, -0.022],
  [-0.016, -0.045],
  [0.018, -0.042],
  [0.045, -0.012],
  [0.034, 0.032],
  [0.002, 0.048],
  [-0.03, 0.039],
  [-0.046, 0.008],
] as const;

const hotspotScatter = [
  [0, 0, 1],
  [0.008, 0.005, 0.7],
  [-0.008, -0.003, 0.66],
  [0.011, -0.007, 0.58],
  [-0.01, 0.009, 0.52],
  [0.015, 0.001, 0.47],
  [-0.014, -0.011, 0.44],
] as const;

const windTracks = [
  [
    { lat: 28.81, lng: 76.92 },
    { lat: 28.78, lng: 77.06 },
    { lat: 28.72, lng: 77.18 },
    { lat: 28.67, lng: 77.31 },
  ],
  [
    { lat: 28.7, lng: 76.9 },
    { lat: 28.67, lng: 77.02 },
    { lat: 28.62, lng: 77.15 },
    { lat: 28.58, lng: 77.29 },
  ],
  [
    { lat: 28.59, lng: 76.94 },
    { lat: 28.57, lng: 77.08 },
    { lat: 28.56, lng: 77.2 },
    { lat: 28.53, lng: 77.34 },
  ],
] as const;

const incidentColors: Record<GroundIncidentPoint['severity'], string> = {
  Low: '#22c55e',
  Medium: '#facc15',
  High: '#fb923c',
  Critical: '#ef4444',
};

const toRgba = (hex: string, alpha: number) => {
  const clean = hex.replace('#', '');
  const normalized = clean.length === 3 ? clean.split('').map((ch) => ch + ch).join('') : clean;
  const value = Number.parseInt(normalized, 16);
  const red = (value >> 16) & 255;
  const green = (value >> 8) & 255;
  const blue = value & 255;
  return `rgba(${red},${green},${blue},${alpha})`;
};

export const CampaignGeoMap = ({
  constituencies,
  selectedId,
  onSelect,
  mapMode,
  incidentPoints,
  selectedIncidentId,
  onIncidentSelect,
  showIncidentLayer,
}: CampaignGeoMapProps) => {
  const { t, currentLanguage } = useLanguage();
  const mapNodeRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const heatLayerRef = useRef<any>(null);
  const polygonsRef = useRef<any[]>([]);
  const markersRef = useRef<any[]>([]);
  const incidentMarkersRef = useRef<any[]>([]);
  const windLinesRef = useRef<any[]>([]);
  const windTimerRef = useRef<number | null>(null);
  const focusRingsRef = useRef<any[]>([]);
  const focusTimerRef = useRef<number | null>(null);

  const [status, setStatus] = useState<'loading' | 'ready' | 'missing-key' | 'failed'>('loading');

  const selected = useMemo(
    () => constituencies.find((item) => item.id === selectedId) ?? constituencies[0],
    [constituencies, selectedId],
  );

  useEffect(() => {
    const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
    if (!apiKey) {
      setStatus('missing-key');
      return;
    }

    let active = true;
    loadGoogleMapsScript(apiKey)
      .then(() => {
        if (!active || !mapNodeRef.current) {
          return;
        }

        const googleMaps = window.google;
        if (!googleMaps?.maps) {
          setStatus('failed');
          return;
        }

        mapRef.current = new googleMaps.maps.Map(mapNodeRef.current, {
          center: { lat: 28.6353, lng: 77.1675 },
          zoom: 10.25,
          minZoom: 9.4,
          maxZoom: 12.8,
          disableDefaultUI: true,
          zoomControl: true,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
          clickableIcons: false,
          gestureHandling: 'greedy',
          styles: mapStyle as any,
        });

        setStatus('ready');
      })
      .catch(() => setStatus('failed'));

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (status !== 'ready' || !mapRef.current || !window.google?.maps) {
      return;
    }
    const googleMaps = window.google;
    const map = mapRef.current;

    polygonsRef.current.forEach((polygon) => polygon.setMap(null));
    markersRef.current.forEach((marker) => marker.setMap(null));
    incidentMarkersRef.current.forEach((marker) => marker.setMap(null));
    windLinesRef.current.forEach((line) => line.setMap(null));
    focusRingsRef.current.forEach((ring) => ring.setMap(null));
    polygonsRef.current = [];
    markersRef.current = [];
    incidentMarkersRef.current = [];
    windLinesRef.current = [];
    focusRingsRef.current = [];

    if (windTimerRef.current) {
      window.clearInterval(windTimerRef.current);
      windTimerRef.current = null;
    }
    if (focusTimerRef.current) {
      window.clearInterval(focusTimerRef.current);
      focusTimerRef.current = null;
    }

    const heatPoints = constituencies.flatMap((item) =>
      hotspotScatter.map(([latOffset, lngOffset, ratio]) => ({
        location: new googleMaps.maps.LatLng(item.lat + latOffset, item.lng + lngOffset),
        weight: item.indexValue * ratio,
      })),
    );

    if (!heatLayerRef.current) {
      heatLayerRef.current = new googleMaps.maps.visualization.HeatmapLayer({
        data: heatPoints,
      });
    } else {
      heatLayerRef.current.setData(heatPoints);
    }

    heatLayerRef.current.setMap(map);
    heatLayerRef.current.set('radius', mapMode === 'hotspotMesh' ? 52 : 34);
    heatLayerRef.current.set('opacity', mapMode === 'hotspotMesh' ? 0.72 : 0.58);
    heatLayerRef.current.set(
      'gradient',
      mapMode === 'hotspotMesh'
        ? [
            'rgba(0, 0, 0, 0)',
            'rgba(34, 197, 94, 0.58)',
            'rgba(250, 204, 21, 0.65)',
            'rgba(251, 146, 60, 0.76)',
            'rgba(239, 68, 68, 0.82)',
            'rgba(126, 34, 206, 0.9)',
          ]
        : [
            'rgba(0, 0, 0, 0)',
            'rgba(56, 189, 248, 0.35)',
            'rgba(59, 130, 246, 0.45)',
            'rgba(139, 92, 246, 0.58)',
            'rgba(124, 58, 237, 0.68)',
          ],
    );

    constituencies.forEach((item) => {
      const isSelected = item.id === selectedId;
      const zonePath = zoneOffsets.map(([latOffset, lngOffset]) => ({
        lat: item.lat + latOffset,
        lng: item.lng + lngOffset,
      }));

      const polygon = new googleMaps.maps.Polygon({
        paths: zonePath,
        geodesic: true,
        strokeColor: isSelected ? '#ffffff' : '#d8e7ff',
        strokeOpacity: isSelected ? 0.92 : 0.42,
        strokeWeight: isSelected ? 2.6 : 1.25,
        fillColor: toRgba(item.color, isSelected ? 0.62 : 0.36),
        fillOpacity: 1,
      });
      polygon.addListener('click', () => onSelect(item.id));
      polygon.setMap(map);
      polygonsRef.current.push(polygon);

      const marker = new googleMaps.maps.Marker({
        position: { lat: item.lat, lng: item.lng },
        map,
        title: `${t(item.name)}: ${item.indexValue}`,
        label: {
          text: `${item.indexValue}`,
          color: '#ffffff',
          fontSize: '10px',
          fontWeight: '700',
        },
        icon: {
          path: googleMaps.maps.SymbolPath.CIRCLE,
          fillColor: isSelected ? '#ffffff' : item.color,
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeOpacity: 0.9,
          strokeWeight: 1.2,
          scale: isSelected ? 7.2 : 5.6,
        },
      });
      marker.addListener('click', () => onSelect(item.id));
      markersRef.current.push(marker);
    });

    if (mapMode === 'windField') {
      windTracks.forEach((path) => {
        const line = new googleMaps.maps.Polyline({
          path,
          geodesic: true,
          strokeColor: '#d5e6ff',
          strokeOpacity: 0.3,
          strokeWeight: 2.2,
          icons: [
            {
              icon: {
                path: googleMaps.maps.SymbolPath.FORWARD_CLOSED_ARROW,
                fillOpacity: 0.9,
                fillColor: '#f2f8ff',
                strokeOpacity: 0.7,
                strokeColor: '#d7e9ff',
                scale: 2.8,
              },
              offset: '0%',
              repeat: '120px',
            },
          ],
        });
        line.setMap(map);
        windLinesRef.current.push(line);
      });

      let offset = 0;
      windTimerRef.current = window.setInterval(() => {
        offset = (offset + 2.2) % 100;
        windLinesRef.current.forEach((line) => {
          const icons = line.get('icons');
          if (icons?.length) {
            icons[0].offset = `${offset}%`;
            line.set('icons', icons);
          }
        });
      }, 120);
    }

    if (showIncidentLayer) {
      incidentPoints.forEach((incident) => {
        const selectedIncident = incident.id === selectedIncidentId;
        const marker = new googleMaps.maps.Marker({
          position: { lat: incident.lat, lng: incident.lng },
          map,
          title: `${t(incident.label)} (${t(incident.severity)})`,
          zIndex: selectedIncident ? 190 : 130,
          icon: {
            path: googleMaps.maps.SymbolPath.CIRCLE,
            fillColor: incidentColors[incident.severity],
            fillOpacity: selectedIncident ? 1 : 0.92,
            strokeColor: '#ffffff',
            strokeOpacity: 0.95,
            strokeWeight: selectedIncident ? 1.8 : 1.2,
            scale: selectedIncident ? 8.8 : 6.2,
          },
        });
        marker.addListener('click', () => {
          onIncidentSelect(incident.id);
          onSelect(incident.constituencyId);
        });
        if (selectedIncident) {
          marker.setAnimation(googleMaps.maps.Animation.DROP);
        }
        incidentMarkersRef.current.push(marker);
      });
    }

    if (selected) {
      const inner = new googleMaps.maps.Circle({
        map,
        center: { lat: selected.lat, lng: selected.lng },
        radius: 950,
        strokeColor: '#ffffff',
        strokeOpacity: 0.92,
        strokeWeight: 1.6,
        fillOpacity: 0,
      });
      const outer = new googleMaps.maps.Circle({
        map,
        center: { lat: selected.lat, lng: selected.lng },
        radius: 1400,
        strokeColor: '#d9e9ff',
        strokeOpacity: 0.62,
        strokeWeight: 1.2,
        fillColor: '#ffffff',
        fillOpacity: 0.05,
      });
      focusRingsRef.current.push(inner, outer);

      let pulseWide = true;
      focusTimerRef.current = window.setInterval(() => {
        pulseWide = !pulseWide;
        inner.setRadius(pulseWide ? 1380 : 930);
        outer.setRadius(pulseWide ? 1980 : 1420);
      }, 920);
    }

    return () => {
      if (windTimerRef.current) {
        window.clearInterval(windTimerRef.current);
      }
      if (focusTimerRef.current) {
        window.clearInterval(focusTimerRef.current);
      }
    };
  }, [
    constituencies,
    incidentPoints,
    mapMode,
    onIncidentSelect,
    onSelect,
    selected,
    selectedId,
    selectedIncidentId,
    showIncidentLayer,
    status,
    currentLanguage,
    t,
  ]);

  useEffect(() => {
    if (!mapRef.current || !selected || status !== 'ready') {
      return;
    }
    if (selectedIncidentId) {
      const incident = incidentPoints.find((item) => item.id === selectedIncidentId);
      if (incident) {
        mapRef.current.panTo({ lat: incident.lat, lng: incident.lng });
        mapRef.current.setZoom(11.45);
        return;
      }
    }
    mapRef.current.panTo({ lat: selected.lat, lng: selected.lng });
    mapRef.current.setZoom(11.15);
  }, [incidentPoints, selected, selectedIncidentId, status]);

  return (
    <div className="absolute inset-0">
      <div ref={mapNodeRef} className="h-full w-full" />

      {status === 'missing-key' && (
        <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_20%_10%,rgba(56,189,248,0.16),transparent_28%),radial-gradient(circle_at_70%_20%,rgba(251,146,60,0.22),transparent_32%),#0b1f3a] p-6 text-center text-white">
          <div className="max-w-md rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur">
            <p className="text-sm font-semibold">{t('Google Maps API key missing')}</p>
            <p className="mt-2 text-xs text-white/80">
              {t('Add')} <code>VITE_GOOGLE_MAPS_API_KEY</code> {t('in your environment to enable the real Delhi heatmap layer.')}
            </p>
          </div>
        </div>
      )}

      {status === 'failed' && (
        <div className="absolute inset-0 grid place-items-center bg-[#0b1f3a]/95 p-6 text-center text-white">
          <div className="max-w-md rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur">
            <p className="text-sm font-semibold">{t('Unable to load Google Maps')}</p>
            <p className="mt-2 text-xs text-white/80">
              {t('Check API key, network access, and Maps JavaScript API permissions.')}
            </p>
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_12%_12%,rgba(255,255,255,0.2),transparent_22%),radial-gradient(circle_at_85%_18%,rgba(147,197,253,0.18),transparent_30%)]" />
    </div>
  );
};
