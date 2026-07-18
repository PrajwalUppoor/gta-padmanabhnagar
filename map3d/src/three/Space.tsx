import React, { useEffect, useState, useMemo, useRef } from "react";
import { Canvas, useThree, useFrame } from "@react-three/fiber";
import { Html, Sky, Environment } from "@react-three/drei";
import * as THREE from "three";
import { useActionStore } from "@/state/exportStore";
import { GLTFExporter } from "three/examples/jsm/Addons.js";
import { useCarStore } from "@/state/carStore";
import Car from "./Car";
import Vehicles from "./Vehicles";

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

// Authentic South Bangalore building color palette
const BANGALORE_COLORS = [
  '#F5E6C8', // Cream/ivory wash
  '#EDE0D0', // Off-white plaster
  '#D4A87C', // Terracotta wash
  '#D4845C', // Deep terracotta
  '#EAC4C4', // Light pink wash
  '#C8DCC8', // Pale green wash
  '#D4C490', // Warm ochre
  '#B8D4E3', // Sky blue wash
  '#F0EDE8', // Plain white
  '#E8D5B7', // Sand beige
  '#D6C4A8', // Warm stone
  '#C9B8A0', // Khaki plaster
];

function getBangaloreColor(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  return BANGALORE_COLORS[Math.abs(h) % BANGALORE_COLORS.length];
}

