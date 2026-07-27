import React, { useRef, useMemo, useEffect, useCallback, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF, Html } from "@react-three/drei";
import * as THREE from "three";
import { useCarStore } from "@/state/carStore";

const scale = 51000;
const refLat = (12.9038 + 12.9255) / 2;
const refLng = (77.5458 + 77.5670) / 2;

function project(latInput: any, lngInput: any) {
  const lat = parseFloat(latInput);
  const lng = parseFloat(lngInput);
  if (isNaN(lat) || isNaN(lng)) {
    return new THREE.Vector2(0, 0);
  }
  const x = (lng - refLng) * scale * Math.cos((refLat * Math.PI) / 180);
  const y = (lat - refLat) * scale;
  return new THREE.Vector2(x, y);
}

type VehicleDef = {
  id: string;
  type: string;
  model: string;
  lat: number;
  lng: number;
  rotation: number;
  scale: number;
  yOffset: number;
  label: string;
};

// Vehicle spawn locations in Padmanabhanagar (placed around the spawn coordinate: 12.9215237, 77.5602068)
// Copes with different model import scales (e.g. mm/cm vs meters) and keeps wheels on ground
const VEHICLES: VehicleDef[] = [
  { id: 'bmw_1', type: 'bmw', model: '/bmw.glb', lat: 12.9216237, lng: 77.5602068, rotation: 0.5, scale: 1.5, yOffset: 0.0, label: 'BMW M3' },
  { id: 'auto_1', type: 'auto', model: '/auto.glb', lat: 12.9214237, lng: 77.5600068, rotation: 1.2, scale: 3.5, yOffset: 0.6, label: 'Auto Rickshaw' },
  { id: 'bus_1', type: 'bus', model: '/bus.glb', lat: 12.9212237, lng: 77.5598068, rotation: 0, scale: 3.8, yOffset: 1.2, label: 'BMTC Bus' },
  { id: 'bullet_1', type: 'bullet', model: '/bullet.glb', lat: 12.9215237, lng: 77.5604068, rotation: -0.8, scale: 0.06, yOffset: 0.3, label: 'Royal Enfield Bullet' },
  { id: 'rx115_1', type: 'rx115', model: '/rx115.glb', lat: 12.9217237, lng: 77.5606068, rotation: 2.1, scale: 0.06, yOffset: 0.3, label: 'Yamaha RX115' },
  { id: 'bicycle_1', type: 'bicycle', model: '/bicycle.glb', lat: 12.9214237, lng: 77.5602068, rotation: 0.8, scale: 0.012, yOffset: 0.1, label: 'Bicycle' },
  { id: 'wagonr_1', type: 'wagonr', model: '/wagonr.glb', lat: 12.9211237, lng: 77.5597068, rotation: -0.5, scale: 0.015, yOffset: 0.1, label: 'Maruti Wagon R' },
  { id: 'creta_1', type: 'creta', model: '/creta.glb', lat: 12.9218237, lng: 77.5599068, rotation: 1.5, scale: 0.015, yOffset: 0.1, label: 'Hyundai Creta' },
  { id: 'tatapunch_1', type: 'tatapunch', model: '/tatapunch.glb', lat: 12.9210237, lng: 77.5600068, rotation: 0.5, scale: 0.015, yOffset: 0.1, label: 'Tata Punch' },
  { id: 'alto_1', type: 'alto', model: '/alto.glb', lat: 12.9213237, lng: 77.5602068, rotation: -1.2, scale: 0.015, yOffset: 0.1, label: 'Maruti Alto' },
  { id: 'maruti800_1', type: 'maruti800', model: '/maruti800.glb', lat: 12.9216237, lng: 77.5606068, rotation: 0.0, scale: 0.015, yOffset: 0.1, label: 'Maruti 800' },
  { id: 'police_1', type: 'police', model: '/police.glb', lat: 12.9220237, lng: 77.5601068, rotation: -0.5, scale: 0.015, yOffset: 0.1, label: 'Police Cruiser' },
  { id: 'ambulance_1', type: 'ambulance', model: '/ambulance.glb', lat: 12.9210237, lng: 77.5605068, rotation: 0.5, scale: 0.015, yOffset: 0.1, label: 'Ambulance' },
  { id: 'taxi_1', type: 'taxi', model: '/taxi.glb', lat: 12.9219237, lng: 77.5595068, rotation: 1.0, scale: 0.015, yOffset: 0.1, label: 'Taxi Cab' },
];

