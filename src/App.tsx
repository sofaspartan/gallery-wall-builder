import { Scene } from './components/Scene'
import { Controls } from './components/Controls'
import './App.css'

export default function App() {
  return (
    <div className="app">
      <div className="atmosphere" aria-hidden />
      <main className="stage">
        <h1 className="sr-only">Atelier Wall — 3D gallery wall visualizer</h1>
        <Scene />
        <Controls />
      </main>
    </div>
  )
}
