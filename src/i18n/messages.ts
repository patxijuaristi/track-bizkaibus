export type Language = 'es' | 'eu';

export type Messages = {
  chooseLine: string;
  changeLine: string;
  searchLines: string;
  favoriteLines: string;
  addFavorite: (line: string) => string;
  removeFavorite: (line: string) => string;
  recentLines: string;
  runningLines: string;
  idleLines: string;
  allLines: string;
  noLines: string;
  busCount: (count: number) => string;
  close: string;
  showAllBuses: string;
  myLocation: string;
  locationDenied: string;
  locationUnavailable: string;
  loading: string;
  noBuses: (line: string) => string;
  positions: (time: string, minutes: number) => string;
  oldPositions: (time: string, minutes: number) => string;
  connectionError: string;
  formatError: string;
  retry: string;
  bus: (id: string) => string;
  positionTime: (time: string) => string;
  unknownDirection: string;
  about: string;
  source: string;
  privacy: string;
};

export const messages: Record<Language, Messages> = {
  es: {
    chooseLine: 'Elige una línea',
    changeLine: 'Cambiar de línea',
    searchLines: 'Busca por número o destino',
    favoriteLines: 'Favoritas',
    addFavorite: (line) => `Añadir ${line} a favoritas`,
    removeFavorite: (line) => `Quitar ${line} de favoritas`,
    recentLines: 'Recientes',
    runningLines: 'Con autobuses ahora',
    idleLines: 'Sin autobuses ahora',
    allLines: 'Todas las líneas',
    noLines: 'No se ha encontrado ninguna línea',
    busCount: (count) => (count === 1 ? '1 bus' : `${count} buses`),
    close: 'Cerrar',
    showAllBuses: 'Ver todos los autobuses',
    myLocation: 'Ver mi ubicación',
    locationDenied: 'Sin permiso de ubicación. Puedes darlo en los ajustes del móvil.',
    locationUnavailable: 'No se ha encontrado tu ubicación. Comprueba que está activada.',
    loading: 'Cargando autobuses…',
    noBuses: (line) => `Ahora no hay autobuses de la línea ${line}`,
    positions: (time, minutes) => `Posiciones de las ${time} (hace ${minutes} min)`,
    oldPositions: (time, minutes) => `Posiciones antiguas, de las ${time} (hace ${minutes} min)`,
    connectionError: 'No se han podido actualizar los datos. Comprueba la conexión.',
    formatError: 'La app no puede leer los datos recibidos de Bizkaibus.',
    retry: 'Reintentar',
    bus: (id) => `Autobús ${id}`,
    positionTime: (time) => `Posición de las ${time}`,
    unknownDirection: 'Sentido desconocido',
    about: 'Sobre la app',
    source:
      'App no oficial, sin relación con Bizkaibus ni con ninguna entidad pública.\n\nDatos: Consorcio de Transportes de Bizkaia, con licencia CC BY 4.0, modificados.',
    privacy: 'Política de privacidad',
  },
  eu: {
    chooseLine: 'Aukeratu linea bat',
    changeLine: 'Aldatu linea',
    searchLines: 'Bilatu zenbakiaren edo helmugaren arabera',
    favoriteLines: 'Gogokoak',
    addFavorite: (line) => `Gehitu ${line} gogokoetara`,
    removeFavorite: (line) => `Kendu ${line} gogokoetatik`,
    recentLines: 'Azkenak',
    runningLines: 'Orain autobusak dituztenak',
    idleLines: 'Orain autobusik gabe',
    allLines: 'Linea guztiak',
    noLines: 'Ez da linearik aurkitu',
    busCount: (count) => (count === 1 ? 'Bus 1' : `${count} bus`),
    close: 'Itxi',
    showAllBuses: 'Ikusi autobus guztiak',
    myLocation: 'Ikusi nire kokapena',
    locationDenied: 'Kokapen-baimenik gabe. Mugikorraren ezarpenetan eman dezakezu.',
    locationUnavailable: 'Ez da zure kokapena aurkitu. Egiaztatu aktibatuta dagoela.',
    loading: 'Autobusak kargatzen…',
    noBuses: (line) => `Une honetan ez dago ${line} lineako autobusik`,
    positions: (time, minutes) => `Posizioen ordua: ${time} (duela ${minutes} min)`,
    oldPositions: (time, minutes) => `Posizio zaharrak. Ordua: ${time} (duela ${minutes} min)`,
    connectionError: 'Ezin izan dira datuak eguneratu. Egiaztatu konexioa.',
    formatError: 'Aplikazioak ezin ditu irakurri Bizkaibusetik jasotako datuak.',
    retry: 'Saiatu berriro',
    bus: (id) => `${id} autobusa`,
    positionTime: (time) => `Posizioaren ordua: ${time}`,
    unknownDirection: 'Norabide ezezaguna',
    about: 'Aplikazioari buruz',
    source:
      'Aplikazio ez-ofiziala, Bizkaibusekin eta erakunde publikoekin loturarik gabea.\n\nDatuak: Bizkaiko Garraio Partzuergoa, CC BY 4.0 lizentziarekin, eraldatuak.',
    privacy: 'Pribatutasun-politika',
  },
};

/** First supported language in the phone's list, or Spanish. */
export function pickLanguage(codes: (string | null)[]): Language {
  return codes.find((code): code is Language => code === 'es' || code === 'eu') ?? 'es';
}

export function formatTime(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
