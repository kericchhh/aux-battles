const SOFTWARE_RENDERER = /swiftshader|llvmpipe|softpipe|software|basic render/i

let supported: boolean | undefined

function probe() {
  if (typeof WebGL2RenderingContext === 'undefined') return false
  const gl = document
    .createElement('canvas')
    .getContext('webgl2', { failIfMajorPerformanceCaveat: true })
  if (!gl) return false
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  const renderer = String(gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER))
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return !SOFTWARE_RENDERER.test(renderer)
}

export function hasHardwareWebGL2() {
  supported ??= probe()
  return supported
}
