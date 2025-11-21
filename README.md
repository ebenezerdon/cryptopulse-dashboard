# CryptoPulse Dashboard

CryptoPulse is a simple, beautiful, and responsive cryptocurrency dashboard that shows live prices, percent changes, market caps, volumes, and 7 day sparklines for the most popular tokens. It is a pure front-end app built by [Teda.dev](https://teda.dev), the AI app builder for everyday problems.

## Features
- Live prices from CoinGecko public API
- 1h, 24h, and 7d percent changes with color-coded indicators
- Search and client-side sorting for multiple columns
- Personal watchlist saved to your browser
- Auto-refresh with configurable intervals, plus manual refresh
- Compact, responsive table with horizontal scroll on small screens
- Accessible, keyboard-friendly controls and high contrast visuals

## Tech stack
- HTML5 + Tailwind CSS (CDN)
- jQuery 3.7.x for DOM and events
- Modular JavaScript: helpers, ui, and main entry
- No build steps, no servers required

## Local development
Just open `index.html` or `app.html` in a modern browser. No setup necessary.

## Files
- index.html: Marketing landing page with CTA
- app.html: Main dashboard application
- styles/main.css: Custom styles and animations
- scripts/helpers.js: Utilities, storage, formatting, sparkline, fetch
- scripts/ui.js: App logic, rendering, event handling
- scripts/main.js: App bootstrap
- assets/logo.svg: App logo

## Data source and notes
- Data is fetched from CoinGecko public API endpoint `coins/markets`. Rate limits may apply. Prices are for informational purposes only.
- If the API rate limit is hit or a network error occurs, the app will show a banner with an error message and a refresh control.

## Accessibility
- Keyboard navigable controls
- Semantic markup and readable font sizes
- WCAG-conscious contrast and visible focus states

## License
MIT
