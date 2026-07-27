import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useMissionStore } from '@/state/missionStore';

const scale = 51000;
const center = [
  { lat: 12.9255, lng: 77.5670 },
  { lat: 12.9038, lng: 77.5458 }
];
const refLat = (center[1].lat + center[0].lat) / 2;
const refLng = (center[1].lng + center[0].lng) / 2;

function project(latInput: any, lngInput: any) {
  const lat = parseFloat(latInput);
  const lng = parseFloat(lngInput);
  if (isNaN(lat) || isNaN(lng)) return new THREE.Vector2(0, 0);
  const x = (lng - refLng) * scale * Math.cos((refLat * Math.PI) / 180);
  const y = (lat - refLat) * scale;
  return new THREE.Vector2(x, y);
}

export function Waypoint() {
  const activeMission = useMissionStore(state => state.activeMission);
  const currentObjectiveIndex = useMissionStore(state => state.activeMission?.currentObjectiveIndex || 0);
  
  const meshRef = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += 0.05;
      meshRef.current.position.y = 2 + Math.sin(state.clock.elapsedTime * 2) * 0.5;
    }
  });

  if (!activeMission) return null;
  
  const currentObjective = activeMission.objectives[currentObjectiveIndex];
  
  if (!currentObjective || !currentObjective.targetLat || !currentObjective.targetLng) {
    return null;
  }
  
  const pos = project(currentObjective.targetLat, currentObjective.targetLng);

  return (
    <group position={[pos.x, 0, -pos.y]}>
      {/* Light pillar */}
      <mesh position={[0, 10, 0]}>
        <cylinderGeometry args={[1, 1, 20, 16]} />
        <meshBasicMaterial color="#fbbf24" transparent opacity={0.3} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      
      {/* Floating indicator */}
      <mesh ref={meshRef}>
        <octahedronGeometry args={[1.5, 0]} />
        <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={0.5} />
      </mesh>
      
      <pointLight position={[0, 2, 0]} color="#fbbf24" intensity={2} distance={10} />
    </group>
  );
}

export default Waypoint;
