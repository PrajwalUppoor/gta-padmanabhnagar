import React, { useEffect, useState, useRef } from 'react';
import { useCarStore } from '@/state/carStore';

const RADIO_STATIONS = [
  { id: 'off', name: 'Radio Off', tracks: [] },
  { id: 'bengaluru_beats', name: 'Bengaluru Beats (Kannada)', tracks: ['/audio/radio_kannada_1.mp3'] },
  { id: 'synthwave', name: 'Cyberpunk Synthwave', tracks: ['/audio/radio_synthwave_1.mp3'] },
  { id: 'lofi', name: 'Traffic Lofi', tracks: ['/audio/radio_lofi_1.mp3'] }
];

export function AudioSystem() {
  const { isInVehicle } = useCarStore();
  const [stationIndex, setStationIndex] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const sfxRef = useRef<HTMLAudioElement | null>(null);
  
  const [showUI, setShowUI] = useState(false);
  const uiTimeout = useRef<any>(null);

  useEffect(() => {
    // SFX for entering/exiting vehicle
    if (!sfxRef.current) {
      sfxRef.current = new Audio();
      sfxRef.current.volume = 0.5;
    }
    
    if (isInVehicle) {
      sfxRef.current.src = '/audio/door_close.mp3';
      sfxRef.current.play().catch(() => {});
      
      // Turn on radio if it was on
      if (stationIndex > 0 && audioRef.current) {
        audioRef.current.play().catch(() => {});
      }
    } else {
      sfxRef.current.src = '/audio/door_open.mp3';
      sfxRef.current.play().catch(() => {});
      
      // Pause radio when exiting vehicle
      if (audioRef.current) {
        audioRef.current.pause();
      }
    }
  }, [isInVehicle]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isInVehicle) return;
      
      // Press 'R' to change radio station
      if (e.code === 'KeyR') {
        const nextIndex = (stationIndex + 1) % RADIO_STATIONS.length;
        setStationIndex(nextIndex);
        
        setShowUI(true);
        if (uiTimeout.current) clearTimeout(uiTimeout.current);
        uiTimeout.current = setTimeout(() => setShowUI(false), 3000);
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isInVehicle, stationIndex]);

  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.loop = true;
      audioRef.current.volume = 0.3;
    }

    const station = RADIO_STATIONS[stationIndex];
    if (station.id === 'off') {
      audioRef.current.pause();
    } else if (station.tracks.length > 0) {
      audioRef.current.src = station.tracks[0];
      if (isInVehicle) {
        audioRef.current.play().catch(() => {});
      }
    }
  }, [stationIndex, isInVehicle]);

  return (
    <>
      {showUI && (
        <div style={{
          position: 'absolute',
          top: '20px',
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'rgba(0, 0, 0, 0.8)',
          color: '#38bdf8',
          padding: '10px 20px',
          borderRadius: '20px',
          fontFamily: 'monospace',
          fontSize: '18px',
          fontWeight: 'bold',
          border: '2px solid #38bdf8',
          zIndex: 9999,
          pointerEvents: 'none',
          boxShadow: '0 0 10px #38bdf8',
        }}>
          📻 RADIO: {RADIO_STATIONS[stationIndex].name}
        </div>
      )}
    </>
  );
}

export default AudioSystem;
