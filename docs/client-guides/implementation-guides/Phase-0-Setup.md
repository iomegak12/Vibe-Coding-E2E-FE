# Phase 0: Project Setup & Infrastructure

## Overview

This phase establishes the foundational infrastructure for the front-end application. We'll set up the project structure, configuration files, Docker containerization, Git configuration, and all necessary documentation.

**Duration**: ~1-2 hours  
**Complexity**: Low  
**Dependencies**: None

---

## Objectives

✅ Initialize Node.js project with package.json  
✅ Create folder structure  
✅ Configure Git with .gitignore  
✅ Set up environment variable management  
✅ Create Dockerfile with multi-stage build  
✅ Configure Docker Compose  
✅ Write project documentation  
✅ Add MIT license  

---

## File Checklist

- [ ] `package.json` - Node.js project configuration
- [ ] `package-lock.json` - Dependency lock file
- [ ] `.gitignore` - Git ignore patterns
- [ ] `.dockerignore` - Docker ignore patterns
- [ ] `.env` - Local environment variables (not committed)
- [ ] `.env.example` - Environment variable template
- [ ] `.env.docker` - Docker-specific environment variables
- [ ] `Dockerfile` - Multi-stage Docker build
- [ ] `docker-compose.yml` - Docker Compose configuration
- [ ] `README.md` - Project documentation
- [ ] `CONTRIBUTING.md` - Contribution guidelines
- [ ] `CHANGELOG.md` - Version history
- [ ] `LICENSE` - MIT License
- [ ] Folder structure created

---

## Step-by-Step Implementation

### Step 1: Initialize Node.js Project

Create `package.json`:

```json
{
  "name": "inventory-management-frontend",
  "version": "0.1.0",
  "description": "Front-end web application for Inventory Management System",
  "main": "src/server.js",
  "scripts": {
    "start": "node src/server.js",
    "dev": "node --watch src/server.js",
    "docker:build": "docker build -t inventory-frontend:latest .",
    "docker:run": "docker run -p 9000:9000 --env-file .env.docker inventory-frontend:latest",
    "docker:compose": "docker-compose up --build",
    "docker:compose:down": "docker-compose down"
  },
  "keywords": [
    "inventory",
    "management",
    "express",
    "vanilla-js",
    "frontend"
  ],
  "author": "Ramkumar",
  "license": "MIT",
  "engines": {
    "node": ">=22.0.0"
  },
  "dependencies": {
    "compression": "^1.7.4",
    "dotenv": "^16.4.5",
    "express": "^4.21.2",
    "helmet": "^8.0.0",
    "morgan": "^1.10.0"
  },
  "devDependencies": {
    "nodemon": "^3.1.9"
  }
}
```

**Key Points**:
- **Scripts**: Development and Docker commands
- **Engines**: Requires Node.js v22+
- **Dependencies**: Express, compression, security, logging
- **Dev mode**: Uses Node.js `--watch` flag (built-in in v22)

---

### Step 2: Create Folder Structure

```bash
mkdir -p public/assets/css
mkdir -p public/assets/js/lib
mkdir -p public/assets/js/core
mkdir -p public/assets/js/modules
mkdir -p public/assets/images
mkdir -p src/config
mkdir -p src/middleware
mkdir -p docs/client-guides/implementation-guides
```

**Folder Purposes**:
- `public/` - Static files served to browser
- `public/assets/css/` - Stylesheets
- `public/assets/js/lib/` - Third-party libraries
- `public/assets/js/core/` - Core application utilities
- `public/assets/js/modules/` - Feature-specific modules
- `public/assets/images/` - Images, icons, logos
- `src/` - Server-side code
- `src/config/` - Configuration management
- `src/middleware/` - Express middleware

---

### Step 3: Create `.gitignore`

```gitignore
# Node.js
node_modules/
npm-debug.log*
yarn-debug.log*
yarn-error.log*
package-lock.json

# Environment variables
.env
.env.local
.env.*.local

# Logs
logs/
*.log

# OS files
.DS_Store
Thumbs.db

# IDE
.vscode/
.idea/
*.sublime-project
*.sublime-workspace
*.swp
*.swo

# Build outputs
dist/
build/
*.tgz

# Docker
.docker/

# Temporary files
tmp/
temp/
*.tmp

# Coverage reports
coverage/
.nyc_output/

# Debug
.debug/
```

---

