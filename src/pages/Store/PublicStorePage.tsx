import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ShoppingCart, Minus, Plus, Tag, ChevronLeft, Check, X, Play, Pause, Eye, Users, Baby } from 'lucide-react'
import {
  getProductBySlug, getActiveProducts, createOrder, initiatePayment,
  validateCoupon, type Product, type ProductVariant,
} from '@/services/store'
import { showToast } from '@/utils/toast'

function ensureAnimStyles() {
  if (typeof document !== 'undefined' && !document.head.querySelector('[data-store-anim]')) {
    const s = document.createElement('style')
    s.setAttribute('data-store-anim', '')
    s.textContent = `
      @keyframes storeFadeIn { from { opacity: 0 } to { opacity: 1 } }
      @keyframes storeSlideUp { from { opacity: 0; transform: translateY(24px) } to { opacity: 1; transform: translateY(0) } }
    `
    document.head.appendChild(s)
  }
}

function setMeta(name: string, content: string) {
  let el = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null
  if (!el) {
    el = document.createElement('meta')
    el.name = name
    document.head.appendChild(el)
  }
  el.content = content
}

function trackStoreEvent(event: string, data?: Record<string, any>) {
  const w = window as any
  if (typeof w.gtag === 'function') w.gtag('event', event, data)
  if (typeof w.fbq === 'function') w.fbq('trackCustom', event, data)
}

function formatPrice(amount: number) {
  return new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', minimumFractionDigits: 0 }).format(amount)
}

interface CartItem {
  product: Product
  variant: ProductVariant
  quantity: number
  age?: string
  isChildren?: boolean
}

interface ColourOption {
  colour: string
  fullColour: string
  images: string[]
  sizes: { size: string; stock: number; variant: ProductVariant }[]
}

interface DesignGroup {
  design: string
  colours: ColourOption[]
}

const COLOUR_HEX: Record<string, string> = {
  Black:  '#3a3735',
  White:  '#f5f5f5',
  Grey:   '#9a9590',
  Blue:   '#5a6e8a',
  Red:    '#96403c',
  Purple: '#7b5e8a',
  Brown:  '#5c3d2e',
  Tan:    '#a07850',
  Green:  '#4a7c59',
  Orange: '#c86830',
  Pink:   '#c08090',
  Yellow: '#e6c619',
}

function parseDesignColour(colour: string): { design: string; color: string } {
  const m = colour.match(/^(.+?)\s*\(([^)]+)\)$/)
  return m ? { design: m[1].trim(), color: m[2].trim() } : { design: colour, color: '' }
}

function groupVariantsByDesign(variants: ProductVariant[]): DesignGroup[] {
  const colourMap = new Map<string, { fullColour: string; images: string[]; sizes: { size: string; stock: number; variant: ProductVariant }[] }>()
  for (const v of variants) {
    let cg = colourMap.get(v.colour)
    if (!cg) {
      cg = { fullColour: v.colour, images: v.images?.length ? [...v.images] : [], sizes: [] }
      colourMap.set(v.colour, cg)
    }
    cg.sizes.push({ size: v.size, stock: v.stock, variant: v })
    if (!cg.images.length && v.images?.length) cg.images = [...v.images]
  }

  const designMap = new Map<string, DesignGroup>()
  for (const cg of colourMap.values()) {
    const { design, color } = parseDesignColour(cg.fullColour)
    if (!designMap.has(design)) designMap.set(design, { design, colours: [] })
    designMap.get(design)!.colours.push({
      colour: color || cg.fullColour,
      fullColour: cg.fullColour,
      images: cg.images,
      sizes: cg.sizes,
    })
  }
  return Array.from(designMap.values())
}

// ─── Product card for store listing ─────────────────────────────
function ProductCard({ product, onClick }: { product: Product; onClick: () => void }) {
  const totalStock = product.variants.reduce((s, v) => s + v.stock, 0)
  const firstImage = product.variants.find(v => v.images?.length)?.images?.[0] || product.images?.[0]
  return (
    <div
      onClick={onClick}
      className="bg-white rounded-xl shadow-sm border border-mist overflow-hidden cursor-pointer hover:shadow-md transition group"
    >
      <div className="relative">
        {firstImage ? (
          <div className="aspect-square overflow-hidden">
            <img src={firstImage} alt={product.name} className="w-full h-full object-cover object-top group-hover:scale-105 transition duration-300" />
          </div>
        ) : (
          <div className="aspect-square bg-mist flex items-center justify-center">
            <ShoppingCart className="w-12 h-12 text-primary-300" />
          </div>
        )}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-200 hidden sm:flex items-center justify-center">
          <span className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-white text-ink px-4 py-2 rounded-full text-sm font-medium flex items-center gap-1.5 shadow-lg">
            <Eye className="w-4 h-4" />
            View
          </span>
        </div>
      </div>
      <div className="p-4">
        <h3 className="font-semibold text-ink group-hover:text-primary-500 transition">{product.name}</h3>
        {product.description && <p className="text-sm text-ink/50 mt-1 line-clamp-2">{product.description}</p>}
        <div className="flex items-center justify-between mt-3">
          <span className="text-lg font-bold text-primary-500">{formatPrice(product.price)}</span>
          {totalStock === 0 && <span className="text-xs px-2 py-0.5 rounded-full bg-accent-100 text-accent-700">Sold Out</span>}
        </div>
      </div>
    </div>
  )
}

