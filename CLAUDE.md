# Church Management System - Frontend

This file provides comprehensive guidance for Claude Code and developers working with this React-based church management system frontend.

## Project Overview

**Type**: React 18 SPA with TypeScript, Vite, and Tailwind CSS
**Purpose**: Modern, responsive church management dashboard and admin interface
**Total Components**: 296 TypeScript/TSX files
**Service Layer**: 6,593+ lines of API service code (30 service files)
**Routes**: 127 defined routes with lazy loading

**Tech Stack:**
- React 18.2 with TypeScript 5
- Vite 4.3.2 (build tool)
- Tailwind CSS 3.2.7 (styling)
- Zustand 4.3.6 (state management)
- React Router DOM 6.8.1 (routing)
- React Hook Form 7.43.5 + Zod 3.20.6 (forms & validation)
- Axios 1.3.4 (HTTP client)
- Framer Motion 10.0.1 (animations)
- Recharts 3.3.0 (charts)
- Lucide React 0.263.1 (icons)
- React Hot Toast 2.4.1 ✨ NEW (notifications)
- Vite PWA Plugin (offline support)

---

## Quick Start

```bash
# Install dependencies
npm install

# Run development server (http://localhost:5173)
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Run linting
npm run lint
```

### Environment Setup

Create `.env` file in root:

```env
VITE_API_BASE_URL=http://localhost:3000/api/v1
VITE_APP_NAME=Church Management System
```

For production:
```env
VITE_API_BASE_URL=https://your-production-api.com/api/v1
VITE_APP_NAME=Church Management System
```

---

## Architecture Overview

### Project Structure

```
src/
├── components/         # 29 component directories
│   ├── ui/             # 40 base UI components (Button, Card, Modal, etc.)
│   ├── forms/          # Form components (6 major forms)
│   ├── groups/         # Group management components
│   ├── finance/        # Finance/requisition components
│   └── [feature]/      # Feature-specific components
├── pages/              # 28 page directories (route-based)
│   ├── Members/        # Member management pages
│   ├── FirstTimers/    # First-timers management pages
│   ├── Groups/         # Groups management pages
│   ├── Events/         # Events management pages
│   ├── Finance/        # Finance/requisitions pages
│   ├── Library/        # Library management pages
│   ├── BulkEmail/      # Bulk email pages
│   └── [feature]/      # Other feature pages
├── services/           # 30 API service files (6,593 lines)
├── types/              # 11 TypeScript type definition files
├── schemas/            # 9 Zod validation schemas
├── contexts/           # 1 unified auth context
├── guards/             # 9 route/permission guards
├── hooks/              # 6 custom React hooks
├── utils/              # 8 utility modules
├── store/              # Zustand state management
├── constants/          # Theme and configuration
└── App.tsx             # Main app with routing (677 lines, 127 routes)
```

### Key Features (Fully Implemented)

✅ **Authentication & Authorization**
- JWT-based auth with token management
- Permission-based access control (RBAC)
- Role management with granular permissions
- Module access guards
- Protected routes

✅ **Members Management** (Complete - 2,043 lines in Members.tsx)
- Full CRUD operations
- Advanced filtering and search
- Bulk operations (import/export)
- Member analytics and reports
- Birthday tracking
- District/Unit assignments
- Service reports tracking

✅ **First Timers Management** (Complete - 2,213 lines in FirstTimers.tsx)
- Registration (public and internal)
- Follow-up workflow tracking
- Call reports management
- Message drafts system
- Status pipeline (New → Engaged → Ready → Member)
- Integration to members
- Advanced analytics

✅ **Groups Management** (Complete - 1,270 lines)
- Districts, Units, Ministries
- Leader assignments
- Member management within groups
- Hierarchical structure

✅ **Service Reports** (Complete - 943 lines)
- Attendance tracking
- Analytics and charts
- PDF generation (jsPDF)
- Export functionality

✅ **Finance Management** (Complete - 1,068 lines)
- Requisition system
- Approval workflow
- Disbursement tracking
- Public requisition forms
- Dynamic form fields

