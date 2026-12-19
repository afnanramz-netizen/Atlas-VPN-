import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Geometry, Position } from 'geojson';
import type { VpnConnectionState, VpnServerLocation } from '../types/vpn';
import {
  findLocationForCoordinates,
  WORLD_BORDER_MULTILINESTRING,
  WORLD_COUNTRY_FEATURES,
} from '../utils/geoLookup';

interface Globe3DProps {
  locations: VpnServerLocation[];
  selectedLocation: VpnServerLocation;
  connectionState: VpnConnectionState;
  reducedMotion: boolean;
  onSelectLocationFromGlobe?: (location: VpnServerLocation) => void;
}

const GLOBE_RADIUS = 1.65;
const TEX_WIDTH = 2048;
const TEX_HEIGHT = 1024;

// Reusable module-scope math helpers (zero per-frame allocations)
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecMid = new THREE.Vector3();
const _localHit = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3(1, 1, 1);
const _mat4 = new THREE.Matrix4();
const _mouse = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();

function latLngToVec3(
  lat: number,
  lng: number,
  radius: number,
  out = new THREE.Vector3()
): THREE.Vector3 {
  const phi = THREE.MathUtils.degToRad(90 - lat);
  const theta = THREE.MathUtils.degToRad(lng + 180);
  out.set(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
  return out;
}

function vec3ToLatLng(vec: THREE.Vector3): { lat: number; lng: number } {
  const r = vec.length() || 1;
  const lat = 90 - THREE.MathUtils.radToDeg(Math.acos(THREE.MathUtils.clamp(vec.y / r, -1, 1)));
  // Match inverse of latLngToVec3: x = -r*sin(phi)*cos(theta), z = r*sin(phi)*sin(theta)
  let theta = Math.atan2(vec.z, -vec.x);
  if (theta < 0) theta += Math.PI * 2;
  const lng = THREE.MathUtils.radToDeg(theta) - 180;
  return { lat, lng };
}

function drawRingToCanvas(ctx: CanvasRenderingContext2D, ring: Position[]) {
  if (ring.length < 2) return;
  for (let i = 0; i < ring.length; i++) {
    const [lng, lat] = ring[i];
    const x = ((lng + 180) / 360) * TEX_WIDTH;
    const y = ((90 - lat) / 180) * TEX_HEIGHT;
    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      const prevLng = ring[i - 1][0];
      if (Math.abs(lng - prevLng) > 180) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
  }
}

function traceGeometryPath(ctx: CanvasRenderingContext2D, geometry: Geometry) {
  ctx.beginPath();
  if (geometry.type === 'Polygon') {
    geometry.coordinates.forEach((ring) => drawRingToCanvas(ctx, ring));
  } else if (geometry.type === 'MultiPolygon') {
    geometry.coordinates.forEach((poly) =>
      poly.forEach((ring) => drawRingToCanvas(ctx, ring))
    );
  }
}

function createBaseWorldCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = TEX_WIDTH;
  canvas.height = TEX_HEIGHT;
  const ctx = canvas.getContext('2d')!;

  // Deep obsidian-emerald ocean gradient
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, TEX_HEIGHT);
  oceanGrad.addColorStop(0, '#051710');
  oceanGrad.addColorStop(0.5, '#082318');
  oceanGrad.addColorStop(1, '#04140E');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, TEX_WIDTH, TEX_HEIGHT);

  // Subtle lat/lon graticule grid
  ctx.strokeStyle = 'rgba(110, 231, 183, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= TEX_WIDTH; x += TEX_WIDTH / 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, TEX_HEIGHT);
    ctx.stroke();
  }
  for (let y = 0; y <= TEX_HEIGHT; y += TEX_HEIGHT / 12) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(TEX_WIDTH, y);
    ctx.stroke();
  }

  // Render every real Natural Earth country polygon
  ctx.fillStyle = 'rgba(134, 239, 172, 0.30)';
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
  ctx.lineWidth = 1.1;

  for (const feat of WORLD_COUNTRY_FEATURES) {
    traceGeometryPath(ctx, feat.geometry);
    ctx.fill();
    ctx.stroke();
  }

  return canvas;
}

