import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Globe2,
  Layers,
  Loader2,
  MapPin,
  PanelLeft,
  Search,
  UserRound,
  X,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import {
  DELHI_ASSEMBLY_META,
  DELHI_CONSTITUENCIES,
  DISTRICT_ORDER,
  computeDemoMentionVolume,
  describeDemoSentimentBand,
  getConstituencyByAcNo,
  type Constituency,
} from '../../data/delhiConstituencies';
import { findConstituencyBySearchQuery } from '../../lib/delhiConstituencyMatch';
import { loadGoogleMapsScript } from '../../lib/googleMapsLoader';
import {
  HEATMAP_REGION_ID_TO_DELHI_DISTRICTS,
  heatmapDataStyle,
  heatmapRegionIdForAc,
  type HeatmapMode,
  type HeatmapRegionPayload,
} from '../../data/heatmapDelhiBridge';
import bjpPartyLogo from '../../assets/party-logos/bjp.png';
import aapPartyLogo from '../../assets/party-logos/aap.png';

/**
 * Delhi Vidhan Sabha polygons: derived from DataMeet India assembly shapefile (ECI polling-station scrape),
 * filtered to ST_NAME=DELHI, 70 features. License: CC-BY-2.5 India — attribute “Data{Meet} / datameet/maps”.
 * Rebuild: place India_AC.* under scripts/delhi-ac-build/ then npm run build:delhi-ac-geo
 */
const DELHI_AC_GEOJSON_URL = `${import.meta.env.BASE_URL}geo/delhi-ac-constituencies.geojson`;

type BoundarySource = 'google' | 'delhi_geo';

const DELHI_CENTER: google.maps.LatLngLiteral = { lat: 28.6139, lng: 77.209 };
const DEFAULT_ZOOM = 10;

function dataFeatureCentroid(feature: google.maps.Data.Feature): google.maps.LatLng | null {
  const bounds = new google.maps.LatLngBounds();
  const geom = feature.getGeometry();
  if (!geom) {
    return null;
  }
  geom.forEachLatLng((ll) => {
    bounds.extend(ll);
  });
  if (bounds.isEmpty()) {
    return null;
  }
  return bounds.getCenter();
}

/** Party symbol markers sourced from local repo assets. */
function partyLogoIconUrl(party: Constituency['party']): string {
  return party === 'BJP' ? bjpPartyLogo : aapPartyLogo;
}

