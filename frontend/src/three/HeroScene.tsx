import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

import { useTheme } from "../app/ThemeContext";
import { Rng } from "../sim/rng";

const HEALTHY = 46;
const CANCER = 9;
const BOTS = 38;

interface Layout {
  healthy: THREE.Vector3[];
  cancer: THREE.Vector3[];
  botStart: THREE.Vector3[];
  botPhase: number[];
}

function buildLayout(): Layout {
  const rng = new Rng(2301205);
  const point = (spreadX: number, spreadY: number, spreadZ: number, cx = 0) =>
    new THREE.Vector3(cx + rng.gaussian() * spreadX, rng.gaussian() * spreadY, rng.gaussian() * spreadZ);
  return {
    healthy: Array.from({ length: HEALTHY }, () => point(5.2, 2.6, 2.6)),
    cancer: Array.from({ length: CANCER }, () => point(1.1, 0.9, 0.9, 2.4)),
    botStart: Array.from({ length: BOTS }, () => point(2.2, 2.6, 2.4, -5.5)),
    botPhase: Array.from({ length: BOTS }, () => rng.range(0, Math.PI * 2)),
  };
}

function Field() {
  const group = useRef<THREE.Group>(null);
  const healthy = useRef<THREE.InstancedMesh>(null);
  const cancer = useRef<THREE.InstancedMesh>(null);
  const bots = useRef<THREE.InstancedMesh>(null);
  const layout = useMemo(buildLayout, []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const { palette } = useTheme();

  useFrame((state) => {
    const time = state.clock.elapsedTime;
    if (group.current) {
      group.current.rotation.y += (state.pointer.x * 0.35 - group.current.rotation.y) * 0.04;
      group.current.rotation.x += (-state.pointer.y * 0.2 - group.current.rotation.x) * 0.04;
    }
    layout.healthy.forEach((base, index) => {
      dummy.position.set(base.x, base.y + Math.sin(time * 0.5 + index) * 0.18, base.z);
      dummy.scale.setScalar(0.5 + (index % 5) * 0.06);
      dummy.updateMatrix();
      healthy.current?.setMatrixAt(index, dummy.matrix);
    });
    layout.cancer.forEach((base, index) => {
      dummy.position.set(base.x, base.y + Math.sin(time * 0.6 + index * 2) * 0.12, base.z);
      dummy.rotation.set(time * 0.3 + index, time * 0.2, 0);
      dummy.scale.setScalar(0.62);
      dummy.updateMatrix();
      cancer.current?.setMatrixAt(index, dummy.matrix);
    });
    dummy.rotation.set(0, 0, 0);
    layout.botStart.forEach((start, index) => {
      const progress = (Math.sin(time * 0.35 + layout.botPhase[index]) + 1) / 2;
      const target = layout.cancer[index % CANCER];
      dummy.position.set(
        THREE.MathUtils.lerp(start.x, target.x - 0.8, progress) + Math.sin(time * 2 + index) * 0.12,
        THREE.MathUtils.lerp(start.y, target.y, progress) + Math.cos(time * 2.3 + index) * 0.12,
        THREE.MathUtils.lerp(start.z, target.z, progress),
      );
      dummy.scale.setScalar(0.17);
      dummy.updateMatrix();
      bots.current?.setMatrixAt(index, dummy.matrix);
    });
    for (const mesh of [healthy.current, cancer.current, bots.current]) {
      if (mesh) mesh.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group ref={group}>
      <instancedMesh ref={healthy} args={[undefined, undefined, HEALTHY]}>
        <icosahedronGeometry args={[1, 2]} />
        <meshPhysicalMaterial color={palette.states.healthy} transparent opacity={0.55} roughness={0.15} transmission={0.2} emissive={palette.states.healthy} emissiveIntensity={0.18} />
      </instancedMesh>
      <instancedMesh ref={cancer} args={[undefined, undefined, CANCER]}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color={palette.states.cancer} emissive={palette.states.cancer} emissiveIntensity={0.5} roughness={0.35} />
      </instancedMesh>
      <instancedMesh ref={bots} args={[undefined, undefined, BOTS]}>
        <sphereGeometry args={[1, 12, 12]} />
        <meshBasicMaterial color={palette.bot} toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

/** Decorative hero: a drifting cell field with nanobots that react gently to the pointer. */
export default function HeroScene() {
  const [visible, setVisible] = useState(!document.hidden);
  useEffect(() => {
    const onChange = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);

  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 10], fov: 45 }}
      frameloop={visible ? "always" : "never"}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      aria-hidden="true"
    >
      <ambientLight intensity={0.9} />
      <directionalLight position={[4, 6, 6]} intensity={1.6} />
      <pointLight position={[3, 0, 3]} intensity={30} color="#ff7a59" />
      <Field />
    </Canvas>
  );
}
