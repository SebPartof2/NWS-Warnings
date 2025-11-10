# NWS Weather Alerts

A real-time weather alerts visualization website using the National Weather Service API and Leaflet maps.

## Features

- **Interactive Map**: Display active weather alerts on a Leaflet map with color-coded severity levels
- **Real-time Data**: Fetches current alerts from the NWS API
- **Alert Details**: Click on any alert to view detailed information including:
  - Event type and severity
  - Affected areas
  - Time information (onset and expiration)
  - Full description and instructions
- **Geolocation**: Find weather alerts near your current location
- **State Filtering**: Filter alerts by state
- **Auto-refresh**: Alerts automatically update every 5 minutes
- **Responsive Design**: Works on desktop and mobile devices

## Severity Levels

Alerts are color-coded by severity:

- 🔴 **Extreme** (Red) - Extraordinary threat to life or property
- 🟠 **Severe** (Orange) - Significant threat to life or property
- 🟡 **Moderate** (Yellow) - Possible threat to life or property
- 🔵 **Minor** (Blue) - Minimal threat to life or property
- ⚪ **Unknown** (Gray) - Severity not specified

## Installation

1. Clone this repository:
   ```bash
   git clone <repository-url>
   cd NWS-Warnings
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Run the development server:
   ```bash
   npm start
   ```

4. Open your browser and navigate to:
   ```
   http://localhost:8080
   ```

## Alternative Setup (No Build Tools)

You can also run this directly without installing dependencies:

1. Simply open `index.html` in your web browser
2. The application will work directly since all dependencies are loaded via CDN

## Usage

### Viewing Alerts

- Active alerts are displayed both in the sidebar list and as colored polygons on the map
- The map shows the geographic areas affected by each alert
- Click on any alert (in the list or on the map) to view detailed information

### Controls

- **🔄 Refresh Alerts**: Manually refresh the alerts data
- **📍 My Location**: Center the map on your current location
- **State Filter**: Filter alerts by selecting a specific state

### Map Interaction

- Zoom in/out using the map controls or mouse wheel
- Pan by clicking and dragging the map
- Click on colored alert areas to see a popup with basic information
- Click the popup or alert item for full details in a modal

## API Information

This application uses the [National Weather Service API](https://www.weather.gov/documentation/services-web-api):

- **Endpoint**: `https://api.weather.gov/alerts/active`
- **No API key required**
- **Rate limits**: Please be respectful of NWS servers

## Technologies Used

- **HTML5/CSS3/JavaScript** (Vanilla JS, no framework required)
- **Leaflet.js** - Interactive mapping library
- **OpenStreetMap** - Map tile provider
- **NWS API** - Weather alerts data source

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Mobile browsers (iOS Safari, Chrome Mobile)

## Development

The project structure is simple:

```
NWS-Warnings/
├── index.html      # Main HTML file
├── app.js          # Application logic
├── styles.css      # Styling
├── package.json    # Project configuration
└── README.md       # Documentation
```

## Contributing

Feel free to submit issues or pull requests to improve the application.

## License

MIT License - See LICENSE file for details

## Disclaimer

This application is for informational purposes only. Always refer to official National Weather Service communications for life-safety decisions.

## Resources

- [National Weather Service API Documentation](https://www.weather.gov/documentation/services-web-api)
- [Leaflet Documentation](https://leafletjs.com/reference.html)
- [OpenStreetMap](https://www.openstreetmap.org/)
