
import { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'

function Globe() {
  const globeRef = useRef()

  // Original globe point generation - unchanged.
  const positions = useMemo(() => {
    const points = []
    const count = 500
    const radius = 1.45
    const goldenAngle = Math.PI * (3 - Math.sqrt(5))

    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2
      const ringRadius = Math.sqrt(1 - y * y)
      const angle = goldenAngle * i

      points.push(
        Math.cos(angle) * ringRadius * radius,
        y * radius,
        Math.sin(angle) * ringRadius * radius
      )
    }

    return new Float32Array(points)
  }, [])

  // Original globe animation - unchanged.
  useFrame((_, delta) => {
    if (globeRef.current) {
      globeRef.current.rotation.y += delta * 0.12
      globeRef.current.rotation.x = 0.12
    }
  })

  return (
    <group ref={globeRef}>
      <mesh>
        <sphereGeometry args={[1.45, 32, 32]} />
        <meshBasicMaterial
          color="#ffffff"
          wireframe
          transparent
          opacity={0.12}
        />
      </mesh>

      <points>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[positions, 3]}
          />
        </bufferGeometry>

        <pointsMaterial
          color="#ffffff"
          size={0.018}
          transparent
          opacity={0.9}
          sizeAttenuation
        />
      </points>

      <mesh>
        <sphereGeometry args={[1.48, 32, 32]} />
        <meshBasicMaterial
          color="#ffffff"
          wireframe
          transparent
          opacity={0.035}
        />
      </mesh>
    </group>
  )
}

export default function GlobeCanvas() {
  return (
    <Canvas camera={{ position: [0, 0, 4.5], fov: 45 }}>
      <ambientLight intensity={1} />
      <Globe />
    </Canvas>
  )
}
