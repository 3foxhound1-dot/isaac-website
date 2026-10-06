import { useEffect, useRef, useState, useCallback } from 'react'
import gsap from 'gsap'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { getDeviceTier } from '../logo-3d/deviceTier'
import { useMediaViewer } from './MediaViewerContext'
import MorphSlider from '../morph-slider/MorphSlider'
import './MediaViewerModal.css'

let cachedGLTF: GLTF | null = null
let loadPromise: Promise<GLTF> | null = null

function loadGLTFModel(): Promise<GLTF> {
  if (cachedGLTF) return Promise.resolve(cachedGLTF)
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
          console.error('Failed to load ISAAC 3D model in viewer:', error)
          loadPromise = null
          reject(error)
        }
      )
    })
  }
  return loadPromise
}

export default function MediaViewerModal() {
  const { isOpen, currentMedia, closeMedia } = useMediaViewer()
  const overlayRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const canvasContainerRef = useRef<HTMLDivElement>(null)
  const [isClosing, setIsClosing] = useState(false)

  // Smooth exit animation before unmounting
  const handleClose = useCallback(() => {
    if (isClosing || !isOpen) return
    setIsClosing(true)

    const overlay = overlayRef.current
    const content = contentRef.current
    const originRect = currentMedia?.originRect

    const tl = gsap.timeline({
      onComplete: () => {
        setIsClosing(false)
        closeMedia()
      },
    })

    tl.to(overlay, {
      opacity: 0,
      duration: 0.25,
      ease: 'power2.inOut',
    }, 0)

    if (content && originRect) {
      const targetRect = content.getBoundingClientRect()
      const deltaX = originRect.left + originRect.width / 2 - (targetRect.left + targetRect.width / 2)
      const deltaY = originRect.top + originRect.height / 2 - (targetRect.top + targetRect.height / 2)
      const scaleX = originRect.width / Math.max(targetRect.width, 1)
      const scaleY = originRect.height / Math.max(targetRect.height, 1)

      tl.to(content, {
        x: deltaX,
        y: deltaY,
        scaleX,
        scaleY,
        opacity: 0,
        duration: 0.28,
        ease: 'power2.in',
      }, 0)
    } else if (content) {
      tl.to(content, {
        opacity: 0,
        duration: 0.2,
        ease: 'power2.in',
      }, 0)
    }
  }, [isClosing, isOpen, currentMedia, closeMedia])

  // ESC key listener & body scroll lock
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose()
      }
    }

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = prevOverflow
    }
  }, [isOpen, handleClose])

  // Entry animation: smooth expand from clicked location
  useEffect(() => {
    if (!isOpen || isClosing) return

    const overlay = overlayRef.current
    const content = contentRef.current
    const originRect = currentMedia?.originRect

    // Fade in glass displacement overlay
    gsap.fromTo(
      overlay,
      { opacity: 0 },
      { opacity: 1, duration: 0.3, ease: 'power2.out' }
    )

    if (content && originRect) {
      // Measure target size
      const targetRect = content.getBoundingClientRect()
      const deltaX = originRect.left + originRect.width / 2 - (targetRect.left + targetRect.width / 2)
      const deltaY = originRect.top + originRect.height / 2 - (targetRect.top + targetRect.height / 2)
      const scaleX = originRect.width / Math.max(targetRect.width, 1)
      const scaleY = originRect.height / Math.max(targetRect.height, 1)

      gsap.fromTo(
        content,
        {
          x: deltaX,
          y: deltaY,
          scaleX,
          scaleY,
          opacity: 0.5,
        },
        {
          x: 0,
          y: 0,
          scaleX: 1,
          scaleY: 1,
          opacity: 1,
          duration: 0.38,
          ease: 'power3.out',
          onComplete: () => {
            window.dispatchEvent(new Event('resize'))
          },
        }
      )
    } else if (content) {
      gsap.fromTo(
        content,
        { opacity: 0 },
        { opacity: 1, duration: 0.25, ease: 'power2.out' }
      )
    }
  }, [isOpen, currentMedia])

  // 3D Scene setup when viewing Logo3D
  useEffect(() => {
    if (!isOpen || currentMedia?.type !== 'logo3d') return
    const container = canvasContainerRef.current
    if (!container) return

    let isDisposed = false
    let animationFrameId = 0
    let renderer: THREE.WebGLRenderer | null = null
    let pmremGenerator: THREE.PMREMGenerator | null = null
    let envTexture: THREE.Texture | null = null

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100)
    camera.position.set(0, 0, 3.8)

    const ambientLight = new THREE.AmbientLight(0xffffff, 1.8)
    scene.add(ambientLight)

    const keyLight = new THREE.DirectionalLight(0xffffff, 3.2)
    keyLight.position.set(4, 5, 5)
    scene.add(keyLight)

    const rimLight = new THREE.DirectionalLight(0xa855f7, 2.2)
    rimLight.position.set(-4, -3, -4)
    scene.add(rimLight)

    const fillLight = new THREE.PointLight(0xffffff, 1.5, 12)
    fillLight.position.set(0, 2, 4)
    scene.add(fillLight)

    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      })

      // Supersampling on capable devices (PC / High Tier) to eliminate pixelation and jagged edges
      const isHighTier = getDeviceTier() === 'high'
      const pixelRatio = isHighTier
        ? Math.min(Math.max(window.devicePixelRatio, 2), 3)
        : Math.min(window.devicePixelRatio, 1.5)

      renderer.setPixelRatio(pixelRatio)
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.3
      renderer.outputColorSpace = THREE.SRGBColorSpace
      renderer.domElement.className = 'minimal-viewer-3d-canvas'
      container.appendChild(renderer.domElement)

      // Studio Environment map provides realistic 360 reflections for metallic PBR shaders
      pmremGenerator = new THREE.PMREMGenerator(renderer)
      const roomEnv = new RoomEnvironment()
      envTexture = pmremGenerator.fromScene(roomEnv, 0.04).texture
      scene.environment = envTexture
    } catch (e) {
      console.warn('WebGL initialization failed:', e)
      return
    }

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.05
    controls.rotateSpeed = 0.8
    controls.enableZoom = true
    controls.minDistance = 1.8
    controls.maxDistance = 7.0
    controls.autoRotate = true
    controls.autoRotateSpeed = 1.2

    const updateSize = () => {
      if (!container || !renderer) return
      const rect = container.getBoundingClientRect()
      const width = Math.max(rect.width, 100)
      const height = Math.max(rect.height, 100)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height, false)
    }

    updateSize()
    const resizeObserver = new ResizeObserver(() => updateSize())
    resizeObserver.observe(container)

    let modelGroup: THREE.Group | null = null

    loadGLTFModel().then((gltf) => {
      if (isDisposed) return
      const cloned = gltf.scene.clone(true)
      modelGroup = new THREE.Group()
      modelGroup.add(cloned)

      const box = new THREE.Box3().setFromObject(cloned)
      const center = box.getCenter(new THREE.Vector3())
      cloned.position.sub(center)

      cloned.traverse((child: any) => {
        if (child.isMesh) {
          // Recompute high-precision 32-bit float vertex normals to remove 8-bit quantization banding
          if (child.geometry) {
            child.geometry.computeVertexNormals()
          }

          // State-of-the-art physical metallic material with clearcoat sheen
          child.material = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color('#fcfeed'),
            metalness: 0.82,
            roughness: 0.16,
            clearcoat: 0.45,
            clearcoatRoughness: 0.12,
            reflectivity: 0.95,
            envMapIntensity: 1.6,
          })
        }
      })

      scene.add(modelGroup)

      // Smooth entry spin from point
      modelGroup.scale.set(0.001, 0.001, 0.001)
      modelGroup.rotation.y = -Math.PI * 2
      gsap.to(modelGroup.scale, { x: 1, y: 1, z: 1, duration: 0.75, ease: 'back.out(1.2)' })
      gsap.to(modelGroup.rotation, { y: 0, duration: 0.75, ease: 'power3.out' })

      const animate = () => {
        if (isDisposed) return
        animationFrameId = requestAnimationFrame(animate)
        controls.update()
        if (renderer) {
          renderer.render(scene, camera)
        }
      }
      animate()
    })

    return () => {
      isDisposed = true
      cancelAnimationFrame(animationFrameId)
      resizeObserver.disconnect()
      controls.dispose()
      if (pmremGenerator) {
        pmremGenerator.dispose()
      }
      if (envTexture) {
        envTexture.dispose()
      }
      if (renderer) {
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement)
        }
        renderer.dispose()
      }
      scene.clear()
    }
  }, [isOpen, currentMedia])

  if (!isOpen || !currentMedia) return null

  return (
    <div
      ref={overlayRef}
      className="minimal-viewer-overlay"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
    >
      {/* Minimal "X" Close Button */}
      <button
        type="button"
        className="minimal-viewer-close-btn"
        onClick={(e) => {
          e.stopPropagation()
          handleClose()
        }}
        aria-label="Close"
        title="Close (Esc)"
      >
        ✕
      </button>

      {/* Pure Media Presentation */}
      <div
        ref={contentRef}
        className="minimal-viewer-content"
        onClick={(e) => e.stopPropagation()}
      >
        {currentMedia.type === 'image' ? (
          <img
            src={currentMedia.src}
            alt={currentMedia.alt || 'Full screen preview'}
            className="minimal-viewer-img"
          />
        ) : currentMedia.type === 'logo3d' ? (
          <div className="minimal-viewer-3d-stage">
            <div ref={canvasContainerRef} className="minimal-viewer-3d-canvas-wrap" />
          </div>
        ) : (
          <div className="minimal-viewer-gallery-stage">
            <MorphSlider
              key={`morph-${currentMedia.startIndex}`}
              items={currentMedia.items}
              startIndex={currentMedia.startIndex}
              showControls={true}
              showIndicators={true}
              showCaptions={true}
              transition="melt"
              loop={true}
            />
          </div>
        )}
      </div>
    </div>
  )
}
