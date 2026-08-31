"use client";
import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Icosahedron, Environment, Float, OrbitControls } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import { useAgentStore } from "@/stores/agentStore";

function CoreMesh({ color }: { color: string }) {
  const meshRef = useRef<any>(null);
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.2) * 0.3;
      meshRef.current.rotation.y += 0.005;
    }
  });
  return (
    <Float speed={1.5} rotationIntensity={0.5} floatIntensity={0.5}>
      <mesh ref={meshRef}>
        <Icosahedron args={[1.8, 2]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.5}
          roughness={0.1}
          metalness={0.8}
        />
      </mesh>
    </Float>
  );
}

export default function NeuralCore() {
  const activeColor = useAgentStore((state) => state.activeColor) || "#4DF0FF";
  return (
    <div className="w-full h-[450px] relative">
      <div className="absolute inset-0 bg-gradient-to-t from-[#0A0B0F] via-transparent to-transparent z-10 pointer-events-none" />
      <Canvas camera={{ position: [0, 0, 6] }} dpr={[1, 2]} gl={{ antialias: true }}>
        <color attach="background" args={["#0A0B0F"]} />
        <Environment preset="city" />
        <ambientLight intensity={0.5} />
        <pointLight position={[10, 10, 10]} intensity={1.5} />
        <CoreMesh color={activeColor} />
        <EffectComposer>
          <Bloom intensity={0.8} luminanceThreshold={0.2} luminanceSmoothing={0.9} />
        </EffectComposer>
        <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={1.2} />
      </Canvas>
    </div>
  );
}