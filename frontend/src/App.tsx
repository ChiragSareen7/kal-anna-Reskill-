import { AnimatePresence, motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { Layout } from './app/Layout'
import { Landing } from './pages/Landing'
import { SupplierLanding } from './pages/SupplierLanding'
import { CfoLanding } from './pages/CfoLanding'
import { Onboarding } from './pages/Onboarding'
import { Upload } from './pages/Upload'
import { Reconcile } from './pages/Reconcile'
import { SupplierScore } from './pages/SupplierScore'
import { ControlCenter } from './pages/ControlCenter'
import { BuyerCenter } from './pages/BuyerCenter'
import { Leaderboard } from './pages/Leaderboard'
import { QuoteBuilder } from './pages/QuoteBuilder'
import { PrePoCheck } from './pages/PrePoCheck'
import { CfoShield } from './pages/CfoShield'
import { EarlyPay } from './pages/EarlyPay'
import { Payout } from './pages/Payout'
import { Badge } from './pages/Badge'
import { Method } from './pages/Method'
import { Deductions } from './pages/Deductions'
import { Compliance } from './pages/Compliance'
import { Disputes } from './pages/Disputes'
import { Contracts } from './pages/Contracts'
import { ContractCard } from './pages/ContractCard'
import { usePrefersReducedMotion } from './lib/useReducedMotion'

function PageFade({ children }: { children: ReactNode }) {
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

function page(node: ReactNode) {
  return <PageFade>{node}</PageFade>
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={page(<Landing />)} />
        <Route path="/suppliers" element={page(<SupplierLanding />)} />
        <Route path="/for-cfos" element={page(<CfoLanding />)} />
        <Route path="/onboard" element={page(<Onboarding />)} />
        <Route path="/upload" element={page(<Upload />)} />
        <Route path="/reconcile" element={page(<Reconcile />)} />
        <Route path="/control-center" element={page(<ControlCenter />)} />
        <Route path="/buyer-center" element={page(<BuyerCenter />)} />
        <Route path="/leaderboard" element={page(<Leaderboard />)} />
        <Route path="/supplier" element={page(<SupplierScore />)} />
        <Route path="/quote" element={page(<QuoteBuilder />)} />
        <Route path="/pre-po" element={page(<PrePoCheck />)} />
        <Route path="/cfo" element={page(<CfoShield />)} />
        <Route path="/early-pay" element={page(<EarlyPay />)} />
        <Route path="/payout" element={page(<Payout />)} />
        <Route path="/badge" element={page(<Badge />)} />
        <Route path="/method" element={page(<Method />)} />
        <Route path="/deductions" element={page(<Deductions />)} />
        <Route path="/compliance" element={page(<Compliance />)} />
        <Route path="/disputes" element={page(<Disputes />)} />
        <Route path="/contracts" element={page(<Contracts />)} />
        <Route path="/contracts/:id" element={page(<ContractCard />)} />
      </Route>
    </Routes>
  )
}