function createProceduralFacade(color = "#cccccc", type = "residential") {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  // Background wall paint — use provided Bangalore color
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle weathering: vertical water drip stains near top
  ctx.fillStyle = "rgba(0, 0, 0, 0.04)";
  for (let x = 30; x < 500; x += 70 + Math.random() * 40) {
    const w = 3 + Math.random() * 5;
    const h = 60 + Math.random() * 120;
    ctx.fillRect(x, 0, w, h);
  }

  // Plaster panel/floor lines
  ctx.strokeStyle = "rgba(0, 0, 0, 0.06)";
  ctx.lineWidth = 1;
  for (let y = 128; y < 512; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  if (type === "commercial" || type === "retail") {
    // Ground floor: roll-up metal shutters
    ctx.fillStyle = "#6b7280";
    ctx.fillRect(20, 360, 210, 140);
    ctx.fillRect(280, 360, 210, 140);
    // Shutter horizontal slats
    ctx.strokeStyle = "#4b5563";
    ctx.lineWidth = 2;
    for (let sy = 365; sy < 500; sy += 8) {
      ctx.beginPath();
      ctx.moveTo(22, sy); ctx.lineTo(228, sy); ctx.stroke();
      ctx.moveTo(282, sy); ctx.lineTo(488, sy); ctx.stroke();
    }
    // Shutter handles
    ctx.fillStyle = "#374151";
    ctx.fillRect(110, 485, 30, 10);
    ctx.fillRect(375, 485, 30, 10);

    // Indian shop signboards with bright colors
    const signColors = ['#dc2626', '#1d4ed8', '#047857', '#b45309', '#7c3aed'];
    const signColor1 = signColors[Math.floor(Math.random() * signColors.length)];
    const signColor2 = signColors[Math.floor(Math.random() * signColors.length)];
    ctx.fillStyle = signColor1;
    ctx.fillRect(15, 310, 220, 42);
    ctx.fillStyle = signColor2;
    ctx.fillRect(275, 310, 220, 42);

    // Signboard text
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 16px 'Courier New', monospace";
    ctx.textAlign = "center";
    ctx.fillText("PROVISIONS", 125, 336);
    ctx.fillText("DARSHINI", 385, 336);

    // Upper floor windows with iron grills
    const cols = 4;
    const rows = 2;
    const w = 80;
    const h = 80;
    const hGap = (512 - cols * w) / (cols + 1);
    const vGap = (290 - rows * h) / (rows + 1);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const wx = hGap + c * (w + hGap);
        const wy = vGap + r * (h + vGap);
        // Window frame
        ctx.fillStyle = "#f1f5f9";
        ctx.fillRect(wx, wy, w, h);
        // Glass pane
        const isLit = Math.random() > 0.5;
        ctx.fillStyle = isLit ? "#fef3c7" : "#0c4a6e";
        ctx.fillRect(wx + 4, wy + 4, w - 8, h - 8);
        // Iron grill bars (vertical)
        ctx.strokeStyle = "#1e293b";
        ctx.lineWidth = 2;
        for (let bx = wx + 12; bx < wx + w - 8; bx += 12) {
          ctx.beginPath();
          ctx.moveTo(bx, wy + 4);
          ctx.lineTo(bx, wy + h - 4);
          ctx.stroke();
        }
        // Horizontal cross-bar
        ctx.beginPath();
        ctx.moveTo(wx + 4, wy + h / 2);
        ctx.lineTo(wx + w - 4, wy + h / 2);
        ctx.stroke();
      }
    }

  } else if (type === "apartments") {
    // Modern Bangalore apartment facade
    const cols = 4;
    const rows = 4;
    const w = 90;
    const h = 85;
    const hGap = (512 - cols * w) / (cols + 1);
    const vGap = (512 - rows * h) / (rows + 1);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const wx = hGap + c * (w + hGap);
        const wy = vGap + r * (h + vGap);

        // Window with glass
        const isLit = Math.random() > 0.4;
        ctx.fillStyle = isLit ? "#fef3c7" : "#1e3a5f";
        ctx.fillRect(wx + 12, wy, w - 24, h - 22);

        // Window frame
        ctx.strokeStyle = "#64748b";
        ctx.lineWidth = 2;
        ctx.strokeRect(wx + 12, wy, w - 24, h - 22);

        // Glass louvre lines
        ctx.strokeStyle = "rgba(255,255,255,0.15)";
        ctx.lineWidth = 1;
        for (let ly = wy + 8; ly < wy + h - 24; ly += 10) {
          ctx.beginPath();
          ctx.moveTo(wx + 14, ly); ctx.lineTo(wx + w - 14, ly);
          ctx.stroke();
        }

        // Balcony concrete slab
        ctx.fillStyle = "#d1d5db";
        ctx.fillRect(wx, wy + h - 22, w, 10);

        // Balcony railing with vertical bars
        ctx.strokeStyle = "#374151";
        ctx.lineWidth = 2;
        ctx.strokeRect(wx + 2, wy + h - 12, w - 4, 12);
        for (let bx = wx + 8; bx < wx + w - 4; bx += 9) {
          ctx.beginPath();
          ctx.moveTo(bx, wy + h - 12);
          ctx.lineTo(bx, wy + h);
          ctx.stroke();
        }

        // Flower pot on balcony (small colored rectangle)
        if (Math.random() > 0.5) {
          ctx.fillStyle = Math.random() > 0.5 ? "#b91c1c" : "#15803d";
          ctx.fillRect(wx + w / 2 - 5, wy + h - 10, 10, 8);
        }
      }
    }

  } else {
    // Standard South Bangalore residential house
    const cols = 3;
    const rows = 3;
    const w = 100;
    const h = 100;
    const hGap = (512 - cols * w) / (cols + 1);
    const vGap = (512 - rows * h) / (rows + 1);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const wx = hGap + c * (w + hGap);
        const wy = vGap + r * (h + vGap);

        // Window outer frame (whitewashed border)
        ctx.fillStyle = "#f1f5f9";
        ctx.fillRect(wx - 4, wy - 4, w + 8, h + 8);

        // Window sill
        ctx.fillStyle = "#94a3b8";
        ctx.fillRect(wx - 6, wy + h, w + 12, 6);

        // Glass pane
        const isLit = (r + c) % 2 === 0;
        ctx.fillStyle = isLit ? "#fef3c7" : "#1e293b";
        ctx.fillRect(wx, wy, w, h);

        // Curtain side panels
        if (isLit) {
          ctx.fillStyle = "#c2410c33";
          ctx.fillRect(wx, wy, 18, h);
          ctx.fillRect(wx + w - 18, wy, 18, h);
        }

        // Iron safety grill (vertical bars)
        ctx.strokeStyle = "#334155";
        ctx.lineWidth = 2;
        for (let bx = wx + 10; bx < wx + w - 5; bx += 14) {
          ctx.beginPath();
          ctx.moveTo(bx, wy);
          ctx.lineTo(bx, wy + h);
          ctx.stroke();
        }
        // Horizontal cross bars
        ctx.beginPath();
        ctx.moveTo(wx, wy + h * 0.33); ctx.lineTo(wx + w, wy + h * 0.33);
        ctx.moveTo(wx, wy + h * 0.66); ctx.lineTo(wx + w, wy + h * 0.66);
        ctx.stroke();
      }
    }

    // AC outdoor unit on wall (random placement)
    if (Math.random() > 0.4) {
      const acX = 400 + Math.random() * 80;
      const acY = 50 + Math.random() * 200;
      ctx.fillStyle = "#e5e7eb";
      ctx.fillRect(acX, acY, 50, 35);
      ctx.strokeStyle = "#6b7280";
      ctx.lineWidth = 2;
      ctx.strokeRect(acX, acY, 50, 35);
      // Fan grille
      ctx.beginPath();
      ctx.arc(acX + 25, acY + 17, 10, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Bottom weathering — dark damp strip at ground level
  const gradient = ctx.createLinearGradient(0, 480, 0, 512);
  gradient.addColorStop(0, "rgba(0,0,0,0)");
  gradient.addColorStop(1, "rgba(0,0,0,0.15)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 480, 512, 32);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function createAsphaltTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    // Dark asphalt base with subtle noise
    ctx.fillStyle = "#1a1a1a";
    ctx.fillRect(0, 0, 256, 256);
    // Tar patch variations
    for (let i = 0; i < 80; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      ctx.fillStyle = `rgba(${30 + Math.random() * 20}, ${30 + Math.random() * 20}, ${30 + Math.random() * 20}, 0.4)`;
      ctx.fillRect(x, y, 2 + Math.random() * 4, 2 + Math.random() * 4);
    }
    // Dashed white center line
    ctx.fillStyle = "#e0e0e0";
    ctx.fillRect(122, 10, 12, 50);
    ctx.fillRect(122, 90, 12, 50);
    ctx.fillRect(122, 170, 12, 50);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 10);
  return texture;
}

const facadeTextureCache: Record<string, THREE.CanvasTexture> = {};
let roadTexture: THREE.CanvasTexture | null = null;

function getProceduralFacadeTexture(color = "#cccccc", type = "residential") {
  const cacheKey = `${color}_${type}`;
  if (facadeTextureCache[cacheKey]) {
    return facadeTextureCache[cacheKey];
  }
  const tex = createProceduralFacade(color, type);
  facadeTextureCache[cacheKey] = tex;
  return tex;
}

function getRoadTexture() {
  if (!roadTexture) {
    roadTexture = createAsphaltTexture();
  }
  return roadTexture;
}

function createRibbonGeometry(roadGeometry: any[], startOffset: number, endOffset: number, height: number) {
  const geom = new THREE.BufferGeometry();
  const vertices: number[] = [];
  const indices: number[] = [];
  const uvs: number[] = [];
  
  const rawProjected = roadGeometry.map((pt: any) => project(pt.lat, pt.lng));
  const projected: THREE.Vector2[] = [];
  
  // Deduplicate consecutive identical projection coordinates (GIS cleanup)
  rawProjected.forEach((pt) => {
    if (projected.length === 0 || !projected[projected.length - 1].equals(pt)) {
      projected.push(pt);
    }
  });

  if (projected.length < 2) return geom;

  for (let i = 0; i < projected.length; i++) {
    const curr = projected[i];
    let tangent = new THREE.Vector2();

    if (i === 0) {
      tangent.copy(projected[1]).sub(curr).normalize();
    } else if (i === projected.length - 1) {
      tangent.copy(curr).sub(projected[i - 1]).normalize();
    } else {
      const nextTangent = projected[i + 1].clone().sub(curr).normalize();
      const prevTangent = curr.clone().sub(projected[i - 1]).normalize();
      tangent.copy(nextTangent).add(prevTangent).normalize();
    }

    const normal = new THREE.Vector2(-tangent.y, tangent.x);
    const left = curr.clone().add(normal.clone().multiplyScalar(startOffset));
    const right = curr.clone().add(normal.clone().multiplyScalar(endOffset));

    vertices.push(left.x, height, -left.y);
    vertices.push(right.x, height, -right.y);

    const progress = i / (projected.length - 1 || 1);
    uvs.push(0, progress, 1, progress);

    if (i < projected.length - 1) {
      const v = i * 2;
      // Winding order corrected to CCW to avoid backface culling from above
      indices.push(v, v + 2, v + 1);
      indices.push(v + 1, v + 2, v + 3);
    }
  }

  geom.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();

  return geom;
}

function CompoundWall({ geometry, height = 1.5, thickness = 0.25 }: any) {
  const segments = useMemo(() => {
    let geom = geometry;
    if (typeof geom === "string") {
      try { geom = JSON.parse(geom); } catch(e) { return []; }
    }
    if (!geom || geom.length < 2) return [];
    const projected = geom.map((pt: any) => project(pt.lat, pt.lng));
    const list = [];
    for (let i = 0; i < projected.length; i++) {
      const p1 = projected[i];
      const p2 = projected[(i + 1) % projected.length];
      
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const len = Math.sqrt(dx * dx + dy * dy);
      const angle = Math.atan2(dy, dx);
      const cx = (p1.x + p2.x) / 2;
      const cy = (p1.y + p2.y) / 2;
      
      if (i === 0) continue; // Gate opening
      
      list.push({ cx, cy, len, angle });
    }
    return list;
  }, [geometry]);

  return (
    <group userData={{ exportToGLB: true }}>
      {segments.map((seg, idx) => (
        <mesh
          key={idx}
          position={[seg.cx, height / 2, -seg.cy]}
          rotation={[0, seg.angle, 0]}
          receiveShadow
          castShadow
        >
          <boxGeometry args={[seg.len, height, thickness]} />
          <meshStandardMaterial color="#c0c0c0" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

function BangaloreRoofProps({ buildingId, buildingType, centroid, color }: any) {
  // Use buildingId hash for deterministic procedural generation of props
  const hash = useMemo(() => {
    let h = 0;
    for (let i = 0; i < buildingId.length; i++) {
      h = (h * 31 + buildingId.charCodeAt(i)) | 0;
    }
    return Math.abs(h);
  }, [buildingId]);

  const hasSintex = hash % 10 < 8; // 80% have Sintex tanks
  const hasSolar = hash % 10 >= 3 && hash % 10 < 7; // 40% have solar water heaters
  const hasDish = hash % 10 >= 5; // 50% have satellite dish antennas

  return (
    <group position={[centroid.x, centroid.y, centroid.z]} userData={{ exportToGLB: true }}>
      {/* Staircase Cabin room on roof */}
      {(hash % 2 === 0 || buildingType === "apartments") && (
        <mesh position={[0, 1.5, 0]}>
          <boxGeometry args={[4, 3, 4]} />
          <meshStandardMaterial color={color || "#cccccc"} roughness={0.8} />
        </mesh>
      )}

      {/* Sintex Water Tank */}
      {hasSintex && (
        <group position={[(hash % 3 - 1) * 2, 0.75, (hash % 2 === 0 ? 1 : -1) * 2]}>
          {/* Main tank body */}
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.7, 0.7, 1.5, 12]} />
            <meshStandardMaterial color="#111111" roughness={0.6} />
          </mesh>
          {/* Lid */}
          <mesh position={[0, 0.8, 0]}>
            <cylinderGeometry args={[0.55, 0.55, 0.15, 12]} />
            <meshStandardMaterial color="#111111" roughness={0.4} />
          </mesh>
          {/* Tank ribs (horizontal rings) */}
          <mesh position={[0, 0.3, 0]}>
            <torusGeometry args={[0.71, 0.03, 8, 24]} />
            <meshStandardMaterial color="#111111" />
          </mesh>
          <mesh position={[0, -0.3, 0]}>
            <torusGeometry args={[0.71, 0.03, 8, 24]} />
            <meshStandardMaterial color="#111111" />
          </mesh>
        </group>
      )}

      {/* Tata Play Dish Antenna */}
      {hasDish && (
        <group position={[(hash % 2 === 0 ? -1.5 : 1.5), 0, (hash % 3 === 0 ? -1.5 : 1.5)]} rotation={[0, (hash % 3) * 1.2, 0]}>
          {/* Pole */}
          <mesh position={[0, 0.6, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 1.2, 6]} />
            <meshStandardMaterial color="#7f8c8d" metalness={0.9} />
          </mesh>
          {/* Slanted dish */}
          <mesh position={[0, 1.1, 0.15]} rotation={[0.5, 0, 0]}>
            <cylinderGeometry args={[0.45, 0.45, 0.03, 16]} />
            <meshStandardMaterial color="#bdc3c7" roughness={0.5} />
          </mesh>
          {/* LNB Arm */}
          <mesh position={[0, 0.95, 0.4]} rotation={[-0.4, 0, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.5, 6]} />
            <meshStandardMaterial color="#333" />
          </mesh>
        </group>
      )}

      {/* Solar Water Heater */}
      {hasSolar && (
        <group position={[(hash % 2 === 0 ? 2 : -2), 0, (hash % 2 === 0 ? -1.5 : 1.5)]} rotation={[0, 1.8, 0]}>
          {/* Tubes (blue array) */}
          <mesh position={[0, 0.4, 0]} rotation={[0.4, 0, 0]} castShadow>
            <boxGeometry args={[1.6, 0.08, 1.2]} />
            <meshStandardMaterial color="#1e3a8a" roughness={0.4} />
          </mesh>
          {/* Hot water cylinder tank */}
          <mesh position={[0, 0.85, -0.45]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.25, 0.25, 1.8, 12]} />
            <meshStandardMaterial color="#f8fafc" metalness={0.7} roughness={0.2} />
          </mesh>
          {/* Support legs */}
          <mesh position={[-0.75, 0.35, 0]} rotation={[0, 0, 0]}>
            <boxGeometry args={[0.05, 0.7, 1.2]} />
            <meshStandardMaterial color="#64748b" metalness={0.8} />
          </mesh>
          <mesh position={[0.75, 0.35, 0]} rotation={[0, 0, 0]}>
            <boxGeometry args={[0.05, 0.7, 1.2]} />
            <meshStandardMaterial color="#64748b" metalness={0.8} />
          </mesh>
        </group>
      )}
    </group>
  );
}

function Building({
  id,
  name,
  nameKn,
  placeName,
  placeType,
  geometry,
  height,
  streetview_image,
  color,
  tags,
  selected,
  onSelect
}: any) {
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const [clicked, setClicked] = useState(false);

  const shape = useMemo(() => {
    let geom = geometry;
    if (typeof geom === "string") {
      try { geom = JSON.parse(geom); } catch(e) { return null; }
    }
    if (!geom || geom.length < 3) return null;
    const shapePoints = geom.map((pt: any) => project(pt.lat, pt.lng));
    if (!shapePoints[0].equals(shapePoints[shapePoints.length - 1])) {
      shapePoints.push(shapePoints[0]);
    }
    return new THREE.Shape(shapePoints);
  }, [geometry]);

  const extrudeSettings = useMemo(() => ({
    steps: 1,
    depth: height || 10,
    bevelEnabled: false,
  }), [height]);

  const buildingTypeCategory = useMemo(() => {
    let t = tags;
    if (typeof t === "string") {
      try { t = JSON.parse(t); } catch(e) {}
    }
    if (!t) return "residential";
    const bType = t.building || t.amenity || "";
    if (["commercial", "retail", "office", "supermarket", "bank", "hotel", "restaurant", "shop"].includes(bType)) {
      return "commercial";
    }
    if (["apartments", "dormitory", "residential_block"].includes(bType)) {
      return "apartments";
    }
    return "residential";
  }, [tags]);

  const wallTexture = useMemo(() => {
    if (streetview_image && streetview_image.startsWith("data:image")) {
      const loader = new THREE.TextureLoader();
      const tex = loader.load(streetview_image);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(2, 1);
      return tex;
    }
    // Use authentic Bangalore color palette seeded by building ID
    const facadeColor = getBangaloreColor(id || "default");
    return getProceduralFacadeTexture(facadeColor, buildingTypeCategory);
  }, [streetview_image, id, buildingTypeCategory]);

  const centroid = useMemo(() => {
    let geom = geometry;
    if (typeof geom === "string") {
      try { geom = JSON.parse(geom); } catch(e) { return new THREE.Vector3(0, 0, 0); }
    }
    if (!geom || geom.length === 0) return new THREE.Vector3(0, 0, 0);
    let xSum = 0;
    let ySum = 0;
    geom.forEach((pt: any) => {
      const proj = project(pt.lat, pt.lng);
      xSum += proj.x;
      ySum += proj.y;
    });
    return new THREE.Vector3(xSum / geom.length, height, -ySum / geom.length);
  }, [geometry, height]);

  if (!shape) return null;

  const isHighlighted = hovered || clicked || selected;

  return (
    <group ref={groupRef}>
      <mesh
        onPointerOver={(e) => {
          setHovered(true);
          e.stopPropagation();
        }}
        onPointerOut={(e) => {
          setHovered(false);
          e.stopPropagation();
        }}
        onClick={(e) => {
          setClicked(!clicked);
          if (onSelect) onSelect(id, "building");
          e.stopPropagation();
        }}
        rotation={[-Math.PI / 2, 0, 0]}
        userData={{ exportToGLB: true }}
      >
        <extrudeGeometry args={[shape, extrudeSettings]} />
        <meshStandardMaterial
          map={wallTexture}
          color={isHighlighted ? "#3399ff" : "#ffffff"}
          roughness={0.7}
        />
      </mesh>

      {/* Bangalore Roof Props (Sintex water tanks, Solar heaters, Tata Play Dish) */}
      <BangaloreRoofProps
        buildingId={id}
        buildingType={buildingTypeCategory}
        centroid={centroid}
        color={color}
      />

      {/* Storefront Signboard */}
      {placeName && (
        <Html position={[centroid.x, centroid.y + 1, centroid.z]} center distanceFactor={45}>
          <div style={{
            background: '#0f172a',
            color: '#f8fafc',
            border: '1.5px solid #fbbf24',
            padding: '3px 8px',
            borderRadius: '4px',
            fontFamily: 'monospace',
            fontWeight: 'bold',
            fontSize: '10px',
            textAlign: 'center',
            boxShadow: '0 2px 10px rgba(0,0,0,0.5)',
            whiteSpace: 'nowrap',
          }}>
            {nameKn && <div style={{ color: '#fbbf24', fontSize: '10px', marginBottom: '1px' }}>{nameKn}</div>}
            <div>{placeName}</div>
          </div>
        </Html>
      )}

      {/* Compound Boundary Wall */}
      {geometry && <CompoundWall geometry={geometry} />}

      {clicked && (
        <Html position={[centroid.x, centroid.y + 5, centroid.z]} center>
          <div
            role="dialog"
            aria-label={name || "Building Information"}
            style={{
              color: "#ffffff",
              backgroundColor: "rgba(15, 23, 42, 0.95)",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              padding: "12px",
              borderRadius: "8px",
              fontFamily: "system-ui, sans-serif",
              fontSize: "12px",
              width: "180px",
              boxShadow: "0 4px 20px rgba(0, 0, 0, 0.5)",
            }}
          >
            <div style={{ fontWeight: "bold", fontSize: "14px", marginBottom: "4px" }}>
              {name || "Building"}
            </div>
            <div>Height: {height}m</div>
            {tags && tags.amenity && <div>Type: {tags.amenity}</div>}
          </div>
        </Html>
      )}
    </group>
  );
}

function RoadMesh({ road, roadMaterial, curbMaterial, sidewalkMaterial }: any) {
  const geomData = useMemo(() => {
    let geom = road.geometry;
    if (typeof geom === "string") {
      try { geom = JSON.parse(geom); } catch(e) { return null; }
    }
    if (!geom || geom.length < 2) return null;
    const width = road.road_type === "primary" || road.road_type === "secondary" ? 6 : 4;
    return {
      roadGeom: createRibbonGeometry(geom, -width / 2, width / 2, 0.08),
      curbLeftGeom: createRibbonGeometry(geom, width / 2, width / 2 + 0.15, 0.25),
      curbRightGeom: createRibbonGeometry(geom, -width / 2 - 0.15, -width / 2, 0.25),
      walkLeftGeom: createRibbonGeometry(geom, width / 2 + 0.15, width / 2 + 1.65, 0.20),
      walkRightGeom: createRibbonGeometry(geom, -width / 2 - 1.65, -width / 2 - 0.15, 0.20),
      midPoint: project(geom[Math.floor(geom.length / 2)].lat, geom[Math.floor(geom.length / 2)].lng)
    };
  }, [road]);

  if (!geomData) return null;

  return (
    <group userData={{ exportToGLB: true }}>
      <mesh geometry={geomData.roadGeom} material={roadMaterial} />
      <mesh geometry={geomData.curbLeftGeom} material={curbMaterial} />
      <mesh geometry={geomData.curbRightGeom} material={curbMaterial} />
      <mesh geometry={geomData.walkLeftGeom} material={sidewalkMaterial} />
      <mesh geometry={geomData.walkRightGeom} material={sidewalkMaterial} />
    </group>
  );
}

function Roads({ roads, playerRef }: { roads: any[]; playerRef: React.RefObject<THREE.Group> }) {
  const roadMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: "#222222", map: getRoadTexture(), roughness: 0.9, side: THREE.DoubleSide }), []);
  const curbMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: "#333333", roughness: 0.8, side: THREE.DoubleSide }), []);
  const sidewalkMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: "#555555", roughness: 0.85, side: THREE.DoubleSide }), []);

  return (
    <>
      {roads.map((road) => (
        <RoadMesh
          key={road.id}
          road={road}
          roadMaterial={roadMaterial}
          curbMaterial={curbMaterial}
          sidewalkMaterial={sidewalkMaterial}
          playerRef={playerRef}
        />
      ))}
    </>
  );
}