### Step 4: Create `.dockerignore`

```dockerignore
# Node.js
node_modules/
npm-debug.log*

# Git
.git/
.gitignore
.github/

# Documentation
README.md
CONTRIBUTING.md
CHANGELOG.md
docs/

# Environment files (we'll copy specific ones)
.env
.env.local
.env.*.local

# IDE
.vscode/
.idea/

# OS files
.DS_Store
Thumbs.db

# Docker
Dockerfile
docker-compose.yml
.dockerignore

# Temporary files
tmp/
temp/
*.tmp

# Logs
logs/
*.log

# Coverage
coverage/
```

---

### Step 5: Create Environment Files

#### `.env.example` (Template - Committed to Git)

```bash
# ===========================================
# Inventory Management Frontend Configuration
# ===========================================

# Server Configuration
NODE_ENV=development
PORT=9000
HOST=0.0.0.0

# Backend API Configuration
BACKEND_API_URL=http://localhost:8000
BACKEND_API_PREFIX=/api/v1
BACKEND_API_TIMEOUT=30000

# API Retry Configuration
API_RETRY_COUNT=3
API_RETRY_DELAY=1000
API_RETRY_EXPONENTIAL_BACKOFF=true

# Logging Configuration
LOG_LEVEL=info
LOG_FORMAT=combined

# Compression
ENABLE_COMPRESSION=true

# Security
ENABLE_HELMET=true

# Application Settings
APP_NAME=Inventory Management System
APP_VERSION=0.1.0
```

#### `.env` (Local Development - NOT Committed)

Copy from `.env.example`:
```bash
cp .env.example .env
```

Edit values as needed for local development.

#### `.env.docker` (Docker - Committed to Git)

```bash
# ===========================================
# Docker Environment Configuration
# ===========================================

# Server Configuration
NODE_ENV=production
PORT=9000
HOST=0.0.0.0

# Backend API Configuration
BACKEND_API_URL=http://localhost:8000
BACKEND_API_PREFIX=/api/v1
BACKEND_API_TIMEOUT=30000

# API Retry Configuration
API_RETRY_COUNT=3
API_RETRY_DELAY=1000
API_RETRY_EXPONENTIAL_BACKOFF=true

# Logging Configuration
LOG_LEVEL=info
LOG_FORMAT=combined

# Compression
ENABLE_COMPRESSION=true

# Security
ENABLE_HELMET=true

# Application Settings
APP_NAME=Inventory Management System
APP_VERSION=0.1.0
```

**Note**: In production, you'd override `BACKEND_API_URL` to point to actual backend service.

---

### Step 6: Create Dockerfile (Multi-Stage Build)

```dockerfile
# ===========================================
# Stage 1: Builder
# ===========================================
FROM node:22-alpine AS builder

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies (including devDependencies for build)
RUN npm ci --only=production && \
    npm cache clean --force

# ===========================================
# Stage 2: Runtime
# ===========================================
FROM node:22-alpine

# Set labels
LABEL maintainer="Ramkumar"
LABEL description="Inventory Management Frontend Application"
LABEL version="0.1.0"

# Create app user (non-root)
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Set working directory
WORKDIR /app

# Copy dependencies from builder
COPY --from=builder --chown=nodejs:nodejs /app/node_modules ./node_modules

# Copy application code
COPY --chown=nodejs:nodejs src ./src
COPY --chown=nodejs:nodejs public ./public
COPY --chown=nodejs:nodejs package*.json ./

# Switch to non-root user
USER nodejs

# Expose port
EXPOSE 9000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD node -e "require('http').get('http://localhost:9000/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Start application
CMD ["node", "src/server.js"]
```

**Key Features**:
- **Multi-stage build** for smaller image size
- **Non-root user** for security
- **Alpine Linux** for minimal footprint
- **Health check** for container orchestration
- **Optimized layers** for caching

**Expected Image Size**: ~120-150MB

---

### Step 7: Create `docker-compose.yml`

```yaml
services:
  frontend:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: inventory-frontend
    env_file:
      - .env.docker
    ports:
      - "9000:9000"
    restart: unless-stopped
    networks:
      - inventory-network
    healthcheck:
      test: ["CMD", "node", "-e", "require('http').get('http://localhost:9000/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"]
      interval: 30s
      timeout: 3s
      retries: 3
      start_period: 5s

networks:
  inventory-network:
    driver: bridge
```