// ─── Image viewer with auto-play crossfade ──────────────────────
function ImageViewer({ images, alt = 'Product image' }: { images: string[]; alt?: string }) {
  const [current, setCurrent] = useState(0)
  const [playing, setPlaying] = useState(false)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)

  const goTo = useCallback((i: number) => { setCurrent(i); setPlaying(false) }, [])

  const advance = useCallback(() => {
    setCurrent(prev => (prev + 1) % images.length)
  }, [images.length])

  useEffect(() => {
    if (playing && images.length > 1) {
      timer.current = setInterval(advance, 2500)
    }
    return () => { if (timer.current) clearInterval(timer.current) }
  }, [playing, advance, images.length])

  useEffect(() => { setCurrent(0); setPlaying(false) }, [images])

  if (images.length === 0) return null

  return (
    <div className="space-y-1.5">
      <div className="relative aspect-square rounded-md overflow-hidden bg-mist/40">
        {/* Stack all images; only the current one is opaque */}
        {images.map((url, i) => (
          <img
            key={url}
            src={url}
            alt={`${alt} ${i + 1} of ${images.length}`}
            className="absolute inset-0 w-full h-full object-cover"
            style={{ opacity: i === current ? 1 : 0, transition: 'opacity 0.6s ease-in-out' }}
          />
        ))}
        {images.length > 1 && (
          <>
            <button
              onClick={() => setPlaying(p => !p)}
              className="absolute bottom-2 right-2 z-10 p-1.5 bg-black/40 hover:bg-black/60 text-white rounded-full backdrop-blur-sm transition"
            >
              {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            </button>
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-10 flex gap-1.5">
              {images.map((_, i) => (
                <button
                  key={i}
                  onClick={() => goTo(i)}
                  className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${i === current ? 'bg-white scale-125' : 'bg-white/40 hover:bg-white/70'}`}
                />
              ))}
            </div>
          </>
        )}
      </div>
      {images.length > 1 && (
        <div className="flex gap-1">
          {images.map((url, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              className={`flex-1 aspect-square rounded overflow-hidden border-2 transition ${i === current ? 'border-primary-500' : 'border-transparent hover:border-primary-300'}`}
            >
              <img src={url} alt={`${alt} thumbnail ${i + 1}`} className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Main component ─────────────────────────────────────────────
export default function PublicStorePage() {
  const { slug } = useParams()
  const navigate = useNavigate()

  useEffect(() => { ensureAnimStyles() }, [])

  const [product, setProduct] = useState<Product | null>(null)
  const [childrenProduct, setChildrenProduct] = useState<Product | null>(null)
  const [category, setCategory] = useState<'adults' | 'children'>('adults')
  const [childrenAge, setChildrenAge] = useState('')
  const [allProducts, setAllProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  const [expandedIndex, setExpandedIndex] = useState<number | null>(null)
  const [selectedSize, setSelectedSize] = useState<string | null>(null)
  const [quantity, setQuantity] = useState(1)

  // Cart
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('store_cart')
      return saved ? JSON.parse(saved) : []
    } catch { return [] }
  })
  const [showCart, setShowCart] = useState(false)
  const [showCheckout, setShowCheckout] = useState(false)

  useEffect(() => { localStorage.setItem('store_cart', JSON.stringify(cart)) }, [cart])

  // Prune stale cart items whose colour/size no longer exist in the product
  useEffect(() => {
    if (!product) return
    const validKeys = new Set(product.variants.map(v => `${v.colour}|${v.size}`))
    const childValidKeys = childrenProduct ? new Set(childrenProduct.variants.map(v => `${v.colour}|${v.size}`)) : new Set()
    setCart(prev => {
      const pruned = prev.filter(item => {
        if (item.product._id === product._id) return validKeys.has(`${item.variant.colour}|${item.variant.size}`)
        if (childrenProduct && item.product._id === childrenProduct._id) return childValidKeys.has(`${item.variant.colour}|${item.variant.size}`)
        return true
      })
      if (pruned.length < prev.length) {
        showToast.info(`${prev.length - pruned.length} outdated item(s) removed from cart`)
      }
      return pruned.length === prev.length ? prev : pruned
    })
  }, [product, childrenProduct])

  // Checkout
  const [couponCode, setCouponCode] = useState('')
  const [couponResult, setCouponResult] = useState<{ discountAmount: number; code: string; maxApplicableItems?: number | null } | null>(null)
  const [validatingCoupon, setValidatingCoupon] = useState(false)
  const [couponApplyToItemIndex, setCouponApplyToItemIndex] = useState<number>(0)
  const [delivery, setDelivery] = useState({ fullName: '', phone: '', email: '', address: '', city: '', state: '', notes: '' })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (slug) {
      loadProduct(slug)
      loadChildrenProduct(`${slug}-children`)
    } else {
      loadAllProducts()
    }
  }, [slug])

  useEffect(() => {
    setExpandedIndex(null)
    setChildrenAge('')
  }, [category])

  useEffect(() => {
    if (product) {
      document.title = `${product.name} | Store`
      setMeta('description', product.description || `Shop ${product.name} — ${designGroups.length} designs available. ${formatPrice(product.price)} each.`)
      trackStoreEvent('page_viewed', { product: product.name, slug: product.slug })
    } else if (!slug) {
      document.title = 'Store'
      setMeta('description', 'Browse our collection of church merchandise.')
    }
    return () => { document.title = 'Church Management System' }
  }, [product, slug])

  const loadProduct = async (s: string) => {
    try {
      setLoading(true)
      const p = await getProductBySlug(s)
      setProduct(p)
    } catch {
      showToast.error('Product not found')
      navigate('/store')
    } finally {
      setLoading(false)
    }
  }

  const loadChildrenProduct = async (s: string) => {
    try {
      const p = await getProductBySlug(s)
      setChildrenProduct(p)
    } catch {
      // Children's product doesn't exist — no tab shown
    }
  }

  const loadAllProducts = async () => {
    try {
      setLoading(true)
      setAllProducts(await getActiveProducts())
    } catch {
      showToast.error('Failed to load products')
    } finally {
      setLoading(false)
    }
  }

  const [selectedColour, setSelectedColour] = useState<string | null>(null)

  const activeProduct = category === 'children' ? childrenProduct : product
  const isChildrenMode = category === 'children'

  const designGroups = useMemo(() =>
    activeProduct ? groupVariantsByDesign(activeProduct.variants) : []
  , [activeProduct])

  const THUMB_COLOURS = ['Black', 'Grey', 'Blue', 'Red', 'Purple', 'Brown', 'Tan', 'Green', 'Orange', 'Pink']

  const getThumbColoursForGrid = (groups: DesignGroup[]) => {
    const result: (DesignGroup['colours'][0] | null)[] = []
    for (let idx = 0; idx < groups.length; idx++) {
      const group = groups[idx]
      const colourWithImages = group.colours.filter(c => c.images.length > 0)
      if (!colourWithImages.length) { result.push(group.colours[0] || null); continue }
      const targetColour = THUMB_COLOURS[idx % THUMB_COLOURS.length]
      const match = colourWithImages.find(c => c.colour === targetColour)
      if (match) { result.push(match); continue }
      const used = new Set(result.filter(Boolean).map(r => r!.colour))
      const available = colourWithImages.filter(c => !used.has(c.colour))
      result.push(available.length ? available[0] : colourWithImages[idx % colourWithImages.length])
    }
    return result
  }

  const thumbColours = useMemo(() => getThumbColoursForGrid(designGroups), [designGroups])

  const handleExpandVariant = (idx: number) => {
    if (expandedIndex === idx) { setExpandedIndex(null); return }
    setExpandedIndex(idx)
    const group = designGroups[idx]
    if (group) {
      const startColour = thumbColours[idx] || group.colours[0]
      setSelectedColour(startColour?.colour || null)
      const avail = startColour?.sizes.find((s: { stock: number }) => s.stock > 0)
      setSelectedSize(avail?.size || startColour?.sizes[0]?.size || null)
    }
    setQuantity(1)
  }

  const expandedGroup = expandedIndex !== null ? designGroups[expandedIndex] ?? null : null
  const activeColourOption = expandedGroup?.colours.find(c => c.colour === selectedColour) || expandedGroup?.colours[0] || null
  const selectedVariant = activeColourOption
    ? isChildrenMode
      ? (activeColourOption.sizes.find(s => s.stock > 0)?.variant || activeColourOption.sizes[0]?.variant || null)
      : (activeColourOption.sizes.find(s => s.size === selectedSize)?.variant || null)
    : null

  // ─── Cart ─────────────────────────────────────────────────────
  const addToCart = () => {
    if (!activeProduct || !selectedVariant || selectedVariant.stock === 0) return
    if (isChildrenMode && !childrenAge.trim()) {
      showToast.error("Please enter the child's age")
      return
    }
    setCart(prev => {
      const matchKey = isChildrenMode
        ? `${activeProduct._id}|${selectedVariant.colour}|age:${childrenAge.trim()}`
        : `${activeProduct._id}|${selectedVariant.size}|${selectedVariant.colour}`
      const idx = prev.findIndex(c => {
        const k = c.isChildren
          ? `${c.product._id}|${c.variant.colour}|age:${c.age}`
          : `${c.product._id}|${c.variant.size}|${c.variant.colour}`
        return k === matchKey
      })
      if (idx >= 0) {
        const updated = [...prev]
        updated[idx] = { ...updated[idx], quantity: updated[idx].quantity + quantity }
        return updated
      }
      const variantWithImages = selectedVariant.images?.length
        ? selectedVariant
        : { ...selectedVariant, images: activeColourOption?.images || [] }
      return [...prev, {
        product: activeProduct,
        variant: variantWithImages,
        quantity,
        ...(isChildrenMode ? { age: childrenAge.trim(), isChildren: true } : {}),
      }]
    })
    trackStoreEvent('add_to_cart', {
      product: activeProduct.name,
      design: parseDesignColour(selectedVariant.colour).design,
      colour: parseDesignColour(selectedVariant.colour).color,
      size: isChildrenMode ? `Age: ${childrenAge.trim()}` : selectedVariant.size,
      quantity,
      price: activeProduct.price,
    })
    showToast.success(`Added to cart`)
    setQuantity(1)
    setChildrenAge('')
    setExpandedIndex(null)
  }

  const removeFromCart = (index: number) => setCart(prev => prev.filter((_, i) => i !== index))

  const updateCartQuantity = (index: number, newQty: number) => {
    if (newQty < 1) return
    setCart(prev => { const u = [...prev]; u[index] = { ...u[index], quantity: newQty }; return u })
  }

  const cartSubtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0)
  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0)

  // ─── Checkout ─────────────────────────────────────────────────
  const handleValidateCoupon = async (applyIdx?: number) => {
    if (!couponCode.trim() || cart.length === 0) return
    try {
      setValidatingCoupon(true)
      const productIds = [...new Set(cart.map(c => c.product._id))]
      const itemPrices = cart.map(c => ({
        productId: c.product._id,
        totalPrice: c.product.price * c.quantity,
      }))
      const idx = applyIdx ?? couponApplyToItemIndex
      const result = await validateCoupon(couponCode, cartSubtotal, productIds, itemPrices, idx)
      setCouponResult({ discountAmount: result.discountAmount, code: result.code, maxApplicableItems: result.maxApplicableItems })
      if (result.maxApplicableItems && cart.length > 1) {
        setCouponApplyToItemIndex(idx)
      }
      showToast.success(`Coupon applied! ${formatPrice(result.discountAmount)} off`)
    } catch (err: any) {
      setCouponResult(null)
      showToast.error(err?.message || 'Invalid coupon')
    } finally {
      setValidatingCoupon(false)
    }
  }

  const discount = couponResult?.discountAmount || 0
  const total = cartSubtotal - discount

  const handleOrder = async () => {
    if (cart.length === 0) return
    if (!delivery.fullName.trim()) { showToast.error('Full name is required'); return }
    if (!delivery.email.trim()) { showToast.error('Email is required'); return }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(delivery.email.trim())) { showToast.error('Please enter a valid email address'); return }
    if (!delivery.phone.trim()) { showToast.error('Phone number is required'); return }
    if (!/^(\+?234|0)\d{10}$/.test(delivery.phone.trim().replace(/[\s-]/g, ''))) { showToast.error('Please enter a valid Nigerian phone number'); return }
    try {
      setSubmitting(true)
      trackStoreEvent('checkout_initiated', { items: cart.length, total })
      const childrenItems = cart.filter(c => c.isChildren && c.age)
      const ageNotes = childrenItems.length
        ? `Children's ages: ${childrenItems.map(c => `${parseDesignColour(c.variant.colour).design} (${parseDesignColour(c.variant.colour).color}) — Age ${c.age}`).join('; ')}`
        : ''
      const combinedNotes = [delivery.notes?.trim(), ageNotes].filter(Boolean).join('. ')
      const order = await createOrder({
        items: cart.map(c => ({
          product: c.product._id,
          size: c.isChildren ? `Age: ${c.age}` : c.variant.size,
          colour: c.variant.colour,
          quantity: c.quantity,
        })),
        delivery: {
          fullName: delivery.fullName.trim(),
          phone: delivery.phone.trim(),
          email: delivery.email.trim(),
          address: delivery.address.trim() || 'N/A',
          ...(combinedNotes ? { notes: combinedNotes } : {}),
        },
        couponCode: couponResult?.code,
        ...(couponResult?.maxApplicableItems ? { couponApplyToItemIndex } : {}),
        customerEmail: delivery.email.trim(),
        customerPhone: delivery.phone.trim(),
      })
      const payment = await initiatePayment(order._id)
      trackStoreEvent('payment_initiated', { orderNumber: order.orderNumber, total: order.totalAmount })
      window.location.href = payment.paymentLink
    } catch (err: any) {
      showToast.error(err?.message || 'Failed to place order')
    } finally {
      setSubmitting(false)
    }
  }

  // ─── Cart drawer (inline to avoid remounting on state change) ──
  const cartDrawer = (showCart || showCheckout) && (
      <div className="fixed inset-0 z-50 flex justify-end" style={{ animation: 'storeFadeIn .2s ease' }}>
        <div className="absolute inset-0 bg-black/50" onClick={() => { setShowCart(false); setShowCheckout(false) }} />
        <div className="relative w-full max-w-md bg-white h-full overflow-y-auto shadow-xl" style={{ animation: 'storeFadeIn .25s ease' }}>
          <div className="sticky top-0 bg-white border-b p-4 flex items-center justify-between z-10">
            <h2 className="text-lg font-semibold">{showCheckout ? 'Checkout' : 'Your Cart'}</h2>
            <button onClick={() => { setShowCart(false); setShowCheckout(false) }} className="p-1 text-ink/40 hover:text-ink/70">
              <X className="w-5 h-5" />
            </button>
          </div>

          {!showCheckout ? (
            <div className="p-4 space-y-4">
              {cart.length === 0 ? (
                <p className="text-ink/50 text-center py-8">Your cart is empty</p>
              ) : (
                <>
                  {cart.map((item, idx) => {
                    const img = item.variant.images?.[0] || item.product.images?.[0]
                    return (
                      <div key={idx} className="flex gap-3 p-3 bg-mist/30 rounded-lg">
                        {img && <img src={img} alt={`${item.product.name} - ${parseDesignColour(item.variant.colour).design}`} className="w-16 h-16 rounded-md object-cover flex-shrink-0" />}
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-ink text-sm truncate">{item.product.name}</p>
                          <p className="text-xs text-ink/50">{parseDesignColour(item.variant.colour).design} · {parseDesignColour(item.variant.colour).color}{item.isChildren ? ` · Age: ${item.age}` : ` · ${item.variant.size}`}</p>
                          <p className="text-sm font-semibold text-primary-500 mt-1">{formatPrice(item.product.price)}</p>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <button onClick={() => removeFromCart(idx)} className="text-ink/40 hover:text-accent-500"><X className="w-4 h-4" /></button>
                          <div className="flex items-center gap-1.5">
                            <button onClick={() => updateCartQuantity(idx, item.quantity - 1)} className="p-0.5 border rounded hover:bg-mist"><Minus className="w-3 h-3" /></button>
                            <span className="text-sm font-medium w-5 text-center">{item.quantity}</span>
                            <button onClick={() => updateCartQuantity(idx, item.quantity + 1)} className="p-0.5 border rounded hover:bg-mist"><Plus className="w-3 h-3" /></button>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                  <div className="border-t pt-3 flex justify-between font-semibold text-ink">
                    <span>Subtotal</span><span>{formatPrice(cartSubtotal)}</span>
                  </div>
                  <button onClick={() => setShowCheckout(true)} className="w-full py-3 bg-primary-500 text-white rounded-xl font-semibold hover:bg-primary-600 transition">
                    Proceed to Checkout
                  </button>
                </>
              )}
            </div>
          ) : (
            <div className="p-4 space-y-5">
              <button onClick={() => setShowCheckout(false)} className="flex items-center gap-1 text-sm text-ink/70 hover:text-ink">
                <ChevronLeft className="w-4 h-4" /> Back to cart
              </button>
              <div className="bg-mist/30 rounded-lg p-4 space-y-2">
                {cart.map((item, idx) => (
                  <div key={idx} className="flex justify-between text-sm">
                    <span className="text-ink/70">{parseDesignColour(item.variant.colour).design} ({parseDesignColour(item.variant.colour).color}{item.isChildren ? `, Age: ${item.age}` : `, ${item.variant.size}`}) x{item.quantity}</span>
                    <span className="text-ink">{formatPrice(item.product.price * item.quantity)}</span>
                  </div>
                ))}
                {discount > 0 && (
                  <div className="flex justify-between text-sm text-primary-600">
                    <span>Coupon: {couponResult?.code}</span><span>-{formatPrice(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between font-semibold border-t pt-2">
                  <span>Total</span><span className="text-primary-500">{formatPrice(total)}</span>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-ink/70 mb-1">Have a coupon?</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink/40" />
                    <input type="text" value={couponCode} onChange={(e) => { setCouponCode(e.target.value.toUpperCase()); setCouponResult(null); setCouponApplyToItemIndex(0) }}
                      className="w-full pl-9 pr-3 py-2 border border-mist rounded-lg uppercase font-mono text-sm" placeholder="Enter code" />
                  </div>
                  <button onClick={() => handleValidateCoupon()} disabled={validatingCoupon || !couponCode.trim()}
                    className="px-4 py-2 border border-primary-500 text-primary-500 rounded-lg text-sm font-medium hover:bg-primary-50 disabled:opacity-50">
                    {validatingCoupon ? '...' : couponResult ? <Check className="w-4 h-4" /> : 'Apply'}
                  </button>
                </div>
              </div>
              {couponResult?.maxApplicableItems && cart.length > 1 && (
                <div className="bg-primary-50 border border-primary-200 rounded-lg p-3 space-y-2">
                  <p className="text-sm font-medium text-primary-700">Apply discount to which item?</p>
                  <div className="space-y-1.5">
                    {cart.map((item, idx) => (
                      <label key={idx} className={`flex items-center gap-2 p-2 rounded-md cursor-pointer text-sm transition ${couponApplyToItemIndex === idx ? 'bg-primary-100 ring-1 ring-primary-400' : 'hover:bg-primary-100/50'}`}>
                        <input type="radio" name="couponItem" checked={couponApplyToItemIndex === idx}
                          onChange={() => { setCouponApplyToItemIndex(idx); handleValidateCoupon(idx) }}
                          className="accent-primary-500" />
                        <span className="text-ink/70">{parseDesignColour(item.variant.colour).design} ({parseDesignColour(item.variant.colour).color}{item.isChildren ? `, Age: ${item.age}` : `, ${item.variant.size}`})</span>
                        <span className="ml-auto text-ink/50">{formatPrice(item.product.price * item.quantity)}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-ink">Your Information</h3>
                <input type="text" value={delivery.fullName} onChange={(e) => setDelivery(d => ({ ...d, fullName: e.target.value }))}
                  className="w-full px-3 py-2 border border-mist rounded-lg text-sm" placeholder="Full Name *" />
                <input type="email" value={delivery.email} onChange={(e) => setDelivery(d => ({ ...d, email: e.target.value }))}
                  className="w-full px-3 py-2 border border-mist rounded-lg text-sm" placeholder="Email Address *" />
                <input type="tel" value={delivery.phone} onChange={(e) => setDelivery(d => ({ ...d, phone: e.target.value }))}
                  className="w-full px-3 py-2 border border-mist rounded-lg text-sm" placeholder="Phone Number *" />
              </div>
              <button onClick={handleOrder} disabled={submitting}
                className="w-full py-3 bg-primary-500 text-white rounded-xl font-semibold hover:bg-primary-600 transition disabled:opacity-50">
                {submitting ? 'Processing...' : `Pay ${formatPrice(total)}`}
              </button>
            </div>
          )}
        </div>
      </div>
  )

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background gap-4">
        <img src="/brand/logo-ink.svg" alt="Logo" className="h-10 w-auto" />
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-500" />
      </div>
    )
  }

  // ─── Store listing ────────────────────────────────────────────
  if (!slug) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <img src="/brand/logo-ink.svg" alt="Logo" className="h-8 w-auto" />
              <h1 className="text-3xl font-bold text-ink">Store</h1>
            </div>
            {cartItemCount > 0 && (
              <button onClick={() => { setShowCart(true); setShowCheckout(false) }}
                className="relative flex items-center gap-2 px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition">
                <ShoppingCart className="w-5 h-5" />Cart
                <span className="absolute -top-2 -right-2 bg-accent-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">{cartItemCount}</span>
              </button>
            )}
          </div>
          {allProducts.length === 0 ? (
            <p className="text-center text-ink/50 py-12">No products available at the moment</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {allProducts.map(p => (
                <ProductCard key={p._id} product={p} onClick={() => navigate(`/store/${p.slug}`)} />
              ))}
            </div>
          )}
        </div>
        {cartDrawer}
      </div>
    )
  }

  if (!product) return null

  // ─── Single product page ──────────────────────────────────────
  return (
    <div className="min-h-screen bg-background">
      {/* Proceed to checkout bar */}
      {cartItemCount > 0 && (
        <div className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-mist shadow-[0_-4px_20px_rgba(0,0,0,0.08)] px-4 py-3 safe-area-bottom">
          <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
            <div className="text-sm text-ink/70">
              <span className="font-semibold text-ink">{cartItemCount} item{cartItemCount !== 1 ? 's' : ''}</span>
              <span className="mx-1.5 text-ink/30">·</span>
              {formatPrice(cartSubtotal)}
            </div>
            <button
              onClick={() => { setShowCart(true); setShowCheckout(false) }}
              className="px-5 py-2.5 bg-primary-500 text-white rounded-lg font-semibold text-sm hover:bg-primary-600 transition shadow-sm"
            >
              Proceed to Checkout
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 py-4 sm:py-5">
          <img src="/brand/logo-ink.svg" alt="Logo" className="h-8 w-auto mb-3" />
          <h1 className="text-xl sm:text-2xl font-bold text-ink">{product.name}</h1>
          <div className="flex items-center gap-3 mt-1">
            <p className="text-xl font-bold text-primary-500">{formatPrice(activeProduct?.price ?? product.price)}</p>
            <span className="text-xs text-ink/40">{designGroups.length} designs available</span>
          </div>
          {product.description && <p className="text-ink/50 mt-1 text-sm">{product.description}</p>}

          {/* Category tabs */}
          {childrenProduct && (
            <div className="flex gap-2 mt-4">
              <button
                onClick={() => setCategory('adults')}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold transition-all ${
                  category === 'adults'
                    ? 'bg-primary-500 text-white shadow-md shadow-primary-200'
                    : 'bg-mist/40 text-ink/70 hover:bg-mist'
                }`}
              >
                <Users className="w-4 h-4" />
                Adults
              </button>
              <button
                onClick={() => setCategory('children')}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold transition-all ${
                  category === 'children'
                    ? 'bg-primary-500 text-white shadow-md shadow-primary-200'
                    : 'bg-mist/40 text-ink/70 hover:bg-mist'
                }`}
              >
                <Baby className="w-4 h-4" />
                Children
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Variant cards grid */}
      <div className="max-w-5xl mx-auto px-3 sm:px-6 py-3">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {designGroups.map((group, idx) => {
            const thumbOption = thumbColours[idx]
            const thumb = thumbOption?.images[0] || activeProduct?.images?.[0]
            const totalStock = group.colours.reduce((s, c) => s + c.sizes.reduce((s2, sz) => s2 + sz.stock, 0), 0)
            const availableColours = group.colours.map(c => c.colour)

            return (
              <button
                key={idx}
                onClick={() => handleExpandVariant(idx)}
                className="bg-white rounded-xl border border-mist overflow-hidden text-left shadow-sm hover:shadow-md hover:border-mist transition-all duration-200 group/card"
              >
                {thumb ? (
                  <div className="aspect-square overflow-hidden">
                    <img src={thumb} alt={group.design} className="w-full h-full object-cover object-top group-hover/card:scale-105 transition duration-300" />
                  </div>
                ) : (
                  <div className="aspect-square bg-mist/30 flex items-center justify-center">
                    <ShoppingCart className="w-8 h-8 text-ink/20" />
                  </div>
                )}
                <div className="p-2.5">
                  <h3 className="font-semibold text-ink text-xs sm:text-sm truncate group-hover/card:text-primary-500 transition-colors">{group.design}</h3>
                  <p className="text-xs font-bold text-primary-500 mt-0.5">{formatPrice(activeProduct?.price ?? product.price)}</p>
                  <div className="flex items-center gap-1.5 mt-1">
                    {availableColours.map(c => (
                      <span key={c} className="w-3 h-3 rounded-full border border-mist" style={{ backgroundColor: COLOUR_HEX[c] || '#ccc' }} />
                    ))}
                    {totalStock === 0 && <span className="text-[9px] px-1 py-px rounded-full bg-accent-50 text-accent-500 font-medium ml-auto">Sold out</span>}
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Quick-view modal */}
      {expandedIndex !== null && expandedGroup && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" style={{ animation: 'storeFadeIn .15s ease' }}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setExpandedIndex(null)} />
          <div
            className="relative w-full sm:w-auto sm:max-w-2xl sm:mx-4 bg-white sm:rounded-2xl overflow-hidden shadow-2xl rounded-t-2xl"
            style={{ maxHeight: '92dvh', animation: 'storeSlideUp .25s ease-out' }}
          >
            {/* Close */}
            <button
              onClick={() => setExpandedIndex(null)}
              className="absolute top-3 right-3 z-20 w-8 h-8 rounded-full bg-black/30 hover:bg-black/50 backdrop-blur-sm text-white flex items-center justify-center transition"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex flex-col sm:flex-row overflow-y-auto sm:overflow-hidden" style={{ maxHeight: '92dvh' }}>
              {/* Image side */}
              <div className="sm:w-[55%] flex-shrink-0 bg-mist/30">
                <div className="p-3 sm:p-4 sm:h-full sm:flex sm:flex-col sm:justify-center">
                  {(() => {
                    const imgs = activeColourOption?.images.length ? activeColourOption.images
                      : expandedGroup.colours.find(c => c.images.length)?.images || activeProduct?.images || []
                    return imgs.length > 0 ? (
                      <ImageViewer images={imgs} alt={`${expandedGroup.design} ${activeColourOption?.colour || ''} T-shirt`} />
                    ) : (
                      <div className="aspect-square rounded-xl bg-mist/40 flex items-center justify-center">
                        <ShoppingCart className="w-10 h-10 text-ink/20" />
                      </div>
                    )
                  })()}
                </div>
              </div>

              {/* Details side */}
              <div className="sm:w-[45%] p-5 sm:p-6 flex flex-col justify-center gap-4 sm:overflow-y-auto sm:max-h-[92vh]">
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-ink">{expandedGroup.design}</h2>
                  <p className="text-xl font-bold text-primary-500 mt-1">{formatPrice(activeProduct?.price ?? product.price)}</p>
                  {isChildrenMode && <span className="inline-block mt-1 text-xs px-2 py-0.5 rounded-full bg-primary-50 text-primary-500 font-medium">Children</span>}
                </div>

                {/* Colour selector */}
                {expandedGroup.colours.length > 1 && (
                  <div>
                    <p className="text-sm font-medium text-ink/70 mb-2">Colour <span className="font-normal text-ink/40">— {selectedColour}</span></p>
                    <div className="flex flex-wrap gap-2">
                      {expandedGroup.colours.map(c => {
                        const isActive = selectedColour === c.colour
                        const colourStock = c.sizes.reduce((s, sz) => s + sz.stock, 0)
                        return (
                          <button
                            key={c.colour}
                            onClick={() => {
                              setSelectedColour(c.colour)
                              trackStoreEvent('colour_selected', { design: expandedGroup.design, colour: c.colour })
                              const currentSizeAvail = selectedSize && c.sizes.find(s => s.size === selectedSize && s.stock > 0)
                              if (!currentSizeAvail) {
                                const avail = c.sizes.find(s => s.stock > 0)
                                setSelectedSize(avail?.size || c.sizes[0]?.size || null)
                              }
                              setQuantity(1)
                            }}
                            disabled={colourStock === 0}
                            title={c.colour}
                            className={`w-10 h-10 rounded-full border-2 transition-all flex items-center justify-center ${
                              isActive
                                ? 'border-primary-500 ring-2 ring-primary-200 scale-110'
                                : colourStock > 0
                                  ? 'border-mist hover:border-ink/30 hover:scale-105'
                                  : 'border-mist/50 opacity-30 cursor-not-allowed'
                            }`}
                          >
                            <span className="w-7 h-7 rounded-full" style={{ backgroundColor: COLOUR_HEX[c.colour] || '#ccc' }} />
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Size selector (adults) / Age input (children) */}
                {isChildrenMode ? (
                  <div>
                    <p className="text-sm font-medium text-ink/70 mb-2">Child's Age</p>
                    <input
                      type="text"
                      value={childrenAge}
                      onChange={(e) => setChildrenAge(e.target.value)}
                      placeholder="e.g. 5 years"
                      className="w-full px-3 py-2.5 border-2 border-mist rounded-xl text-sm focus:outline-none focus:border-primary-500 transition"
                    />
                  </div>
                ) : activeColourOption && (
                  <div>
                    <p className="text-sm font-medium text-ink/70 mb-2">Size</p>
                    <div className="flex flex-wrap gap-2">
                      {activeColourOption.sizes.map(s => {
                        const isActive = selectedSize === s.size
                        const hasStock = s.stock > 0
                        return (
                          <button
                            key={s.size}
                            onClick={() => { setSelectedSize(s.size); setQuantity(1); trackStoreEvent('size_selected', { design: expandedGroup.design, size: s.size }) }}
                            disabled={!hasStock}
                            className={`w-12 h-12 rounded-xl border-2 text-sm font-semibold transition-all ${
                              isActive
                                ? 'border-primary-500 bg-primary-500 text-white shadow-md'
                                : hasStock
                                  ? 'border-mist text-ink/70 hover:border-primary-400 hover:bg-primary-50'
                                  : 'border-mist/50 text-ink/30 line-through cursor-not-allowed'
                            }`}
                          >
                            {s.size}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Quantity */}
                {selectedVariant && selectedVariant.stock > 0 && (
                  <div>
                    <p className="text-sm font-medium text-ink/70 mb-2">Quantity</p>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center border-2 border-mist rounded-xl overflow-hidden">
                        <button onClick={() => setQuantity(q => Math.max(1, q - 1))} className="px-3 py-2 hover:bg-mist/40 transition">
                          <Minus className="w-4 h-4 text-ink/50" />
                        </button>
                        <span className="text-sm font-bold w-10 text-center">{quantity}</span>
                        <button onClick={() => setQuantity(q => Math.min(selectedVariant.stock, q + 1))} className="px-3 py-2 hover:bg-mist/40 transition">
                          <Plus className="w-4 h-4 text-ink/50" />
                        </button>
                      </div>
                      <span className="text-xs text-ink/40">{selectedVariant.stock} in stock</span>
                    </div>
                  </div>
                )}

                {/* Add to Cart */}
                <button
                  onClick={addToCart}
                  disabled={!selectedVariant || selectedVariant.stock === 0 || (isChildrenMode && !childrenAge.trim())}
                  className="w-full py-3 bg-primary-500 text-white rounded-xl text-sm font-bold hover:bg-primary-600 active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-primary-200"
                >
                  <ShoppingCart className="w-4 h-4" />
                  {!selectedVariant || selectedVariant.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {cartDrawer}
    </div>
  )
}