✅ **Events Management** (Complete - 1,359 lines)
- Event creation and management
- Public registration forms
- Event analytics
- Attendee tracking

✅ **Library Management** (Complete - 11 files)
- Book management
- Borrowing system
- Categories management
- Overdue tracking
- Member borrowing history

✅ **Bulk Email System** (Complete - 11 files)
- Email templates
- Campaign management
- Send history tracking
- Template editor

✅ **Inventory Management** (Complete)
- Item tracking
- Stock movements
- Low stock alerts
- Categories

✅ **Workers Training** (Complete)
- Cohort management
- Trainee assignment
- Public registration

✅ **Branch Management** (Complete)
- Multi-branch support
- Branch filtering
- Branch-specific data isolation

✅ **Audit System** (Complete - 668 lines)
- Audit logs
- Activity tracking
- Dashboard with analytics

---

## Getting Started for New Developers

### 1. Clone and Install

```bash
cd church-management-system-frontend
npm install
```

### 2. Configure Environment

Copy `.env` and update API URL:
```env
VITE_API_BASE_URL=http://localhost:3000/api/v1
```

### 3. Start Development Server

```bash
npm run dev
```

Navigate to: http://localhost:5173

### 4. Login

Default credentials (from backend seeder):
```
Email: admin@church.com
Password: admin123
```

---

## State Management (Zustand)

### Global Store

Located at `src/store/index.ts`:

```typescript
interface AppState {
  // User
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;

  // UI State
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;

  // Loading State
  loading: boolean;
  error: string | null;
  apiLoadingCount: number;
  isApiLoading: boolean;
  incrementApiLoading: () => void;
  decrementApiLoading: () => void;

  // Multi-Branch Support
  selectedBranch: Branch | null;
  branches: Branch[];
  setSelectedBranch: (branch: Branch | null) => void;
  setBranches: (branches: Branch[]) => void;
}
```

### Usage

```typescript
import { useAppStore } from '@/store';

function MyComponent() {
  const currentUser = useAppStore((state) => state.currentUser);
  const sidebarCollapsed = useAppStore((state) => state.sidebarCollapsed);
  const toggleSidebar = useAppStore((state) => state.toggleSidebar);

  return <div>...</div>;
}
```

### Persisted State

- `sidebarCollapsed` - Sidebar state persists across sessions
- `selectedBranch` - Branch selection persists

---

## Authentication & Authorization

### Auth Context

Located at `src/contexts/AuthContext-unified.tsx`. `useAuth()` gives the signed-in
user, `login` / `logout`, and the permission checks `hasPermission`,
`hasAnyPermission` and `hasAllPermissions` (see below). Permissions come from the
user's main role plus any additional roles.

### Role-based access (the rule)

Access is decided by permissions held through roles, and by nothing else. Never
show, hide or gate anything on `membershipStatus` (LXL, PASTOR, ...) or on a
role name. Check a permission. If a feature should be open to "all LXL members",
the backend gets a permission for it and that permission is added to the LXL
role; the frontend only ever asks "does this user hold the permission?".

```typescript
const { hasPermission, hasAnyPermission, hasAllPermissions } = useAuth();

if (hasPermission('my-group:view')) { /* ... */ }
if (hasAnyPermission(['members:view', 'first-timers:view'])) { /* ... */ }
```

Where permissions are applied:

- **Sidebar** (`src/components/Sidebar.tsx`): each item has a
  `requiredPermission`; items without it are not rendered.
- **Routes** (`src/components/ProtectedRoute.tsx`): `SECTION_MODULES` maps the
  first path segment to the permission modules that open it. Add an entry when
  you add a section.
- **Apps** (`src/pages/MyUnit/appRegistry.ts`): apps live in the Apps tab of
  My Group (not the sidebar). Everyone sees every app; those the user lacks the
  permission for are greyed out with a lock and a one-line description.
- **Inside pages**: `PermissionGuard` or `hasPermission` around buttons/sections.

`membershipStatus` may be displayed (a badge, a label) but must not decide access.

### Permission Guards

Located in `src/guards/`:

