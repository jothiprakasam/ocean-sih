"use client"

import { Suspense, useState, useRef } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import { OrbitControls, Environment, Sky, Html } from "@react-three/drei"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Slider } from "@/components/ui/slider"
import { ArrowLeft, Layers, Thermometer, Ship, Waves } from "lucide-react"
import Link from "next/link"
import * as THREE from "three"

// Ocean surface component with wave animation
function OceanSurface({ showTemperature, showTraffic }: { showTemperature: boolean; showTraffic: boolean }) {
  const meshRef = useRef<THREE.Mesh>(null)
  const materialRef = useRef<THREE.ShaderMaterial>(null)

  useFrame((state) => {
    if (materialRef.current) {
      materialRef.current.uniforms.time.value = state.clock.elapsedTime
    }
  })

  const vertexShader = `
    uniform float time;
    varying vec2 vUv;
    varying vec3 vPosition;
    
    void main() {
      vUv = uv;
      vPosition = position;
      
      vec3 pos = position;
      pos.z += sin(pos.x * 0.1 + time) * 0.5;
      pos.z += sin(pos.y * 0.1 + time * 0.8) * 0.3;
      
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    }
  `

  const fragmentShader = `
    uniform float time;
    uniform bool showTemperature;
    uniform bool showTraffic;
    varying vec2 vUv;
    varying vec3 vPosition;
    
    void main() {
      vec3 baseColor = vec3(0.1, 0.3, 0.6);
      
      // Depth-based color variation
      float depth = -vPosition.z * 0.1;
      vec3 deepColor = vec3(0.05, 0.1, 0.3);
      vec3 shallowColor = vec3(0.2, 0.5, 0.8);
      vec3 depthColor = mix(deepColor, shallowColor, clamp(depth, 0.0, 1.0));
      
      // Temperature overlay
      if (showTemperature) {
        float temp = sin(vPosition.x * 0.05 + time * 0.5) * 0.5 + 0.5;
        vec3 tempColor = mix(vec3(0.0, 0.0, 1.0), vec3(1.0, 0.0, 0.0), temp);
        depthColor = mix(depthColor, tempColor, 0.3);
      }
      
      // Wave foam effect
      float foam = sin(vPosition.x * 0.2 + time) * sin(vPosition.y * 0.2 + time * 0.7);
      foam = smoothstep(0.7, 1.0, foam);
      depthColor = mix(depthColor, vec3(1.0), foam * 0.2);
      
      gl_FragColor = vec4(depthColor, 0.8);
    }
  `

  return (
    <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -2, 0]}>
      <planeGeometry args={[100, 100, 128, 128]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={{
          time: { value: 0 },
          showTemperature: { value: showTemperature },
          showTraffic: { value: showTraffic },
        }}
        transparent
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}

// Marine traffic markers
function MarineTraffic({ visible }: { visible: boolean }) {
  if (!visible) return null

  const ships = [
    { position: [10, 2, 5], name: "Research Vessel Alpha" },
    { position: [-15, 2, -8], name: "Cargo Ship Beta" },
    { position: [25, 2, 12], name: "Fishing Boat Gamma" },
    { position: [-8, 2, 20], name: "Naval Patrol Delta" },
  ]

  return (
    <>
      {ships.map((ship, index) => (
        <group key={index} position={ship.position}>
          <mesh>
            <boxGeometry args={[2, 0.5, 4]} />
            <meshStandardMaterial color="#ff6b35" />
          </mesh>
          <Html distanceFactor={10}>
            <div className="bg-black/80 text-white px-2 py-1 rounded text-xs whitespace-nowrap">{ship.name}</div>
          </Html>
        </group>
      ))}
    </>
  )
}

// Temperature data points
function TemperatureMarkers({ visible }: { visible: boolean }) {
  if (!visible) return null

  const sensors = [
    { position: [5, 0, 8], temp: 18.4 },
    { position: [-12, 0, -5], temp: 16.8 },
    { position: [18, 0, -10], temp: 19.2 },
    { position: [-20, 0, 15], temp: 17.6 },
    { position: [8, 0, -18], temp: 20.1 },
  ]

  return (
    <>
      {sensors.map((sensor, index) => (
        <group key={index} position={sensor.position}>
          <mesh>
            <sphereGeometry args={[0.5, 16, 16]} />
            <meshStandardMaterial
              color={sensor.temp > 19 ? "#ff4444" : sensor.temp > 17 ? "#ffaa44" : "#4444ff"}
              emissive={sensor.temp > 19 ? "#ff2222" : sensor.temp > 17 ? "#ff8822" : "#2222ff"}
              emissiveIntensity={0.2}
            />
          </mesh>
          <Html distanceFactor={8}>
            <div className="bg-black/80 text-white px-2 py-1 rounded text-xs">{sensor.temp}°C</div>
          </Html>
        </group>
      ))}
    </>
  )
}

