import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'

// Both views clone the same parsed model. Allow a retry after a failed fetch.
let model: Promise<GLTF> | undefined

export function loadGLTFModel() {
  model ??= new GLTFLoader().loadAsync('/logo/isaac-logo.glb').catch(error => {
    model = undefined
    throw error
  })
  return model
}
