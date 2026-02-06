# Frontend - DSR/WSR Hierarchy System

React-based frontend application for the DSR/WSR hierarchy management system.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- pnpm (recommended) or npm

### Installation

1. **Install dependencies:**
   ```bash
   pnpm install
   ```

2. **Set up environment variables:**
   ```bash
   cp .env.example .env
   # Edit .env with your backend API URL
   ```

3. **Start development server:**
   ```bash
   pnpm dev
   ```

   Application will be available at `http://localhost:3000`

## 📁 Project Structure

```
frontend/
├── src/
│   ├── components/          # React components
│   │   ├── analytics/       # Analytics and reporting components
│   │   ├── common/          # Shared/common components
│   │   ├── layout/          # Layout components (sidebar, header)
│   │   ├── notifications/   # Notification components
│   │   ├── search/          # Search functionality
│   │   ├── team/           # Team management components
│   │   └── ui/             # Base UI components
│   ├── contexts/           # React contexts
│   │   ├── AuthContext.tsx      # Authentication state
│   │   ├── HierarchyContext.tsx # Hierarchy management
│   │   └── ThemeContext.tsx     # Theme management
│   ├── hooks/              # Custom React hooks
│   │   ├── useAutosave.ts       # Auto-save functionality
│   │   ├── useHierarchyEnforcement.ts # Hierarchy rules
│   │   └── useKeyboardShortcuts.ts    # Keyboard shortcuts
│   ├── lib/                # Utility libraries
│   │   ├── admin-access-control.ts    # Admin access logic
│   │   ├── hierarchy-enforcement.ts   # Hierarchy enforcement
│   │   ├── submission-compliance.ts   # Compliance tracking
│   │   └── utils.ts                   # General utilities
│   ├── pages/              # Page components
│   │   ├── AdminAssignments.tsx   # Assignment management
│   │   ├── AdminAudit.tsx         # Audit management
│   │   ├── AdminHealth.tsx        # System health
│   │   ├── AdminUsers.tsx         # User management
│   │   ├── Analytics.tsx          # Analytics dashboard
│   │   ├── Approvals.tsx          # Report approvals
│   │   ├── ComplianceDashboard.tsx # Compliance metrics
│   │   ├── Dashboard.tsx          # Main dashboard
│   │   ├── DSRForm.tsx           # DSR creation/editing
│   │   ├── DSRList.tsx           # DSR listing
│   │   ├── Login.tsx             # Authentication
│   │   ├── Search.tsx            # Search functionality
│   │   ├── Settings.tsx          # User settings
│   │   ├── Team.tsx              # Team management
│   │   ├── WSRForm.tsx           # WSR creation/editing
│   │   └── WSRList.tsx           # WSR listing
│   ├── types/              # TypeScript type definitions
│   └── test/               # Test files
├── components/             # Additional shared components
├── hooks/                  # Additional hooks
├── lib/                    # Additional utilities
├── public/                 # Static assets
├── styles/                 # Global styles
└── app/                    # Next.js app directory (if applicable)
```

## 🛠️ Available Scripts

```bash
# Development
pnpm dev          # Start development server
pnpm build        # Build for production
pnpm preview      # Preview production build
pnpm test         # Run tests
pnpm lint         # Run ESLint
pnpm type-check   # Run TypeScript checks
```

## 🔧 Configuration

### Environment Variables

Create a `.env` file in the frontend directory:

```env
# API Configuration
VITE_API_BASE_URL=http://localhost:3001/api
VITE_API_VERSION=v1

# Application Configuration
VITE_APP_NAME=DSR/WSR System
VITE_APP_VERSION=1.0.0

# Feature Flags
VITE_ENABLE_ANALYTICS=true
VITE_ENABLE_NOTIFICATIONS=true
```

### Build Configuration

The application uses Vite for building and development. Configuration is in `vite.config.ts`.

Key features:
- TypeScript support
- Path aliases (`@/` for `src/`)
- Hot module replacement
- Optimized production builds

## 🎨 Styling