**Key Features**:
- **No version** (Docker Compose v2 format)
- **Configuration from `.env.docker`**
- **Custom network** for future multi-service setup
- **Health check** for monitoring
- **Restart policy** for reliability

---

### Step 8: Create `README.md`

```markdown
# Inventory Management System - Frontend

A professional web-based front-end application for managing inventory, products, warehouses, and transactions.

## 🚀 Features

- **Dashboard**: Real-time analytics and key metrics
- **Product Management**: CRUD operations for electronic products
- **Warehouse Management**: Multi-location warehouse administration
- **Inventory Tracking**: Stock levels across warehouses
- **Transactions**: Stock-in, stock-out, transfers, adjustments
- **Reports & Analytics**: Comprehensive reporting suite

## 🛠️ Technology Stack

- **Runtime**: Node.js v22
- **Framework**: Express.js
- **Frontend**: Vanilla HTML5, CSS3, JavaScript (ES6+)
- **UI Template**: TableR Admin Template
- **Containerization**: Docker & Docker Compose

## 📋 Prerequisites

- Node.js 22.x or higher
- Docker & Docker Compose (optional)
- Access to Inventory Management API (backend)

## 🏃 Quick Start

### Local Development

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd Vibe-Coding-E2E-FE
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment**
   ```bash
   cp .env.example .env
   # Edit .env with your settings
   ```

4. **Start development server**
   ```bash
   npm run dev
   ```

5. **Access application**
   ```
   http://localhost:9000
   ```

### Docker Deployment

1. **Using Docker Compose (Recommended)**
   ```bash
   docker-compose up --build
   ```

2. **Using Docker directly**
   ```bash
   # Build image
   npm run docker:build

   # Run container
   npm run docker:run
   ```

3. **Access application**
   ```
   http://localhost:9000
   ```

## 🔧 Configuration

All configuration is managed through environment variables. See `.env.example` for available options.

### Key Configuration Options

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `9000` |
| `BACKEND_API_URL` | Backend API URL | `http://localhost:8000` |
| `API_RETRY_COUNT` | API retry attempts | `3` |
| `NODE_ENV` | Environment mode | `development` |

## 📁 Project Structure

```
Vibe-Coding-E2E-FE/
├── public/              # Static files (HTML, CSS, JS, images)
│   ├── assets/
│   │   ├── css/        # Stylesheets
│   │   ├── js/         # Client-side JavaScript
│   │   └── images/     # Images and icons
│   └── *.html          # HTML pages
├── src/                 # Server-side code
│   ├── config/         # Configuration
│   ├── middleware/     # Express middleware
│   └── server.js       # Entry point
├── docs/                # Documentation
├── Dockerfile           # Docker configuration
├── docker-compose.yml   # Docker Compose configuration
└── package.json         # Node.js dependencies
```

## 🧪 Available Scripts

- `npm start` - Start production server
- `npm run dev` - Start development server with watch mode
- `npm run docker:build` - Build Docker image
- `npm run docker:run` - Run Docker container
- `npm run docker:compose` - Start with Docker Compose
- `npm run docker:compose:down` - Stop Docker Compose

## 🌐 API Integration

This front-end connects to the Inventory Management API. Ensure the backend is running and accessible.

**Default Backend URL**: `http://localhost:8000/api/v1`

Configure via `BACKEND_API_URL` in `.env` file.

## 🎨 UI Theme

- **Template**: TableR Admin Template (Free Tier)
- **Color Scheme**: Professional Dark Blue & White
- **Design**: Clean, modern, responsive
- **Icons**: TableR Icons

## 🤝 Contributing

Please read [CONTRIBUTING.md](CONTRIBUTING.md) for details on our code of conduct and the process for submitting pull requests.

## 📝 Changelog

See [CHANGELOG.md](CHANGELOG.md) for version history and changes.

## 📄 License

This project is licensed under the MIT License - see [LICENSE](LICENSE) file for details.

## 👤 Author

**Ramkumar**

## 🐛 Known Issues

None at this time.

## 🚧 Roadmap

- [x] Phase 0: Project setup
- [ ] Phase 1: Express server & TableR integration
- [ ] Phase 2: Dashboard & analytics
- [ ] Phase 3: Products management
- [ ] Phase 4: Warehouses management
- [ ] Phase 5: Inventory management
- [ ] Phase 6: Transactions management
- [ ] Phase 7: Advanced reports

