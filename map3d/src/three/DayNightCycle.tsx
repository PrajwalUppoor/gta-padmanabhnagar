import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sky, Stars, Environment } from '@react-three/drei';
import * as THREE from 'three';

export function DayNightCycle() {
  const dirLightRef = useRef<THREE.DirectionalLight>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight>(null);
  
  // A simple game clock (0 to 24)
  const clockRef = useRef(12); // start at noon
  const timeScale = 0.5; // game hours per real second

  useFrame((state, delta) => {
    // Update game clock
    clockRef.current = (clockRef.current + delta * timeScale) % 24;
    const time = clockRef.current;
    
    // Calculate sun position based on time (0 to 24)
    // At 12, sun is highest. At 0/24, sun is lowest.
    // Map time 0-24 to angle -PI/2 to 3PI/2
    const angle = ((time - 6) / 24) * Math.PI * 2;
    
    const radius = 500;
    const sunX = Math.cos(angle) * radius;
    const sunY = Math.sin(angle) * radius;
    const sunZ = Math.sin(angle) * radius * 0.5; // slight tilt
    
    if (dirLightRef.current) {
      dirLightRef.current.position.set(sunX, Math.max(sunY, -100), sunZ);
      
      // Adjust intensity and color based on time
      let intensity = 0;
      const color = new THREE.Color();
      
      if (time >= 6 && time <= 18) {
        // Daytime
        intensity = Math.sin(((time - 6) / 12) * Math.PI) * 1.5;
        
        if (time < 8 || time > 16) {
          // Golden hour (warm color)
          color.setHex(0xffaa55);
        } else {
          // Midday (bright white/yellow)
          color.setHex(0xffffee);
        }
      } else {
        // Night time (moonlight)
        intensity = 0.1;
        color.setHex(0x5588ff);
      }
      
      dirLightRef.current.intensity = intensity;
      dirLightRef.current.color.copy(color);
    }
    
    if (hemiLightRef.current) {
      // Adjust hemisphere light
      let intensity = 0.3;
      if (time < 6 || time > 18) {
        intensity = 0.05; // Darker at night
      }
      hemiLightRef.current.intensity = intensity;
    }
  });

  return (
    <>
      <ambientLight intensity={0.2} />
      <directionalLight 
        ref={dirLightRef}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-300}
        shadow-camera-right={300}
        shadow-camera-top={300}
        shadow-camera-bottom={-300}
        shadow-camera-far={2000}
      />
      <hemisphereLight ref={hemiLightRef} args={['#87ceeb', '#4a7c3f', 0.3]} />
      
      <Sky distance={450000} sunPosition={dirLightRef.current ? dirLightRef.current.position.toArray() : [120, 180, 60]} inclination={0} azimuth={0.25} rayleigh={0.5} />
      <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
      <Environment preset="city" />
    </>
  );
}

export default DayNightCycle;