**PermissionGuard** - Granular permission checking:
```typescript
<PermissionGuard
  permissions={['members:create']}
  mode="any" // or "all"
  fallback={<AccessDenied />}
>
  <CreateMemberButton />
</PermissionGuard>
```

**Deprecated Guards** (⚠️ DO NOT USE — they gate on role names or status):
- `RoleGuard`
- `LeadershipGuard`
- `UnitTypeGuard`

---

## Routing

### Route Structure

Located in `src/App.tsx` (677 lines, 127 routes):

**Public Routes**:
- `/` - Landing page
- `/login` - Login page
- `/forgot-password` - Password reset
- `/visitor-registration/:branchSlug` - Public visitor registration
- `/requisition/:branchSlug` - Public requisition form
- `/event-registration/:slug` - Public event registration

**Protected Routes** (require authentication):
- `/dashboard` - Main dashboard
- `/members/*` - Member management (10+ routes)
- `/first-timers/*` - First-timers management (10+ routes)
- `/groups/*` - Groups management
- `/events/*` - Events management
- `/finance/*` - Finance/requisitions
- `/library/*` - Library management
- `/bulk-email/*` - Bulk email campaigns
- `/workers-training/*` - Workers training
- `/inventory/*` - Inventory management
- `/audit-logs` - Audit trail
- `/settings/*` - Settings
- `/users/*` - User management

### Lazy Loading

All major pages are lazy-loaded for performance:

```typescript
const Members = lazy(() => import('@/pages/Members/Members'));
const FirstTimers = lazy(() => import('@/pages/FirstTimers/FirstTimers'));
// ... etc
```

### Route Preloading

Common routes are preloaded after initial render (see `src/utils/routePreloader.ts`):

```typescript
preloadCommonRoutes(); // Preloads: dashboard, members, first-timers, groups
```

---

## API Services

### Service Layer Architecture

All API calls are centralized in `src/services/` (30 files, 6,593 lines).

**Core Services**:
- `api.ts` - Centralized Axios instance with interceptors
- `members-unified.ts` - Member management (198 lines)
- `first-timers.ts` - First-timers operations
- `groups.ts` - Groups/units/districts
- `service-reports.ts` - Service reporting
- `events.ts` - Events management
- `finance.ts` - Requisition system
- `library.ts` - Library operations
- `bulk-email.ts` - Email campaigns
- `inventory.ts` / `inventoryService.ts` - Inventory
- `audit.ts` / `auditLogService.ts` - Audit logs
- `workers-training.ts` - Training management
- `branches.ts` - Branch management
- `roles.ts` - Role management
- `permissions.ts` - Permission management
- `dashboard.ts` - Dashboard analytics

### Axios Instance (src/services/api.ts)

Features:
- ✅ Base URL configuration
- ✅ JWT token auto-injection
- ✅ Request/response interceptors
- ✅ Global loading state management
- ✅ Network error detection
- ✅ 401 auto-logout
- ✅ Error transformation

```typescript
import api from '@/services/api';

// GET request
const response = await api.get('/members');

// POST request
const response = await api.post('/members', data);

// With query params
const response = await api.get('/members', {
  params: { page: 1, limit: 20 }
});
```

### Service Usage Example

```typescript
import { getMembers, createMember } from '@/services/members-unified';

// Fetch members with filters
const data = await getMembers({
  page: 1,
  limit: 20,
  search: 'John',
  membershipStatus: 'MEMBER',
  district: 'district-id',
});

// Create member
const newMember = await createMember({
  firstName: 'John',
  lastName: 'Doe',
  email: 'john@example.com',
  // ... other fields
});
```

---

## Form Handling & Validation

### React Hook Form + Zod

All forms use React Hook Form with Zod validation schemas.

**Example Form**:

```typescript
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { memberSchema } from '@/schemas/memberSchema';

function MemberForm() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(memberSchema),
  });

  const onSubmit = async (data) => {
    try {
      await createMember(data);
      showToast.success('Member created successfully!');
    } catch (error) {
      showToast.error('Failed to create member');
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <input {...register('firstName')} />
      {errors.firstName && <span>{errors.firstName.message}</span>}

      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Submitting...' : 'Submit'}
      </button>
    </form>
  );
}
```