const AVAILABLE_GLBS = [
  '/bmw.glb', '/auto.glb', '/bus.glb', '/bullet.glb', '/rx115.glb',
  '/bicycle.glb', '/wagonr.glb', '/creta.glb', '/tatapunch.glb',
  '/alto.glb', '/maruti800.glb'
];

function VehicleModel({ def, playerGroupRef }: { def: VehicleDef; playerGroupRef: React.RefObject<THREE.Group> }) {
  const groupRef = useRef<THREE.Group>(null);
  const modelPath = AVAILABLE_GLBS.includes(def.model) ? def.model : '/wagonr.glb';
  const { scene } = useGLTF(modelPath);
  const clonedScene = useMemo(() => scene.clone(), [scene]);
  const pos = useMemo(() => project(def.lat, def.lng), [def.lat, def.lng]);

  const isInVehicle = useCarStore(state => state.isInVehicle);
  const currentVehicleId = useCarStore(state => state.currentVehicleId);
  const nearbyVehicleId = useCarStore(state => state.nearbyVehicleId);
  const setNearbyVehicleId = useCarStore(state => state.setNearbyVehicleId);
  const enterVehicle = useCarStore(state => state.enterVehicle);
  const exitVehicle = useCarStore(state => state.exitVehicle);
  const health = useCarStore(state => state.health);
  const pitch = useCarStore(state => state.pitch);
  const roll = useCarStore(state => state.roll);

  const isThisVehicle = currentVehicleId === def.id;
  const isNearby = nearbyVehicleId === def.id;
  const INTERACT_DIST = 6;

  // Flashing lights state
  const [sirenState, setSirenState] = useState(false);
  useEffect(() => {
    if (def.type !== 'police' && def.type !== 'ambulance') return;
    const interval = setInterval(() => {
      setSirenState(prev => !prev);
    }, 150);
    return () => clearInterval(interval);
  }, [def.type]);

  const [isVisible, setIsVisible] = useState(true);

  // Check proximity to player for interaction & distance-based LOD
  useFrame(() => {
    if (!groupRef.current || !playerGroupRef.current) return;

    const playerPos = playerGroupRef.current.position;
    const vehiclePos = isThisVehicle ? playerPos : groupRef.current.position;
    const dist = playerPos.distanceTo(vehiclePos);

    setIsVisible(dist < 140 || isThisVehicle);

    if (dist < INTERACT_DIST && !isInVehicle && health > 0) {
      if (nearbyVehicleId !== def.id) setNearbyVehicleId(def.id);
    } else if (nearbyVehicleId === def.id) {
      setNearbyVehicleId(null);
    }
  });

  // Handle F key for enter/exit
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.code !== 'KeyF' || health === 0) return;

      if (!isInVehicle && isNearby) {
        // Enter vehicle — teleport player to vehicle position
        enterVehicle(def.id, def.type);
        if (playerGroupRef.current && groupRef.current) {
          playerGroupRef.current.position.copy(groupRef.current.position);
          playerGroupRef.current.position.y = 0; // Reset player altitude when driving
          playerGroupRef.current.rotation.y = groupRef.current.rotation.y;
        }
      } else if (isInVehicle && isThisVehicle) {
        // Exit vehicle — place player next to vehicle
        exitVehicle();
        if (playerGroupRef.current) {
          const exitOffset = new THREE.Vector3(3, 0, 0);
          exitOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), playerGroupRef.current.rotation.y);
          playerGroupRef.current.position.add(exitOffset);
          playerGroupRef.current.position.y = 0; // Feet on ground
        }
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isInVehicle, isNearby, isThisVehicle, health, enterVehicle, exitVehicle, def.id, def.type, playerGroupRef]);

  // If player is driving this vehicle, follow player position
  useFrame(() => {
    if (isThisVehicle && playerGroupRef.current && groupRef.current) {
      groupRef.current.position.copy(playerGroupRef.current.position);
      groupRef.current.position.y += def.yOffset; // Add ground offset
      groupRef.current.rotation.y = playerGroupRef.current.rotation.y;
    }
  });

  // Don't render this vehicle's mesh at spawn if player is driving it (it follows player)
  const renderAtSpawn = !isThisVehicle;

  const currentPitch = isThisVehicle ? pitch : 0;
  const currentRoll = isThisVehicle ? roll : 0;

  if (!isVisible && !isThisVehicle) return null;

  return (
    <group
      ref={groupRef}
      position={renderAtSpawn ? [pos.x, def.yOffset, -pos.y] : [0, def.yOffset, 0]}
      rotation={renderAtSpawn ? [0, def.rotation, 0] : undefined}
    >
      <group rotation={[currentPitch, 0, currentRoll]}>
        <primitive object={clonedScene} scale={[def.scale, def.scale, def.scale]} castShadow />
        {/* Siren Flasher meshes */}
        {(def.type === 'police' || def.type === 'ambulance') && (
          <group position={[0, 1.3, 0]}>
            {/* Siren base bar */}
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[1.2, 0.12, 0.25]} />
              <meshStandardMaterial color="#1e293b" metalness={0.8} />
            </mesh>
            {/* Left light (Red/Blue pulsing) */}
            <mesh position={[-0.4, 0.1, 0]}>
              <boxGeometry args={[0.3, 0.15, 0.2]} />
              <meshStandardMaterial 
                color={sirenState ? "#ef4444" : "#7f1d1d"} 
                emissive="#ef4444" 
                emissiveIntensity={sirenState ? 2.5 : 0.2} 
              />
            </mesh>
            {/* Right light (Blue/Red pulsing) */}
            <mesh position={[0.4, 0.1, 0]}>
              <boxGeometry args={[0.3, 0.15, 0.2]} />
              <meshStandardMaterial 
                color={!sirenState ? "#3b82f6" : "#1e3a8a"} 
                emissive="#3b82f6" 
                emissiveIntensity={!sirenState ? 2.5 : 0.2} 
              />
            </mesh>
            {/* Ambient light source glow */}
            <pointLight 
              position={[0, 0.5, 0]} 
              color={sirenState ? "#ef4444" : "#3b82f6"} 
              intensity={2.0} 
              distance={8} 
            />
          </group>
        )}
      </group>

      {/* "Press F" prompt */}
      {isNearby && !isInVehicle && (
        <Html center position={[0, 4, 0]} style={{ pointerEvents: 'none' }}>
          <div style={{
            background: 'rgba(0,0,0,0.85)',
            color: '#38bdf8',
            padding: '8px 16px',
            borderRadius: '6px',
            fontFamily: 'monospace',
            fontWeight: 'bold',
            fontSize: '14px',
            whiteSpace: 'nowrap',
            border: '1px solid #38bdf8',
            textAlign: 'center',
          }}>
            Press <span style={{ color: '#f59e0b', fontSize: '16px' }}>F</span> to enter {def.label}
          </div>
        </Html>
      )}
    </group>
  );
}

// Preload all models
useGLTF.preload('/bmw.glb');
useGLTF.preload('/auto.glb');
useGLTF.preload('/bus.glb');
useGLTF.preload('/bullet.glb');
useGLTF.preload('/rx115.glb');
useGLTF.preload('/bicycle.glb');
useGLTF.preload('/wagonr.glb');
useGLTF.preload('/creta.glb');
useGLTF.preload('/tatapunch.glb');
useGLTF.preload('/alto.glb');
useGLTF.preload('/maruti800.glb');

export default function Vehicles({ playerGroupRef }: { playerGroupRef: React.RefObject<THREE.Group> }) {
  const customVehicles = useCarStore(state => state.customVehicles);
  return (
    <>
      {VEHICLES.map(def => (
        <VehicleModel key={def.id} def={def} playerGroupRef={playerGroupRef} />
      ))}
      {customVehicles.map(def => (
        <VehicleModel key={def.id} def={def} playerGroupRef={playerGroupRef} />
      ))}
    </>
  );
}