function createCountryBorderLines(): THREE.LineSegments {
  const positions: number[] = [];
  const r = GLOBE_RADIUS * 1.003;

  for (const line of WORLD_BORDER_MULTILINESTRING.coordinates) {
    for (let i = 0; i < line.length - 1; i++) {
      const [lng1, lat1] = line[i];
      const [lng2, lat2] = line[i + 1];
      if (Math.abs(lng2 - lng1) > 180) continue;

      latLngToVec3(lat1, lng1, r, _vecA);
      latLngToVec3(lat2, lng2, r, _vecB);
      positions.push(_vecA.x, _vecA.y, _vecA.z, _vecB.x, _vecB.y, _vecB.z);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));

  const mat = new THREE.LineBasicMaterial({
    color: 0x6ee7b7,
    transparent: true,
    opacity: 0.42,
  });

  return new THREE.LineSegments(geo, mat);
}

export function Globe3D({
  locations,
  selectedLocation,
  connectionState,
  reducedMotion,
  onSelectLocationFromGlobe,
}: Globe3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [hoverInfo, setHoverInfo] = useState<{
    location: VpnServerLocation;
    countryLabel: string;
  } | null>(null);

  const selectedLocRef = useRef(selectedLocation);
  const stateRef = useRef(connectionState);
  const reducedMotionRef = useRef(reducedMotion);
  const onSelectRef = useRef(onSelectLocationFromGlobe);
  const hoveredCodeRef = useRef<string | null>(null);
  const updateRouteRef = useRef<(() => void) | null>(null);
  const focusLocationRef = useRef<((loc: VpnServerLocation) => void) | null>(null);
  const redrawTextureRef = useRef<(() => void) | null>(null);

  selectedLocRef.current = selectedLocation;
  stateRef.current = connectionState;
  reducedMotionRef.current = reducedMotion;
  onSelectRef.current = onSelectLocationFromGlobe;

  useEffect(() => {
    updateRouteRef.current?.();
    redrawTextureRef.current?.();
    focusLocationRef.current?.(selectedLocation);
  }, [selectedLocation, connectionState]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || 560;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x06140e, 0.05);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0.9, 5.0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // 3-Point Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xd1fae5, 0x052e1c, 1.0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.45);
    keyLight.position.set(5, 6, 5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0x00ff87, 2.2, 16);
    rimLight.position.set(-3.5, 2.2, -3.5);
    scene.add(rimLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.85;
    controls.maxDistance = 7.2;
    controls.rotateSpeed = 0.65;

    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    // Build crisp 2048x1024 base world map + dynamic country highlight canvas
    const baseCanvas = createBaseWorldCanvas();
    const compositeCanvas = document.createElement('canvas');
    compositeCanvas.width = TEX_WIDTH;
    compositeCanvas.height = TEX_HEIGHT;
    const compCtx = compositeCanvas.getContext('2d')!;

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const earthTex = new THREE.CanvasTexture(compositeCanvas);
    earthTex.colorSpace = THREE.SRGBColorSpace;
    earthTex.anisotropy = maxAniso;

    const redrawEarthTexture = () => {
      compCtx.clearRect(0, 0, TEX_WIDTH, TEX_HEIGHT);
      compCtx.drawImage(baseCanvas, 0, 0);

      const activeCode = selectedLocRef.current.countryCode;
      const hoverCode = hoveredCodeRef.current;

      // Subtle hover fill
      if (hoverCode && hoverCode !== activeCode) {
        compCtx.fillStyle = 'rgba(167, 243, 208, 0.32)';
        compCtx.strokeStyle = 'rgba(0, 255, 135, 0.75)';
        compCtx.lineWidth = 1.6;
        for (const feat of WORLD_COUNTRY_FEATURES) {
          if (feat.countryCode === hoverCode) {
            traceGeometryPath(compCtx, feat.geometry);
            compCtx.fill();
            compCtx.stroke();
          }
        }
      }

      // Highlight active/selected country brightly
      compCtx.fillStyle =
        stateRef.current === 'Connected'
          ? 'rgba(0, 255, 135, 0.45)'
          : 'rgba(52, 211, 153, 0.36)';
      compCtx.strokeStyle = '#00FF87';
      compCtx.lineWidth = 2.2;
      for (const feat of WORLD_COUNTRY_FEATURES) {
        if (feat.countryCode === activeCode) {
          traceGeometryPath(compCtx, feat.geometry);
          compCtx.fill();
          compCtx.stroke();
        }
      }

      earthTex.needsUpdate = true;
    };

    redrawTextureRef.current = redrawEarthTexture;
    redrawEarthTexture();

    // 1. Primary Globe Body (Raycasting Layer 2 for click-anywhere-on-globe)
    const globeGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 64, 64);
    const globeMat = new THREE.MeshPhysicalMaterial({
      map: earthTex,
      roughness: 0.4,
      metalness: 0.14,
      clearcoat: 0.42,
      clearcoatRoughness: 0.25,
    });
    const globeMesh = new THREE.Mesh(globeGeo, globeMat);
    globeMesh.layers.enable(2);
    globeGroup.add(globeMesh);

    // 2. Crisp 3D Vector Country Borders
    const borderLines = createCountryBorderLines();
    globeGroup.add(borderLines);

    // 3. Atmospheric Rim Glow Shell
    const atmoGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.055, 48, 48);
    const atmoMat = new THREE.MeshBasicMaterial({
      color: 0x00ff87,
      transparent: true,
      opacity: 0.08,
      side: THREE.BackSide,
      depthWrite: false,
    });
    const atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
    globeGroup.add(atmoMesh);

    // 4. Dual Tilted Orbital Gyroscope Rings
    const outerRingGeo = new THREE.TorusGeometry(GLOBE_RADIUS * 1.24, 0.015, 16, 128);
    const outerRingMat = new THREE.MeshStandardMaterial({
      color: 0xd1fae5,
      metalness: 0.9,
      roughness: 0.18,
      emissive: 0x00ff87,
      emissiveIntensity: 0.22,
    });
    const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
    outerRing.rotation.x = Math.PI * 0.36;
    outerRing.rotation.y = Math.PI * 0.12;
    scene.add(outerRing);

    const innerRingGeo = new THREE.TorusGeometry(GLOBE_RADIUS * 1.15, 0.009, 14, 112);
    const innerRingMat = new THREE.MeshStandardMaterial({
      color: 0x00ff87,
      metalness: 0.6,
      roughness: 0.24,
      emissive: 0x00ff87,
      emissiveIntensity: 0.55,
    });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.rotation.x = -Math.PI * 0.28;
    innerRing.rotation.z = Math.PI * 0.2;
    scene.add(innerRing);

    // 5. InstancedMesh for all 307 Global Server Nodes (Raycasting Layer 1)
    const nodeGeo = new THREE.SphereGeometry(0.02, 10, 10);
    const nodeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x10b981,
      emissiveIntensity: 0.85,
      roughness: 0.25,
      metalness: 0.2,
    });
    const nodesInstanced = new THREE.InstancedMesh(nodeGeo, nodeMat, locations.length);
    nodesInstanced.layers.enable(1);

    locations.forEach((loc, idx) => {
      latLngToVec3(loc.lat, loc.lng, GLOBE_RADIUS + 0.016, _vecA);
      _quat.identity();
      _mat4.compose(_vecA, _quat, _scale);
      nodesInstanced.setMatrixAt(idx, _mat4);
    });
    nodesInstanced.instanceMatrix.needsUpdate = true;
    nodesInstanced.computeBoundingSphere();
    globeGroup.add(nodesInstanced);

    // 6. Active Target Beacon Assembly
    const beaconGroup = new THREE.Group();
    const beaconCoreGeo = new THREE.SphereGeometry(0.044, 16, 16);
    const beaconCoreMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x00ff87,
      emissiveIntensity: 1.9,
      roughness: 0.15,
    });
    const beaconCore = new THREE.Mesh(beaconCoreGeo, beaconCoreMat);

    const beaconRingGeo = new THREE.TorusGeometry(0.088, 0.012, 12, 32);
    const beaconRingMat = new THREE.MeshBasicMaterial({
      color: 0x00ff87,
      transparent: true,
      opacity: 0.92,
    });
    const beaconRing = new THREE.Mesh(beaconRingGeo, beaconRingMat);

    const beaconSpireGeo = new THREE.CylinderGeometry(0.007, 0.015, 0.22, 10);
    const beaconSpireMat = new THREE.MeshStandardMaterial({
      color: 0x6ee7b7,
      emissive: 0x00ff87,
      emissiveIntensity: 1.15,
    });
    const beaconSpire = new THREE.Mesh(beaconSpireGeo, beaconSpireMat);
    beaconSpire.position.y = 0.11;

    beaconGroup.add(beaconCore, beaconRing, beaconSpire);
    globeGroup.add(beaconGroup);

    // 7. Encrypted Tunnel Arc + Traveling Photon Packet
    let arcMesh: THREE.Mesh | null = null;
    const arcMat = new THREE.MeshStandardMaterial({
      color: 0x00ff87,
      emissive: 0x00ff87,
      emissiveIntensity: 1.4,
      transparent: true,
      opacity: 0.88,
      roughness: 0.2,
    });

    const packetGeo = new THREE.SphereGeometry(0.038, 14, 14);
    const packetMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x00ff87,
      emissiveIntensity: 2.3,
    });
    const packetMesh = new THREE.Mesh(packetGeo, packetMat);
    packetMesh.visible = false;
    globeGroup.add(packetMesh);

    let activeCurve: THREE.QuadraticBezierCurve3 | null = null;
    const originPos = latLngToVec3(37.77, -122.42, GLOBE_RADIUS + 0.02, new THREE.Vector3());

    const rebuildRoute = () => {
      const target = selectedLocRef.current;
      const st = stateRef.current;

      latLngToVec3(target.lat, target.lng, GLOBE_RADIUS + 0.02, _vecA);
      beaconGroup.position.copy(_vecA);
      _vecB.copy(_vecA).normalize();
      beaconGroup.quaternion.setFromUnitVectors(_up, _vecB);
      beaconRing.rotation.x = Math.PI / 2;

      if (arcMesh) {
        globeGroup.remove(arcMesh);
        arcMesh.geometry.dispose();
        arcMesh = null;
      }

      const isTunnelActive =
        st === 'Connected' || st === 'Connecting' || st === 'Reconnecting';

      if (!isTunnelActive) {
        activeCurve = null;
        packetMesh.visible = false;
        beaconCoreMat.emissive.setHex(0x34d399);
        beaconRingMat.color.setHex(0x6ee7b7);
        return;
      }

      beaconCoreMat.emissive.setHex(0x00ff87);
      beaconRingMat.color.setHex(0x00ff87);

      const destPos = _vecA.clone();
      const distance = originPos.distanceTo(destPos);
      _vecMid.copy(originPos).add(destPos).multiplyScalar(0.5);
      const lift = GLOBE_RADIUS + Math.max(0.26, distance * 0.42);
      _vecMid.normalize().multiplyScalar(lift);

      activeCurve = new THREE.QuadraticBezierCurve3(originPos, _vecMid, destPos);
      const tubeGeo = new THREE.TubeGeometry(activeCurve, 44, 0.014, 8, false);
      arcMesh = new THREE.Mesh(tubeGeo, arcMat);
      globeGroup.add(arcMesh);
      packetMesh.visible = true;
    };

    updateRouteRef.current = rebuildRoute;

    // Smooth camera focus toward selected region
    let autoFocusActive = false;
    const desiredCamPos = new THREE.Vector3();

    const focusOnLocation = (loc: VpnServerLocation) => {
      latLngToVec3(loc.lat, loc.lng, 1, _vecA);
      _vecA.applyQuaternion(globeGroup.quaternion).normalize();
      const camDist = camera.position.length() || 4.8;
      desiredCamPos.copy(_vecA).multiplyScalar(camDist);
      desiredCamPos.y = THREE.MathUtils.clamp(desiredCamPos.y + 0.45, -2.5, 2.8);
      desiredCamPos.normalize().multiplyScalar(camDist);
      autoFocusActive = !reducedMotionRef.current;
      if (reducedMotionRef.current) {
        camera.position.copy(desiredCamPos);
        controls.update();
      }
    };

    focusLocationRef.current = focusOnLocation;

    const onControlStart = () => {
      autoFocusActive = false;
    };
    controls.addEventListener('start', onControlStart);

    // Helper: resolve pointer to exact server pin OR clicked country/region on the globe
    const resolveGlobeTarget = (
      clientX: number,
      clientY: number
    ): { location: VpnServerLocation; countryLabel: string } | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      _mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;

      // 1. Check direct server node pins first (layer 1)
      _raycaster.layers.set(1);
      _raycaster.setFromCamera(_mouse, camera);
      const nodeHits = _raycaster.intersectObject(nodesInstanced, false);
      if (nodeHits.length > 0 && nodeHits[0].instanceId !== undefined) {
        const picked = locations[nodeHits[0].instanceId];
        if (picked) {
          return { location: picked, countryLabel: picked.countryName };
        }
      }

      // 2. Raycast against the globe surface (layer 2) so clicking ANY country or region works!
      _raycaster.layers.set(2);
      _raycaster.setFromCamera(_mouse, camera);
      const globeHits = _raycaster.intersectObject(globeMesh, false);
      if (globeHits.length > 0) {
        _localHit.copy(globeHits[0].point);
        globeGroup.worldToLocal(_localHit);
        const { lat, lng } = vec3ToLatLng(_localHit);
        const resolved = findLocationForCoordinates(lat, lng, locations);
        return {
          location: resolved.location,
          countryLabel: resolved.matchedCountryName,
        };
      }

      return null;
    };

    let pointerDownPos = { x: 0, y: 0 };
    let isDragging = false;
    let lastHoverCheck = 0;

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      isDragging = true;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (isDragging) return;
      const now = performance.now();
      if (now - lastHoverCheck < 50) return; // Throttle to 20Hz
      lastHoverCheck = now;

      const resolved = resolveGlobeTarget(e.clientX, e.clientY);
      if (resolved) {
        renderer.domElement.style.cursor = 'pointer';
        setHoverInfo(resolved);
        if (hoveredCodeRef.current !== resolved.location.countryCode) {
          hoveredCodeRef.current = resolved.location.countryCode;
          redrawEarthTexture();
        }
      } else {
        renderer.domElement.style.cursor = 'grab';
        setHoverInfo(null);
        if (hoveredCodeRef.current !== null) {
          hoveredCodeRef.current = null;
          redrawEarthTexture();
        }
      }
    };

    const onPointerLeave = () => {
      isDragging = false;
      setHoverInfo(null);
      if (hoveredCodeRef.current !== null) {
        hoveredCodeRef.current = null;
        redrawEarthTexture();
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      isDragging = false;
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (dx * dx + dy * dy > 36) return; // Ignore orbit drags

      const resolved = resolveGlobeTarget(e.clientX, e.clientY);
      if (resolved && onSelectRef.current) {
        onSelectRef.current(resolved.location);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    rebuildRoute();
    focusOnLocation(selectedLocRef.current);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const timer = new THREE.Timer();
    timer.connect(document);
    let frameId = 0;
    let disposed = false;
    let packetT = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(() => cb(), 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick(timestamp?: number) {
      if (disposed) return;
      timer.update(timestamp);
      const delta = Math.min(timer.getDelta(), 0.1);
      const elapsed = timer.getElapsed();
      const st = stateRef.current;
      const rm = reducedMotionRef.current;

      if (!rm) {
        const ringSpeed =
          st === 'Connecting' || st === 'Reconnecting'
            ? 0.95
            : st === 'Connected'
              ? 0.35
              : 0.12;
        outerRing.rotation.z += delta * ringSpeed;
        innerRing.rotation.y -= delta * ringSpeed * 1.25;

        const beaconScale =
          st === 'Connected' ? 1 + Math.sin(elapsed * 3.5) * 0.16 : 1;
        beaconRing.scale.setScalar(beaconScale);
      }

      if (activeCurve && packetMesh.visible) {
        packetT = rm ? 0.5 : (packetT + delta * 0.65) % 1;
        activeCurve.getPoint(packetT, _vecA);
        packetMesh.position.copy(_vecA);
      }

      if (autoFocusActive) {
        const lambda = 4.5;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredCamPos.x, lambda, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredCamPos.y, lambda, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredCamPos.z, lambda, delta);
        if (camera.position.distanceTo(desiredCamPos) < 0.03) {
          autoFocusActive = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(() => tick());
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      timer.dispose();
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      globeGeo.dispose();
      globeMat.dispose();
      earthTex.dispose();
      borderLines.geometry.dispose();
      (borderLines.material as THREE.Material).dispose();
      atmoGeo.dispose();
      atmoMat.dispose();
      outerRingGeo.dispose();
      outerRingMat.dispose();
      innerRingGeo.dispose();
      innerRingMat.dispose();
      nodeGeo.dispose();
      nodeMat.dispose();
      beaconCoreGeo.dispose();
      beaconCoreMat.dispose();
      beaconRingGeo.dispose();
      beaconRingMat.dispose();
      beaconSpireGeo.dispose();
      beaconSpireMat.dispose();
      arcMat.dispose();
      if (arcMesh) arcMesh.geometry.dispose();
      packetGeo.dispose();
      packetMat.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [locations]);

  return (
    <div className="relative h-full w-full min-h-[360px] sm:min-h-[430px] rounded-2xl overflow-hidden atlas-dark-stage border border-[#10B981]/30">
      <div
        ref={mountRef}
        className="h-full w-full"
        aria-label="Interactive 3D world map globe. Click any country or region to connect."
      />

      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#07140e]/90 p-6 text-center">
          <p className="text-sm text-[#D1FAE5]">
            3D WebGL viewport suspended. Restoring graphics context...
          </p>
        </div>
      )}

      {/* Clean HUD Overlay */}
      <div className="pointer-events-none absolute top-4 left-4 right-4 flex items-center justify-between gap-3">
        <div className="rounded-lg bg-[#05100B]/85 border border-[#00FF87]/30 px-3 py-1.5 text-xs text-[#D1FAE5]">
          <span className="font-semibold text-[#00FF87]">
            {selectedLocation.flag} {selectedLocation.displayLabel}
          </span>
          <span className="mx-1.5 text-[#6EE7B7]/60">·</span>
          <span className="font-mono tabular-nums">{selectedLocation.latencyMs} ms</span>
        </div>

        <span className="hidden sm:inline rounded-lg bg-[#05100B]/85 border border-[#6EE7B7]/25 px-3 py-1.5 text-[11px] text-[#A7F3D0]">
          {hoverInfo
            ? `Click to connect: ${hoverInfo.location.flag} ${hoverInfo.location.displayLabel} (${hoverInfo.countryLabel})`
            : 'Drag to orbit · Click any country to connect'}
        </span>
      </div>
    </div>
  );
}
