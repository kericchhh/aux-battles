afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.resetModules()
})

describe('hasHardwareWebGL2', () => {
  it.each([
    ['ANGLE (NVIDIA, GeForce RTX 4070)', true],
    ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)', false],
    ['llvmpipe (LLVM 17.0.6, 256 bits)', false],
  ])('reports %s as %s', async (renderer, expected) => {
    vi.stubGlobal('WebGL2RenderingContext', vi.fn())
    const gl = { RENDERER: 1, getParameter: () => renderer, getExtension: () => null }
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      gl as unknown as WebGL2RenderingContext,
    )
    const { hasHardwareWebGL2 } = await import('./webgl-support')

    expect(hasHardwareWebGL2()).toBe(expected)
  })
})
