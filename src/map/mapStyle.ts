import type { MapStyleElement } from 'react-native-maps';

/** Dark navy map without shops or other points of interest, so buses stand out. */
export const mapStyle: MapStyleElement[] = [
  { elementType: 'geometry', stylers: [{ color: '#16275c' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#b4c3ec' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0d1a42' }] },
  { elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  {
    featureType: 'administrative',
    elementType: 'geometry.stroke',
    stylers: [{ color: '#3b549c' }],
  },
  {
    featureType: 'administrative.locality',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#ffffff' }],
  },
  { featureType: 'landscape.natural', elementType: 'geometry', stylers: [{ color: '#14305c' }] },
  { featureType: 'landscape.man_made', elementType: 'geometry', stylers: [{ color: '#1a2c66' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#3a55a4' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#16275c' }] },
  { featureType: 'road.arterial', elementType: 'geometry', stylers: [{ color: '#4967bd' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#6584dc' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#081230' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#6f86c9' }] },
];
