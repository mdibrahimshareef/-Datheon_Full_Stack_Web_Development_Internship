import { useCallback, useState } from 'react';

export function useGeolocation() {
  const [status, setStatus] = useState('idle'); // 'idle' | 'locating' | 'granted' | 'denied' | 'error'
  const [geoMessage, setGeoMessage] = useState('');

  const clearGeoMessage = useCallback(() => {
    setGeoMessage('');
  }, []);

  const requestLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setStatus('error');
      setGeoMessage('Geolocation is not supported by this browser.');
      return Promise.resolve(null);
    }

    setStatus('locating');
    setGeoMessage('');

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setStatus('granted');
          setGeoMessage('');
          resolve({
            lat: position.coords.latitude,
            lon: position.coords.longitude,
          });
        },
        (error) => {
          if (error.code === error.PERMISSION_DENIED) {
            setStatus('denied');
            setGeoMessage(
              'Location permission denied. Retaining your current weather city.',
            );
          } else if (error.code === error.TIMEOUT) {
            setStatus('error');
            setGeoMessage('Location lookup timed out. Retaining current city.');
          } else {
            setStatus('error');
            setGeoMessage('Unable to determine your location. Retaining current city.');
          }
          resolve(null);
        },
        {
          enableHighAccuracy: false,
          timeout: 10000,
          maximumAge: 300000,
        },
      );
    });
  }, []);

  return {
    geoStatus: status,
    geoMessage,
    requestLocation,
    clearGeoMessage,
  };
}
