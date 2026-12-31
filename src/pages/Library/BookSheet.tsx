import { useRef, useState } from 'react'
import { Globe, ImagePlus, Loader2, X } from 'lucide-react'
import { Sheet, field, fieldLabel, primaryButton, quietButton } from '@/components/ui/Kit'
import { libraryService, type Book, type BookCategory, type BookInput } from '@/services/library'
import { uploadService } from '@/services/upload'
import { showToast } from '@/utils/toast'
import { errorOf } from './parts'

const optional = <span className="font-normal text-gray-400">(optional)</span>

/** Add a book, or edit one. */
export default function BookSheet({
  campusId,
  categories,
  book,
  onClose,
  onSaved,
}: {
  campusId: string
  categories: BookCategory[]
  book?: Book
  onClose: () => void
  onSaved: (book: Book) => void
}) {
  const [title, setTitle] = useState(book?.title || '')
  const [author, setAuthor] = useState(book?.author || '')
  const [category, setCategory] = useState(book?.category?._id || '')
  const [quantity, setQuantity] = useState(String(book?.totalQuantity ?? 1))
  const [price, setPrice] = useState(book?.price ? String(book.price) : '')
  const [location, setLocation] = useState(book?.location || '')
  const [isbn, setIsbn] = useState(book?.isbn || '')
  const [publisher, setPublisher] = useState(book?.publisher || '')
  const [year, setYear] = useState(book?.publishedYear ? String(book.publishedYear) : '')
  const [description, setDescription] = useState(book?.description || '')
  const [cover, setCover] = useState(book?.coverImage || '')
  const [showOnWebsite, setShowOnWebsite] = useState(book?.showOnWebsite ?? false)
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const file = useRef<HTMLInputElement>(null)

  const out = book ? book.totalQuantity - book.availableQuantity : 0
  const n = Number(quantity)
  const problem = !title.trim()
    ? 'Enter the title'
    : !author.trim()
      ? 'Enter the author'
      : quantity === '' || !Number.isInteger(n) || n < 0
        ? 'Enter how many copies'
        : n < out
          ? `${out} ${out === 1 ? 'copy is' : 'copies are'} out on loan`
          : ''

  const pick = async (f?: File) => {
    if (!f) return
    if (!f.type.startsWith('image/')) return showToast.error('Choose an image file')
    if (f.size > 5 * 1024 * 1024) return showToast.error('The image must be under 5 MB')
    setUploading(true)
    try {
      const r: any = await uploadService.uploadImage(f, 'powerpoint/library')
      const url = r?.url || r?.data?.url
      if (!url) throw new Error('No URL returned')
      setCover(url)
    } catch (err) {
      showToast.error(errorOf(err, 'Could not upload the cover'))
    } finally {
      setUploading(false)
      if (file.current) file.current.value = ''
    }
  }

  const submit = async () => {
    if (problem || saving || uploading) return
    setSaving(true)
    const body: BookInput = {
      title: title.trim(),
      author: author.trim(),
      category: category || null,
      totalQuantity: n,
      price: price === '' ? null : Number(price),
      location: location.trim() || null,
      isbn: isbn.trim() || null,
      publisher: publisher.trim() || null,
      publishedYear: year === '' ? null : Number(year),
      description: description.trim() || null,
      coverImage: cover || null,
      showOnWebsite,
    }
    try {
      const saved = book ? await libraryService.updateBook(book._id, body) : await libraryService.createBook(campusId, body)
      showToast.success(book ? 'Book updated' : 'Book added')
      onSaved(saved)
    } catch (err) {
      showToast.error(errorOf(err, 'Could not save the book'))
      setSaving(false)
    }
  }

  return (
    <Sheet
      wide
      title={book ? `Edit ${book.title}` : 'Add a book'}
      hint={book ? undefined : 'One entry per title. Say how many copies the library owns.'}
      onClose={onClose}
      onSubmit={submit}
      footer={
        <>
          {problem && (title || author) && <p className="mr-auto self-center text-xs text-gray-500 dark:text-gray-400">{problem}</p>}
          <button type="button" onClick={onClose} className={quietButton}>Cancel</button>
          <button type="submit" disabled={!!problem || saving || uploading} className={primaryButton}>
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {book ? 'Save changes' : 'Add book'}
          </button>
        </>
      }
    >
      <div className="flex gap-3">
        <div className="flex-shrink-0">
          <input ref={file} type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
          <button
            type="button"
            onClick={() => file.current?.click()}
            aria-label={cover ? 'Change the cover' : 'Add a cover'}
            className="relative w-20 h-28 rounded-lg border border-dashed border-gray-300 dark:border-gray-600 overflow-hidden flex flex-col items-center justify-center gap-1 text-[11px] text-gray-500 dark:text-gray-400 hover:border-[#13A89E] hover:text-[#13A89E] transition"
          >
            {cover ? (
              <img src={cover} alt="" className="absolute inset-0 w-full h-full object-cover" />
            ) : uploading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <ImagePlus className="w-4 h-4" />
                Cover
              </>
            )}
          </button>
          {cover && (
            <button type="button" onClick={() => setCover('')} className="mt-1 w-20 inline-flex items-center justify-center gap-1 text-[11px] text-gray-500 hover:text-red-500">
              <X className="w-3 h-3" />
              Remove
            </button>
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-3">
          <div>
            <label htmlFor="book-title" className={fieldLabel}>Title</label>
            <input id="book-title" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} className={field} />
          </div>
          <div>
            <label htmlFor="book-author" className={fieldLabel}>Author</label>
            <input id="book-author" value={author} onChange={(e) => setAuthor(e.target.value)} maxLength={120} className={field} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div>
          <label htmlFor="book-copies" className={fieldLabel}>Copies owned</label>
          <input id="book-copies" type="number" min={out} step={1} inputMode="numeric" value={quantity} onChange={(e) => setQuantity(e.target.value)} className={field} />
        </div>
        <div>
          <label htmlFor="book-price" className={fieldLabel}>Price (₦) {optional}</label>
          <input id="book-price" type="number" min={0} step="any" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0" className={field} />
        </div>
        <div className="col-span-2 sm:col-span-1">
          <label htmlFor="book-category" className={fieldLabel}>Category</label>
          <select id="book-category" value={category} onChange={(e) => setCategory(e.target.value)} className={field}>
            <option value="">None</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>{c.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="book-about" className={fieldLabel}>About the book {optional}</label>
        <textarea
          id="book-about"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={2000}
          rows={3}
          className={`${field} h-auto py-2 resize-y`}
        />
      </div>

      <label
        className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition ${
          showOnWebsite ? 'border-[#13A89E]/40 bg-[#F3FAF9] dark:bg-teal-900/10' : 'border-gray-200 dark:border-gray-700'
        }`}
      >
        <input type="checkbox" checked={showOnWebsite} onChange={(e) => setShowOnWebsite(e.target.checked)} className="mt-0.5 accent-[#13A89E]" />
        <span className="min-w-0">
          <span className="flex items-center gap-1.5 text-sm font-medium text-gray-900 dark:text-white">
            <Globe className="w-3.5 h-3.5 text-[#13A89E]" />
            Show on the website
          </span>
          <span className="block text-[11px] text-gray-500 dark:text-gray-400">
            Visitors see the cover, title, author, description and whether a copy is available. A cover and a description make it look its best.
          </span>
        </span>
      </label>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="book-shelf" className={fieldLabel}>Shelf {optional}</label>
          <input id="book-shelf" value={location} onChange={(e) => setLocation(e.target.value)} maxLength={120} placeholder="e.g. Shelf B2" className={field} />
        </div>
        <div>
          <label htmlFor="book-isbn" className={fieldLabel}>ISBN {optional}</label>
          <input id="book-isbn" value={isbn} onChange={(e) => setIsbn(e.target.value)} maxLength={20} className={field} />
        </div>
        <div>
          <label htmlFor="book-publisher" className={fieldLabel}>Publisher {optional}</label>
          <input id="book-publisher" value={publisher} onChange={(e) => setPublisher(e.target.value)} maxLength={120} className={field} />
        </div>
        <div>
          <label htmlFor="book-year" className={fieldLabel}>Year {optional}</label>
          <input id="book-year" type="number" min={0} max={2200} step={1} inputMode="numeric" value={year} onChange={(e) => setYear(e.target.value)} className={field} />
        </div>
      </div>
    </Sheet>
  )
}
