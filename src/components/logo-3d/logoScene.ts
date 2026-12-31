import gsap from 'gsap'
import * as THREE from 'three'
import { getDeviceTier, demoteToLowPerformance, createPerformanceMonitor } from './deviceTier'
import { loadGLTFModel } from './logoModel'

export function mountLogo(container: HTMLDivElement, onReady: () => void, onFallback: () => void) {
  let isDisposed = false
  let animationFrameId = 0
  let renderer: THREE.WebGLRenderer | null = null
  let visibility: IntersectionObserver | undefined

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
    return
  }

  // Shield against WebGL context loss (e.g. browser context limits or GPU reset)
  const handleContextLost = (e: Event) => {
    e.preventDefault()
    demoteToLowPerformance()
    onFallback()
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
      onFallback()
    }
  })

  // Timeout: if GLTF takes longer than 2.5s, fall back to vector immediately
  const timeoutId = setTimeout(() => {
    if (!isDisposed && !idleGroup) {
      onFallback()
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
      clonedScene.traverse(child => {
        if (child instanceof THREE.Mesh) {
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

      onReady()

      const start = performance.now()
      const animate = () => {
        if (isDisposed) return
        animationFrameId = requestAnimationFrame(animate)

        perfMonitor.tick()

        if (idleGroup) {
          const time = (performance.now() - start) / 1000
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

      // Stop the GPU render loop while the footer is outside the viewport.
      visibility = new IntersectionObserver(entries => {
        cancelAnimationFrame(animationFrameId)
        if (entries[entries.length - 1].isIntersecting) animate()
      })
      visibility.observe(container)
    })
    .catch((err) => {
      if (isDisposed) return
      console.error('Error instantiating 3D logo:', err)
      clearTimeout(timeoutId)
      if (renderer && renderer.domElement && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
      demoteToLowPerformance()
      onFallback()
    })

  return () => {
    isDisposed = true
    clearTimeout(timeoutId)
    perfMonitor.destroy()
    cancelAnimationFrame(animationFrameId)
    resizeObserver.disconnect()
    visibility?.disconnect()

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
}