function UtilityPolesForRoad({ road }: any) {
  const data = useMemo(() => {
    let geom = road.geometry;
    if (typeof geom === "string") {
      try { geom = JSON.parse(geom); } catch(e) { return null; }
    }
    if (!geom || geom.length < 2) return null;
    const projected = geom.map((pt: any) => project(pt.lat, pt.lng));
    const width = road.road_type === "primary" || road.road_type === "secondary" ? 6 : 4;
    
    const polesList: any[] = [];
    let distanceSinceLastPole = 0; 
    for (let i = 0; i < projected.length - 1; i++) {
      const p1 = projected[i];
      const p2 = projected[i + 1];
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const len = Math.sqrt(dx * dx + dy * dy);
      
      distanceSinceLastPole += len;
      if (distanceSinceLastPole >= 45) {
        distanceSinceLastPole = 0;
        const tangent = new THREE.Vector2(dx, dy).normalize();
        const normal = new THREE.Vector2(-tangent.y, tangent.x);
        const offsetDist = width / 2 + 0.3;
        const pos = p1.clone().add(normal.multiplyScalar(offsetDist));
        
        polesList.push({
          x: pos.x,
          z: -pos.y,
          angle: Math.atan2(dy, dx)
        });
      }
    }

    const wiresList: any[] = [];
    for (let i = 0; i < polesList.length - 1; i++) {
      const p1 = polesList[i];
      const p2 = polesList[i + 1];
      const points = [];
      const segments = 8;
      for (let s = 0; s <= segments; s++) {
        const t = s / segments;
        const x = p1.x + (p2.x - p1.x) * t;
        const z = p1.z + (p2.z - p1.z) * t;
        const sag = Math.sin(t * Math.PI) * 1.2; 
        points.push(new THREE.Vector3(x, 7.5 - sag, z));
      }
      wiresList.push(points);
    }

    const midPoint = projected[Math.floor(projected.length / 2)];

    return { polesList, wiresList, midPoint };
  }, [road]);

  if (!data) return null;

  return (
    <group userData={{ exportToGLB: true }}>
      {data.polesList.map((pole, idx) => (
        <group key={idx} position={[pole.x, 0, pole.z]} rotation={[0, pole.angle, 0]}>
          <mesh position={[0, 4, 0]}>
            <cylinderGeometry args={[0.08, 0.12, 8, 8]} />
            <meshStandardMaterial color="#555555" roughness={0.9} />
          </mesh>
          <mesh position={[0, 7.5, 0]}>
            <boxGeometry args={[1.5, 0.12, 0.12]} />
            <meshStandardMaterial color="#333333" />
          </mesh>
          <mesh position={[0, 5, 0]}>
            <boxGeometry args={[0.3, 0.5, 0.3]} />
            <meshStandardMaterial color="#222222" />
          </mesh>
        </group>
      ))}
      {data.wiresList.map((wirePoints, idx) => {
        const geom = new THREE.BufferGeometry().setFromPoints(wirePoints);
        const mat = new THREE.LineBasicMaterial({ color: "#111111" });
        return <primitive key={idx} object={new THREE.Line(geom, mat)} />;
      })}
    </group>
  );
}

