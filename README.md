# 👶 Baby Tracker PWA

A beautiful, mobile-friendly Progressive Web App for tracking your baby's daily activities - feedings, diaper changes, sleep patterns, and growth milestones.

## Features

- 🍼 **Feeding Tracker** - Log bottle, breast, and solid feedings with amounts and duration
- 🧷 **Diaper Tracker** - Track wet, dirty, and mixed diapers
- 😴 **Sleep Tracker** - Record sleep sessions with quality ratings
- 📏 **Growth Tracker** - Track weight, height, and head circumference
- 📊 **Statistics Dashboard** - View daily summaries at a glance
- 📱 **PWA Support** - Install on your phone like a native app
- 🌙 **Dark Mode** - Beautiful dark theme that's easy on the eyes

## Tech Stack

- **Backend**: Python Flask
- **Database**: MongoDB Atlas
- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **PWA**: Service Worker for offline support

## Setup

### 1. Install Python Dependencies

```bash
python -m pip install -r requirements.txt
```

### 2. Configure Environment

The `.env` file is already configured with your MongoDB Atlas connection string.

### 3. Run the Application

```bash
python app.py
```

The app will be available at `http://localhost:5000`

### 4. Install as PWA

On your mobile device:
1. Open `http://your-ip:5000` in Chrome/Safari
2. Tap "Add to Home Screen" from the browser menu
3. The app will appear on your home screen like a native app!

## API Endpoints

### Babies
- `GET /api/babies` - List all babies
- `POST /api/babies` - Create a baby
- `GET /api/babies/:id` - Get a baby
- `DELETE /api/babies/:id` - Delete a baby

### Feedings
- `GET /api/babies/:id/feedings` - List feedings
- `POST /api/babies/:id/feedings` - Log a feeding
- `DELETE /api/feedings/:id` - Delete a feeding

### Diapers
- `GET /api/babies/:id/diapers` - List diapers
- `POST /api/babies/:id/diapers` - Log a diaper change
- `DELETE /api/diapers/:id` - Delete a diaper record

### Sleep
- `GET /api/babies/:id/sleep` - List sleep records
- `POST /api/babies/:id/sleep` - Log sleep
- `PUT /api/sleep/:id` - Update sleep record
- `DELETE /api/sleep/:id` - Delete sleep record

### Growth
- `GET /api/babies/:id/growth` - List growth records
- `POST /api/babies/:id/growth` - Log growth measurements
- `DELETE /api/growth/:id` - Delete growth record

### Statistics
- `GET /api/babies/:id/stats` - Get dashboard statistics

## License

MIT
