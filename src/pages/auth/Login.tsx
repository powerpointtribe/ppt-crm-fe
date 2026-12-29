import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Eye, EyeOff, Mail, Lock, ArrowLeft, Shield, CheckCircle, Users } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import { useAuth } from '@/contexts/AuthContext-unified'
import { debugLog } from '@/components/DebugPanel'
import DebugPanel from '@/components/DebugPanel'
import { useForceLightMode } from '@/hooks/useForceLightMode'

const loginSchema = z.object({
  email: z.string()
    .min(1, 'Email is required')
    .email('Please enter a valid email address'),
  password: z.string()
    .min(1, 'Password is required')
    .min(6, 'Password must be at least 6 characters'),
})

type LoginFormData = z.infer<typeof loginSchema>

export default function Login() {
  useForceLightMode()
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuth()

  const {
    register,
    handleSubmit,
    formState: { errors },
    setError,
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  })

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true)
    localStorage.setItem('lastLoginAttempt', Date.now().toString())
    try {
      debugLog('Starting login...')
      await login(data.email, data.password)
      debugLog('Login successful via auth context')

      // Check if password change is required
      const needsPasswordChange = localStorage.getItem('require_password_change') === 'true'

      setTimeout(() => {
        if (needsPasswordChange) {
          debugLog('Password change required, navigating to change-password...')
          navigate('/change-password')
        } else {
          let from = (location.state as any)?.from?.pathname
          // Set when an expired session sent the user here; only same-site paths are honoured
          try {
            const saved = sessionStorage.getItem('post_login_redirect')
            sessionStorage.removeItem('post_login_redirect')
            if (!from && saved && saved.startsWith('/') && !saved.startsWith('//') && !saved.includes('\\')) {
              from = saved
            }
          } catch {}
          const savedRoute = localStorage.getItem('last_route')
          let serverRoute: string | null = null
          try {
            const cached = JSON.parse(localStorage.getItem('cached_member') || '{}')
            serverRoute = cached.lastVisitedRoute || null
          } catch {}
          const destination = from || serverRoute || savedRoute || '/dashboard'
          debugLog(`Navigating to ${destination}...`)
          navigate(destination)
        }
      }, 200)
    } catch (error: any) {
      debugLog(`Login error: ${error.message}`)

      // Extract error details from various response formats
      const errorCode = error.errorCode || error.response?.data?.errorCode;
      const errorMessage = error.message || error.response?.data?.message;

      // Handle invitation-related errors
      if (errorCode === 'INVITATION_REQUIRED') {
        setError('email', {
          type: 'manual',
          message: 'Access denied. You need an invitation to access this platform. Please contact an administrator.'
        })
      } else if (errorCode === 'INVITATION_EXPIRED') {
        setError('email', {
          type: 'manual',
          message: 'Your invitation has expired. Please contact an administrator for a new invitation.'
        })
      } else if (error.code === 401) {
        // Check if it's a custom 401 with invitation message
        if (errorMessage?.toLowerCase().includes('invitation')) {
          setError('email', {
            type: 'manual',
            message: errorMessage
          })
        } else {
          setError('password', {
            type: 'manual',
            message: 'Invalid email or password'
          })
        }
      } else if (error.code === 400) {
        setError('email', {
          type: 'manual',
          message: error.message || 'Please check your credentials'
        })
      } else if (error.message?.toLowerCase().includes('network')) {
        setError('email', {
          type: 'manual',
          message: 'Network error. Please check your connection and try again.'
        })
      } else {
        setError('email', {
          type: 'manual',
          message: error.message || 'An error occurred during login. Please try again.'
        })
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex mobile-safe no-overflow">
      {/* Left Panel — dark ink brand panel */}
      <motion.div
        initial={{ opacity: 0, x: -40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.7 }}
        className="hidden lg:flex lg:w-[48%] relative overflow-hidden bg-[#0F2441] flex-col justify-between p-10"
      >
        {/* Decorative radial glow */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-[-20%] left-[-10%] w-[80%] h-[80%] rounded-full bg-[#13A89E] opacity-[0.08] blur-[120px]" />
          <div className="absolute bottom-[-15%] right-[-10%] w-[60%] h-[60%] rounded-full bg-[#731963] opacity-[0.10] blur-[100px]" />
        </div>

        {/* Top — logo */}
        <div className="relative z-10">
          <img src="/brand/logo-white.svg" alt="PowerPoint Tribe" className="h-10" />
        </div>

        {/* Center — headline */}
        <div className="relative z-10 flex-1 flex flex-col justify-center max-w-lg">
          <p className="text-[#FAC846] text-2xl font-medium mb-4" style={{ fontFamily: '"Moonstone", cursive' }}>
            Welcome back,
          </p>
          <h1 className="text-white text-4xl xl:text-5xl font-black leading-[1.05] tracking-tight mb-6">
            Building Excellent Disciples
          </h1>
          <p className="text-white/70 text-lg leading-relaxed mb-10">
            Continue serving PowerPoint Tribe Church with our comprehensive management platform designed for ministry excellence.
          </p>

          <div className="space-y-4">
            {[
              { icon: CheckCircle, text: "PowerPoint Tribe member directory" },
              { icon: Shield, text: "Secure church data platform" },
              { icon: Users, text: "Cell group coordination tools" }
            ].map((feature, index) => (
              <motion.div
                key={feature.text}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.4 + (index * 0.12) }}
                className="flex items-center space-x-3"
              >
                <div className="w-9 h-9 bg-[#13A89E]/20 rounded-full flex items-center justify-center flex-shrink-0">
                  <feature.icon className="h-4 w-4 text-[#13A89E]" />
                </div>
                <span className="text-white/80 font-medium">{feature.text}</span>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Bottom — copyright */}
        <div className="relative z-10">
          <p className="text-white/40 text-sm">&copy; {new Date().getFullYear()} PowerPoint Tribe. All rights reserved.</p>
        </div>
      </motion.div>

      {/* Right Panel — login form */}
      <div className="flex-1 flex flex-col bg-[#F4F5F1]">
        {/* Mobile nav */}
        <motion.nav
          className="relative z-10 p-5 lg:p-6"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center space-x-2 text-[#585D63] hover:text-[#0F2441] transition-colors">
              <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5 flex-shrink-0" />
              <span className="font-medium text-sm sm:text-base">Back to home</span>
            </Link>
            <img src="/brand/logo-ink.svg" alt="PowerPoint Tribe" className="h-8 lg:hidden" />
          </div>
        </motion.nav>

        {/* Form centered */}
        <div className="flex-1 flex items-center justify-center px-5 pb-10">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="w-full max-w-md"
          >
            <Card className="relative p-8 sm:p-10 shadow-[0_24px_48px_-32px_rgba(15,36,65,0.28)] border-0 bg-white rounded-3xl overflow-hidden">
              {/* Top accent bar */}
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#13A89E] to-[#0A544F]" />

              <div className="text-center mb-8">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2, type: 'spring', bounce: 0.5, duration: 0.6 }}
                  className="w-16 h-16 bg-[#E7F4F2] rounded-2xl flex items-center justify-center mx-auto mb-5"
                >
                  <img src="/brand/mark-teal.svg" alt="" className="w-10 h-10" />
                </motion.div>
                <motion.h2
                  className="text-xl lg:text-2xl font-bold text-[#0F2441]"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                >
                  Sign In
                </motion.h2>
                <motion.p
                  className="text-[#585D63] mt-2"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                >
                  Access your PowerPoint Tribe dashboard
                </motion.p>
              </div>

              <motion.form
                onSubmit={handleSubmit(onSubmit)}
                className="space-y-5"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
              >
                <Input
                  {...register('email')}
                  type="email"
                  label="Email Address"
                  placeholder="Enter your email"
                  leftIcon={<Mail className="h-4 w-4" />}
                  error={errors.email?.message}
                />

                <Input
                  {...register('password')}
                  type={showPassword ? 'text' : 'password'}
                  label="Password"
                  placeholder="Enter your password"
                  leftIcon={<Lock className="h-4 w-4" />}
                  rightIcon={
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="text-[#585D63] hover:text-[#0F2441] transition-colors focus:outline-none"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  }
                  error={errors.password?.message}
                />

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <input
                      id="remember-me"
                      name="remember-me"
                      type="checkbox"
                      className="h-4 w-4 text-[#13A89E] focus:ring-[#13A89E] border-gray-300 rounded"
                    />
                    <label htmlFor="remember-me" className="text-sm text-[#585D63]">
                      Remember me
                    </label>
                  </div>

                  <Link
                    to="/forgot-password"
                    className="text-sm font-semibold text-[#0A544F] hover:text-[#13A89E] transition-colors"
                  >
                    Forgot password?
                  </Link>
                </div>

                <Button
                  type="submit"
                  loading={isLoading}
                  className="w-full h-14 bg-[#13A89E] hover:bg-[#0F8C83] active:scale-[0.98] text-white font-bold text-base rounded-full shadow-[0_16px_32px_-14px_rgba(19,168,158,0.6)] transition-all"
                  size="lg"
                >
                  {isLoading ? 'Signing in...' : 'Sign in to Dashboard'}
                </Button>
              </motion.form>

              <motion.div
                className="mt-8 text-center"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.7 }}
              >
                <p className="text-sm text-[#585D63]">
                  Access restricted to invited PowerPoint Tribe members only. Contact an administrator if you need access.
                </p>
              </motion.div>
            </Card>
          </motion.div>
        </div>
      </div>
      <DebugPanel />
    </div>
  )
}
