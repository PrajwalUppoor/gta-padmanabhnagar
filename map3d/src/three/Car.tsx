import React, { useRef, useEffect, useCallback, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { useCarStore } from "@/state/carStore";
import { useMissionStore } from "@/state/missionStore";
import { useAdminStore } from "@/state/adminStore";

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
  if (isNaN(lat) || isNaN(lng)) {
    return new THREE.Vector2(0, 0);
  }
  const x = (lng - refLng) * scale * Math.cos((refLat * Math.PI) / 180);
  const y = (lat - refLat) * scale;
  return new THREE.Vector2(x, y);
}

function unproject(x: number, y: number) {
  const lat = y / scale + refLat;
  const lng = x / (scale * Math.cos((refLat * Math.PI) / 180)) + refLng;
  return { lat, lng };
}

// Vehicle specs
const VEHICLE_SPECS: Record<string, { maxSpeed: number; accel: number; turnSpeed: number; cameraOffset: THREE.Vector3 }> = {
  bmw: { maxSpeed: 80, accel: 15, turnSpeed: 2.5, cameraOffset: new THREE.Vector3(0, 5, 12) },
  auto: { maxSpeed: 40, accel: 8, turnSpeed: 3.5, cameraOffset: new THREE.Vector3(0, 4, 8) },
  bus: { maxSpeed: 30, accel: 5, turnSpeed: 1.5, cameraOffset: new THREE.Vector3(0, 7, 16) },
  bullet: { maxSpeed: 70, accel: 12, turnSpeed: 3.0, cameraOffset: new THREE.Vector3(0, 4, 8) },
  rx115: { maxSpeed: 65, accel: 14, turnSpeed: 3.5, cameraOffset: new THREE.Vector3(0, 4, 8) },
  bicycle: { maxSpeed: 25, accel: 4, turnSpeed: 4.0, cameraOffset: new THREE.Vector3(0, 3, 6) },
  wagonr: { maxSpeed: 55, accel: 8, turnSpeed: 2.3, cameraOffset: new THREE.Vector3(0, 5, 10) },
  creta: { maxSpeed: 75, accel: 11, turnSpeed: 2.5, cameraOffset: new THREE.Vector3(0, 5, 11) },
  tatapunch: { maxSpeed: 60, accel: 9, turnSpeed: 2.4, cameraOffset: new THREE.Vector3(0, 5, 10) },
  alto: { maxSpeed: 50, accel: 8, turnSpeed: 2.6, cameraOffset: new THREE.Vector3(0, 4, 9) },
  maruti800: { maxSpeed: 48, accel: 7, turnSpeed: 2.7, cameraOffset: new THREE.Vector3(0, 4, 9) },
  police: { maxSpeed: 85, accel: 16, turnSpeed: 2.6, cameraOffset: new THREE.Vector3(0, 5, 11) },
  ambulance: { maxSpeed: 70, accel: 12, turnSpeed: 2.2, cameraOffset: new THREE.Vector3(0, 5, 13) },
  taxi: { maxSpeed: 60, accel: 10, turnSpeed: 2.5, cameraOffset: new THREE.Vector3(0, 5, 10) },
};

const ON_FOOT_CAMERA_OFFSET = new THREE.Vector3(0, 4, 8);

const SPAWN_LAT = 12.9215237;
const SPAWN_LNG = 77.5602068;
const spawnPos = project(SPAWN_LAT, SPAWN_LNG);
const SPAWN_X = spawnPos.x;
const SPAWN_Z = -spawnPos.y;

