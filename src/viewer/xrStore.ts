import { createXRStore } from '@react-three/xr'

export const xrStore = createXRStore({
  hitTest: true,
  anchors: true,
  domOverlay: true,
  emulate: false,
})
