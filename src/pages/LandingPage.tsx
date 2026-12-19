import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Users,
  Calendar,
  ArrowRight,
  Shield,
  BarChart3,
  Package,
  Building2,
  UserCog,
  Heart,
  TrendingUp,
  Menu,
  X
} from 'lucide-react'
import { useForceLightMode } from '@/hooks/useForceLightMode'

const features = [
  {
    icon: Users,
    title: 'Member Management',
    description: 'Complete member profiles with contact details, group assignments, and engagement tracking.',
  },
  {
    icon: Calendar,
    title: 'First-Timer Follow-up',
    description: 'Track visitors with systematic follow-up, call reports, and seamless group integration.',
  },
  {
    icon: Building2,
    title: 'Multi-Campus Support',
    description: 'Manage multiple campuses with campus-specific data and cross-campus reporting.',
  },
  {
    icon: BarChart3,
    title: 'Analytics & Reports',
    description: 'Growth patterns, attendance tracking, and service reports with visual dashboards.',
  },
  {
    icon: Package,
    title: 'Inventory & Resources',
    description: 'Track church assets, equipment, and resources across categories and locations.',
  },
  {
    icon: UserCog,
    title: 'Role-Based Access',
    description: 'Granular permissions for admins, pastors, and ministry leaders with audit logs.',
  },
]

const stats = [
  { number: '2,000+', label: 'Members Managed', icon: Users },
  { number: '50+', label: 'Cell Groups', icon: Heart },
  { number: '5', label: 'Campuses', icon: Building2 },
  { number: '99%', label: 'Uptime', icon: TrendingUp },
]