### Zod Schemas

Located in `src/schemas/` (9 schema files):

- `memberSchema.ts` - Member validation
- `firstTimerSchema.ts` - First-timer validation
- `groupSchema.ts` - Group validation
- `workersTrainingSchema.ts` - Training validation
- `librarySchema.ts` - Library validation
- `bulkEmailSchema.ts` - Email validation
- `publicFormSchemas.ts` - Public form validation

**Example Schema**:

```typescript
import { z } from 'zod';

export const memberSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Invalid email address').optional(),
  phone: z.string().regex(/^0\d{10}$/, 'Invalid Nigerian phone number').optional(),
  dateOfBirth: z.string().optional(),
  // Cross-field validation
}).refine((data) => {
  if (data.baptismDate && data.dateOfBirth) {
    return new Date(data.baptismDate) > new Date(data.dateOfBirth);
  }
  return true;
}, {
  message: 'Baptism date must be after birth date',
  path: ['baptismDate'],
});
```

---

## Toast Notifications ✨ NEW

### React Hot Toast Integration

**Setup** (already configured in `src/utils/toast.ts` and `App.tsx`):

```typescript
import { showToast } from '@/utils/toast';

// Usage
showToast.success('Operation successful!');
showToast.error('Something went wrong');
showToast.warning('Please check your input');
showToast.info('Information message');

// Legacy syntax (also supported)
showToast('success', 'Operation successful!');
showToast('Message with default info type');
```

### Custom Toast Configuration

Toasts appear at `top-right` with these durations:
- Success: 4 seconds
- Error: 5 seconds
- Warning: 4.5 seconds
- Info: 4 seconds

---

## UI Components

### Base UI Components (src/components/ui/)

**40 reusable components**:
- `Button` - Primary button component
- `Card` - Card container
- `Badge` - Status badges
- `Input` - Form input
- `Modal` - Modal dialog
- `Table` - Data table
- `LoadingSpinner` - Loading indicator
- `Skeleton` - Skeleton loaders
- `ProgressBar` - Progress indicators
- `SearchInput` - Search with debounce
- `ValidatedInput` - Input with validation
- `AnimatedInput` - Input with animations
- `FormField` - Form field wrapper
- `Toast` (structure exists, implementation uses react-hot-toast)

### Complex Components

**Large components** (>15KB):
- `BulkUploadModal` (16,482 bytes)
- `CallReportsSection` (16,110 bytes)
- `ExportFilterModal` (15,528 bytes)
- `AssignmentModal` (18,875 bytes)
- `FileUpload` (12,902 bytes)
- `DuplicateChecker`
- `FollowUpHistory`

### Usage Example

```typescript
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';

function MyComponent() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Card>
      <Button onClick={() => setIsOpen(true)}>
        Open Modal
      </Button>

      <Modal isOpen={isOpen} onClose={() => setIsOpen(false)}>
        <h2>Modal Content</h2>
      </Modal>
    </Card>
  );
}
```

---

## Styling (Tailwind CSS)

### Configuration

Located in `tailwind.config.js` (4,257 bytes):
- Custom breakpoints
- Custom colors and theme
- Dark mode support (class-based)
- Custom animations

### Usage

```typescript
// Responsive design
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
  {/* Cards */}
</div>

// Mobile-specific
<div className="block md:hidden">
  {/* Mobile only */}
</div>

// Desktop-specific
<div className="hidden md:block">
  {/* Desktop only */}
</div>

// Custom colors
<button className="bg-primary text-white hover:bg-primary-dark">
  Click Me
</button>
```

### Mobile Responsiveness

Patterns used throughout:
- Responsive grid layouts
- `md:hidden` / `hidden md:block` view switching
- Card-based mobile layouts
- Touch-friendly buttons
- Collapsible filters on mobile
- Responsive navigation drawer
- Mobile-optimized forms

---

## PWA Support

### Service Worker

