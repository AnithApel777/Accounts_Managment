// Peaceful 3D banner: a carved golden cross, rays of light and twinkling stars
import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function Scene() {
  const box = useRef(null);

  useEffect(() => {
    const el = box.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      // no WebGL: the church picture still shows
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.z = 8;
    scene.add(new THREE.AmbientLight(0xffffff, 1.4));
    const sun = new THREE.DirectionalLight(0xfff1c4, 2.2);
    sun.position.set(2, 3, 5);
    scene.add(sun);

    // Latin cross outline with gently flared ends; w = half width, e = flare
    const crossShape = (w, e, top, bottom, side, armY) => {
      const shape = new THREE.Shape();
      const points = [
        [-w, armY + w], [-w - e, top], [w + e, top], [w, armY + w],
        [side, armY + w + e], [side, armY - w - e], [w, armY - w],
        [w + e, bottom], [-w - e, bottom], [-w, armY - w],
        [-side, armY - w - e], [-side, armY + w + e],
      ];
      points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
      shape.closePath();
      return shape;
    };
    const carve = (shape, depth, bevel, material) => {
      const g = new THREE.ExtrudeGeometry(shape, { depth, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4 });
      g.translate(0, 0, -depth / 2);
      return new THREE.Mesh(g, material);
    };

    const gold = new THREE.MeshStandardMaterial({ color: 0xffc94d, metalness: 0.45, roughness: 0.3, emissive: 0x4a2e00 });
    const lightGold = new THREE.MeshStandardMaterial({ color: 0xfff0bd, metalness: 0.3, roughness: 0.25, emissive: 0x6b5210 });
    const cross = new THREE.Group();
    cross.add(
      carve(crossShape(0.22, 0.1, 2, -2, 1.25, 0.65), 0.3, 0.07, gold),
      carve(crossShape(0.07, 0.05, 1.75, -1.75, 1.02, 0.65), 0.46, 0.03, lightGold), // raised inner cross
    );
    cross.scale.setScalar(0.5);
    cross.position.y = 1.9;
    scene.add(cross);

    // rays of light behind the cross, fading towards their tips
    const vertices = [];
    const colors = [];
    const RAYS = 16;
    for (let i = 0; i < RAYS; i++) {
      const angle = (i / RAYS) * Math.PI * 2;
      const length = i % 2 ? 3.4 : 6;
      vertices.push(0, 0, 0,
        Math.cos(angle - 0.05) * length, Math.sin(angle - 0.05) * length, 0,
        Math.cos(angle + 0.05) * length, Math.sin(angle + 0.05) * length, 0);
      colors.push(1, 0.82, 0.42, 0, 0, 0, 0, 0, 0);
    }
    const rayGeometry = new THREE.BufferGeometry();
    rayGeometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    rayGeometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const rayMaterial = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const rays = new THREE.Mesh(rayGeometry, rayMaterial);
    rays.position.set(0, 2.22, -0.8);
    rays.scale.setScalar(0.5);
    scene.add(rays);

    // four-pointed sparkle used for each star
    const star = document.createElement('canvas');
    star.width = star.height = 64;
    const ctx = star.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(32, 0);
    [[64, 32], [32, 64], [0, 32], [32, 0]].forEach(([x, y]) => ctx.quadraticCurveTo(32, 32, x, y));
    ctx.fill();
    const texture = new THREE.CanvasTexture(star);

    // two layers of stars that twinkle at different times
    const layers = [0, 1].map(() => {
      const positions = [];
      for (let i = 0; i < 60; i++) {
        positions.push((Math.random() - 0.5) * 24, (Math.random() - 0.5) * 7, -1 - Math.random() * 3);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      const m = new THREE.PointsMaterial({ color: 0xfff3c4, size: 0.24, map: texture, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
      const points = new THREE.Points(g, m);
      scene.add(points);
      return points;
    });

    const draw = (time = 0) => {
      const t = time / 1000;
      cross.rotation.y = Math.sin(t * 0.5) * 0.45;
      cross.position.y = 1.9 + Math.sin(t * 0.8) * 0.04;
      rays.rotation.z = Math.sin(t * 0.15) * 0.2;
      rayMaterial.opacity = 0.7 + Math.sin(t * 0.9) * 0.15;
      layers.forEach((layer, i) => { layer.material.opacity = 0.65 + Math.sin(t * 1.4 + i * Math.PI) * 0.35; });
      renderer.render(scene, camera);
    };
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      draw();
    };
    window.addEventListener('resize', resize);
    resize();
    if (!still) renderer.setAnimationLoop(draw);

    return () => {
      window.removeEventListener('resize', resize);
      renderer.setAnimationLoop(null);
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
      texture.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div className="scene" ref={box} aria-hidden="true" />;
}
