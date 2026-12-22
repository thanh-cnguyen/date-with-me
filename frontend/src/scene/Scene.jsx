import { useEffect, useRef } from 'react'
import { createScene } from './createScene'

// `celebrate` is a counter: every increase sets off a round of fireworks.
function Scene({ season, minutes, together, celebrate, headerRef, panelRef }) {
  const canvasRef = useRef(null)
  const sceneRef = useRef(null)

  useEffect(() => {
    const scene = createScene(canvasRef.current)
    sceneRef.current = scene

    const measure = () =>
      scene.layout({
        skyTop: headerRef.current.getBoundingClientRect().bottom,
        ground: panelRef.current.getBoundingClientRect().top
      })
    const observer = new ResizeObserver(measure)
    for (const node of [canvasRef.current, headerRef.current, panelRef.current])
      observer.observe(node)
    measure()

    return () => {
      observer.disconnect()
      scene.destroy()
    }
  }, [headerRef, panelRef])

  useEffect(() => {
    sceneRef.current.update({ season, minutes, together })
  }, [season, minutes, together])

  useEffect(() => {
    if (celebrate) sceneRef.current.celebrate()
  }, [celebrate])

  return (
    <canvas
      ref={canvasRef}
      className='scene'
      aria-hidden='true'
      onPointerDown={(event) =>
        sceneRef.current.launch(event.clientX, event.clientY)
      }
    />
  )
}

export default Scene