Configured in `vite.config.ts` with vite-plugin-pwa:

Features:
- ✅ Offline support
- ✅ App install prompt
- ✅ Automatic updates
- ✅ Cache-first strategy for assets
- ✅ Network-first for API calls

### PWA Prompt

Component: `src/components/PWAPrompt.tsx`

Prompts users to install the app on supported devices.

### Offline Banner

Component: `src/components/OfflineBanner.tsx`

Shows banner when offline, hides when back online.

---

## Error Handling

### Error Boundary

Component: `src/components/ErrorBoundary.tsx`

Catches React rendering errors and displays fallback UI.

### API Error Handling

Centralized in `src/services/api.ts`:

```typescript
// Axios interceptor handles:
// - Network errors
// - 401 (auto-logout)
// - 403 (permission denied)
// - 500 (server errors)
// - Transforms errors to user-friendly messages
```

### Try-Catch Pattern

```typescript
async function fetchData() {
  try {
    setLoading(true);
    const data = await getMembers();
    setMembers(data);
  } catch (error) {
    showToast.error('Failed to fetch members');
    console.error('Error:', error);
  } finally {
    setLoading(false);
  }
}
```

---

## Performance Optimization

### Implemented Optimizations

1. **Lazy Loading**: All major pages lazy-loaded
2. **Route Preloading**: Common routes preloaded
3. **Code Splitting**: Automatic via Vite
4. **Image Optimization**: Cloudinary CDN
5. **Debounced Search**: Search inputs debounced (300ms)
6. **Virtual Scrolling**: For large lists (partially implemented)
7. **Memoization**: React.memo for expensive components
8. **PWA Caching**: Service worker caches assets

### Recommended Further Optimizations

1. **Virtual Scrolling**: Implement for 1000+ item lists
2. **Image Lazy Loading**: Add native lazy loading
3. **Bundle Analysis**: Use rollup-plugin-visualizer
4. **Tree Shaking**: Ensure unused code is removed
5. **Font Optimization**: Subset fonts, preload critical fonts

```bash
# Analyze bundle size
npm run build
npm run preview
```

---

## Testing

### Current State

⚠️ **NO TESTS** - Zero test files found

### Recommended Testing Setup

```bash
# Install testing libraries
npm install -D @testing-library/react @testing-library/jest-dom @testing-library/user-event vitest
```

**Test Example**:

```typescript
import { render, screen } from '@testing-library/react';
import { vi describe, it, expect } from 'vitest';
import { Button } from '@/components/ui/Button';

describe('Button', () => {
  it('renders button with text', () => {
    render(<Button>Click Me</Button>);
    expect(screen.getByText('Click Me')).toBeInTheDocument();
  });

  it('calls onClick when clicked', () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Click Me</Button>);
    screen.getByText('Click Me').click();
    expect(onClick).toHaveBeenCalledOnce();
  });
});
```

---

## Common Development Tasks

### Adding a New Page

1. **Create page component** (`src/pages/Feature/FeaturePage.tsx`):
```typescript
export default function FeaturePage() {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">Feature Page</h1>
    </div>
  );
}
```

2. **Add lazy import** in `App.tsx`:
```typescript
const FeaturePage = lazy(() => import('@/pages/Feature/FeaturePage'));
```

3. **Add route** in `App.tsx`:
```typescript
<Route
  path="/feature"
  element={
    <ProtectedRoute>
      <LazyPage>
        <FeaturePage />
      </LazyPage>
    </ProtectedRoute>
  }
/>
```

4. **Add to sidebar** (`src/components/Sidebar.tsx`): add an item to
   `menuGroups` with `requiredPermission: 'feature:view'`, and add the section
   to `SECTION_MODULES` in `ProtectedRoute.tsx`. If it is a tool rather than a
   core module, register it in `src/pages/MyUnit/appRegistry.ts` instead.

### Adding a New API Service