const Car = React.forwardRef<THREE.Group, { buildings?: any[]; vegetation?: any[] }>(({ buildings = [], vegetation = [] }, ref) => {
  const carRef = useRef<THREE.Group>(null);
  const { camera, gl } = useThree();

  // Merge forwarded ref and internal ref
  React.useImperativeHandle(ref, () => carRef.current as THREE.Group);
  const health = useCarStore((state) => state.health);
  const setHealth = useCarStore((state) => state.setHealth);
  const wantedStars = useCarStore((state) => state.wantedStars);
  const setWantedStars = useCarStore((state) => state.setWantedStars);
  const cash = useCarStore((state) => state.cash);
  const setCash = useCarStore((state) => state.setCash);
  const setPlayerCoords = useCarStore((state) => state.setPlayerCoords);
  const isInVehicle = useCarStore((state) => state.isInVehicle);
  const vehicleType = useCarStore((state) => state.vehicleType);
  const setVehicleSpeed = useCarStore((state) => state.setVehicleSpeed);
  
  const activeMission = useMissionStore(state => state.activeMission);
  const tickTimer = useMissionStore(state => state.tickTimer);
  const completeObjective = useMissionStore(state => state.completeObjective);
  
  // Cheat states
  const superSpeed = useCarStore((state) => state.superSpeed);
  const jetpack = useCarStore((state) => state.jetpack);
  const teleportCoords = useCarStore((state) => state.teleportCoords);
  const clearTeleport = useCarStore((state) => state.clearTeleport);
  const customVehicles = useCarStore((state) => state.customVehicles);

  // Suspension weight transfer physics simulation
  const lastVelocity = useRef(0);
  const pitch = useRef(0);
  const roll = useRef(0);

  // Key tracking
  const keys = useRef({
    w: false, s: false, a: false, d: false,
    shift: false, space: false
  });

  // Movement & physics states
  const velocity = useRef(0);
  const strafeVelocity = useRef(0);
  const yVelocity = useRef(0);
  const isGrounded = useRef(true);
  const respawnTimer = useRef<any>(null);
  const pointerLocked = useRef(false);

  // Teleport listener
  useEffect(() => {
    if (teleportCoords && carRef.current) {
      const pos = project(teleportCoords.lat, teleportCoords.lng);
      carRef.current.position.set(pos.x, 0.5, -pos.y);
      clearTeleport();
    }
  }, [teleportCoords, clearTeleport]);

  // Parse building boundaries once for collision
  const parsedBuildings = useMemo(() => {
    if (!buildings) return [];
    return buildings.map((b: any) => {
      let geom = b.geometry;
      if (typeof geom === "string") {
        try {
          geom = JSON.parse(geom);
        } catch (e) {
          return null;
        }
      }
      if (!geom || geom.length === 0) return null;
      let minX = Infinity, maxX = -Infinity;
      let minY = Infinity, maxY = -Infinity;
      geom.forEach((pt: any) => {
        const proj = project(pt.lat, pt.lng);
        if (proj.x < minX) minX = proj.x;
        if (proj.x > maxX) maxX = proj.x;
        if (proj.y < minY) minY = proj.y;
        if (proj.y > maxY) maxY = proj.y;
      });
      return {
        id: b.id,
        minX: minX - 0.7,
        maxX: maxX + 0.7,
        minY: minY - 0.7,
        maxY: maxY + 0.7,
        height: b.height || 10
      };
    }).filter(Boolean);
  }, [buildings]);

  const selectedCharacter = useCarStore((state) => state.selectedCharacter);

  // Load the selected character model
  const { scene: humanScene } = useGLTF(selectedCharacter || "/human.glb");
  const clonedScene = useMemo(() => humanScene.clone(), [humanScene, selectedCharacter]);

  // Offensive action / Punch
  const triggerPunch = useCallback(() => {
    if (health === 0) return;
    setWantedStars(Math.min(5, wantedStars + 1));
  }, [health, wantedStars, setWantedStars]);

  // Key handlers using e.code for reliable detection
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (health === 0) return;
    const code = e.code || "";
    const key = e.key ? e.key.toLowerCase() : "";

    if (code === "KeyW" || code === "ArrowUp" || key === "w" || key === "arrowup") keys.current.w = true;
    if (code === "KeyS" || code === "ArrowDown" || key === "s" || key === "arrowdown") keys.current.s = true;
    if (code === "KeyA" || code === "ArrowLeft" || key === "a" || key === "arrowleft") keys.current.a = true;
    if (code === "KeyD" || code === "ArrowRight" || key === "d" || key === "arrowright") keys.current.d = true;
    if (code === "ShiftLeft" || code === "ShiftRight" || key === "shift") keys.current.shift = true;
    if (code === "Space" || key === " ") keys.current.space = true;
    if ((code === "KeyF" || key === "f") && !isInVehicle) {
      triggerPunch();
    }

    // Prevent default for game keys to stop page scrolling
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", " "].includes(code) || ["arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
      e.preventDefault();
    }
  }, [health, isInVehicle, triggerPunch]);

  const handleKeyUp = useCallback((e: KeyboardEvent) => {
    const code = e.code || "";
    const key = e.key ? e.key.toLowerCase() : "";
    if (code === "KeyW" || code === "ArrowUp" || key === "w" || key === "arrowup") keys.current.w = false;
    if (code === "KeyS" || code === "ArrowDown" || key === "s" || key === "arrowdown") keys.current.s = false;
    if (code === "KeyA" || code === "ArrowLeft" || key === "a" || key === "arrowleft") keys.current.a = false;
    if (code === "KeyD" || code === "ArrowRight" || key === "d" || key === "arrowright") keys.current.d = false;
    if (code === "ShiftLeft" || code === "ShiftRight" || key === "shift") keys.current.shift = false;
    if (code === "Space" || key === " ") keys.current.space = false;
  }, []);

  // Set up keyboard listeners
  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [handleKeyDown, handleKeyUp]);

  // Handle Pointer Lock for mouse look
  useEffect(() => {
    const canvas = gl.domElement;

    const handleClick = () => {
      if (health === 0) return;
      if (!pointerLocked.current) {
        canvas.requestPointerLock();
      } else {
        // Click while locked = punch
        triggerPunch();
      }
    };

    const handleLockChange = () => {
      pointerLocked.current = document.pointerLockElement === canvas;
    };

    const handleMouseMove = (event: MouseEvent) => {
      if (pointerLocked.current && carRef.current && health > 0) {
        carRef.current.rotation.y -= event.movementX * 0.002;
      }
    };

    canvas.addEventListener("click", handleClick);
    document.addEventListener("pointerlockchange", handleLockChange);
    document.addEventListener("mousemove", handleMouseMove);

    return () => {
      canvas.removeEventListener("click", handleClick);
      document.removeEventListener("pointerlockchange", handleLockChange);
      document.removeEventListener("mousemove", handleMouseMove);
    };
  }, [gl, health, triggerPunch]);

  // Respawn logic
  useEffect(() => {
    if (health === 0) {
      // Clear all keys
      keys.current = { w: false, s: false, a: false, d: false, shift: false, space: false };
      velocity.current = 0;
      strafeVelocity.current = 0;
      yVelocity.current = 0;

      if (!respawnTimer.current) {
        respawnTimer.current = setTimeout(() => {
          setCash(Math.max(0, cash - 5000));
          setWantedStars(0);
          setHealth(100);
          if (carRef.current) {
            carRef.current.position.set(SPAWN_X, 0, SPAWN_Z);
          }
          respawnTimer.current = null;
        }, 3000);
      }
    }
  }, [health, cash, setCash, setHealth, setWantedStars]);

  useFrame((_state, delta) => {
    if (!carRef.current || health === 0) return;

    const dt = Math.min(delta, 0.1);

    // Get specs based on mode (on foot vs in vehicle)
    const isSprinting = keys.current.shift;
    let maxSpeed: number, accelRate: number;
    const decelRate = 8.0;

    if (isInVehicle && vehicleType) {
      const specs = VEHICLE_SPECS[vehicleType] || VEHICLE_SPECS.auto;
      maxSpeed = specs.maxSpeed;
      accelRate = specs.accel;
    } else {
      maxSpeed = isSprinting ? 24.0 : 10.0;
      accelRate = isSprinting ? 12.0 : 6.0;
    }

    if (superSpeed) {
      maxSpeed *= 2.5;
      accelRate *= 4.0;
    }

    // Movement input
    const moveForward = keys.current.w;
    const moveBackward = keys.current.s;
    const moveLeft = keys.current.a;
    const moveRight = keys.current.d;

    // Forward / backward
    if (moveForward) {
      velocity.current = Math.min(maxSpeed, velocity.current + accelRate * dt);
    } else if (moveBackward) {
      velocity.current = Math.max(-maxSpeed * 0.5, velocity.current - accelRate * dt);
    } else {
      if (velocity.current > 0) velocity.current = Math.max(0, velocity.current - decelRate * dt);
      else if (velocity.current < 0) velocity.current = Math.min(0, velocity.current + decelRate * dt);
    }

    // In vehicle: A/D steers (rotates), on foot: A/D strafes
    if (isInVehicle) {
      const specs = VEHICLE_SPECS[vehicleType || 'auto'];
      // Speed-dependent steering: tighter at low speed, wider arc at high speed
      const speedFactor = Math.max(0.3, 1.0 - Math.abs(velocity.current) / (maxSpeed * 1.2));
      const effectiveTurn = specs.turnSpeed * speedFactor;
      if (moveLeft) carRef.current.rotation.y += effectiveTurn * dt;
      if (moveRight) carRef.current.rotation.y -= effectiveTurn * dt;
      strafeVelocity.current = 0;
      setVehicleSpeed(Math.abs(velocity.current));
    } else {
      if (moveLeft) {
        strafeVelocity.current = Math.max(-maxSpeed * 0.75, strafeVelocity.current - accelRate * dt);
      } else if (moveRight) {
        strafeVelocity.current = Math.min(maxSpeed * 0.75, strafeVelocity.current + accelRate * dt);
      } else {
        if (strafeVelocity.current > 0) strafeVelocity.current = Math.max(0, strafeVelocity.current - decelRate * dt);
        else if (strafeVelocity.current < 0) strafeVelocity.current = Math.min(0, strafeVelocity.current + decelRate * dt);
      }
    }

    // Jump & Gravity (only on foot)
    if (!isInVehicle) {
      if (jetpack) {
        isGrounded.current = false;
        // Fly up/down
        if (keys.current.space) {
          yVelocity.current = 15.0;
        } else if (keys.current.shift) {
          yVelocity.current = -15.0;
        } else {
          yVelocity.current = 0; // Hover in place
        }
      } else {
        if (!isGrounded.current) {
          yVelocity.current -= 22.0 * dt;
        } else {
          yVelocity.current = 0;
          if (keys.current.space) {
            yVelocity.current = 9.0;
            isGrounded.current = false;
          }
        }
      }
    } else {
      // Handbrake in vehicle — more aggressive friction brake
      if (keys.current.space) {
        velocity.current *= 0.92;
        // Skid effect: slight random yaw
        if (Math.abs(velocity.current) > 5) {
          carRef.current.rotation.y += (Math.random() - 0.5) * 0.02;
        }
      }
    }

    // Weight transfer pitch & roll calculations
    const accel = (velocity.current - lastVelocity.current) / dt;
    lastVelocity.current = velocity.current;

    //Squat under acceleration, dive under braking
    const targetPitch = isInVehicle ? -accel * 0.005 : 0;
    pitch.current += (targetPitch - pitch.current) * 0.1;

    //Roll opposite to steering inputs based on velocity
    const turnInput = (keys.current.a ? 1 : 0) - (keys.current.d ? 1 : 0);
    const targetRoll = isInVehicle ? turnInput * (Math.abs(velocity.current) / maxSpeed) * 0.08 : 0;
    roll.current += (targetRoll - roll.current) * 0.15;

    // Dispatch suspension angles to store for Vehicles.tsx to render
    useCarStore.getState().setSuspension(pitch.current, roll.current);

    // Save previous position for collision rollback
    const prevPosition = carRef.current.position.clone();

    // Direction vectors
    const forwardDir = new THREE.Vector3(0, 0, -1).applyQuaternion(carRef.current.quaternion).normalize();
    const rightDir = new THREE.Vector3(1, 0, 0).applyQuaternion(carRef.current.quaternion).normalize();

    // Horizontal movement
    carRef.current.position.x += (forwardDir.x * velocity.current + rightDir.x * strafeVelocity.current) * dt;
    carRef.current.position.z += (forwardDir.z * velocity.current + rightDir.z * strafeVelocity.current) * dt;

    // Vertical movement
    if (!isInVehicle) {
      carRef.current.position.y += yVelocity.current * dt;
    }

    // Ground check
    if (carRef.current.position.y <= 0) {
      carRef.current.position.y = 0;
      if (!isGrounded.current && yVelocity.current < -12.0 && !jetpack) {
        const fallDmg = Math.floor(Math.abs(yVelocity.current) * 3);
        setHealth(Math.max(0, health - fallDmg));
      }
      isGrounded.current = true;
    }

    // Collisions check
    const px = carRef.current.position.x;
    const py = -carRef.current.position.z;
    const py_y = carRef.current.position.y;

    let collided = false;

    // 1. Building & Compound Wall Collisions
    for (const bld of parsedBuildings) {
      if (px >= (bld as any).minX && px <= (bld as any).maxX &&
          py >= (bld as any).minY && py <= (bld as any).maxY &&
          py_y < (bld as any).height) {
        collided = true;
        break;
      }
    }

    // 2. Vegetation (Tree Trunk) Collisions
    if (!collided && vegetation) {
      for (const tree of vegetation) {
        const treePos = project(tree.lat, tree.lng);
        const dx = px - treePos.x;
        const dz = py - (-treePos.y);
        const dist = Math.sqrt(dx * dx + dz * dz);
        const colRadius = isInVehicle ? 2.2 : 0.8;
        if (dist < colRadius) {
          collided = true;
          break;
        }
      }
    }

    // 3. Sibling Vehicles Collisions
    if (!collided) {
      const currentVehicleId = useCarStore.getState().currentVehicleId;
      const allVehicles = [
        { id: 'bmw_1', lat: 12.9216237, lng: 77.5602068 },
        { id: 'auto_1', lat: 12.9214237, lng: 77.5600068 },
        { id: 'bus_1', lat: 12.9212237, lng: 77.5598068 },
        { id: 'bullet_1', lat: 12.9215237, lng: 77.5604068 },
        { id: 'rx115_1', lat: 12.9217237, lng: 77.5606068 },
        { id: 'bicycle_1', lat: 12.9214237, lng: 77.5602068 },
        { id: 'wagonr_1', lat: 12.9211237, lng: 77.5597068 },
        { id: 'creta_1', lat: 12.9218237, lng: 77.5599068 },
        { id: 'tatapunch_1', lat: 12.9210237, lng: 77.5600068 },
        { id: 'alto_1', lat: 12.9213237, lng: 77.5602068 },
        { id: 'maruti800_1', lat: 12.9216237, lng: 77.5606068 },
        ...customVehicles
      ];

      for (const v of allVehicles) {
        if (v.id === currentVehicleId) continue;
        const vPos = project(v.lat, v.lng);
        const dx = px - vPos.x;
        const dz = py - (-vPos.y);
        const dist = Math.sqrt(dx * dx + dz * dz);
        const colRadius = isInVehicle ? 3.2 : 1.6;
        if (dist < colRadius) {
          collided = true;
          break;
        }
      }
    }

    if (collided) {
      const speed = Math.sqrt(velocity.current * velocity.current + strafeVelocity.current * strafeVelocity.current);
      if (speed > 3.0) {
        const crashDmg = Math.floor(speed * 2.5);
        setHealth(Math.max(0, health - crashDmg));
        if (speed > 8.0) setWantedStars(Math.min(5, wantedStars + 1));
      }
      // Rebound/Bounce physics!
      carRef.current.position.copy(prevPosition);
      velocity.current = -velocity.current * 0.4;
      strafeVelocity.current = -strafeVelocity.current * 0.4;
    }

    // Update GPS coordinates for MiniMap
    const coords = unproject(carRef.current.position.x, -carRef.current.position.z);
    setPlayerCoords(coords);

    // --- Mission Logic ---
    if (activeMission) {
      tickTimer(delta);
      const currentObjective = activeMission.objectives[activeMission.currentObjectiveIndex];
      if (currentObjective && currentObjective.targetLat && currentObjective.targetLng) {
        const R = 6371000;
        const dLat = (currentObjective.targetLat - coords.lat) * Math.PI / 180;
        const dLng = (currentObjective.targetLng - coords.lng) * Math.PI / 180;
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                  Math.cos(coords.lat * Math.PI / 180) * Math.cos(currentObjective.targetLat * Math.PI / 180) *
                  Math.sin(dLng / 2) * Math.sin(dLng / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        const distance = R * c;
        if (distance < 15) {
          completeObjective(currentObjective.id);
        }
      }
    }

    // Camera follow — smooth spring-damper third-person chase camera
    const carPos = carRef.current.position;
    const cameraOffset = (isInVehicle && vehicleType)
      ? VEHICLE_SPECS[vehicleType].cameraOffset.clone()
      : ON_FOOT_CAMERA_OFFSET.clone();

    cameraOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), carRef.current.rotation.y);
    const desiredCamPos = carPos.clone().add(cameraOffset);
    // Spring-damper: stronger at rest, softer at speed for cinematic feel
    const speed = Math.abs(velocity.current);
    const lerpFactor = isInVehicle ? Math.max(0.04, 0.12 - speed * 0.001) : 0.12;
    camera.position.lerp(desiredCamPos, lerpFactor);
    const lookTarget = carPos.clone().add(new THREE.Vector3(0, 1.5, 0));
    // Smooth look-at by interpolating the look target
    camera.lookAt(lookTarget);

    // Animate fluid leak particles if vehicle is damaged
    if (isInVehicle && health < 60 && particleGroup.current) {
      particleGroup.current.children.forEach((child, idx) => {
        const p = particles[idx];
        p.age += dt;
        if (p.age > 1.5) {
          p.age = 0;
          p.pos.set(0, 0.2, -1.0);
        }
        p.pos.addScaledVector(p.vel, dt);
        child.position.copy(p.pos);
        (child as THREE.Mesh).scale.setScalar(Math.max(0, 1 - p.age / 1.5));
      });
    }
  });

  // Fluid leak particles
  const particleGroup = useRef<THREE.Group>(null);
  const particleCount = 20;
  const particles = useMemo(() => {
    const arr = [];
    for (let i = 0; i < particleCount; i++) {
      arr.push({
        pos: new THREE.Vector3(0, 0.2, -1.0),
        vel: new THREE.Vector3((Math.random() - 0.5) * 0.4, -0.2 - Math.random() * 0.3, -1.0 - Math.random() * 0.5),
        age: Math.random() * 1.5
      });
    }
    return arr;
  }, []);

  return (
    <group ref={carRef} position={[SPAWN_X, 0, SPAWN_Z]}>
      {!isInVehicle && (
        <primitive object={clonedScene} position={[0, 1.0, 0]} scale={[2.0, 2.0, 2.0]} castShadow />
      )}
      {/* Fluid Leak Particle System */}
      {isInVehicle && health < 60 && (
        <group ref={particleGroup}>
          {particles.map((_, idx) => (
            <mesh key={idx} position={[0, 0.2, -1]}>
              <sphereGeometry args={[0.08, 4, 4]} />
              <meshBasicMaterial color="#78350f" opacity={0.6} transparent />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
});

Car.displayName = 'Car';

export default Car;
