import React, { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import * as THREE from 'three'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { useMediaViewer } from '../media-viewer'
import IsaacLogoVector from './IsaacLogoVector'
import {
  getDeviceTier,
  demoteToLowPerformance,
  subscribeDeviceTier,
  createPerformanceMonitor,
} from './deviceTier'
import './Logo3D.css'

interface Logo3DProps {
  className?: string
  alt?: string
  style?: React.CSSProperties
  disableModalView?: boolean
}

// Module-level cache so the 40MB GLB is fetched and parsed only once
let cachedGLTF: GLTF | null = null
let loadPromise: Promise<GLTF> | null = null

function loadGLTFModel(): Promise<GLTF> {
  if (cachedGLTF) {
    return Promise.resolve(cachedGLTF)
  }
  if (!loadPromise) {
    const loader = new GLTFLoader()
    loadPromise = new Promise((resolve, reject) => {
      loader.load(
        '/logo/isaac-logo.glb',
        (gltf) => {
          cachedGLTF = gltf
          resolve(gltf)
        },
        undefined,
        (error) => {
          console.error('Failed to load ISAAC 3D logo:', error)
          loadPromise = null
          reject(error)
        }
      )
    })
  }
  return loadPromise
}

export default function Logo3D({ className = '', alt = 'ISAAC 3D Logo', style, disableModalView = false }: Logo3DProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [isLowPerformance, setIsLowPerformance] = useState(() => getDeviceTier() === 'low')
  const [is3DReady, setIs3DReady] = useState(false)
  const { openLogo3D } = useMediaViewer()

  const isNavbar = disableModalView || className.includes('navbar')

  // Automatically sync with device tier demotions (if another component detected lag)
  useEffect(() => {
    return subscribeDeviceTier((tier) => {
      if (tier === 'low') {
        setIsLowPerformance(true)
      }
    })
  }, [])

  const handleClick = (e: React.MouseEvent) => {
    if (isNavbar) return
    e.stopPropagation()
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    openLogo3D({
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
    })
  }

  useEffect(() => {
    if (isLowPerformance) return

    const container = containerRef.current
    if (!container) return

    let isDisposed = false
    let animationFrameId = 0
    let renderer: THREE.WebGLRenderer | null = null
    const clock = new THREE.Clock()

    let scaleTween: gsap.core.Tween | null = null
    let rotTween: gsap.core.Tween | null = null
    const opacityTweens: gsap.core.Tween[] = []

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(35, 1.45, 0.1, 50)
    camera.position.set(0, 0, 3.8)

    // Lighting setup tailored for metallic space logo
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.4)
    scene.add(ambientLight)

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.6)
    keyLight.position.set(3, 4, 5)
    scene.add(keyLight)

    const rimLight = new THREE.DirectionalLight(0x818cf8, 1.8)
    rimLight.position.set(-3, -2, -3)
    scene.add(rimLight)

    const frontGlint = new THREE.PointLight(0xffffff, 1.2, 8)
    frontGlint.position.set(0, 1, 3.5)
    scene.add(frontGlint)

    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      })
      const isHighTier = getDeviceTier() === 'high'
      const pixelRatio = isHighTier
        ? Math.min(Math.max(window.devicePixelRatio, 2), 2.5)
        : Math.min(window.devicePixelRatio, 1.5)
      renderer.setPixelRatio(pixelRatio)
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.2
      renderer.outputColorSpace = THREE.SRGBColorSpace
      renderer.domElement.className = 'logo-3d-canvas'
      container.appendChild(renderer.domElement)
    } catch (e) {
      console.warn('WebGL not supported for 3D logo:', e)
      demoteToLowPerformance()
      setIsLowPerformance(true)
      return
    }

    // Shield against WebGL context loss (e.g. browser context limits or GPU reset)
    const handleContextLost = (e: Event) => {
      e.preventDefault()
      demoteToLowPerformance()
      setIsLowPerformance(true)
    }
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost)

    const updateSize = () => {
      if (!container || !renderer) return
      const rect = container.getBoundingClientRect()
      const width = Math.max(rect.width, 32)
      const height = Math.max(rect.height, 22)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height, false)
    }

    updateSize()

    const resizeObserver = new ResizeObserver(() => {
      updateSize()
    })
    resizeObserver.observe(container)

    let idleGroup: THREE.Group | null = null
    let entryGroup: THREE.Group | null = null

    // Real-time runtime frame drop monitor (catches weak devices even if specs are hidden)
    const perfMonitor = createPerformanceMonitor(() => {
      if (!isDisposed) {
        setIsLowPerformance(true)
      }
    })

    // Timeout: if GLTF takes longer than 2.5s, fall back to vector immediately
    const timeoutId = setTimeout(() => {
      if (!isDisposed && !idleGroup) {
        setIsLowPerformance(true)
      }
    }, 2500)

    loadGLTFModel()
      .then((gltf) => {
        if (isDisposed) return
        clearTimeout(timeoutId)

        // Clone the model so each instance operates independently
        const clonedScene = gltf.scene.clone(true)

        // Ensure center is aligned
        const box = new THREE.Box3().setFromObject(clonedScene)
        const center = box.getCenter(new THREE.Vector3())
        clonedScene.position.sub(center)

        const materials: THREE.MeshStandardMaterial[] = []

        // Apply sleek standard metallic material with initial opacity 0
        clonedScene.traverse((child: any) => {
          if (child.isMesh) {
            if (child.geometry) {
              child.geometry.computeVertexNormals()
            }
            const mat = new THREE.MeshStandardMaterial({
              color: new THREE.Color('#fcfeed'),
              metalness: 0.72,
              roughness: 0.2,
              transparent: true,
              opacity: 0,
            })
            child.material = mat
            materials.push(mat)
          }
        })

        // Group architecture:
        // idleGroup: handles gentle floating yaw, pitch, and hovering bob
        // entryGroup: handles the explosive entry from a point, spinning outward to settle
        idleGroup = new THREE.Group()
        entryGroup = new THREE.Group()

        entryGroup.add(clonedScene)
        idleGroup.add(entryGroup)
        scene.add(idleGroup)

        // Initially originate from a single point, spinning towards the outside
        entryGroup.scale.set(0.0001, 0.0001, 0.0001)
        entryGroup.rotation.set(0.15, -Math.PI * 2.8, -0.1)

        // Entry animation: expand outwards from point, spin, and settle into place
        scaleTween = gsap.to(entryGroup.scale, {
          x: 1,
          y: 1,
          z: 1,
          duration: 1.15,
          ease: 'back.out(1.2)',
        })

        rotTween = gsap.to(entryGroup.rotation, {
          x: 0,
          y: 0,
          z: 0,
          duration: 1.15,
          ease: 'power3.out',
        })

        materials.forEach((mat) => {
          const t = gsap.to(mat, {
            opacity: 1,
            duration: 0.35,
            ease: 'power2.out',
          })
          opacityTweens.push(t)
        })

        setIs3DReady(true)

        // Subtle teaser animation loop
        const animate = () => {
          if (isDisposed) return
          animationFrameId = requestAnimationFrame(animate)

          perfMonitor.tick()

          if (idleGroup) {
            const time = clock.getElapsedTime()
            // Gentle floating yaw rotation (tease 3D volume)
            idleGroup.rotation.y = Math.sin(time * 0.95) * 0.22
            // Subtle pitch tilt
            idleGroup.rotation.x = Math.cos(time * 0.7) * 0.08
            // Gentle hovering vertical bob
            idleGroup.position.y = Math.sin(time * 1.3) * 0.04
          }

          if (renderer) {
            renderer.render(scene, camera)
          }
        }

        animate()
      })
      .catch((err) => {
        console.error('Error instantiating 3D logo:', err)
        clearTimeout(timeoutId)
        if (renderer && renderer.domElement && renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement)
        }
        demoteToLowPerformance()
        setIsLowPerformance(true)
      })

    return () => {
      isDisposed = true
      clearTimeout(timeoutId)
      perfMonitor.destroy()
      cancelAnimationFrame(animationFrameId)
      resizeObserver.disconnect()

      if (renderer) {
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost)
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement)
        }
        renderer.dispose()
      }

      if (scaleTween) scaleTween.kill()
      if (rotTween) rotTween.kill()
      opacityTweens.forEach((t) => t.kill())

      scene.clear()
    }
  }, [isLowPerformance])

  return (
    <div
      ref={containerRef}
      className={`logo-3d-container ${className} ${!isNavbar ? 'is-clickable' : ''}`}
      style={style}
      role={!isNavbar ? 'button' : 'img'}
      aria-label={alt}
      onClick={!isNavbar ? handleClick : undefined}
      title={!isNavbar ? 'Click to inspect 3D model' : undefined}
    >
      {/* 
        Zero-network vector fallback:
        - Rendered immediately so user never sees a blank gap while 3D initializes.
        - Permanently active on low-end devices, when lag occurs, or if WebGL crashes.
        - Impossible to render browser broken-image placeholder boxes.
      */}
      {(isLowPerformance || !is3DReady) && (
        <IsaacLogoVector className="logo-3d-fallback" alt={alt} />
      )}
    </div>
  )
}