export default function LandingPage() {
  useForceLightMode()
  const [isScrolled, setIsScrolled] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20)
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <div className="min-h-screen overflow-x-hidden" style={{ fontFamily: '"Config Rounded", ui-rounded, system-ui, sans-serif' }}>

      {/* ── NAV ── */}
      <motion.nav
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
          isScrolled
            ? 'bg-[#0F2441]/90 backdrop-blur-xl shadow-lg'
            : 'bg-transparent'
        }`}
        initial={{ y: -80 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="max-w-[1320px] mx-auto flex items-center justify-between px-5 sm:px-10 py-4">
          <Link to="/" className="flex-none">
            <img src="/brand/logo-white.svg" alt="PowerPoint Tribe" className="h-9 sm:h-10" />
          </Link>

          {/* Desktop CTA */}
          <div className="hidden sm:flex items-center gap-3">
            <Link
              to="/login"
              className="inline-flex items-center gap-3 h-[44px] pl-5 pr-2 rounded-full bg-[#13A89E] text-[#0F2441] font-bold text-[15px] transition hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-14px_rgba(19,168,158,0.8)]"
            >
              Sign In
              <span className="w-8 h-8 rounded-full bg-[rgba(15,36,65,0.12)] inline-flex items-center justify-center">
                <ArrowRight className="w-4 h-4" />
              </span>
            </Link>
          </div>

          {/* Mobile menu button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="sm:hidden w-11 h-11 rounded-full bg-white/10 flex items-center justify-center text-white"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="sm:hidden bg-[#0F2441] border-t border-white/10 px-5 pb-5 pt-3"
          >
            <Link
              to="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-center gap-2 w-full h-[52px] rounded-full bg-[#13A89E] text-[#0F2441] font-bold text-base"
            >
              Sign In
              <ArrowRight className="w-4 h-4" />
            </Link>
          </motion.div>
        )}
      </motion.nav>

      {/* ── HERO ── */}
      <section className="relative min-h-[100svh] flex flex-col justify-end overflow-hidden bg-[#0F2441]">
        {/* Gradient overlays */}
        <div className="absolute inset-0" aria-hidden="true">
          <div className="absolute inset-0 bg-[radial-gradient(80%_60%_at_70%_20%,rgba(19,168,158,0.25),transparent_60%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(60%_50%_at_10%_90%,rgba(115,25,99,0.3),transparent_70%)]" />
          <div className="absolute bottom-0 inset-x-0 h-1/2 bg-gradient-to-t from-[#0A1628]/90 to-transparent" />
        </div>

        <div className="relative z-10 max-w-[1320px] mx-auto w-full px-5 sm:px-10 pt-32 pb-40 sm:pb-48">
          <div className="max-w-[800px] flex flex-col gap-6 sm:gap-7">
            <motion.p
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
              className="text-[#FAC846] text-2xl sm:text-4xl lg:text-5xl"
              style={{ fontFamily: '"Moonstone", "Bradley Hand", "Segoe Script", cursive', fontWeight: 400 }}
            >
              Welcome home,
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.1 }}
              className="text-white font-black text-3xl sm:text-5xl lg:text-7xl leading-[0.95] tracking-tight"
            >
              Manage Your{' '}
              <span className="relative inline-block">
                Church
                <svg className="absolute -bottom-1 left-0 w-full" viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M2 9c40-7 90-7 196 0" stroke="#13A89E" strokeWidth="4" fill="none" strokeLinecap="round" />
                </svg>
              </span>
              {' '}with Excellence
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2 }}
              className="text-white/75 text-base sm:text-lg lg:text-xl max-w-[560px] leading-relaxed"
            >
              Streamline membership, track attendance, coordinate ministries, and grow your congregation — all in one platform.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.3 }}
              className="flex flex-wrap items-center gap-3 pt-1"
            >
              <Link
                to="/login"
                className="inline-flex items-center gap-3.5 h-14 pl-7 pr-2 rounded-full bg-[#13A89E] text-[#0F2441] font-bold text-base transition-all hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-14px_rgba(19,168,158,0.8)]"
              >
                Sign In to Dashboard
                <span className="w-10 h-10 rounded-full bg-[rgba(15,36,65,0.12)] inline-flex items-center justify-center transition-transform group-hover:translate-x-1">
                  <ArrowRight className="w-5 h-5" />
                </span>
              </Link>
              <button
                onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
                className="inline-flex items-center gap-3.5 h-14 px-7 rounded-full border-[1.5px] border-white/30 text-white font-bold text-base bg-white/5 transition-all hover:-translate-y-0.5"
              >
                Learn More
              </button>
            </motion.div>
          </div>
        </div>

        {/* Decorative scribble */}
        <svg className="absolute right-[12%] bottom-[260px] w-16 h-16 hidden lg:block" viewBox="0 0 60 60" fill="none" stroke="#FAC846" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M30 5l5.5 12 13 1.5-9.5 9 2.5 13L30 34l-11.5 6.5 2.5-13-9.5-9 13-1.5z" />
        </svg>
      </section>

      {/* ── STATS BAR (overlapping hero) ── */}
      <section className="relative z-10 -mt-16 sm:-mt-20 px-5 sm:px-10 max-w-[1320px] mx-auto">
        <div className="p-2 rounded-[36px] bg-[rgba(15,36,65,0.045)] shadow-[inset_0_0_0_1px_rgba(15,36,65,0.06)]">
          <div className="bg-white rounded-[28px] shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] overflow-hidden grid grid-cols-2 lg:grid-cols-4">
            {stats.map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
                viewport={{ once: true }}
                className={`flex items-start gap-4 px-6 sm:px-8 py-7 sm:py-8 ${
                  i > 0 ? 'border-l border-[rgba(15,36,65,0.08)]' : ''
                } ${i >= 2 ? 'max-lg:border-t max-lg:border-[rgba(15,36,65,0.08)]' : ''} ${i === 2 ? 'max-lg:border-l-0' : ''}`}
              >
                <span className="w-12 h-12 rounded-full bg-[#E7F4F2] text-[#0A544F] flex items-center justify-center flex-none">
                  <stat.icon className="w-5 h-5" />
                </span>
                <div>
                  <p className="text-2xl sm:text-3xl font-black text-[#0F2441] tracking-tight leading-none">{stat.number}</p>
                  <p className="text-sm text-[#585D63] font-medium mt-1">{stat.label}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section id="features" className="py-20 sm:py-28 bg-[#F4F5F1]">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
            className="max-w-2xl mb-14 sm:mb-16"
          >
            <span className="inline-flex items-center gap-2 h-9 px-4 rounded-full text-sm font-bold text-[#0A544F] shadow-[inset_0_0_0_1.5px_rgba(15,36,65,0.12)] mb-5">
              Features
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-[58px] font-extrabold text-[#0F2441] leading-tight tracking-tight">
              Everything for Your Church
            </h2>
            <p className="text-base sm:text-lg text-[#585D63] mt-4 leading-relaxed max-w-lg">
              Powerful tools designed specifically for church administration and community building.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: index * 0.08 }}
                viewport={{ once: true }}
                className="bg-white rounded-[32px] p-7 sm:p-8 transition-all duration-500 hover:-translate-y-1"
                style={{ boxShadow: '0 1px 0 rgba(15,36,65,0.04), 0 24px 48px -32px rgba(15,36,65,0.28)' }}
              >
                <span className="w-14 h-14 rounded-full bg-[#E7F4F2] text-[#0A544F] flex items-center justify-center mb-5">
                  <feature.icon className="w-6 h-6" />
                </span>
                <h3 className="text-lg sm:text-xl font-bold text-[#0F2441] mb-2">{feature.title}</h3>
                <p className="text-[15px] text-[#585D63] leading-relaxed">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="relative overflow-hidden bg-[#0F2441] py-20 sm:py-28">
        {/* Subtle radial glow */}
        <div className="absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_50%,rgba(19,168,158,0.15),transparent_70%)]" aria-hidden="true" />

        <div className="relative max-w-[1320px] mx-auto px-5 sm:px-10 flex flex-col items-center text-center gap-6">
          <img src="/brand/mark-teal.svg" alt="" className="w-14 h-14 mb-2" aria-hidden="true" />
          <h2 className="text-2xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight max-w-2xl">
            Ready to Access Your Dashboard?
          </h2>
          <p className="text-white/70 text-base sm:text-lg max-w-lg leading-relaxed">
            Sign in to manage members, track attendance, and coordinate your ministry activities.
          </p>
          <Link
            to="/login"
            className="inline-flex items-center gap-3.5 h-14 pl-7 pr-2 rounded-full bg-[#F36E47] text-white font-bold text-base transition-all hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-14px_rgba(243,110,71,0.7)] mt-2"
          >
            Sign In Now
            <span className="w-10 h-10 rounded-full bg-white/15 inline-flex items-center justify-center">
              <ArrowRight className="w-5 h-5" />
            </span>
          </Link>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="bg-[#12130F] py-10 sm:py-14">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-10">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <img src="/brand/logo-white.svg" alt="PowerPoint Tribe" className="h-8" />
            </div>
            <p className="text-sm text-white/50">
              &copy; {new Date().getFullYear()} PowerPoint Tribe. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
