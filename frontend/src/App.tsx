import { AnimatePresence, motion } from 'framer-motion'
import { Route, Routes, useLocation } from 'react-router-dom'
import { Layout } from './app/Layout'
import { Landing } from './pages/Landing'
import { Onboarding } from './pages/Onboarding'
import { Upload } from './pages/Upload'
import { Reconcile } from './pages/Reconcile'
import { SupplierScore } from './pages/SupplierScore'
import { QuoteBuilder } from './pages/QuoteBuilder'
import { PrePoCheck } from './pages/PrePoCheck'
import { CfoShield } from './pages/CfoShield'
import { EarlyPay } from './pages/EarlyPay'
import { Payout } from './pages/Payout'
import { Badge } from './pages/Badge'
import { Method } from './pages/Method'
import { usePrefersReducedMotion } from './lib/useReducedMotion'

function PageFade({ children }: { children: React.ReactNode }) {
  const reducedMotion = usePrefersReducedMotion()
  const location = useLocation()
  if (reducedMotion) return <>{children}</>
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  )
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route
          path="/"
          element={
            <PageFade>
              <Landing />
            </PageFade>
          }
        />
        <Route
          path="/onboard"
          element={
            <PageFade>
              <Onboarding />
            </PageFade>
          }
        />
        <Route
          path="/upload"
          element={
            <PageFade>
              <Upload />
            </PageFade>
          }
        />
        <Route
          path="/reconcile"
          element={
            <PageFade>
              <Reconcile />
            </PageFade>
          }
        />
        <Route
          path="/supplier"
          element={
            <PageFade>
              <SupplierScore />
            </PageFade>
          }
        />
        <Route
          path="/quote"
          element={
            <PageFade>
              <QuoteBuilder />
            </PageFade>
          }
        />
        <Route
          path="/pre-po"
          element={
            <PageFade>
              <PrePoCheck />
            </PageFade>
          }
        />
        <Route
          path="/cfo"
          element={
            <PageFade>
              <CfoShield />
            </PageFade>
          }
        />
        <Route
          path="/early-pay"
          element={
            <PageFade>
              <EarlyPay />
            </PageFade>
          }
        />
        <Route
          path="/payout"
          element={
            <PageFade>
              <Payout />
            </PageFade>
          }
        />
        <Route
          path="/badge"
          element={
            <PageFade>
              <Badge />
            </PageFade>
          }
        />
        <Route
          path="/method"
          element={
            <PageFade>
              <Method />
            </PageFade>
          }
        />
      </Route>
    </Routes>
  )
}
