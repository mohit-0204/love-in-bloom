import { useEffect, useMemo, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { buildAtlas, phrases } from './utils/textAtlas'
import { buildFlower } from './utils/petalCoordinates'
import Experience from './components/Experience'

// No titles, captions, counts or controls on screen: the sentences are the only text.
// (Press R to replay the growth.)
export default function App() {
  const [message, setMessage] = useState(null)
  const [playId, setPlayId] = useState(0)
  const data = useMemo(() => ({ atlas: buildAtlas(), flower: buildFlower() }), [])

  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(null), 3400)
    return () => clearTimeout(timer)
  }, [message])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key.toLowerCase() === 'r') {
        setMessage(null)
        setPlayId(n => n + 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <>
      <Canvas
        dpr={[1, 2]}
        gl={{ antialias: false, powerPreference: 'high-performance' }}
        camera={{ fov: 38, near: 0.05, far: 250, position: [3, 2, 4] }}
      >
        <Experience key={playId} {...data} playId={playId} onRead={setMessage} />
      </Canvas>
      {message && <div key={message.time} role="status" className="dedication">{phrases[message.id]}</div>}
    </>
  )
}
