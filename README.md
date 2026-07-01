# Hamad's Tank Blitz

**Battle Smart. Strike Fast.**

A premium HTML5 canvas tank game by **HAMAD STUDIOS**. This project has been modernized and refactored for production deployment on Firebase Hosting.

## Features
- **Fast-paced gameplay**: Tank battle against an AI enemy.
- **Power-ups**: Destroy rocks to uncover Shields, Speed boosts, and Rapid Fire.
- **Modern UI**: Glassmorphism aesthetic, responsive layout, and brand-consistent design.
- **PWA & SEO**: Installable as a Progressive Web App, optimized with meta tags.

## Folder Structure
```
tank-blitz/
├── index.html       # Entry point
├── css/
│   └── style.css    # Styles (Glassmorphism, Brand Colors)
├── js/
│   ├── main.js      # Game loop, state, UI logic
│   ├── entities.js  # Tank, Projectile, Rock, PowerUp, Particle classes
│   └── audio.js     # Web Audio API logic
├── icons/           # PWA Icons
└── ... (firebase configuration files)
```

## Installation & Development
1. Clone the repository.
2. Navigate to `tank-blitz/`.
3. Start a local server:
   ```bash
   python3 -m http.server 8000
   ```
4. Open `http://localhost:8000` in your browser.

## Firebase Deployment
This project is configured for automated deployments to Firebase Hosting via GitHub Actions.

To deploy manually:
1. Install Firebase CLI: `npm install -g firebase-tools`
2. Login to Firebase: `firebase login`
3. Deploy: `firebase deploy --only hosting`

## Controls
- **W, A, S, D / Arrows**: Move and Rotate
- **Spacebar**: Fire Missile

## Credits
- Developed by **HAMAD STUDIOS**
