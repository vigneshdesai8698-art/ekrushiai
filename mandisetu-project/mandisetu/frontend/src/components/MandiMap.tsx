import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { MarketPrice } from '../types';

interface MandiMapProps {
  markets: MarketPrice[];
  selectedMarketId?: string;
  onSelectMarket?: (market: MarketPrice) => void;
}

export const MandiMap: React.FC<MandiMapProps> = ({ markets, selectedMarketId, onSelectMarket }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [21.15, 76.5],
      zoom: 5,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    const validMarkets = markets.filter((m) => m.latitude !== null && m.longitude !== null);
    const bounds: L.LatLngExpression[] = [];

    validMarkets.forEach((m) => {
      const lat = Number(m.latitude);
      const lng = Number(m.longitude);
      bounds.push([lat, lng]);

      const isSelected = m.id === selectedMarketId;
      const isLive = m.data_category === 'verified_live';

      const marker = L.circleMarker([lat, lng], {
        radius: isSelected ? 11 : 8,
        fillColor: isLive ? '#059669' : '#16a34a',
        color: isSelected ? '#0f172a' : '#ffffff',
        weight: isSelected ? 3 : 2,
        opacity: 1,
        fillOpacity: 0.9,
      });

      const tag = isLive ? 'VERIFIED LIVE' : 'SIMULATED DEMO';
      marker.bindPopup(`
        <div style="min-width:190px;font-family:sans-serif;">
          <div style="font-size:10px;font-weight:700;color:${isLive ? '#065f46' : '#92400e'};margin-bottom:2px;">${tag}</div>
          <div style="font-weight:700;font-size:13px;color:#0f172a;">${m.market_name}</div>
          <div style="font-size:12px;color:#475569;margin-bottom:4px;">${m.district}, ${m.state}</div>
          <div style="font-size:12px;"><strong>${m.commodity}</strong> (${m.grade})</div>
          <div style="font-size:13px;font-weight:700;color:#15803d;margin-top:3px;">Modal: ₹${m.modal_price.toLocaleString('en-IN')} / qtl</div>
          <div style="font-size:11px;color:#64748b;">Range: ₹${m.min_price} – ₹${m.max_price}</div>
        </div>
      `);

      marker.on('click', () => {
        if (onSelectMarket) onSelectMarket(m);
      });

      marker.addTo(layer);
      if (isSelected) {
        marker.openPopup();
      }
    });

    if (bounds.length > 0) {
      map.fitBounds(bounds as L.LatLngBoundsExpression, { padding: [36, 36], maxZoom: 7 });
    }
  }, [markets, selectedMarketId, onSelectMarket]);

  return (
    <div className="relative w-full h-[340px] rounded-2xl overflow-hidden border border-emerald-200 bg-emerald-50">
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
};
