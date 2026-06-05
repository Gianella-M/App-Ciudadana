import React, { useCallback, useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import { DivIcon } from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface LocationMapProps {
  latitude: number;
  longitude: number;
  onLocationChange: (lat: number, lng: number) => void;
}

const MapClickHandler: React.FC<{ onClick: (lat: number, lng: number) => void }> = ({ onClick }) => {
  useMapEvents({
    click: (e) => {
      onClick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
};

const MapUpdater: React.FC<{ center: [number, number] }> = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
};

export const LocationMap: React.FC<LocationMapProps> = React.memo(
  ({ latitude, longitude, onLocationChange }) => {
    const position: [number, number] = useMemo(
      () => [latitude, longitude],
      [latitude, longitude]
    );

    const handleMapClick = useCallback(
      (lat: number, lng: number) => {
        onLocationChange(lat, lng);
      },
      [onLocationChange]
    );

    const handleMarkerDrag = useCallback(
      (e: any) => {
        const latLng = e.target.getLatLng();
        onLocationChange(latLng.lat, latLng.lng);
      },
      [onLocationChange]
    );

    const icon = useMemo(
      () =>
        new DivIcon({
          className: 'custom-marker',
          html: `<div style="
            background-color: #d97706;
            width: 24px;
            height: 24px;
            border-radius: 50%;
            border: 3px solid white;
            box-shadow: 0 2px 6px rgba(0,0,0,0.3);
          "></div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        }),
      []
    );

    return (
      <div className="rounded-lg overflow-hidden border border-stone-300 shadow-sm">
        <MapContainer
          center={position}
          zoom={15}
          style={{ height: '280px', width: '100%' }}
          className="z-0"
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />
          <MapClickHandler onClick={handleMapClick} />
          <MapUpdater center={position} />
          <Marker
            position={position}
            draggable={true}
            eventHandlers={{
              dragend: handleMarkerDrag,
            }}
            icon={icon}
          />
        </MapContainer>
        <p className="text-xs text-stone-500 bg-stone-50 px-3 py-2">
          Arrastrá el pin naranja o hacé click en el mapa para ajustar la ubicación exacta.
        </p>
      </div>
    );
  }
);

LocationMap.displayName = 'LocationMap';