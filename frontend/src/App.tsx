import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import Home from '@/pages/Home'
import Workflow from '@/pages/Workflow'
import Demo from '@/pages/Demo'
import Setup from '@/pages/Setup'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <div className="relative min-h-screen">
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0"
          style={{
            background:
              'radial-gradient(900px 500px at 85% -10%, rgba(238,107,47,0.07), transparent 65%), radial-gradient(700px 400px at 0% 100%, rgba(238,107,47,0.05), transparent 60%)',
          }}
        />
        <Navbar />
        <div className="relative">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/workflow" element={<Workflow />} />
            <Route path="/demo" element={<Demo />} />
            <Route path="/setup" element={<Setup />} />
          </Routes>
          <Footer />
        </div>
      </div>
    </BrowserRouter>
  )
}
