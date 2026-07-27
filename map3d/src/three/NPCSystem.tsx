import React, { useRef, useMemo, useEffect, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useCarStore } from '@/state/carStore';
import { useAdminStore } from '@/state/adminStore';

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

type NPCState = 'IDLE' | 'WALKING' | 'FLEEING';

type NPCDef = {
  id: string;
  position: THREE.Vector3;
  target: THREE.Vector3;
  velocity: THREE.Vector3;
  state: NPCState;
  color: string;
  speed: number;
  timer: number;
};

const NPC_COLORS = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6'];

export function NPCSystem({ roads }: { roads: any[] }) {
  const instancedMeshRef = useRef<THREE.InstancedMesh>(null);
  const { playerCoords, vehicleSpeed } = useCarStore();
  const pedestrianDensity = useAdminStore((state) => state.pedestrianDensity);
  
  // We need to fetch the player object manually or just use coordinates. 
  // Let's use the playerCoords for now to calculate distance.
  const playerPos = useMemo(() => {
    const p = project(playerCoords.lat, playerCoords.lng);
    return new THREE.Vector3(p.x, 0.9, -p.y);
  }, [playerCoords]);

  const npcs = useRef<NPCDef[]>([]);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Initialize NPCs based on roads
  useEffect(() => {
    const spawnNPCs = () => {
      const newNpcs: NPCDef[] = [];
      const MAX_NPCS = pedestrianDensity;

      // Extract all valid road points
      const roadPoints: THREE.Vector2[] = [];
      roads.forEach(road => {
        let geom = road.geometry;
        if (typeof geom === "string") {
          try { geom = JSON.parse(geom); } catch(e) { return; }
        }
        if (!geom || geom.length < 2) return;
        
        geom.forEach((pt: any) => {
          roadPoints.push(project(pt.lat, pt.lng));
        });
      });

      if (roadPoints.length === 0) return;

      for (let i = 0; i < MAX_NPCS; i++) {
        // Pick a random point on a road
        const pt = roadPoints[Math.floor(Math.random() * roadPoints.length)];
        
        // Offset it to the sidewalk (roughly)
        const angle = Math.random() * Math.PI * 2;
        const offset = 3 + Math.random() * 2;
        
        const pos = new THREE.Vector3(
          pt.x + Math.cos(angle) * offset,
          0.9, // capsule half-height
          -pt.y + Math.sin(angle) * offset
        );

        newNpcs.push({
          id: `npc_${i}`,
          position: pos.clone(),
          target: pos.clone(), // initialized below
          velocity: new THREE.Vector3(),
          state: 'IDLE',
          color: NPC_COLORS[Math.floor(Math.random() * NPC_COLORS.length)],
          speed: 1.5 + Math.random() * 1.0, // m/s
          timer: Math.random() * 5,
        });
      }
      
      npcs.current = newNpcs;
    };

    spawnNPCs();
  }, [roads, pedestrianDensity]);

  useFrame((state, delta) => {
    if (!instancedMeshRef.current || npcs.current.length === 0) return;

    for (let i = 0; i < npcs.current.length; i++) {
      const npc = npcs.current[i];
      npc.timer -= delta;

      // Distance to player
      const distToPlayer = npc.position.distanceTo(playerPos);

      // State Machine
      if (distToPlayer < 10 && vehicleSpeed > 10) {
        // Flee from fast vehicle
        npc.state = 'FLEEING';
        npc.timer = 3.0; // flee for 3 seconds
        
        // Flee away from player
        const fleeDir = new THREE.Vector3().subVectors(npc.position, playerPos).normalize();
        npc.target.copy(npc.position).add(fleeDir.multiplyScalar(10));
      } else if (distToPlayer < 3) {
        // Flee from player getting too close
        npc.state = 'FLEEING';
        npc.timer = 2.0;
        
        const fleeDir = new THREE.Vector3().subVectors(npc.position, playerPos).normalize();
        npc.target.copy(npc.position).add(fleeDir.multiplyScalar(5));
      } else if (npc.state === 'FLEEING' && npc.timer <= 0) {
        npc.state = 'IDLE';
        npc.timer = 1.0 + Math.random() * 2.0;
      } else if (npc.state === 'IDLE' && npc.timer <= 0) {
        npc.state = 'WALKING';
        npc.timer = 5.0 + Math.random() * 10.0;
        
        // Pick a new random target nearby (random walk for MVP)
        const angle = Math.random() * Math.PI * 2;
        const dist = 5 + Math.random() * 15;
        npc.target.set(
          npc.position.x + Math.cos(angle) * dist,
          npc.position.y,
          npc.position.z + Math.sin(angle) * dist
        );
      } else if (npc.state === 'WALKING' && npc.timer <= 0) {
        npc.state = 'IDLE';
        npc.timer = 2.0 + Math.random() * 5.0;
      }

      // Movement
      if (npc.state === 'WALKING' || npc.state === 'FLEEING') {
        const speedMultiplier = npc.state === 'FLEEING' ? 2.5 : 1.0;
        const dir = new THREE.Vector3().subVectors(npc.target, npc.position);
        
        if (dir.lengthSq() > 0.1) {
          dir.normalize();
          npc.position.add(dir.multiplyScalar(npc.speed * speedMultiplier * delta));
          
          // Rotate towards target
          const angle = Math.atan2(dir.x, dir.z);
          dummy.rotation.y = angle;
        } else if (npc.state === 'WALKING') {
          // Reached target
          npc.state = 'IDLE';
          npc.timer = 1.0 + Math.random() * 3.0;
        }
      }

      // Update instance matrix
      dummy.position.copy(npc.position);
      
      // Bobbing animation if moving
      if (npc.state !== 'IDLE') {
        dummy.position.y = 0.9 + Math.sin(state.clock.elapsedTime * 10) * 0.05;
      } else {
        dummy.position.y = 0.9;
      }
      
      dummy.updateMatrix();
      instancedMeshRef.current.setMatrixAt(i, dummy.matrix);
      
      // Color
      instancedMeshRef.current.setColorAt(i, new THREE.Color(npc.color));
    }

    instancedMeshRef.current.instanceMatrix.needsUpdate = true;
    if (instancedMeshRef.current.instanceColor) {
      instancedMeshRef.current.instanceColor.needsUpdate = true;
    }
  });

  return (
    <instancedMesh 
      ref={instancedMeshRef} 
      args={[undefined, undefined, 50]} 
      castShadow 
      receiveShadow
    >
      <capsuleGeometry args={[0.3, 1.2, 4, 8]} />
      <meshStandardMaterial roughness={0.8} />
    </instancedMesh>
  );
}

export default NPCSystem;