1. **Create service file** (`src/services/feature.service.ts`):
```typescript
import api from './api';

export interface Feature {
  id: string;
  name: string;
  // ... other fields
}

export async function getFeatures(params?: any) {
  const response = await api.get('/features', { params });
  return response.data;
}

export async function createFeature(data: Partial<Feature>) {
  const response = await api.post('/features', data);
  return response.data;
}

export async function updateFeature(id: string, data: Partial<Feature>) {
  const response = await api.patch(`/features/${id}`, data);
  return response.data;
}

export async function deleteFeature(id: string) {
  const response = await api.delete(`/features/${id}`);
  return response.data;
}
```

2. **Create types** (`src/types/feature.ts`):
```typescript
export interface Feature {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FeatureFormData {
  name: string;
  description?: string;
}
```

3. **Create Zod schema** (`src/schemas/featureSchema.ts`):
```typescript
import { z } from 'zod';

export const featureSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
});

export type FeatureFormData = z.infer<typeof featureSchema>;
```

---

## Known Issues & Improvements

### ✅ Recently Fixed

1. ✅ **Toast notifications** - Now fully functional with react-hot-toast

### ⚠️ High Priority Issues

1. **Excessive Console Logging** (50+ occurrences)
   - Found in: AuthContext, PermissionGuard, api.ts, service files
   - **Fix**: Remove or gate behind `import.meta.env.DEV`

2. **TypeScript 'any' Type Usage** (30+ instances)
   - Found in: Service files
   - **Fix**: Replace with proper interfaces

3. **No Unit Tests**
   - **Fix**: Add comprehensive test suite (Jest + React Testing Library)

### Medium Priority

4. **Deprecated Code Not Removed**
   - `members.ts` service (use `members-unified.ts`)
   - `RoleGuard`, `LeadershipGuard`, `UnitTypeGuard` (use `PermissionGuard`)
   - **Fix**: Remove deprecated files and update imports

5. **Large Component Files** (>2,000 lines)
   - `FirstTimers.tsx` (2,213 lines)
   - `Members.tsx` (2,043 lines)
   - `FirstTimerDetail.tsx` (1,725 lines)
   - **Fix**: Break into smaller sub-components

6. **Environment Configuration**
   - Production URL commented out in `.env`
   - Missing `.env.example` file
   - **Fix**: Create `.env.example` with documentation

7. **Hardcoded API URLs**
   - Some services bypass central config
   - **Fix**: Ensure all services use `import.meta.env.VITE_API_BASE_URL`

### Low Priority

8. **Mock Data Cleanup**
   - `src/utils/mockData.ts` used in some components
   - **Fix**: Remove or document purpose

9. **Component Decomposition**
   - Some forms exceed 1,300 lines
   - **Fix**: Extract reusable form sections

---

## Security Best Practices

### ✅ Implemented

1. JWT token storage in localStorage (with caching)
2. Protected routes with authentication
3. Permission-based access control
4. CORS configuration (backend)
5. Input validation with Zod
6. XSS protection via React's built-in escaping

### ⚠️ Security Considerations

1. **Token Storage**: localStorage is vulnerable to XSS
   - Current approach is acceptable for this use case
   - Consider httpOnly cookies for higher security requirements

2. **Console Logging**: May expose sensitive data
   - Remove in production builds

3. **Environment Variables**: Ensure no secrets in client-side env vars
   - Only use VITE_* prefixed vars for public data

---

## Build & Deployment

### Production Build

```bash
# Build for production
npm run build

# Output directory: dist/
# - Optimized assets
# - Minified JavaScript
- Compressed CSS
# - Service worker for PWA
```

### Preview Production Build

```bash
npm run preview
# Serves production build at http://localhost:4173
```

### Deployment Checklist

- [ ] Update `VITE_API_BASE_URL` to production API
- [ ] Remove console.log statements
- [ ] Test all critical user flows
- [ ] Verify PWA installation works
- [ ] Check mobile responsiveness
- [ ] Test offline functionality
- [ ] Verify all permissions work correctly
- [ ] Test file uploads
- [ ] Verify email notifications (toast)
- [ ] Check analytics/reporting features
- [ ] Test public forms (visitor registration, event registration)
- [ ] Verify PDF generation works
- [ ] Test CSV import/export
- [ ] Check all links and navigation
- [ ] Run Lighthouse audit
- [ ] Test on multiple browsers (Chrome, Firefox, Safari, Edge)