function UtilityPoles({ roads }: { roads: any[]; playerRef: React.RefObject<THREE.Group> }) {
  return (
    <>
      {roads.map(road => (
        <UtilityPolesForRoad key={road.id} road={road} />
      ))}
    </>
  );
}

function TreeModel({ lat, lng }: any) {
  const pos = project(lat, lng);
  const isCoconut = useMemo(() => Math.random() > 0.5, [lat, lng]);
  
  if (isCoconut) {
    return (
      <group position={[pos.x, 0, -pos.y]} userData={{ exportToGLB: true }}>
        <mesh position={[0, 4, 0]}>
          <cylinderGeometry args={[0.1, 0.22, 8, 6]} />
          <meshStandardMaterial color="#8a6d4d" roughness={0.9} />
        </mesh>
        <group position={[0, 8, 0]}>
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <mesh
               key={idx}
               rotation={[0.3, (idx * Math.PI) / 3, 0.1]}
               position={[0, 0, 0]}
            >
              <boxGeometry args={[3, 0.05, 0.6]} />
              <meshStandardMaterial color="#2d7e35" roughness={0.8} />
            </mesh>
          ))}
        </group>
      </group>
    );
  }

  return (
    <group position={[pos.x, 0, -pos.y]} userData={{ exportToGLB: true }}>
      <mesh position={[0, 2.5, 0]}>
        <cylinderGeometry args={[0.2, 0.35, 5, 8]} />
        <meshStandardMaterial color="#4a3b2b" roughness={0.9} />
      </mesh>
      <mesh position={[0, 6, 0]}>
        <sphereGeometry args={[2.5, 8, 8]} />
        <meshStandardMaterial color="#1c5520" roughness={0.8} />
      </mesh>
    </group>
  );
}