## 📞 Support

For issues and questions, please open an issue on GitHub.

---

**Built with ❤️ using Node.js and vanilla JavaScript**
```

---

### Step 9: Create `CONTRIBUTING.md`

```markdown
# Contributing to Inventory Management Frontend

Thank you for considering contributing to this project! We welcome contributions from everyone.

## 🤝 Code of Conduct

By participating in this project, you agree to maintain a respectful and inclusive environment for all contributors.

## 🚀 Getting Started

### Prerequisites

- Node.js 22.x or higher
- Git
- Basic knowledge of HTML, CSS, JavaScript, Express.js
- Familiarity with REST APIs

### Setting Up Development Environment

1. Fork the repository
2. Clone your fork:
   ```bash
   git clone https://github.com/YOUR_USERNAME/Vibe-Coding-E2E-FE.git
   cd Vibe-Coding-E2E-FE
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Create `.env` from template:
   ```bash
   cp .env.example .env
   ```
5. Start development server:
   ```bash
   npm run dev
   ```

## 📝 How to Contribute

### Reporting Bugs

1. Check if the bug has already been reported in Issues
2. If not, create a new issue with:
   - Clear, descriptive title
   - Steps to reproduce
   - Expected vs actual behavior
   - Screenshots (if applicable)
   - Environment details (Node version, OS, browser)

### Suggesting Enhancements

1. Check if the enhancement has already been suggested
2. Create a new issue with:
   - Clear description of the enhancement
   - Use cases and benefits
   - Possible implementation approach

### Pull Requests

1. **Create a feature branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **Make your changes**
   - Follow code style guidelines
   - Write clean, documented code
   - Add comments for complex logic

3. **Test your changes**
   - Test locally
   - Verify all existing functionality works
   - Test in different browsers

4. **Commit your changes**
   ```bash
   git commit -m "feat: add new feature description"
   ```

5. **Push to your fork**
   ```bash
   git push origin feature/your-feature-name
   ```

6. **Open a Pull Request**
   - Provide clear description
   - Reference related issues
   - Include screenshots for UI changes

## 💻 Code Style Guidelines

### JavaScript

- Use ES6+ syntax
- Use `const` by default, `let` when reassignment needed
- Avoid `var`
- Use arrow functions for callbacks
- Use async/await for asynchronous code
- Add JSDoc comments for functions
- Use meaningful variable and function names

**Example**:
```javascript
/**
 * Fetches products from the API with retry logic
 * @param {Object} filters - Filter criteria
 * @param {number} filters.skip - Number of records to skip
 * @param {number} filters.limit - Maximum records to return
 * @returns {Promise<Array>} Array of product objects
 */
async function fetchProducts(filters = {}) {
    const { skip = 0, limit = 100 } = filters;
    // Implementation
}
```

### HTML

- Use semantic HTML5 elements
- Include ARIA attributes for accessibility
- Use 2-space indentation
- Keep nesting minimal

### CSS

- Use BEM methodology for custom classes
- Use CSS variables for theming
- Mobile-first approach
- Consistent naming conventions

**Example**:
```css
/* Block */
.product-card { }

/* Element */
.product-card__title { }

/* Modifier */
.product-card--featured { }
```

## 🌿 Branch Naming Convention

- `feature/` - New features
- `fix/` - Bug fixes
- `docs/` - Documentation updates
- `refactor/` - Code refactoring
- `test/` - Test additions/updates
- `chore/` - Maintenance tasks

**Examples**:
- `feature/add-product-search`
- `fix/inventory-calculation-error`
- `docs/update-api-documentation`

## 📋 Commit Message Convention

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <subject>

<body>

<footer>
```

**Types**:
- `feat` - New feature
- `fix` - Bug fix
- `docs` - Documentation
- `style` - Formatting, missing semicolons, etc.
- `refactor` - Code restructuring
- `test` - Adding tests
- `chore` - Maintenance

**Examples**:
```
feat(products): add search functionality

fix(api-client): resolve retry logic timeout issue

docs(readme): update installation instructions
```

## ✅ Pull Request Checklist

Before submitting a pull request, ensure:

- [ ] Code follows project style guidelines
- [ ] All new features are documented
- [ ] Changes are tested locally
- [ ] No console errors or warnings
- [ ] Commit messages follow convention
- [ ] Branch is up-to-date with main
- [ ] PR description is clear and complete

