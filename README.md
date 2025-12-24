# TrueStock - Inventory Management Platform

A modern, professional inventory management platform for managing products, warehouses, inventory tracking, and transactions.

## 🚀 Features

- **Dashboard** - Real-time analytics and key metrics
- **Products Management** - CRUD operations for products
- **Warehouses Management** - Manage warehouse locations
- **Inventory Tracking** - Track stock levels across warehouses
- **Transactions** - Record stock movements (in/out/transfer/adjustments)
- **Advanced Reports** - Product availability, warehouse utilization, and more

## 🛠️ Tech Stack

- **Runtime**: Node.js v22
- **Framework**: Express.js
- **Frontend**: Vanilla HTML5, CSS3, JavaScript ES6+
- **UI Template**: TableR Admin Template (CDN)
- **Backend API**: FastAPI (http://localhost:8000/api/v1)

## 📋 Prerequisites

- Node.js v22 or higher
- Backend API running on port 8000

## 🏃 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and update values:

```bash
cp .env.example .env
```

### 3. Start Development Server

```bash
npm run dev
```

The application will be available at: **http://localhost:9000**

## 📁 Project Structure

```
truestock-frontend/
├── docs/                           # Documentation
│   ├── client-guides/             # API client guides
│   └── implementation-guides/     # Phase-by-phase guides
├── public/                        # Static files
│   ├── assets/
│   │   ├── css/                  # Stylesheets
│   │   ├── js/
│   │   │   ├── core/            # Core utilities
│   │   │   └── modules/         # Feature modules
│   │   └── images/              # Images and icons
│   ├── index.html               # Dashboard
│   ├── products.html            # Products page
│   ├── warehouses.html          # Warehouses page
│   ├── inventory.html           # Inventory page
│   ├── transactions.html        # Transactions page
│   └── reports.html             # Reports page
├── src/
│   └── server.js                # Express server
├── .env                         # Environment variables
├── .gitignore                   # Git ignore rules
├── package.json                 # Dependencies
└── README.md                    # This file
```

## 🔧 Available Scripts

- `npm start` - Start production server
- `npm run dev` - Start development server with auto-reload
- `npm test` - Run tests (placeholder)

## 🌐 API Configuration

Backend API base URL is configured in `.env`:

```bash
API_BASE_URL=http://localhost:8000/api/v1
```

## 🎨 UI Features

- Responsive design (mobile, tablet, desktop)
- Dark Blue & White professional theme
- Client-side search, filter, sort, and pagination
- Toast notifications for user feedback
- Form validation (client + server-side)
- Loading states and error handling
- Keyboard shortcuts

## 📊 Key Pages

- **/** - Dashboard with analytics
- **/products.html** - Products management
- **/warehouses.html** - Warehouses management
- **/inventory.html** - Inventory tracking
- **/transactions.html** - Transaction history
- **/reports.html** - Advanced reports

## 🔒 Security

- Helmet.js for security headers
- CORS configuration
- Environment variable validation
- Input sanitization
- Error handling

## 📖 Documentation

- Implementation guides: `docs/client-guides/implementation-guides/`
- API documentation: `docs/openapi.json`

## 🐛 Troubleshooting

### Backend connection fails
- Verify backend is running on port 8000
- Check `API_BASE_URL` in `.env`
- Ensure CORS is enabled on backend

### Port already in use
- Change `PORT` in `.env` to different value
- Or stop the process using port 9000

## 📝 License

MIT License - see LICENSE file for details

## 👤 Author

Ramkumar

## 🙏 Acknowledgments

- TableR Admin Template
- Express.js Community
- Node.js Team