function InstancedTrees({ trees }: { trees: any[] }) {
  const coconutTrunksRef = useRef<THREE.InstancedMesh>(null);
  const coconutLeavesRef = useRef<THREE.InstancedMesh>(null);
  const regularTrunksRef = useRef<THREE.InstancedMesh>(null);
  const regularLeavesRef = useRef<THREE.InstancedMesh>(null);

  const coconutTrees = useMemo(() => {
    return trees.filter((t) => (Math.floor(t.lat * 100000) + Math.floor(t.lng * 100000)) % 2 === 0);
  }, [trees]);

  const regularTrees = useMemo(() => {
    return trees.filter((t) => (Math.floor(t.lat * 100000) + Math.floor(t.lng * 100000)) % 2 !== 0);
  }, [trees]);

  useEffect(() => {
    const tempObject = new THREE.Object3D();

    // 1. Coconut Trunks
    if (coconutTrunksRef.current && coconutTrees.length > 0) {
      coconutTrees.forEach((t, idx) => {
        const pos = project(t.lat, t.lng);
        tempObject.position.set(pos.x, 4, -pos.y);
        tempObject.rotation.set(0, 0, 0);
        tempObject.scale.set(1, 1, 1);
        tempObject.updateMatrix();
        coconutTrunksRef.current!.setMatrixAt(idx, tempObject.matrix);
      });
      coconutTrunksRef.current.instanceMatrix.needsUpdate = true;
    }

    // 2. Coconut Leaves
    if (coconutLeavesRef.current && coconutTrees.length > 0) {
      coconutTrees.forEach((t, idx) => {
        const pos = project(t.lat, t.lng);
        tempObject.position.set(pos.x, 8, -pos.y);
        tempObject.rotation.set(0, 0, 0);
        tempObject.scale.set(1, 1, 1);
        tempObject.updateMatrix();
        coconutLeavesRef.current!.setMatrixAt(idx, tempObject.matrix);
      });
      coconutLeavesRef.current.instanceMatrix.needsUpdate = true;
    }

    // 3. Regular Trunks
    if (regularTrunksRef.current && regularTrees.length > 0) {
      regularTrees.forEach((t, idx) => {
        const pos = project(t.lat, t.lng);
        tempObject.position.set(pos.x, 2.5, -pos.y);
        tempObject.rotation.set(0, 0, 0);
        tempObject.scale.set(1, 1, 1);
        tempObject.updateMatrix();
        regularTrunksRef.current!.setMatrixAt(idx, tempObject.matrix);
      });
      regularTrunksRef.current.instanceMatrix.needsUpdate = true;
    }

    // 4. Regular Leaves
    if (regularLeavesRef.current && regularTrees.length > 0) {
      regularTrees.forEach((t, idx) => {
        const pos = project(t.lat, t.lng);
        tempObject.position.set(pos.x, 6, -pos.y);
        tempObject.rotation.set(0, 0, 0);
        tempObject.scale.set(1, 1, 1);
        tempObject.updateMatrix();
        regularLeavesRef.current!.setMatrixAt(idx, tempObject.matrix);
      });
      regularLeavesRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [coconutTrees, regularTrees]);

  return (
    <>
      {coconutTrees.length > 0 && (
        <>
          <instancedMesh ref={coconutTrunksRef} args={[null as any, null as any, coconutTrees.length]} castShadow receiveShadow>
            <cylinderGeometry args={[0.1, 0.22, 8, 6]} />
            <meshStandardMaterial color="#8a6d4d" roughness={0.9} />
          </instancedMesh>
          <instancedMesh ref={coconutLeavesRef} args={[null as any, null as any, coconutTrees.length]} castShadow receiveShadow>
            <sphereGeometry args={[1.8, 6, 6]} />
            <meshStandardMaterial color="#2d7e35" roughness={0.8} />
          </instancedMesh>
        </>
      )}

      {regularTrees.length > 0 && (
        <>
          <instancedMesh ref={regularTrunksRef} args={[null as any, null as any, regularTrees.length]} castShadow receiveShadow>
            <cylinderGeometry args={[0.2, 0.35, 5, 8]} />
            <meshStandardMaterial color="#4a3b2b" roughness={0.9} />
          </instancedMesh>
          <instancedMesh ref={regularLeavesRef} args={[null as any, null as any, regularTrees.length]} castShadow receiveShadow>
            <sphereGeometry args={[2.5, 8, 8]} />
            <meshStandardMaterial color="#1c5520" roughness={0.8} />
          </instancedMesh>
        </>
      )}
    </>
  );
}

function Terrain({ elevation }: { elevation: any[] }) {
  const { geometry, hasElevation } = useMemo(() => {
    const GRID_SIZE = 25;
    console.log("Terrain elevation data received:", elevation ? elevation.length : "undefined");
    
    // Project bounding box corners
    const pSouthWest = project(12.9038, 77.5458);
    const pNorthEast = project(12.9255, 77.5670);
    const width = pNorthEast.x - pSouthWest.x;
    const depth = pNorthEast.y - pSouthWest.y;
    
    const geom = new THREE.PlaneGeometry(width, depth, GRID_SIZE - 1, GRID_SIZE - 1);
    
    if (!elevation || elevation.length === 0) {
      return { geometry: geom, hasElevation: false };
    }
    
    // Map database elevation grid to a 2D array by grid_y and grid_x
    const heightMap: number[][] = Array(GRID_SIZE).fill(0).map(() => Array(GRID_SIZE).fill(0));
    elevation.forEach((pt: any) => {
      if (pt.grid_x >= 0 && pt.grid_x < GRID_SIZE && pt.grid_y >= 0 && pt.grid_y < GRID_SIZE) {
        heightMap[pt.grid_y][pt.grid_x] = parseFloat(pt.relative_height) || 0;
      }
    });

    const pos = geom.attributes.position;
    
    for (let i = 0; i < pos.count; i++) {
      const col = i % GRID_SIZE;
      const row = Math.floor(i / GRID_SIZE); // 0 (North) to 24 (South)
      
      const gridY = (GRID_SIZE - 1) - row;
      const gridX = col;
      
      const heightVal = heightMap[gridY]?.[gridX] || 0;
      pos.setZ(i, heightVal * 0.4); 
    }
    
    geom.computeVertexNormals();
    return { geometry: geom, hasElevation: true };
  }, [elevation]);

  return (
    <mesh 
      geometry={geometry} 
      rotation={[-Math.PI / 2, 0, 0]} 
      position={[0, -0.2, 0]} 
      receiveShadow 
      userData={{ exportToGLB: true }}
    >
      <meshStandardMaterial 
        color={hasElevation ? "#4a7c3f" : "#d4c5a9"} 
        roughness={0.92} 
        flatShading={false}
      />
    </mesh>
  );
}


export function Export() {
  const { scene } = useThree();
  const action = useActionStore((state) => state.action);
  const setAction = useActionStore((state) => state.setAction);

  useEffect(() => {
    if (action) {
      setAction(false);
      const exporter = new GLTFExporter();
      exporter.parse(
        scene,
        (gltf) => {
          const output = JSON.stringify(gltf, null, 2);
          const blob = new Blob([output], { type: "text/plain" });
          if (typeof window !== "undefined") {
            const link = document.createElement("a");
            link.style.display = "none";
            document.body.appendChild(link);
            link.href = URL.createObjectURL(blob);
            link.download = "padmanabhnagar_gta.glb";
            link.click();
            document.body.removeChild(link);
          }
        },
        (error) => console.error("Export failed", error),
        { binary: true }
      );
    }
  }, [action, setAction, scene]);

  return null;
}

// Performance-optimized merged buildings — renders all buildings as batched merged geometries
function MergedBuildings({ buildings, selectedId, onSelect }: { buildings: any[]; selectedId?: string; onSelect?: any }) {
  const { mergedGeometry, colorAttr } = useMemo(() => {
    const allVertices: number[] = [];
    const allIndices: number[] = [];
    const allColors: number[] = [];
    let indexOffset = 0;

    const colorCache: Record<string, [number, number, number]> = {};
    function hexToRgb(hex: string): [number, number, number] {
      if (colorCache[hex]) return colorCache[hex];
      const h = hex.replace('#', '');
      const r = parseInt(h.substring(0, 2), 16) / 255;
      const g = parseInt(h.substring(2, 4), 16) / 255;
      const b = parseInt(h.substring(4, 6), 16) / 255;
      colorCache[hex] = [r, g, b];
      return [r, g, b];
    }

    for (const bld of buildings) {
      try {
        let geom = bld.geometry;
        if (typeof geom === "string") {
          geom = JSON.parse(geom);
        }
        if (!geom || geom.length < 3) continue;
        const h = Math.max(3, Math.min(bld.height || 8, 15));
        const color = bld.color || '#cccccc';
        const [cr, cg, cb] = hexToRgb(color);

        // Project polygon points
        const pts = geom.map((pt: any) => project(pt.lat, pt.lng));

        // Create walls (extruded sides)
        for (let i = 0; i < pts.length - 1; i++) {
          const p1 = pts[i];
          const p2 = pts[i + 1];
          
          // Wall quad — 2 triangles
          const v0 = [p1.x, 0, -p1.y];
          const v1 = [p2.x, 0, -p2.y];
          const v2 = [p2.x, h, -p2.y];
          const v3 = [p1.x, h, -p1.y];
          
          const vi = indexOffset;
          allVertices.push(...v0, ...v1, ...v2, ...v3);
          allColors.push(cr, cg, cb, cr, cg, cb, cr, cg, cb, cr, cg, cb);
          allIndices.push(vi, vi + 1, vi + 2, vi, vi + 2, vi + 3);
          indexOffset += 4;
        }

        // Roof — simple fan triangulation from centroid
        const cx = pts.reduce((s: number, p: THREE.Vector2) => s + p.x, 0) / pts.length;
        const cy = pts.reduce((s: number, p: THREE.Vector2) => s + p.y, 0) / pts.length;
        const roofCenterIdx = indexOffset;
        // Slightly lighter color for roof
        const rc = Math.min(1, cr * 1.15);
        const gc = Math.min(1, cg * 1.15);
        const bc = Math.min(1, cb * 1.15);
        allVertices.push(cx, h, -cy);
        allColors.push(rc, gc, bc);
        indexOffset++;

        for (let i = 0; i < pts.length - 1; i++) {
          const pi = indexOffset;
          allVertices.push(pts[i].x, h, -pts[i].y);
          allColors.push(rc, gc, bc);
          indexOffset++;
          
          const pni = indexOffset;
          allVertices.push(pts[i + 1].x, h, -pts[i + 1].y);
          allColors.push(rc, gc, bc);
          indexOffset++;
          
          allIndices.push(roofCenterIdx, pi, pni);
        }
      } catch (e) {
        // Skip malformed buildings
      }
    }

    const geomResult = new THREE.BufferGeometry();
    geomResult.setAttribute('position', new THREE.Float32BufferAttribute(allVertices, 3));
    geomResult.setIndex(allIndices);
    geomResult.setAttribute('color', new THREE.Float32BufferAttribute(allColors, 3));
    geomResult.computeVertexNormals();

    return { mergedGeometry: geomResult, colorAttr: true };
  }, [buildings]);

  return (
    <mesh geometry={mergedGeometry} receiveShadow castShadow>
      <meshStandardMaterial vertexColors roughness={0.75} />
    </mesh>
  );
}

// Traffic signal 3D model
function TrafficSignal({ lat, lng }: { lat: number; lng: number }) {
  const pos = project(lat, lng);
  return (
    <group position={[pos.x, 0, -pos.y]}>
      {/* Pole */}
      <mesh position={[0, 2.5, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 5]} />
        <meshStandardMaterial color="#374151" metalness={0.8} />
      </mesh>
      {/* Signal box */}
      <mesh position={[0, 4.5, 0]}>
        <boxGeometry args={[0.4, 1.2, 0.3]} />
        <meshStandardMaterial color="#1f2937" />
      </mesh>
      {/* Red light */}
      <mesh position={[0, 4.9, 0.16]}>
        <circleGeometry args={[0.12]} />
        <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.8} />
      </mesh>
      {/* Yellow light */}
      <mesh position={[0, 4.5, 0.16]}>
        <circleGeometry args={[0.12]} />
        <meshStandardMaterial color="#eab308" emissive="#eab308" emissiveIntensity={0.4} />
      </mesh>
      {/* Green light */}
      <mesh position={[0, 4.1, 0.16]}>
        <circleGeometry args={[0.12]} />
        <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={0.3} />
      </mesh>
    </group>
  );
}

// Bus stop shelter
function BusStop({ lat, lng }: { lat: number; lng: number }) {
  const pos = project(lat, lng);
  return (
    <group position={[pos.x, 0, -pos.y]}>
      {/* Roof */}
      <mesh position={[0, 2.8, 0]}>
        <boxGeometry args={[3, 0.1, 1.5]} />
        <meshStandardMaterial color="#3b82f6" metalness={0.6} />
      </mesh>
      {/* Back panel */}
      <mesh position={[0, 1.4, -0.7]}>
        <boxGeometry args={[3, 2.8, 0.05]} />
        <meshStandardMaterial color="#60a5fa" opacity={0.5} transparent />
      </mesh>
      {/* Left pole */}
      <mesh position={[-1.4, 1.4, 0.6]}>
        <cylinderGeometry args={[0.05, 0.05, 2.8]} />
        <meshStandardMaterial color="#6b7280" metalness={0.9} />
      </mesh>
      {/* Right pole */}
      <mesh position={[1.4, 1.4, 0.6]}>
        <cylinderGeometry args={[0.05, 0.05, 2.8]} />
        <meshStandardMaterial color="#6b7280" metalness={0.9} />
      </mesh>
      {/* Bench */}
      <mesh position={[0, 0.5, -0.3]}>
        <boxGeometry args={[2.5, 0.08, 0.4]} />
        <meshStandardMaterial color="#92400e" />
      </mesh>
    </group>
  );
}

// Street lamp
function StreetLamp({ lat, lng }: { lat: number; lng: number }) {
  const pos = project(lat, lng);
  return (
    <group position={[pos.x, 0, -pos.y]}>
      <mesh position={[0, 3, 0]}>
        <cylinderGeometry args={[0.05, 0.07, 6]} />
        <meshStandardMaterial color="#6b7280" metalness={0.9} />
      </mesh>
      <mesh position={[0.5, 5.8, 0]} rotation={[0, 0, -0.3]}>
        <cylinderGeometry args={[0.03, 0.03, 1.2]} />
        <meshStandardMaterial color="#6b7280" metalness={0.9} />
      </mesh>
      <mesh position={[1.0, 5.6, 0]}>
        <sphereGeometry args={[0.15]} />
        <meshStandardMaterial color="#fef08a" emissive="#fbbf24" emissiveIntensity={0.5} />
      </mesh>
    </group>
  );
}

// Building signboard for places with Google Places data
function BuildingSignboard({ lat, lng, name, nameKn, type }: { lat: number; lng: number; name: string; nameKn?: string; type: string }) {
  const pos = project(lat, lng);
  // Pick signboard color based on type
  const bgColor = type?.includes('restaurant') ? '#dc2626' :
                  type?.includes('temple') || type?.includes('worship') ? '#f59e0b' :
                  type?.includes('hospital') || type?.includes('clinic') ? '#22c55e' :
                  type?.includes('school') ? '#3b82f6' :
                  type?.includes('bank') || type?.includes('atm') ? '#6366f1' :
                  '#0ea5e9';
  return (
    <group position={[pos.x, 0, -pos.y]}>
      <Html center position={[0, 12, 0]} style={{ pointerEvents: 'none' }} distanceFactor={50}>
        <div style={{
          background: bgColor,
          color: 'white',
          padding: '4px 10px',
          borderRadius: '4px',
          fontFamily: 'system-ui, sans-serif',
          fontWeight: 'bold',
          fontSize: '11px',
          textAlign: 'center',
          textShadow: '1px 1px 2px rgba(0,0,0,0.5)',
          border: '1.5px solid #ffffff',
          boxShadow: '0 2px 8px rgba(0,0,0,0.4)',
        }}>
          {nameKn && <div style={{ fontSize: '12px', marginBottom: '2px', color: '#fef08a' }}>{nameKn}</div>}
          <div>{name}</div>
        </div>
      </Html>
    </group>
  );
}
// BBMP Road Divider — yellow-and-black striped concrete median
function BBMPRoadDivider({ road }: any) {
  const segments = useMemo(() => {
    let geom = road.geometry;
    if (typeof geom === "string") {
      try { geom = JSON.parse(geom); } catch(e) { return []; }
    }
    if (!geom || geom.length < 2) return [];
    // Only show dividers on primary/secondary/tertiary roads
    if (!['primary', 'secondary', 'tertiary'].includes(road.road_type)) return [];
    const projected = geom.map((pt: any) => project(pt.lat, pt.lng));
    const list: any[] = [];
    for (let i = 0; i < projected.length - 1; i++) {
      const p1 = projected[i];
      const p2 = projected[i + 1];
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const len = Math.sqrt(dx * dx + dy * dy);
      if (len < 3) continue;
      const angle = Math.atan2(dy, dx);
      const cx = (p1.x + p2.x) / 2;
      const cy = (p1.y + p2.y) / 2;
      list.push({ cx, cy: -cy, len, angle });
    }
    return list;
  }, [road]);

  if (segments.length === 0) return null;
  return (
    <group>
      {segments.map((seg, idx) => (
        <mesh key={idx} position={[seg.cx, 0.12, seg.cy]} rotation={[0, seg.angle, 0]} receiveShadow>
          <boxGeometry args={[seg.len, 0.25, 0.3]} />
          <meshStandardMaterial color="#d4a017" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

// Speed breaker at road intersections
function SpeedBreakers({ roads }: { roads: any[] }) {
  const bumps = useMemo(() => {
    const list: any[] = [];
    const seen = new Set<string>();
    roads.forEach(road => {
      let geom = road.geometry;
      if (typeof geom === "string") {
        try { geom = JSON.parse(geom); } catch(e) { return; }
      }
      if (!geom || geom.length < 2) return;
      // Place speed breakers at the start and end of each road
      [geom[0], geom[geom.length - 1]].forEach((pt: any) => {
        const key = `${pt.lat.toFixed(5)}_${pt.lng.toFixed(5)}`;
        if (seen.has(key)) return;
        seen.add(key);
        const proj = project(pt.lat, pt.lng);
        list.push({ x: proj.x, z: -proj.y });
      });
    });
    return list.slice(0, 200); // Cap to prevent overload
  }, [roads]);

  return (
    <group>
      {bumps.map((b, idx) => (
        <mesh key={idx} position={[b.x, 0.06, b.z]} receiveShadow>
          <boxGeometry args={[6, 0.12, 0.6]} />
          <meshStandardMaterial color="#e8c840" roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
}

// Procedural roadside trees for Garden City canopy
function RoadsideTrees({ roads }: { roads: any[] }) {
  const trunksRef = useRef<THREE.InstancedMesh>(null);
  const canopyRef = useRef<THREE.InstancedMesh>(null);
  const gulmoharCanopyRef = useRef<THREE.InstancedMesh>(null);

  const treeData = useMemo(() => {
    const trees: { x: number; z: number; scale: number; isGulmohar: boolean }[] = [];
    const seen = new Set<string>();
    roads.forEach(road => {
      let geom = road.geometry;
      if (typeof geom === "string") {
        try { geom = JSON.parse(geom); } catch(e) { return; }
      }
      if (!geom || geom.length < 2) return;
      const projected = geom.map((pt: any) => project(pt.lat, pt.lng));
      const width = parseFloat(road.width) || 8;
      let dist = 0;
      for (let i = 0; i < projected.length - 1; i++) {
        const p1 = projected[i];
        const p2 = projected[i + 1];
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const len = Math.sqrt(dx * dx + dy * dy);
        dist += len;
        if (dist >= 20) {
          dist = 0;
          const tangent = new THREE.Vector2(dx, dy).normalize();
          const normal = new THREE.Vector2(-tangent.y, tangent.x);
          const offsetDist = width / 2 + 2.5;
          // Place tree on both sides
          for (const side of [-1, 1]) {
            const pos = p1.clone().add(normal.clone().multiplyScalar(side * offsetDist));
            const key = `${Math.round(pos.x)}_${Math.round(pos.y)}`;
            if (seen.has(key)) continue;
            seen.add(key);
            const hash = Math.abs((pos.x * 73856093) ^ (pos.y * 19349663)) | 0;
            const isGulmohar = hash % 8 === 0; // ~12% are Gulmohar
            trees.push({ x: pos.x, z: -pos.y, scale: 0.8 + (hash % 5) * 0.15, isGulmohar });
          }
        }
      }
    });
    return trees.slice(0, 1500); // Cap for performance
  }, [roads]);

  const regularTrees = useMemo(() => treeData.filter(t => !t.isGulmohar), [treeData]);
  const gulmoharTrees = useMemo(() => treeData.filter(t => t.isGulmohar), [treeData]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    if (trunksRef.current && canopyRef.current) {
      regularTrees.forEach((t, i) => {
        dummy.position.set(t.x, 3 * t.scale, t.z);
        dummy.scale.set(t.scale, t.scale, t.scale);
        dummy.updateMatrix();
        trunksRef.current!.setMatrixAt(i, dummy.matrix);
        dummy.position.set(t.x, 6.5 * t.scale, t.z);
        canopyRef.current!.setMatrixAt(i, dummy.matrix);
      });
      trunksRef.current.instanceMatrix.needsUpdate = true;
      canopyRef.current.instanceMatrix.needsUpdate = true;
    }
    if (gulmoharCanopyRef.current) {
      gulmoharTrees.forEach((t, i) => {
        dummy.position.set(t.x, 5.5 * t.scale, t.z);
        dummy.scale.set(t.scale * 1.3, t.scale, t.scale * 1.3);
        dummy.updateMatrix();
        gulmoharCanopyRef.current!.setMatrixAt(i, dummy.matrix);
      });
      gulmoharCanopyRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [regularTrees, gulmoharTrees]);

  return (
    <>
      {regularTrees.length > 0 && (
        <>
          <instancedMesh ref={trunksRef} args={[null as any, null as any, regularTrees.length]} castShadow>
            <cylinderGeometry args={[0.12, 0.2, 6, 6]} />
            <meshStandardMaterial color="#5d4037" roughness={0.9} />
          </instancedMesh>
          <instancedMesh ref={canopyRef} args={[null as any, null as any, regularTrees.length]} castShadow>
            <sphereGeometry args={[2.8, 8, 6]} />
            <meshStandardMaterial color="#2d6b30" roughness={0.85} />
          </instancedMesh>
        </>
      )}
      {gulmoharTrees.length > 0 && (
        <instancedMesh ref={gulmoharCanopyRef} args={[null as any, null as any, gulmoharTrees.length]} castShadow>
          <sphereGeometry args={[3.2, 8, 6]} />
          <meshStandardMaterial color="#c0392b" roughness={0.8} />
        </instancedMesh>
      )}
    </>
  );
}

function TileManager({ playerRef, onActiveTilesChange }: any) {
  const lastTileKey = useRef<string>("");
  const TILE_SIZE = 150;

  useFrame(() => {
    if (!playerRef.current) return;
    const pos = playerRef.current.position;
    const gx = Math.floor(pos.x / TILE_SIZE);
    const gz = Math.floor(pos.z / TILE_SIZE);
    const key = `${gx}_${gz}`;
    
    if (key !== lastTileKey.current) {
      lastTileKey.current = key;
      const keys: string[] = [];
      const radius = 2; // 5x5 grid of active tiles (300m radius around player)
      for (let dx = -radius; dx <= radius; dx++) {
        for (let dz = -radius; dz <= radius; dz++) {
          keys.push(`${gx + dx}_${gz + dz}`);
        }
      }
      setTimeout(() => {
        onActiveTilesChange(keys);
      }, 0);
    }
  });

  return null;
}

function StreetFurnitureForRoad({ road }: any) {
  const data = useMemo(() => {
    let geom = road.geometry;
    if (typeof geom === "string") {
      try { geom = JSON.parse(geom); } catch(e) { return null; }
    }
    if (!geom || geom.length < 2) return null;
    const projected = geom.map((pt: any) => project(pt.lat, pt.lng));
    const width = road.road_type === "primary" || road.road_type === "secondary" ? 6 : 4;
    
    const furnitureList: any[] = [];
    let distCounter = 0;
    
    for (let i = 0; i < projected.length - 1; i++) {
      const p1 = projected[i];
      const p2 = projected[i + 1];
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const len = Math.sqrt(dx * dx + dy * dy);
      
      distCounter += len;
      // Spawn a piece of street furniture every 60 meters
      if (distCounter >= 60) {
        distCounter = 0;
        const tangent = new THREE.Vector2(dx, dy).normalize();
        const normal = new THREE.Vector2(-tangent.y, tangent.x);
        
        // Alternate sides of the street
        const side = i % 2 === 0 ? 1 : -1;
        const offsetDist = (width / 2 + 0.8) * side;
        const pos = p1.clone().add(normal.multiplyScalar(offsetDist));
        
        // Pick type of furniture
        const typeSeed = (i + Math.floor(pos.x)) % 3;
        const type = typeSeed === 0 ? "trash_can" : typeSeed === 1 ? "stop_sign" : "barricade";
        
        furnitureList.push({
          x: pos.x,
          z: -pos.y,
          angle: Math.atan2(dy, dx),
          type
        });
      }
    }
    return furnitureList;
  }, [road]);

  if (!data) return null;

  return (
    <group userData={{ exportToGLB: true }}>
      {data.map((item, idx) => (
        <group key={idx} position={[item.x, 0, item.z]} rotation={[0, item.angle, 0]}>
          {item.type === "trash_can" && (
            <mesh position={[0, 0.4, 0]}>
              <cylinderGeometry args={[0.25, 0.25, 0.8, 8]} />
              <meshStandardMaterial color="#16a34a" roughness={0.8} />
              {/* Lid */}
              <mesh position={[0, 0.42, 0]}>
                <cylinderGeometry args={[0.27, 0.27, 0.08, 8]} />
                <meshStandardMaterial color="#14532d" />
              </mesh>
            </mesh>
          )}
          {item.type === "stop_sign" && (
            <group position={[0, 0, 0]}>
              {/* Pole */}
              <mesh position={[0, 1.2, 0]}>
                <cylinderGeometry args={[0.04, 0.04, 2.4, 6]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.9} />
              </mesh>
              {/* Signboard */}
              <mesh position={[0, 2.2, 0]} rotation={[0, Math.PI / 2, 0]}>
                <boxGeometry args={[0.06, 0.5, 0.5]} />
                <meshStandardMaterial color="#dc2626" roughness={0.5} />
              </mesh>
            </group>
          )}
          {item.type === "barricade" && (
            <group position={[0, 0.4, 0]}>
              {/* Left support */}
              <mesh position={[-0.8, 0, 0]} rotation={[0, 0, 0.2]}>
                <boxGeometry args={[0.1, 0.8, 0.1]} />
                <meshStandardMaterial color="#eab308" />
              </mesh>
              {/* Right support */}
              <mesh position={[0.8, 0, 0]} rotation={[0, 0, -0.2]}>
                <boxGeometry args={[0.1, 0.8, 0.1]} />
                <meshStandardMaterial color="#eab308" />
              </mesh>
              {/* Cross board */}
              <mesh position={[0, 0.2, 0]}>
                <boxGeometry args={[1.8, 0.2, 0.05]} />
                <meshStandardMaterial color="#eab308" roughness={0.6} />
              </mesh>
            </group>
          )}
        </group>
      ))}
    </group>
  );
}

function TileGroup({
  gx,
  gz,
  tileData,
  playerCoords,
  selectedId,
  onSelect,
  mode
}: {
  gx: number;
  gz: number;
  tileData: any;
  playerCoords: { lat: number; lng: number };
  selectedId?: string;
  onSelect?: any;
  mode: string;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const TILE_SIZE = 150;
  const tileX = gx * TILE_SIZE + TILE_SIZE / 2;
  const tileZ = gz * TILE_SIZE + TILE_SIZE / 2;

  const [lodState, setLodState] = useState<"high" | "low">("low");

  const boundingBox = useMemo(() => {
    const minX = gx * TILE_SIZE;
    const maxX = (gx + 1) * TILE_SIZE;
    const minZ = gz * TILE_SIZE;
    const maxZ = (gz + 1) * TILE_SIZE;
    return new THREE.Box3(
      new THREE.Vector3(minX, -10, minZ),
      new THREE.Vector3(maxX, 120, maxZ)
    );
  }, [gx, gz]);

  const frustum = useMemo(() => new THREE.Frustum(), []);
  const projScreenMatrix = useMemo(() => new THREE.Matrix4(), []);

  useFrame(({ camera }) => {
    if (!groupRef.current) return;

    // 1. Frustum Culling Check
    projScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(projScreenMatrix);

    const isVisible = frustum.intersectsBox(boundingBox);
    groupRef.current.visible = isVisible;

    if (!isVisible) return; // skip LOD calculations if invisible

    // 2. Distance-based LOD selection
    const playerProj = project(playerCoords.lat, playerCoords.lng);
    const dx = tileX - playerProj.x;
    const dz = tileZ - (-playerProj.y);
    const distance = Math.sqrt(dx * dx + dz * dz);

    const targetLod = distance <= 180 ? "high" : "low";
    if (targetLod !== lodState) {
      setLodState(targetLod);
    }
  });

  const roadMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: "#222222", map: getRoadTexture(), roughness: 0.9, side: THREE.DoubleSide }), []);
  const curbMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: "#333333", roughness: 0.8, side: THREE.DoubleSide }), []);
  const sidewalkMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: "#555555", roughness: 0.85, side: THREE.DoubleSide }), []);

  return (
    <group ref={groupRef}>
      {/* Roads & Poles are static and rendered inside active tiles */}
      {tileData.roads.map((road: any) => (
        <React.Fragment key={road.id}>
          <RoadMesh
            road={road}
            roadMaterial={roadMaterial}
            curbMaterial={curbMaterial}
            sidewalkMaterial={sidewalkMaterial}
          />
          <UtilityPolesForRoad road={road} />
          <StreetFurnitureForRoad road={road} />
          <BBMPRoadDivider road={road} />
        </React.Fragment>
      ))}

      {/* Buildings LOD Rendering */}
      {lodState === "high" ? (
        // High LOD: Render individual detailed interactive buildings
        tileData.buildings.map((bld: any) => (
          <Building
            key={bld.id}
            id={bld.id}
            name={bld.name}
            nameKn={bld.name_kn}
            placeName={bld.place_name}
            placeType={bld.place_type}
            geometry={bld.geometry}
            height={bld.height}
            streetview_image={bld.streetview_image}
            color={bld.color}
            tags={bld.tags}
            selected={selectedId === bld.id}
            onSelect={onSelect}
          />
        ))
      ) : (
        // Low LOD: Render a single fast merged mesh for the entire tile
        tileData.buildings.length > 0 && (
          <MergedBuildings buildings={tileData.buildings} />
        )
      )}

      {/* Vegetation and Signboards are only visible at High LOD */}
      {lodState === "high" && (
        <>
          {tileData.vegetation.length > 0 && (
            <InstancedTrees trees={tileData.vegetation} />
          )}

          {tileData.places.slice(0, 15).map((place: any) => (
            <BuildingSignboard
              key={place.id}
              lat={place.lat}
              lng={place.lng}
              name={place.display_name}
              nameKn={place.display_name_kn}
              type={place.primary_type || ""}
            />
          ))}

          {tileData.trafficInfra.map((infra: any) => {
            if (infra.infra_type === "traffic_signal") return <TrafficSignal key={infra.id} lat={infra.lat} lng={infra.lng} />;
            if (infra.infra_type === "bus_stop") return <BusStop key={infra.id} lat={infra.lat} lng={infra.lng} />;
            if (infra.infra_type === "street_lamp") return <StreetLamp key={infra.id} lat={infra.lat} lng={infra.lng} />;
            return null;
          })}
        </>
      )}
    </group>
  );
}

export function Space({
  mapData,
  mode,
  selectedId,
  onSelect,
  spawnPalette,
  onSpawnAtCoords
}: any) {
  const playerRef = useRef<THREE.Group>(null);
  const playerCoords = useCarStore((state) => state.playerCoords);
  const [activeTiles, setActiveTiles] = useState<string[]>([]);
  const TILE_SIZE = 150;

  // Group all database features into spatial grid tiles once mapData loads
  const tileMap = useMemo(() => {
    const map: Record<string, { buildings: any[], roads: any[], vegetation: any[], trafficInfra: any[], places: any[] }> = {};
    
    const getTile = (key: string) => {
      if (!map[key]) {
        map[key] = { buildings: [], roads: [], vegetation: [], trafficInfra: [], places: [] };
      }
      return map[key];
    };

    // 1. Group buildings
    if (mapData.buildings) {
      mapData.buildings.forEach((bld: any) => {
        let geom = bld.geometry;
        if (typeof geom === "string") {
          try { geom = JSON.parse(geom); } catch(e) {}
        }
        if (!geom || geom.length === 0) return;
        let xSum = 0, ySum = 0;
        geom.forEach((pt: any) => {
          const proj = project(pt.lat, pt.lng);
          xSum += proj.x;
          ySum += proj.y;
        });
        const cx = xSum / geom.length;
        const cz = -ySum / geom.length;
        const gx = Math.floor(cx / TILE_SIZE);
        const gz = Math.floor(cz / TILE_SIZE);
        getTile(`${gx}_${gz}`).buildings.push(bld);
      });
    }

    // 2. Group roads
    if (mapData.roads) {
      mapData.roads.forEach((road: any) => {
        let geom = road.geometry;
        if (typeof geom === "string") {
          try { geom = JSON.parse(geom); } catch(e) {}
        }
        if (!geom || geom.length === 0) return;
        
        const roadTiles = new Set<string>();
        geom.forEach((pt: any) => {
          const proj = project(pt.lat, pt.lng);
          const gx = Math.floor(proj.x / TILE_SIZE);
          const gz = Math.floor(-proj.y / TILE_SIZE);
          roadTiles.add(`${gx}_${gz}`);
        });

        roadTiles.forEach(tileKey => {
          getTile(tileKey).roads.push(road);
        });
      });
    }

    // 3. Group vegetation
    if (mapData.vegetation) {
      mapData.vegetation.forEach((tree: any) => {
        const proj = project(tree.lat, tree.lng);
        const gx = Math.floor(proj.x / TILE_SIZE);
        const gz = Math.floor(-proj.y / TILE_SIZE);
        getTile(`${gx}_${gz}`).vegetation.push(tree);
      });
    }

    // 4. Group traffic infra
    if (mapData.trafficInfra) {
      mapData.trafficInfra.forEach((infra: any) => {
        const proj = project(infra.lat, infra.lng);
        const gx = Math.floor(proj.x / TILE_SIZE);
        const gz = Math.floor(-proj.y / TILE_SIZE);
        getTile(`${gx}_${gz}`).trafficInfra.push(infra);
      });
    }

    // 5. Group places (signboards)
    if (mapData.places) {
      mapData.places.forEach((place: any) => {
        const proj = project(place.lat, place.lng);
        const gx = Math.floor(proj.x / TILE_SIZE);
        const gz = Math.floor(-proj.y / TILE_SIZE);
        getTile(`${gx}_${gz}`).places.push(place);
      });
    }

    return map;
  }, [mapData]);

  return (
    <Canvas camera={{ fov: 90, near: 0.1, far: 7000 }}>
      {/* Warm Bangalore tropical lighting */}
      <ambientLight intensity={0.5} color="#fff5e6" />
      <directionalLight position={[120, 180, 60]} intensity={1.2} color="#ffecd2" castShadow
        shadow-mapSize-width={2048} shadow-mapSize-height={2048}
        shadow-camera-left={-200} shadow-camera-right={200}
        shadow-camera-top={200} shadow-camera-bottom={-200}
      />
      <hemisphereLight args={['#87ceeb', '#4a7c3f', 0.3]} />
      <fog attach="fog" args={['#c8dbe6', 300, 1200]} />
      
      <Terrain elevation={mapData.elevation} />
      <TileManager playerRef={playerRef} onActiveTilesChange={setActiveTiles} />
      
      {activeTiles.map(key => {
        const tile = tileMap[key];
        if (!tile) return null;
        const [gx, gz] = key.split("_").map(Number);
        return (
          <TileGroup
            key={key}
            gx={gx}
            gz={gz}
            tileData={tile}
            playerCoords={playerCoords}
            selectedId={selectedId}
            onSelect={onSelect}
            mode={mode}
          />
        );
      })}
      
      {/* Placed Game Objects (Creator Mode) */}
      {mode === "creator" && mapData.gameObjects && mapData.gameObjects.map((obj: any) => {
        const pos = project(obj.lat, obj.lng);
        return (
          <group key={obj.id} position={[pos.x, 0.5, -pos.y]}>
            {obj.object_type === 'player_spawn' && (
              <mesh>
                <capsuleGeometry args={[0.5, 1.5]} />
                <meshStandardMaterial color="#ff0000" />
              </mesh>
            )}
            {obj.object_type === 'vehicle_spawn' && (
              <mesh>
                <boxGeometry args={[2, 1, 4]} />
                <meshStandardMaterial color="#00ff00" />
              </mesh>
            )}
          </group>
        );
      })}

      <Car ref={playerRef} buildings={mapData.buildings} vegetation={mapData.vegetation} />
      <Vehicles playerGroupRef={playerRef} />
      <Export />
      {/* Bangalore street furniture */}
      <SpeedBreakers roads={mapData.roads || []} />
      <RoadsideTrees roads={mapData.roads || []} />

      <Sky distance={450000} sunPosition={[120, 180, 60]} inclination={0} azimuth={0.25} rayleigh={0.5} />
      <Environment preset="city" />

      {/* Spawning target click grid */}
      {mode === "creator" && spawnPalette && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.1, 0]}
          onClick={(e) => {
            e.stopPropagation();
            const pt = e.point;
            const lng = (pt.x / scale) / Math.cos((refLat * Math.PI) / 180) + refLng;
            const lat = (-pt.z / scale) + refLat;
            if (onSpawnAtCoords) {
              onSpawnAtCoords(lat, lng);
            }
          }}
        >
          <planeGeometry args={[10000, 10000]} />
          <meshBasicMaterial visible={false} />
        </mesh>
      )}
    </Canvas>
  );
}
export default Space;
