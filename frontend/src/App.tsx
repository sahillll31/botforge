import { Component, useEffect, type ReactNode } from 'react'
import { BrowserRouter, Routes, Route, useLocation, Link } from 'react-router-dom'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import { ToastProvider } from '@/components/ui/Toast'
import Home from '@/pages/Home'
import Pricing from '@/pages/Pricing'
import Blog from '@/pages/Blog'
import BlogPost from '@/pages/BlogPost'
import Styleguide from '@/pages/Styleguide'
import NotFound from '@/pages/NotFound'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  render() {
    if (this.state.error) {
      return (
        <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
          <h1 className="font-display text-3xl font-bold">Something broke on our side</h1>
          <p className="mt-3 max-w-md text-ink-2">
            The page hit an unexpected error. It has been noted; try again or head back home.
          </p>
          <div className="mt-6 flex gap-3">
            <button
              type="button"
              onClick={() => this.setState({ error: null })}
              className="rounded-pill bg-ember px-5 py-2.5 text-sm font-semibold text-ember-ink"
            >
              Try again
            </button>
            <Link to="/" className="rounded-pill border border-line-strong px-5 py-2.5 text-sm font-semibold">
              Go home
            </Link>
          </div>
        </main>
      )
    }
    return this.props.children
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <BrowserRouter>
          <ScrollToTop />
          <div className="relative min-h-screen overflow-x-clip">
            <div
              aria-hidden
              className="pointer-events-none fixed inset-0"
              style={{
                background:
                  'radial-gradient(800px 420px at 88% -8%, rgba(238,107,47,0.13), transparent 62%), radial-gradient(640px 380px at -5% 100%, rgba(238,107,47,0.07), transparent 60%)',
              }}
            />
            <Navbar />
            <main id="main">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/pricing" element={<Pricing />} />
                <Route path="/blog" element={<Blog />} />
                <Route path="/blog/:slug" element={<BlogPost />} />
                <Route path="/styleguide" element={<Styleguide />} />
                <Route path="/404" element={<NotFound />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </main>
            <Footer />
          </div>
        </BrowserRouter>
      </ToastProvider>
    </ErrorBoundary>
  )
}