/** Light, desaturated basemap — calmer than default Maps */
const PREMIUM_MAP_STYLES: google.maps.MapTypeStyle[] = [
  { elementType: 'geometry', stylers: [{ color: '#eef1f5' }] },
  { elementType: 'geometry.stroke', stylers: [{ visibility: 'off' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#d4e4f2' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#6b7c93' }] },
  { featureType: 'landscape.natural', elementType: 'geometry', stylers: [{ color: '#e8edf2' }] },
  { featureType: 'road', elementType: 'geometry.fill', stylers: [{ color: '#ffffff' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#d1dae6' }] },
  { featureType: 'road.highway', elementType: 'geometry.fill', stylers: [{ color: '#f8fafc' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#c5d0e0' }] },
  { featureType: 'road.highway', elementType: 'labels.text.fill', stylers: [{ color: '#64748b' }] },
  { featureType: 'administrative', elementType: 'geometry.stroke', stylers: [{ color: '#c8d4e4' }, { weight: 0.6 }] },
  { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#475569' }] },
  { featureType: 'administrative.neighborhood', elementType: 'labels.text.fill', stylers: [{ color: '#94a3b8' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
];

function buildConstituencyGeocodeQueries(c: Constituency): string[] {
  const { name, district } = c;
  return [
    `${name}, Delhi, India`,
    `${name}, Delhi NCT, India`,
    `${name} Vidhan Sabha, Delhi, India`,
    `${name} Assembly Constituency, Delhi, India`,
    `${name} Assembly Constituency, ${district}, India`,
  ];
}

function buildSearchGeocodeQueries(raw: string): string[] {
  const t = raw.trim();
  if (!t) {
    return [];
  }
  const hasIndia = t.toLowerCase().includes('india');
  const base = hasIndia ? [t] : [t, `${t}, Delhi, India`, `${t}, Delhi NCT, India`];
  return [...new Set(base)];
}

/** Prefer geocoder rows that map to Google’s boundary “locality”–class features when possible */
function pickBoundaryGeocodeResult(results: google.maps.GeocoderResult[]): google.maps.GeocoderResult {
  const preferTypes = [
    'sublocality_level_1',
    'sublocality',
    'neighborhood',
    'locality',
    'administrative_area_level_3',
    'political',
  ];
  for (const t of preferTypes) {
    const found = results.find((r) => r.types.includes(t));
    if (found) {
      return found;
    }
  }
  return results[0];
}

function featurePlaceId(feature: google.maps.Feature): string | undefined {
  return (feature as google.maps.Feature & { placeId?: string }).placeId;
}

function partyBadgeClass(party: Constituency['party']): string {
  return party === 'BJP'
    ? 'border-orange-200/90 bg-orange-50 text-orange-950'
    : 'border-cyan-200/90 bg-cyan-50 text-cyan-950';
}

type Props = {
  apiKey: string;
  /** Geospatial command center: color 70 AC polygons by mode. */
  heatmapMode?: HeatmapMode;
  heatmapRegions?: HeatmapRegionPayload[];
  heatmapSelectedRegionId?: string | null;
  onHeatmapRegionSelect?: (regionId: string) => void;
};

const BOUNDARY_STYLE: google.maps.FeatureStyleOptions = {
  strokeColor: '#dc2626',
  strokeOpacity: 1,
  strokeWeight: 2.5,
  fillColor: '#dc2626',
  fillOpacity: 0.07,
};

export function DelhiCommandMap({
  apiKey,
  heatmapMode,
  heatmapRegions,
  heatmapSelectedRegionId,
  onHeatmapRegionSelect,
}: Props) {
  const { t } = useLanguage();
  const vectorMapId = (import.meta.env.VITE_GOOGLE_MAPS_MAP_ID ?? '').trim();
  const vectorMapIdRef = useRef(vectorMapId);
  vectorMapIdRef.current = vectorMapId;

  const mapDivRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const highlightRef = useRef<google.maps.Rectangle | null>(null);
  const markerRef = useRef<google.maps.Marker | null>(null);
  const localityLayerRef = useRef<google.maps.FeatureLayer | null>(null);
  const boundaryPlaceIdRef = useRef<string | null>(null);
  /** When vector boundaries are not ready yet, apply this place_id after mapcapabilities_changed */
  const pendingBoundaryPlaceIdRef = useRef<string | null>(null);
  const dataLayerRef = useRef<google.maps.Data | null>(null);
  const partyMarkersRef = useRef<google.maps.Marker[]>([]);
  const dataInteractivityListenersRef = useRef<google.maps.MapsEventListener[]>([]);
  const dataInteractivityAttachedRef = useRef(false);
  const prevBoundarySourceRef = useRef<BoundarySource>('delhi_geo');

  const clearPartyMarkers = useCallback(() => {
    for (const m of partyMarkersRef.current) {
      m.setMap(null);
    }
    partyMarkersRef.current = [];
  }, []);

  const [status, setStatus] = useState<'loading' | 'ready' | 'missing' | 'failed'>('loading');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [listQuery, setListQuery] = useState('');
  const [mapQuery, setMapQuery] = useState('');
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [geocoding, setGeocoding] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  /** Google geocoder + optional DDS vs bundled Delhi AC GeoJSON (DataMeet / ECI-derived) */
  const [boundarySource, setBoundarySource] = useState<BoundarySource>('delhi_geo');
  /** Delhi GeoJSON polygon hover (viewport coords) */
  const [hoverAcTip, setHoverAcTip] = useState<{ acId: number; clientX: number; clientY: number } | null>(null);
  /** Clicked AC detail card (Delhi mode) */
  const [detailAcId, setDetailAcId] = useState<number | null>(null);

  const heatmapSelectRef = useRef(onHeatmapRegionSelect);
  heatmapSelectRef.current = onHeatmapRegionSelect;
  const heatmapRegionsRef = useRef(heatmapRegions);
  heatmapRegionsRef.current = heatmapRegions;
  const heatmapModeRef = useRef(heatmapMode);
  heatmapModeRef.current = heatmapMode;

  const byDistrict = useMemo(() => {
    const m = new Map<string, Constituency[]>();
    for (const district of DISTRICT_ORDER) {
      m.set(district, DELHI_CONSTITUENCIES.filter((c) => c.district === district));
    }
    return m;
  }, []);

  const detailConstituency = useMemo(
    () => (detailAcId != null ? getConstituencyByAcNo(detailAcId) : undefined),
    [detailAcId],
  );

  const hoverConstituency = useMemo(
    () => (hoverAcTip != null ? getConstituencyByAcNo(hoverAcTip.acId) : undefined),
    [hoverAcTip],
  );

  const filteredDistrictEntries = useMemo(() => {
    const q = listQuery.trim().toLowerCase();
    const out: { district: string; items: Constituency[] }[] = [];
    for (const district of DISTRICT_ORDER) {
      let items = byDistrict.get(district) ?? [];
      if (q) {
        items = items.filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            district.toLowerCase().includes(q) ||
            c.mla.toLowerCase().includes(q),
        );
      }
      if (items.length) {
        out.push({ district, items });
      }
    }
    return out;
  }, [byDistrict, listQuery]);

  const applyBoundaryStyleForPlace = useCallback((placeId: string) => {
    const layer = localityLayerRef.current;
    if (!layer?.isAvailable || !placeId) {
      return false;
    }
    boundaryPlaceIdRef.current = placeId;
    layer.style = (options: google.maps.FeatureStyleFunctionOptions) => {
      const pid = featurePlaceId(options.feature);
      if (pid === placeId) {
        return BOUNDARY_STYLE;
      }
      return null;
    };
    return true;
  }, []);

  const clearGoogleOverlays = useCallback(() => {
    highlightRef.current?.setMap(null);
    highlightRef.current = null;
    markerRef.current?.setMap(null);
    markerRef.current = null;
    boundaryPlaceIdRef.current = null;
    pendingBoundaryPlaceIdRef.current = null;
    const layer = localityLayerRef.current;
    if (layer?.isAvailable) {
      layer.style = null;
    }
  }, []);

  const clearHighlight = clearGoogleOverlays;

  const paintGeocodeResult = useCallback(
    (result: google.maps.GeocoderResult) => {
      const map = mapRef.current;
      if (!map || !window.google?.maps) {
        return;
      }

      const geom = result.geometry;
      const viewport = geom.viewport ?? geom.bounds;
      if (!viewport) {
        return false;
      }

      clearHighlight();
      setGeoMessage(null);

      const placeId = result.place_id ?? '';
      const wantsBoundary = Boolean(vectorMapIdRef.current) && Boolean(placeId);
      let boundaryApplied = false;
      if (wantsBoundary && placeId) {
        boundaryApplied = applyBoundaryStyleForPlace(placeId);
        if (!boundaryApplied) {
          pendingBoundaryPlaceIdRef.current = placeId;
        } else {
          pendingBoundaryPlaceIdRef.current = null;
        }
      } else {
        pendingBoundaryPlaceIdRef.current = null;
      }

      if (!boundaryApplied) {
        const rect = new google.maps.Rectangle({
          bounds: viewport,
          map,
          strokeColor: wantsBoundary ? '#dc2626' : '#0f172a',
          strokeOpacity: wantsBoundary ? 0.75 : 0.88,
          strokeWeight: 2,
          fillColor: wantsBoundary ? '#dc2626' : '#0b2f5b',
          fillOpacity: wantsBoundary ? 0.06 : 0.1,
          clickable: false,
        });
        highlightRef.current = rect;
      }

      const loc = geom.location;
      if (loc) {
        markerRef.current = new google.maps.Marker({
          position: loc,
          map,
          title: result.formatted_address ?? '',
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 8,
            fillColor: boundaryApplied || wantsBoundary ? '#dc2626' : '#0b2f5b',
            fillOpacity: 1,
            strokeColor: '#ffffff',
            strokeWeight: 2,
          },
        });
      }

      map.fitBounds(viewport);
      return true;
    },
    [applyBoundaryStyleForPlace, clearHighlight],
  );

  const runGeocodeCandidates = useCallback(
    (candidates: string[], index: number) => {
      if (!mapRef.current || !window.google?.maps) {
        setGeocoding(false);
        return;
      }

      if (index >= candidates.length) {
        setGeocoding(false);
        setGeoMessage(
          'No location matched. Check spelling, or enable Geocoding API on the same key as Maps JavaScript (Google Cloud → APIs).',
        );
        return;
      }

      const address = candidates[index];
      const geocoder = new google.maps.Geocoder();
      geocoder.geocode(
        {
          address,
          componentRestrictions: { country: 'IN' },
          region: 'IN',
        },
        (results, geocoderStatus) => {
          if (geocoderStatus === 'REQUEST_DENIED') {
            setGeocoding(false);
            setGeoMessage(
              'Geocoding API is blocked or disabled. In Google Cloud Console, enable Geocoding API for this project and use the same browser key as Maps JavaScript (billing on).',
            );
            return;
          }

          if (geocoderStatus === 'INVALID_REQUEST') {
            setGeocoding(false);
            setGeoMessage('Invalid location request.');
            return;
          }

          if (geocoderStatus === 'OVER_QUERY_LIMIT') {
            setGeocoding(false);
            setGeoMessage('Geocoding quota exceeded. Check billing and API quotas in Google Cloud.');
            return;
          }

          if (geocoderStatus === 'OK' && results?.length) {
            const best = pickBoundaryGeocodeResult(results);
            const ok = paintGeocodeResult(best);
            if (ok) {
              setGeocoding(false);
              return;
            }
          }

          runGeocodeCandidates(candidates, index + 1);
        },
      );
    },
    [paintGeocodeResult],
  );

  const geocodeCandidates = useCallback(
    (candidates: string[]) => {
      const list = candidates.filter(Boolean);
      if (!list.length) {
        return;
      }
      setGeocoding(true);
      setGeoMessage(null);
      runGeocodeCandidates(list, 0);
    },
    [runGeocodeCandidates],
  );

  const onSelectConstituency = useCallback(
    (c: Constituency) => {
      setSelectedId(c.id);
      setGeoMessage(null);
      if (heatmapRegions?.length && heatmapMode) {
        const rid = heatmapRegionIdForAc(c.id, heatmapRegions);
        if (rid) {
          onHeatmapRegionSelect?.(rid);
        }
      }
      if (boundarySource === 'google') {
        geocodeCandidates(buildConstituencyGeocodeQueries(c));
      } else {
        clearGoogleOverlays();
        setDetailAcId(c.id);
      }
    },
    [boundarySource, clearGoogleOverlays, geocodeCandidates, heatmapMode, heatmapRegions, onHeatmapRegionSelect],
  );

  useEffect(() => {
    if (!heatmapRegions?.length || heatmapSelectedRegionId == null || !heatmapMode) {
      return;
    }
    const districts = HEATMAP_REGION_ID_TO_DELHI_DISTRICTS[heatmapSelectedRegionId];
    if (!districts?.length) {
      return;
    }
    const current = selectedId != null ? getConstituencyByAcNo(selectedId) : undefined;
    if (current && districts.includes(current.district)) {
      return;
    }
    const first = DELHI_CONSTITUENCIES.find((c) => districts.includes(c.district));
    if (first) {
      setSelectedId(first.id);
    }
  }, [heatmapSelectedRegionId, heatmapRegions, heatmapMode, selectedId]);

  useEffect(() => {
    if (!apiKey) {
      setStatus('missing');
      return;
    }

    let cancelled = false;
    let capListener: google.maps.MapsEventListener | null = null;

    loadGoogleMapsScript(apiKey)
      .then(() => {
        if (cancelled || !mapDivRef.current || !window.google?.maps) {
          return;
        }

        const baseOptions: google.maps.MapOptions = {
          center: DELHI_CENTER,
          zoom: DEFAULT_ZOOM,
          mapTypeControl: true,
          mapTypeControlOptions: {
            position: google.maps.ControlPosition.RIGHT_BOTTOM,
            style: google.maps.MapTypeControlStyle.DEFAULT,
          },
          streetViewControl: false,
          fullscreenControl: true,
          fullscreenControlOptions: {
            position: google.maps.ControlPosition.RIGHT_BOTTOM,
          },
          zoomControl: true,
          zoomControlOptions: {
            position: google.maps.ControlPosition.RIGHT_CENTER,
          },
          gestureHandling: 'greedy',
          backgroundColor: '#eef1f5',
        };

        if (vectorMapId) {
          baseOptions.mapId = vectorMapId;
        } else {
          baseOptions.styles = PREMIUM_MAP_STYLES;
        }

        const map = new google.maps.Map(mapDivRef.current, baseOptions);
        mapRef.current = map;

        localityLayerRef.current = null;
        if (vectorMapId) {
          try {
            localityLayerRef.current = map.getFeatureLayer(google.maps.FeatureType.LOCALITY);
          } catch {
            localityLayerRef.current = null;
          }

          capListener = google.maps.event.addListener(map, 'mapcapabilities_changed', () => {
            if (cancelled) {
              return;
            }
            const pending = pendingBoundaryPlaceIdRef.current;
            const layer = localityLayerRef.current;
            if (!pending || !layer?.isAvailable) {
              return;
            }
            const applied = applyBoundaryStyleForPlace(pending);
            if (applied) {
              pendingBoundaryPlaceIdRef.current = null;
              highlightRef.current?.setMap(null);
              highlightRef.current = null;
            }
          });
        }

        setStatus('ready');
      })
      .catch(() => setStatus('failed'));

    return () => {
      cancelled = true;
      if (capListener) {
        google.maps.event.removeListener(capListener);
      }
      clearHighlight();
      for (const m of partyMarkersRef.current) {
        m.setMap(null);
      }
      partyMarkersRef.current = [];
      for (const h of dataInteractivityListenersRef.current) {
        google.maps.event.removeListener(h);
      }
      dataInteractivityListenersRef.current = [];
      dataInteractivityAttachedRef.current = false;
      dataLayerRef.current?.setMap(null);
      dataLayerRef.current = null;
      localityLayerRef.current = null;
      mapRef.current = null;
    };
  }, [apiKey, applyBoundaryStyleForPlace, clearHighlight, vectorMapId]);

  useEffect(() => {
    if (boundarySource === 'google') {
      setHoverAcTip(null);
      setDetailAcId(null);
    }
  }, [boundarySource]);

  useEffect(() => {
    if (detailAcId == null) {
      return;
    }
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        setDetailAcId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [detailAcId]);

  /** Delhi AC GeoJSON: Delhi AC mode, or heatmap coloring (overlays on Google mode too). */
  useEffect(() => {
    if (status !== 'ready' || !mapRef.current) {
      return;
    }

    const showDelhiAcPolygons = boundarySource === 'delhi_geo' || Boolean(heatmapRegions?.length);
    if (!showDelhiAcPolygons) {
      clearPartyMarkers();
      dataLayerRef.current?.setMap(null);
      return;
    }

    if (boundarySource === 'delhi_geo') {
      clearGoogleOverlays();
    }

    let cancelled = false;
    const map = mapRef.current;

    const run = async () => {
      let data = dataLayerRef.current;
      if (!data) {
        data = new google.maps.Data();
        dataLayerRef.current = data;
        try {
          await data.loadGeoJson(DELHI_AC_GEOJSON_URL);
        } catch {
          if (!cancelled) {
            setGeoMessage('Could not load Delhi AC boundaries (check public/geo/delhi-ac-constituencies.geojson).');
          }
          return;
        }
      }

      if (cancelled) {
        return;
      }

      data.setMap(map);

      const sid = selectedId;
      const heatOn = Boolean(heatmapRegions?.length && heatmapMode);
      const regions = heatmapRegions ?? [];

      data.setStyle((feature) => {
        const acNo = Number(feature.getProperty('acNo'));
        if (heatOn) {
          return heatmapDataStyle({
            acNo,
            mode: heatmapMode!,
            regions,
            heatmapSelectedRegionId,
            mapSelectedAcId: sid,
          });
        }
        const active = sid != null && acNo === sid;
        if (active) {
          return {
            fillColor: '#dc2626',
            fillOpacity: 0.16,
            strokeColor: '#7f1d1d',
            strokeWeight: 2.75,
            strokeOpacity: 1,
            clickable: true,
          };
        }
        return {
          fillColor: '#1e293b',
          fillOpacity: 0.07,
          strokeColor: '#64748b',
          strokeWeight: 1,
          strokeOpacity: 0.5,
          clickable: true,
        };
      });

      clearPartyMarkers();
      if (!cancelled && heatOn && heatmapMode === 'party-preference') {
        data.forEach((feature) => {
          const acNo = Number(feature.getProperty('acNo'));
          if (!Number.isFinite(acNo)) {
            return;
          }
          const row = getConstituencyByAcNo(acNo);
          if (!row) {
            return;
          }
          const center = dataFeatureCentroid(feature);
          if (!center) {
            return;
          }
          const url = partyLogoIconUrl(row.party);
          if (!url) {
            return;
          }
          const marker = new google.maps.Marker({
            position: center,
            map,
            icon: {
              url,
              scaledSize: new google.maps.Size(30, 30),
              anchor: new google.maps.Point(15, 15),
            },
            optimized: true,
            zIndex: 1_000_000,
          });
          partyMarkersRef.current.push(marker);
        });
      }

      if (cancelled) {
        return;
      }

      if (!dataInteractivityAttachedRef.current) {
        const mo = data.addListener('mouseover', (e: google.maps.Data.MouseEvent) => {
          const dom = e.domEvent as globalThis.MouseEvent;
          const acNo = Number(e.feature.getProperty('acNo'));
          if (!Number.isFinite(acNo)) {
            return;
          }
          setHoverAcTip({ acId: acNo, clientX: dom.clientX, clientY: dom.clientY });
        });
        const moOut = data.addListener('mouseout', () => setHoverAcTip(null));
        const clk = data.addListener('click', (e: google.maps.Data.MouseEvent) => {
          const acNo = Number(e.feature.getProperty('acNo'));
          if (!Number.isFinite(acNo)) {
            return;
          }
          setSelectedId(acNo);
          setDetailAcId(acNo);
          setHoverAcTip(null);
          setGeoMessage(null);
          const hr = heatmapRegionsRef.current;
          const hm = heatmapModeRef.current;
          if (hr?.length && hm) {
            const rid = heatmapRegionIdForAc(acNo, hr);
            if (rid) {
              heatmapSelectRef.current?.(rid);
            }
          }
        });
        dataInteractivityListenersRef.current = [mo, moOut, clk];
        dataInteractivityAttachedRef.current = true;
      }

      if (sid != null) {
        const bounds = new google.maps.LatLngBounds();
        data.forEach((f) => {
          if (Number(f.getProperty('acNo')) !== sid) {
            return;
          }
          const geom = f.getGeometry();
          geom?.forEachLatLng((ll) => bounds.extend(ll));
        });
        if (!bounds.isEmpty()) {
          map.fitBounds(bounds, { top: 72, right: 48, bottom: 88, left: 48 });
        }
      } else {
        map.setCenter(DELHI_CENTER);
        map.setZoom(DEFAULT_ZOOM);
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [
    status,
    boundarySource,
    selectedId,
    clearGoogleOverlays,
    heatmapMode,
    heatmapRegions,
    heatmapSelectedRegionId,
    clearPartyMarkers,
  ]);

  /** Switching from Delhi GeoJSON to Google: run geocoder for current sidebar selection */
  useEffect(() => {
    const prev = prevBoundarySourceRef.current;
    prevBoundarySourceRef.current = boundarySource;
    if (prev !== 'delhi_geo' || boundarySource !== 'google' || selectedId == null) {
      return;
    }
    const c = DELHI_CONSTITUENCIES.find((x) => x.id === selectedId);
    if (c) {
      geocodeCandidates(buildConstituencyGeocodeQueries(c));
    }
  }, [boundarySource, geocodeCandidates, selectedId]);

  const onSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = mapQuery.trim();
    if (!q) {
      return;
    }

    if (boundarySource === 'delhi_geo') {
      const match = findConstituencyBySearchQuery(q);
      if (match) {
        setSelectedId(match.id);
        setDetailAcId(match.id);
        setGeoMessage(null);
        clearGoogleOverlays();
      } else {
        setGeoMessage(
          'Delhi AC mode: enter a constituency name from the list (e.g. Narela, Okhla), or switch to Google for any address.',
        );
      }
      return;
    }

    const candidates = buildSearchGeocodeQueries(mapQuery);
    if (!candidates.length) {
      return;
    }
    setSelectedId(null);
    geocodeCandidates(candidates);
  };

  const searchBarPosition =
    sidebarOpen ? 'left-3 lg:left-[min(calc(100%-1.5rem),316px)]' : 'left-[4.5rem] lg:left-4';

  if (status === 'missing') {
    return (
      <div className="flex min-h-[520px] flex-col items-center justify-center gap-4 rounded-[20px] border border-slate-200/80 bg-gradient-to-b from-slate-50 to-slate-100/80 p-10 text-center shadow-inner">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-md shadow-slate-900/5 ring-1 ring-slate-200/80">
          <MapPin className="h-7 w-7 text-slate-400" strokeWidth={1.5} />
        </div>
        <div>
          <p className="font-serif text-lg font-semibold text-slate-900">{t('Maps API key needed')}</p>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-600">
            {t('Add')} <code className="rounded-md bg-white px-1.5 py-0.5 font-mono text-xs text-slate-800 ring-1 ring-slate-200">VITE_GOOGLE_MAPS_API_KEY</code> {t('to')}{' '}
            <code className="rounded-md bg-white px-1.5 py-0.5 font-mono text-xs text-slate-800 ring-1 ring-slate-200">.env.local</code>
            — {t('enable')} <span className="font-medium text-slate-800">{t('Maps JavaScript')}</span> &{' '}
            <span className="font-medium text-slate-800">{t('Geocoding')}</span> {t('APIs')}.
          </p>
        </div>
      </div>
    );
  }

  if (status === 'failed') {
    return (
      <div className="flex min-h-[520px] items-center justify-center rounded-[20px] border border-red-100 bg-gradient-to-b from-red-50/90 to-white p-10 text-center">
        <p className="max-w-md text-sm leading-relaxed text-red-900/90">
          {t('Could not load Google Maps. Confirm the key, billing, and HTTP referrer allow')}{' '}
          <span className="font-mono text-xs">localhost:5173</span>.
        </p>
      </div>
    );
  }

  return (
    <div
      className="relative flex h-full flex-col overflow-hidden rounded-[20px] bg-slate-200/60 shadow-[0_12px_48px_-12px_rgba(15,23,42,0.18)] ring-1 ring-slate-900/[0.06]"
      style={{ fontFamily: "'Source Sans 3', system-ui, sans-serif" }}
    >
      {/* Collapsed rail — opens full constituency panel */}
      {!sidebarOpen && (
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="absolute left-3 top-3 z-[6] flex w-[52px] flex-col items-center justify-center gap-2 rounded-2xl border border-white/90 bg-white/95 py-4 shadow-[0_12px_40px_-8px_rgba(15,23,42,0.2)] backdrop-blur-md transition hover:bg-white hover:shadow-lg lg:left-4 lg:top-4"
          aria-expanded={false}
          aria-controls="delhi-ac-sidebar"
          title={t('Open constituency list')}
        >
          <PanelLeft className="h-5 w-5 text-[var(--gov-navy)]" strokeWidth={2} />
          <span className="select-none pb-1 text-[10px] font-bold uppercase leading-tight tracking-[0.18em] text-slate-500 [writing-mode:vertical-rl] [text-orientation:mixed] rotate-180">
            {t('Areas')}
          </span>
          <ChevronRight className="h-4 w-4 text-slate-400" aria-hidden />
        </button>
      )}

      {sidebarOpen && (
        <aside
          id="delhi-ac-sidebar"
          className="relative z-[5] flex max-h-[min(380px,55vh)] w-full flex-col border-b border-slate-200/50 bg-white/92 backdrop-blur-xl transition-opacity duration-200 lg:absolute lg:left-4 lg:top-4 lg:max-h-[calc(100%-2rem)] lg:w-[min(300px,calc(100%-2rem))] lg:rounded-2xl lg:border lg:border-white/80 lg:shadow-[0_16px_48px_-8px_rgba(15,23,42,0.15)]"
        >
          <div className="flex shrink-0 items-start justify-between gap-2 border-b border-slate-100/90 px-3 pb-2 pt-3 sm:px-4 sm:pb-3 sm:pt-4">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                {t('Delhi NCT')} · {t('70 ACs')}
              </p>
              <h3 className="mt-0.5 font-serif text-lg font-semibold tracking-tight text-slate-900">{t('Constituencies')}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                {t('Tap a name to focus the map. Use')} <span className="font-medium text-slate-600">{t('Delhi AC')}</span> /{' '}
                <span className="font-medium text-slate-600">{t('Google')}</span> {t('above the search bar to switch boundary source.')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              aria-label={t('Collapse constituency list')}
              title={t('Collapse')}
            >
              <ChevronLeft className="h-5 w-5" strokeWidth={2} />
            </button>
          </div>
          <div className="shrink-0 px-3 pb-2 pt-1 sm:px-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" strokeWidth={2} />
              <input
                type="search"
                value={listQuery}
                onChange={(e) => setListQuery(e.target.value)}
                placeholder={t('Filter by name, district, MLA…')}
                className="w-full rounded-full border-0 bg-slate-100/80 py-2.5 pl-10 pr-4 text-sm text-slate-800 shadow-inner outline-none transition placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-[var(--gov-navy)]/15"
              />
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-4 [scrollbar-width:thin] sm:px-3">
            {filteredDistrictEntries.map(({ district, items }) => (
              <div key={district} className="mb-1">
                <p className="sticky top-0 z-[1] bg-gradient-to-b from-white/95 to-white/80 px-2 py-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400 backdrop-blur-sm">
                  {t(district)}
                </p>
                <ul className="space-y-0.5 pr-1">
                  {items.map((c) => {
                    const active = selectedId === c.id;
                    return (
                      <li key={c.id}>
                        <button
                          type="button"
                          onClick={() => onSelectConstituency(c)}
                          className={`group flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-sm transition-all duration-200 ${
                            active
                              ? 'bg-[var(--gov-navy)] text-white shadow-md shadow-slate-900/20'
                              : 'text-slate-700 hover:bg-slate-100/90 hover:text-slate-900'
                          }`}
                        >
                          <ChevronRight
                            className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${active ? 'text-[var(--gov-saffron-light)]' : 'text-slate-300 group-hover:translate-x-0.5 group-hover:text-slate-400'}`}
                            strokeWidth={2.5}
                          />
                          <span className="truncate font-medium">{t(c.name)}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </aside>
      )}

      <div className="relative min-h-0 flex-1">
        {status === 'loading' && (
          <div className="absolute inset-0 z-[2] flex items-center justify-center bg-slate-100/80 backdrop-blur-[2px]">
            <div className="flex flex-col items-center gap-3 rounded-2xl bg-white/90 px-8 py-6 shadow-lg shadow-slate-900/10 ring-1 ring-slate-200/80">
              <Loader2 className="h-8 w-8 animate-spin text-[var(--gov-navy)]" aria-hidden />
              <span className="text-xs font-medium text-slate-500">{t('Loading map…')}</span>
            </div>
            <span className="sr-only">{t('Loading map')}</span>
          </div>
        )}


        {geoMessage && (
          <div className="absolute bottom-16 left-3 right-3 z-[4] rounded-xl border border-amber-200/80 bg-amber-50/95 px-4 py-2.5 text-xs leading-relaxed text-amber-950 shadow-md backdrop-blur-sm lg:bottom-4 lg:left-auto lg:max-w-md lg:right-4">
            {t(geoMessage)}
          </div>
        )}

        <p className="pointer-events-none absolute bottom-3 left-3 z-[4] hidden max-w-[260px] text-[10px] leading-snug text-slate-500 lg:block lg:left-auto lg:right-14 lg:max-w-[240px] lg:text-right">
          {heatmapRegions?.length && heatmapMode === 'party-preference'
            ? t(
                'Political view: each area is tinted by the sitting MLA party (Feb 2025). BJP/AAP symbol markers are shown at constituency centers. Click an area for details.',
              )
            : heatmapRegions?.length && heatmapMode
              ? t('Constituency colours match the map view you chose on the left. Click an area to update the detail panel.')
              : boundarySource === 'delhi_geo'
                ? t(
                    'Hover or click an area for MLA names (Feb 2025 results). Confirm on the Election Commission website.',
                  )
                : vectorMapId
                  ? t('Google map: outline follows the place when available; otherwise a search box on the map.')
                  : t(
                      'For sharper outlines, your team can add a Google Maps map ID in settings; otherwise a simple box is used.',
                    )}
        </p>

        <div
          ref={mapDivRef}
          className="h-full w-full"
          role="application"
          aria-label={t('Delhi map')}
        />

        {boundarySource === 'delhi_geo' && hoverAcTip && hoverConstituency && (
          <div
            className="pointer-events-none fixed z-[25] w-[min(240px,calc(100vw-1.5rem))] rounded-xl border border-slate-200/90 bg-white/97 px-3 py-2.5 shadow-[0_16px_40px_-8px_rgba(15,23,42,0.25)] backdrop-blur-md"
            style={{
              left: Math.min(
                Math.max(8, hoverAcTip.clientX + 12),
                typeof window !== 'undefined' ? window.innerWidth - 248 : hoverAcTip.clientX,
              ),
              top: Math.min(
                Math.max(8, hoverAcTip.clientY + 12),
                typeof window !== 'undefined' ? window.innerHeight - 160 : hoverAcTip.clientY,
              ),
            }}
            role="status"
          >
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
              {t('AC')} {hoverConstituency.id}
            </p>
            <p className="font-serif text-sm font-semibold text-slate-900">{t(hoverConstituency.name)}</p>
            <p className="mt-0.5 text-xs text-slate-600">{t(hoverConstituency.district)}</p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${partyBadgeClass(hoverConstituency.party)}`}
              >
                {t(hoverConstituency.party)}
              </span>
              {hoverConstituency.reserved && (
                <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                  {t('Reserved (SC)')}
                </span>
              )}
            </div>
            <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-slate-800">
              <UserRound className="h-3.5 w-3.5 shrink-0 text-slate-500" strokeWidth={2} aria-hidden />
              <span className="truncate">{hoverConstituency.mla}</span>
            </p>
          </div>
        )}

        {boundarySource === 'delhi_geo' && detailConstituency && (
          <div
            className="ac-detail-panel absolute top-3 left-3 z-[12] w-[min(340px,calc(100%-1.5rem))] max-h-[calc(100%-1.5rem)] overflow-y-auto rounded-[1.25rem] border border-white/40 bg-white/60 shadow-[0_8px_32px_rgba(11,47,91,0.18),inset_0_1px_0_rgba(255,255,255,0.6)] backdrop-blur-xl"
            role="dialog"
            aria-labelledby="ac-detail-title"
          >
            {/* Header */}
            <div className="sticky top-0 z-10 border-b border-white/30 bg-[var(--gov-navy)] px-4 pb-4 pt-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/50">
                    {t('Assembly · Feb 2025')}
                  </p>
                  <h2 id="ac-detail-title" className="mt-1 text-lg font-bold leading-tight text-white">
                    {t(detailConstituency.name)}
                  </h2>
                  <p className="mt-0.5 text-xs text-white/60">
                    {t('AC')} {detailConstituency.id} · {t(detailConstituency.district)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailAcId(null)}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white/70 backdrop-blur-sm transition hover:bg-white/25 hover:text-white"
                  aria-label={t('Close constituency details')}
                >
                  <X className="h-4 w-4" strokeWidth={2} />
                </button>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                <span
                  className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase ${partyBadgeClass(detailConstituency.party)}`}
                >
                  {t(detailConstituency.party)}
                </span>
                {detailConstituency.reserved && (
                  <span className="rounded-md border border-white/20 bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-white/80">
                    {t('SC reserved')}
                  </span>
                )}
              </div>
            </div>

            {/* Body */}
            <div className="space-y-2.5 p-4 text-sm">
              <div className="flex items-start gap-2.5 rounded-xl border border-white/50 bg-white/50 px-3 py-2.5 shadow-sm backdrop-blur-sm">
                <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-slate-700" strokeWidth={2} aria-hidden />
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{t('Elected MLA')}</p>
                  <p className="font-semibold text-slate-900">{detailConstituency.mla}</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl border border-white/50 bg-white/50 px-3 py-2.5 shadow-sm backdrop-blur-sm">
                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-700" strokeWidth={2} aria-hidden />
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{t('NCT Government')}</p>
                  <p className="text-slate-800">
                    {t('CM')}:{' '}
                    <span className="font-semibold text-slate-900">{t(DELHI_ASSEMBLY_META.chiefMinister)}</span> (
                    {t(DELHI_ASSEMBLY_META.chiefMinisterParty)})
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {t('BJP')} {DELHI_ASSEMBLY_META.rulingSeats.bjp} · {t('AAP')} {DELHI_ASSEMBLY_META.rulingSeats.aap}{' '}
                    {t('seats')}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-white/50 bg-white/50 px-3 py-2.5 shadow-sm backdrop-blur-sm">
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{t('Electors')}</p>
                <p className="mt-0.5 font-semibold tabular-nums text-slate-900">{detailConstituency.voters.toLocaleString('en-IN')}</p>
              </div>

              <div className="rounded-xl border border-white/50 bg-white/50 px-3 py-2.5 shadow-sm backdrop-blur-sm">
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{t('Sentiment Index')}</p>
                {detailConstituency.sentimentScore != null ? (
                  <div className="mt-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xl font-bold tabular-nums text-slate-900">{detailConstituency.sentimentScore}</span>
                      <span className="text-sm text-slate-500">{t('/ 100')}</span>
                    </div>
                    <p className="text-xs text-slate-600">
                      {t(describeDemoSentimentBand(detailConstituency.sentimentScore))}
                    </p>
                    <p className="text-xs text-slate-600">
                      {t('Mentions (7d):')}{' '}
                      <span className="font-medium tabular-nums text-slate-800">
                        {computeDemoMentionVolume(detailConstituency.id, detailConstituency.voters).toLocaleString('en-IN')}
                      </span>
                    </p>
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-slate-600">{t('No score available')}</p>
                )}
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  );
}