// Loading component
function LoadingScreen() {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-background/80 backdrop-blur-sm z-50">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
        <p className="text-muted-foreground">Loading 3D Ocean Map...</p>
      </div>
    </div>
  )
}

export default function OceanMapPage() {
  const [showBathymetry, setShowBathymetry] = useState(true)
  const [showTemperature, setShowTemperature] = useState(false)
  const [showTraffic, setShowTraffic] = useState(false)
  const [cameraDistance, setCameraDistance] = useState([15])

  return (
    <div className="min-h-screen bg-background relative">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link href="/">
                <Button variant="outline" size="sm" className="gap-2 bg-transparent">
                  <ArrowLeft className="h-4 w-4" />
                  Dashboard
                </Button>
              </Link>
              <div className="p-2 bg-primary/10 rounded-lg">
                <Waves className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-balance">3D Ocean Map</h1>
                <p className="text-sm text-muted-foreground">Interactive marine environment visualization</p>
              </div>
            </div>
            <Badge variant="default" className="gap-1">
              <Layers className="h-3 w-3" />
              Real-time
            </Badge>
          </div>
        </div>
      </header>

      {/* 3D Scene */}
      <div className="relative h-[calc(100vh-80px)]">
        <Suspense fallback={<LoadingScreen />}>
          <Canvas camera={{ position: [20, 15, 20], fov: 60 }} gl={{ antialias: true, alpha: true }} shadows>
            <ambientLight intensity={0.4} />
            <directionalLight
              position={[10, 10, 5]}
              intensity={1}
              castShadow
              shadow-mapSize-width={2048}
              shadow-mapSize-height={2048}
            />

            <Sky sunPosition={[100, 20, 100]} />
            <Environment preset="dawn" />

            <OceanSurface showTemperature={showTemperature} showTraffic={showTraffic} />
            <TemperatureMarkers visible={showTemperature} />
            <MarineTraffic visible={showTraffic} />

            <OrbitControls
              enablePan={true}
              enableZoom={true}
              enableRotate={true}
              minDistance={5}
              maxDistance={50}
              maxPolarAngle={Math.PI / 2.2}
            />
          </Canvas>
        </Suspense>

        {/* Floating Control Panel */}
        <div className="absolute top-4 right-4 z-30">
          <Card className="w-80 bg-card/95 backdrop-blur-sm border-border/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Layers className="h-5 w-5" />
                Map Controls
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Layer Toggles */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Waves className="h-4 w-4 text-primary" />
                    <span className="text-sm font-medium">Bathymetry</span>
                  </div>
                  <Switch checked={showBathymetry} onCheckedChange={setShowBathymetry} />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Thermometer className="h-4 w-4 text-orange-500" />
                    <span className="text-sm font-medium">Temperature</span>
                  </div>
                  <Switch checked={showTemperature} onCheckedChange={setShowTemperature} />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Ship className="h-4 w-4 text-blue-500" />
                    <span className="text-sm font-medium">Marine Traffic</span>
                  </div>
                  <Switch checked={showTraffic} onCheckedChange={setShowTraffic} />
                </div>
              </div>

              {/* Camera Distance */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Camera Distance</label>
                <Slider
                  value={cameraDistance}
                  onValueChange={setCameraDistance}
                  max={50}
                  min={5}
                  step={1}
                  className="w-full"
                />
                <div className="text-xs text-muted-foreground">Distance: {cameraDistance[0]}m</div>
              </div>

              {/* Legend */}
              <div className="pt-2 border-t">
                <h4 className="text-sm font-medium mb-2">Legend</h4>
                <div className="space-y-1 text-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-blue-600 rounded"></div>
                    <span>Deep Water (&gt;1000m)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-blue-400 rounded"></div>
                    <span>Shallow Water (&lt;200m)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-red-500 rounded"></div>
                    <span>Warm Current (&gt;19°C)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-orange-500 rounded"></div>
                    <span>Marine Vessels</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Status Panel */}
        <div className="absolute bottom-4 left-4 z-30">
          <Card className="bg-card/95 backdrop-blur-sm border-border/50">
            <CardContent className="p-4">
              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span>Live Data</span>
                </div>
                <div className="text-muted-foreground">Last Update: {new Date().toLocaleTimeString()}</div>
                <div className="text-muted-foreground">Active Sensors: 12</div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