## 🧪 Testing

Currently, testing is manual. Future phases will include automated testing.

### Manual Testing Checklist

- [ ] Test in Chrome, Firefox, Safari, Edge
- [ ] Test responsive design (mobile, tablet, desktop)
- [ ] Verify all forms validate correctly
- [ ] Check API error handling
- [ ] Test navigation and user flows

## 📚 Documentation

- Update README.md for user-facing changes
- Update implementation guides for architectural changes
- Add inline comments for complex logic
- Update CHANGELOG.md

## 🔍 Code Review Process

1. Maintainer reviews PR
2. Feedback provided if changes needed
3. Contributor addresses feedback
4. Once approved, PR is merged

## ❓ Questions?

If you have questions, feel free to:
- Open an issue for discussion
- Reach out to maintainers

## 📜 License

By contributing, you agree that your contributions will be licensed under the MIT License.

---

Thank you for contributing! 🎉
```

---

### Step 10: Create `CHANGELOG.md`

```markdown
# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Planned
- Dashboard with analytics
- Products management
- Warehouses management
- Inventory management
- Transactions management
- Reports & analytics

## [0.1.0] - 2025-12-23

### Added
- Initial project setup
- Project structure and folder organization
- Docker configuration with multi-stage build
- Docker Compose setup
- Environment variable management (.env, .env.example, .env.docker)
- Git configuration (.gitignore, .dockerignore)
- Project documentation (README.md, CONTRIBUTING.md)
- MIT License
- Package.json with dependencies
- Implementation guides for phased development

### Changed
- N/A (Initial release)

### Deprecated
- N/A

### Removed
- N/A

### Fixed
- N/A

### Security
- Non-root user in Docker container
- Helmet.js for security headers
- Environment variable isolation

---

## Version History Format

### Types of Changes
- **Added** - New features
- **Changed** - Changes in existing functionality
- **Deprecated** - Soon-to-be removed features
- **Removed** - Removed features
- **Fixed** - Bug fixes
- **Security** - Security fixes

### Version Number Format
- **MAJOR** - Incompatible API changes
- **MINOR** - Backwards-compatible functionality
- **PATCH** - Backwards-compatible bug fixes

---

[Unreleased]: https://github.com/yourusername/inventory-frontend/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/yourusername/inventory-frontend/releases/tag/v0.1.0
```

---

### Step 11: Create `LICENSE` (MIT)

```text
MIT License

Copyright (c) 2025 Ramkumar

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## Verification Steps

After completing Phase 0, verify:

### 1. File Structure
```bash
# Check all files exist
ls -la

# Verify folder structure
tree -L 3
```

### 2. Git Configuration
```bash
# Initialize Git (if not already done)
git init

# Verify .gitignore works
git status
# Should not see node_modules, .env, etc.
```

### 3. Environment Variables
```bash
# Verify .env.example is complete
cat .env.example

# Create local .env
cp .env.example .env
```

### 4. Docker Configuration
```bash
# Validate Dockerfile syntax
docker build -t test-build .

# Validate docker-compose.yml
docker-compose config
```

### 5. Node.js Setup
```bash
# Install dependencies
npm install

# Verify installation
npm list --depth=0
```

---

## Common Issues & Solutions

### Issue 1: Docker Build Fails
**Solution**: Ensure Docker daemon is running and you have sufficient disk space.

### Issue 2: Port 9000 Already in Use
**Solution**: Change `PORT` in `.env` or stop the conflicting service.

### Issue 3: Node.js Version Mismatch
**Solution**: Install Node.js v22+ using nvm:
```bash
nvm install 22
nvm use 22
```

### Issue 4: Permission Denied (Docker)
**Solution**: Add user to docker group or use sudo (not recommended for production).

---

## Next Steps

Once Phase 0 is complete:

1. ✅ Verify all files are created
2. ✅ Test Docker build
3. ✅ Commit initial setup to Git
4. ➡️ Proceed to **Phase 1: Express Server & TableR Integration**

---

## Phase Navigation

- **Previous**: [Phase 0 - Overview](./00-Overview.md)
- **Current**: Phase 0 - Setup ✅
- **Next**: [Phase 1 - Express Server & TableR Integration](./Phase-1-Express-TableR.md)

---

**Foundation complete! Ready to build the server! 🏗️**