### Environment-Specific Configuration

```typescript
// Conditional logging
if (import.meta.env.DEV) {
  console.log('Debug info:', data);
}

// Feature flags
const ENABLE_BETA_FEATURES = import.meta.env.VITE_ENABLE_BETA === 'true';
```

---

## Troubleshooting

### API Connection Issues

```bash
# Check API is running
curl http://localhost:3000/api/v1/health

# Check .env configuration
cat .env | grep VITE_API_BASE_URL

# Check browser console for CORS errors
# Open DevTools > Console
```

### Build Errors

```bash
# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install

# Clear Vite cache
rm -rf node_modules/.vite
npm run dev
```

### Type Errors

```bash
# Check TypeScript errors
npx tsc --noEmit
```

### Permission Issues

1. Check user has required permission:
   - Open browser DevTools > Application > Local Storage
   - Look for cached permissions in `auth_permissions`

2. Clear cached permissions:
```typescript
localStorage.removeItem('auth_permissions');
// Refresh page to re-fetch permissions
```

---

## Code Style & Conventions

### ESLint Configuration

Located in `.eslintrc.json`:
- React Hooks rules enforced
- TypeScript recommended rules
- No unused vars (warn)

```bash
# Run linter
npm run lint

# Auto-fix issues
npm run lint -- --fix
```

### File Naming Conventions

- **Components**: PascalCase (`MemberForm.tsx`)
- **Hooks**: camelCase with `use` prefix (`useAuth.ts`)
- **Utils**: camelCase (`toast.ts`)
- **Types**: PascalCase (`member.ts` exports `Member` type)
- **Services**: camelCase (`members-unified.ts`)

### Component Structure

```typescript
// 1. Imports
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';

// 2. Types/Interfaces
interface MyComponentProps {
  title: string;
  onSave: () => void;
}

// 3. Component
export default function MyComponent({ title, onSave }: MyComponentProps) {
  // 4. Hooks
  const navigate = useNavigate();
  const [state, setState] = useState(0);

  // 5. Event handlers
  const handleClick = () => {
    setState(state + 1);
  };

  // 6. Effects
  React.useEffect(() => {
    // Effect logic
  }, []);

  // 7. Render
  return (
    <div>
      <h1>{title}</h1>
      <Button onClick={handleClick}>Click</Button>
    </div>
  );
}
```

---

## Recent Updates

### 2026-02-24

✨ **Toast Notification System Implemented**:
- Installed `react-hot-toast` library
- Updated `src/utils/toast.ts` to use react-hot-toast
- Added `<Toaster />` component to `App.tsx`
- All user feedback notifications now display properly
- Configured toast positions, durations, and styling
- Supports success, error, warning, and info toast types

**Impact**:
- ✅ Fixes critical UX issue where all notifications were only logged to console
- ✅ Users now receive visual feedback for all actions
- ✅ Improves overall user experience significantly

---

## Browser Support

### Supported Browsers

- Chrome/Edge (latest 2 versions)
- Firefox (latest 2 versions)
- Safari (latest 2 versions)
- Mobile Safari (iOS 13+)
- Chrome Mobile (Android 8+)

### PWA Support

- Chrome/Edge (Android, Desktop)
- Safari (iOS 11.3+, macOS)
- Samsung Internet
- Firefox (limited)

---

## Additional Resources

- [React Documentation](https://react.dev/)
- [Vite Documentation](https://vitejs.dev/)
- [Tailwind CSS Documentation](https://tailwindcss.com/)
- [React Router Documentation](https://reactrouter.com/)
- [React Hook Form Documentation](https://react-hook-form.com/)
- [Zod Documentation](https://zod.dev/)
- [Zustand Documentation](https://zustand-demo.pmnd.rs/)
- [React Hot Toast Documentation](https://react-hot-toast.com/)

---

**Last Updated**: December 31, 2026
**Version**: 1.0.0
**Maintainer**: Development Team