- **Framework**: Tailwind CSS
- **Components**: shadcn/ui
- **Icons**: Lucide React
- **Responsive**: Mobile-first design

### Theme Configuration

The application supports light/dark themes managed through `ThemeContext`. Theme preferences are persisted in localStorage.

## 🔐 Security Features

### Frontend Security Measures
- **No Business Logic**: All business rules enforced on backend
- **Input Sanitization**: XSS prevention on all user inputs
- **Secure API Communication**: HTTPS only in production
- **Token Management**: Secure JWT storage and refresh
- **Route Protection**: Authentication required for all protected routes

### Access Control
- **Role-Based UI**: Different interfaces for different user roles
- **Assignment-Based Visibility**: UI respects hierarchy assignments
- **Permission Checks**: All actions validated with backend
- **Audit Trail**: User actions logged for compliance

## 📱 Features

### Core Functionality
- **Dashboard**: Overview of reports and assignments
- **DSR Management**: Create, edit, submit daily reports
- **WSR Management**: Create, edit, submit weekly reports
- **Report Approval**: Review and approve subordinate reports
- **Team Management**: View team hierarchy and assignments

### Admin Features
- **User Management**: Create, edit, deactivate users
- **Assignment Management**: Configure reporting hierarchies
- **Audit Dashboard**: View system audit logs
- **Compliance Monitoring**: Track submission compliance
- **System Health**: Monitor application health

### User Experience
- **Auto-save**: Automatic saving of draft reports
- **Keyboard Shortcuts**: Efficient navigation and actions
- **Search**: Global search across reports and users
- **Notifications**: Real-time updates and alerts
- **Responsive Design**: Works on desktop, tablet, and mobile

## 🧪 Testing

```bash
# Run all tests
pnpm test

# Run tests in watch mode
pnpm test:watch

# Run tests with coverage
pnpm test:coverage

# Run specific test file
pnpm test src/components/DSRForm.test.tsx
```

### Testing Strategy
- **Unit Tests**: Component and utility function tests
- **Integration Tests**: Feature workflow tests
- **E2E Tests**: Full user journey tests (if configured)

## 🚀 Deployment

### Production Build

```bash
# Build for production
pnpm build

# Preview production build locally
pnpm preview
```

### Deployment Options

1. **Static Hosting** (Netlify, Vercel, GitHub Pages)
   - Build the app: `pnpm build`
   - Deploy the `dist` folder

2. **Docker Deployment**
   ```dockerfile
   FROM node:18-alpine
   WORKDIR /app
   COPY package*.json ./
   RUN npm ci --only=production
   COPY dist ./dist
   EXPOSE 3000
   CMD ["npm", "run", "preview"]
   ```

3. **CDN Deployment**
   - Upload `dist` folder to CDN
   - Configure proper MIME types
   - Set up proper caching headers

### Environment-Specific Configuration

- **Development**: Hot reloading, source maps, debug tools
- **Staging**: Production build with debug info
- **Production**: Optimized build, error tracking, analytics

## 🔍 Troubleshooting

Common issues and solutions are documented in [ROUTING_TROUBLESHOOTING.md](./ROUTING_TROUBLESHOOTING.md).

### Common Issues

1. **Routing Issues**: Restart dev server after route changes
2. **Build Errors**: Check TypeScript errors and dependencies
3. **API Connection**: Verify backend URL in environment variables
4. **Authentication**: Clear localStorage and cookies if login issues

## 📚 Additional Documentation

- [Routing Troubleshooting](./ROUTING_TROUBLESHOOTING.md)
- [Component Documentation](./src/components/README.md)
- [API Integration Guide](../docs/API_INTEGRATION.md)

## 🤝 Contributing

1. Follow the existing code style and patterns
2. Add tests for new components and features
3. Update documentation for significant changes
4. Use TypeScript strictly (no `any` types)
5. Follow the component structure conventions

### Code Style
- Use functional components with hooks
- Prefer composition over inheritance
- Keep components small and focused
- Use proper TypeScript types
- Follow naming conventions (PascalCase for components, camelCase for functions)