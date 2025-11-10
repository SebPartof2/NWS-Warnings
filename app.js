// NWS Alerts Application
class NWSAlertsApp {
    constructor() {
        this.map = null;
        this.alerts = [];
        this.allAlerts = []; // Store all alerts for filtering
        this.localAlerts = []; // Store location-specific alerts
        this.markers = [];
        this.polygons = [];
        this.userLocationMarker = null;
        this.hasLocalAlerts = false;
        this.zoneCache = {}; // Cache for zone/county geometries
        this.US_STATES = {
            'AL': 'Alabama', 'AK': 'Alaska', 'AZ': 'Arizona', 'AR': 'Arkansas',
            'CA': 'California', 'CO': 'Colorado', 'CT': 'Connecticut', 'DE': 'Delaware',
            'FL': 'Florida', 'GA': 'Georgia', 'HI': 'Hawaii', 'ID': 'Idaho',
            'IL': 'Illinois', 'IN': 'Indiana', 'IA': 'Iowa', 'KS': 'Kansas',
            'KY': 'Kentucky', 'LA': 'Louisiana', 'ME': 'Maine', 'MD': 'Maryland',
            'MA': 'Massachusetts', 'MI': 'Michigan', 'MN': 'Minnesota', 'MS': 'Mississippi',
            'MO': 'Missouri', 'MT': 'Montana', 'NE': 'Nebraska', 'NV': 'Nevada',
            'NH': 'New Hampshire', 'NJ': 'New Jersey', 'NM': 'New Mexico', 'NY': 'New York',
            'NC': 'North Carolina', 'ND': 'North Dakota', 'OH': 'Ohio', 'OK': 'Oklahoma',
            'OR': 'Oregon', 'PA': 'Pennsylvania', 'RI': 'Rhode Island', 'SC': 'South Carolina',
            'SD': 'South Dakota', 'TN': 'Tennessee', 'TX': 'Texas', 'UT': 'Utah',
            'VT': 'Vermont', 'VA': 'Virginia', 'WA': 'Washington', 'WV': 'West Virginia',
            'WI': 'Wisconsin', 'WY': 'Wyoming', 'DC': 'District of Columbia',
            'AS': 'American Samoa', 'GU': 'Guam', 'MP': 'Northern Mariana Islands',
            'PR': 'Puerto Rico', 'VI': 'Virgin Islands'
        };
        this.init();
    }

    init() {
        this.initMap();
        this.setupEventListeners();
        this.populateStateFilter(); // Populate states first
        this.fetchAlerts();

        // Auto-refresh every 5 minutes
        setInterval(() => this.fetchAlerts(), 5 * 60 * 1000);
    }

    setupClearLocationButton() {
        document.getElementById('clearLocationBtn').addEventListener('click', () => {
            this.clearLocalAlerts();
        });
    }

    initMap() {
        // Initialize map centered on continental US
        this.map = L.map('map').setView([39.8283, -98.5795], 4);

        // Add OpenStreetMap tile layer
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
            maxZoom: 18
        }).addTo(this.map);
    }

    setupEventListeners() {
        document.getElementById('refreshBtn').addEventListener('click', () => {
            this.fetchAlerts();
        });

        document.getElementById('locateBtn').addEventListener('click', () => {
            this.locateUser();
        });

        document.getElementById('stateFilter').addEventListener('change', (e) => {
            this.filterByState(e.target.value);
        });

        document.getElementById('clearLocationBtn').addEventListener('click', () => {
            this.clearLocalAlerts();
        });

        // Mobile toggle for sidebar
        document.getElementById('mobileToggle').addEventListener('click', () => {
            this.toggleMobileSidebar();
        });

        // Modal close functionality
        const modal = document.getElementById('modal');
        const closeBtn = document.getElementsByClassName('close')[0];

        closeBtn.onclick = () => {
            modal.style.display = 'none';
        };

        window.onclick = (event) => {
            if (event.target == modal) {
                modal.style.display = 'none';
            }
        };
    }

    toggleMobileSidebar() {
        const sidebar = document.getElementById('sidebar');
        const toggle = document.getElementById('mobileToggle');

        sidebar.classList.toggle('mobile-open');

        // Update button icon
        if (sidebar.classList.contains('mobile-open')) {
            toggle.textContent = '✕';
            toggle.setAttribute('aria-label', 'Close alerts panel');
        } else {
            toggle.textContent = '📋';
            toggle.setAttribute('aria-label', 'Open alerts panel');
        }
    }

    async fetchAlerts(url = 'https://api.weather.gov/alerts/active', isLocalFetch = false) {
        try {
            const response = await fetch(url, {
                headers: {
                    'User-Agent': 'NWS-Alerts-Website (github.com/user/nws-warnings)'
                }
            });
            const data = await response.json();

            if (isLocalFetch) {
                // This is a location-specific fetch
                this.localAlerts = data.features || [];
                this.hasLocalAlerts = true;
                this.displayLocalAlerts();

                // Also fetch all alerts to show in the main section
                await this.fetchAllAlerts();
            } else {
                // This is the main alerts fetch
                this.alerts = data.features || [];
                this.allAlerts = this.alerts;
                this.updateStats();
                this.displayAlerts();
                this.displayAlertsOnMap();
            }

            document.getElementById('lastUpdated').textContent =
                new Date().toLocaleTimeString();
        } catch (error) {
            console.error('Error fetching alerts:', error);
            document.getElementById('alertsList').innerHTML =
                '<p class="error">Failed to load alerts. Please try again.</p>';
        }
    }

    async fetchAllAlerts() {
        try {
            const response = await fetch('https://api.weather.gov/alerts/active', {
                headers: {
                    'User-Agent': 'NWS-Alerts-Website (github.com/user/nws-warnings)'
                }
            });
            const data = await response.json();

            this.alerts = data.features || [];
            this.allAlerts = this.alerts;
            this.updateStats();
            this.displayAlerts();
            this.displayAlertsOnMap();
        } catch (error) {
            console.error('Error fetching all alerts:', error);
        }
    }

    async fetchAlertsForLocation(lat, lng) {
        const url = `https://api.weather.gov/alerts/active?point=${lat},${lng}`;
        await this.fetchAlerts(url, true);
    }

    updateStats() {
        document.getElementById('totalAlerts').textContent = this.alerts.length;
    }

    getSeverityColor(severity) {
        const colors = {
            'Extreme': '#ff0000',
            'Severe': '#ff8c00',
            'Moderate': '#ffd700',
            'Minor': '#4169e1',
            'Unknown': '#808080'
        };
        return colors[severity] || colors['Unknown'];
    }

    displayLocalAlerts() {
        const localSection = document.getElementById('localAlertsSection');
        const localAlertsList = document.getElementById('localAlertsList');

        if (this.localAlerts.length === 0) {
            localAlertsList.innerHTML = '<p class="no-alerts">No alerts for your location.</p>';
        } else {
            localAlertsList.innerHTML = this.localAlerts.map((alert, index) => {
                const props = alert.properties;
                const severity = props.severity || 'Unknown';
                const color = this.getSeverityColor(severity);

                return `
                    <div class="alert-item local-alert-item" data-local-index="${index}" style="border-left: 4px solid ${color};">
                        <div class="alert-header">
                            <span class="alert-event">${props.event || 'Unknown Event'}</span>
                            <span class="alert-severity" style="background: ${color};">${severity}</span>
                        </div>
                        <div class="alert-area">${props.areaDesc || 'Unknown Area'}</div>
                        <div class="alert-time">
                            ${props.onset ? new Date(props.onset).toLocaleString() : 'Time unknown'}
                        </div>
                    </div>
                `;
            }).join('');

            // Add click listeners to local alert items
            document.querySelectorAll('.local-alert-item').forEach(item => {
                item.addEventListener('click', () => {
                    const index = parseInt(item.dataset.localIndex);
                    this.showAlertDetails(this.localAlerts[index]);
                });
            });
        }

        localSection.style.display = 'block';
    }

    displayAlerts() {
        const alertsList = document.getElementById('alertsList');

        if (this.alerts.length === 0) {
            alertsList.innerHTML = '<p class="no-alerts">No active alerts at this time.</p>';
            return;
        }

        alertsList.innerHTML = this.alerts.map((alert, index) => {
            const props = alert.properties;
            const severity = props.severity || 'Unknown';
            const color = this.getSeverityColor(severity);

            return `
                <div class="alert-item" data-index="${index}" style="border-left: 4px solid ${color};">
                    <div class="alert-header">
                        <span class="alert-event">${props.event || 'Unknown Event'}</span>
                        <span class="alert-severity" style="background: ${color};">${severity}</span>
                    </div>
                    <div class="alert-area">${props.areaDesc || 'Unknown Area'}</div>
                    <div class="alert-time">
                        ${props.onset ? new Date(props.onset).toLocaleString() : 'Time unknown'}
                    </div>
                </div>
            `;
        }).join('');

        // Add click listeners to alert items
        document.querySelectorAll('#alertsList .alert-item').forEach(item => {
            item.addEventListener('click', () => {
                const index = parseInt(item.dataset.index);
                this.showAlertDetails(this.alerts[index]);
            });
        });
    }

    clearLocalAlerts() {
        this.localAlerts = [];
        this.hasLocalAlerts = false;
        document.getElementById('localAlertsSection').style.display = 'none';

        // Remove user location marker
        if (this.userLocationMarker) {
            this.map.removeLayer(this.userLocationMarker);
            this.userLocationMarker = null;
        }

        // Reset view to show all US
        this.map.setView([39.8283, -98.5795], 4);
    }

    async fetchZoneGeometry(zoneId) {
        // Check cache first
        if (this.zoneCache[zoneId]) {
            return this.zoneCache[zoneId];
        }

        try {
            const response = await fetch(`https://api.weather.gov/zones/forecast/${zoneId}`, {
                headers: {
                    'User-Agent': 'NWS-Alerts-Website (github.com/user/nws-warnings)'
                }
            });

            if (!response.ok) {
                // Try county zones if forecast zone fails
                const countyResponse = await fetch(`https://api.weather.gov/zones/county/${zoneId}`, {
                    headers: {
                        'User-Agent': 'NWS-Alerts-Website (github.com/user/nws-warnings)'
                    }
                });

                if (!countyResponse.ok) {
                    return null;
                }

                const countyData = await countyResponse.json();
                this.zoneCache[zoneId] = countyData.geometry;
                return countyData.geometry;
            }

            const data = await response.json();
            this.zoneCache[zoneId] = data.geometry;
            return data.geometry;
        } catch (error) {
            console.error(`Error fetching zone ${zoneId}:`, error);
            return null;
        }
    }

    drawAlertGeometry(alert, index, geometry, drawnCount, skippedCount) {
        const props = alert.properties;
        const color = this.getSeverityColor(props.severity);

        try {
            if (geometry.type === 'Polygon') {
                // Draw polygon for the alert area
                geometry.coordinates.forEach((ring, ringIndex) => {
                    try {
                        const coordinates = ring.map(coord => [coord[1], coord[0]]);

                        const polygon = L.polygon(coordinates, {
                            color: color,
                            fillColor: color,
                            fillOpacity: 0.3,
                            weight: 2
                        }).addTo(this.map);

                        polygon.bindPopup(this.createPopupContent(props));
                        polygon.on('click', () => this.showAlertDetails(alert));

                        this.polygons.push(polygon);
                        drawnCount++;
                    } catch (err) {
                        console.error(`Error drawing polygon ring ${ringIndex} for alert ${index}:`, err);
                        skippedCount++;
                    }
                });
            } else if (geometry.type === 'MultiPolygon') {
                // Handle multiple polygons
                geometry.coordinates.forEach((polyCoords, polyIndex) => {
                    try {
                        const allRings = polyCoords.map(ring =>
                            ring.map(coord => [coord[1], coord[0]])
                        );

                        const polygon = L.polygon(allRings, {
                            color: color,
                            fillColor: color,
                            fillOpacity: 0.3,
                            weight: 2
                        }).addTo(this.map);

                        polygon.bindPopup(this.createPopupContent(props));
                        polygon.on('click', () => this.showAlertDetails(alert));

                        this.polygons.push(polygon);
                        drawnCount++;
                    } catch (err) {
                        console.error(`Error drawing multipolygon ${polyIndex} for alert ${index}:`, err);
                        skippedCount++;
                    }
                });
            } else if (geometry.type === 'GeometryCollection') {
                // Handle geometry collections
                geometry.geometries.forEach((geom, geomIndex) => {
                    try {
                        if (geom.type === 'Polygon') {
                            const coordinates = geom.coordinates[0].map(coord => [coord[1], coord[0]]);
                            const polygon = L.polygon(coordinates, {
                                color: color,
                                fillColor: color,
                                fillOpacity: 0.3,
                                weight: 2
                            }).addTo(this.map);

                            polygon.bindPopup(this.createPopupContent(props));
                            polygon.on('click', () => this.showAlertDetails(alert));
                            this.polygons.push(polygon);
                            drawnCount++;
                        } else if (geom.type === 'MultiPolygon') {
                            geom.coordinates.forEach(polyCoords => {
                                const coordinates = polyCoords[0].map(coord => [coord[1], coord[0]]);
                                const polygon = L.polygon(coordinates, {
                                    color: color,
                                    fillColor: color,
                                    fillOpacity: 0.3,
                                    weight: 2
                                }).addTo(this.map);

                                polygon.bindPopup(this.createPopupContent(props));
                                polygon.on('click', () => this.showAlertDetails(alert));
                                this.polygons.push(polygon);
                                drawnCount++;
                            });
                        }
                    } catch (err) {
                        console.error(`Error drawing geometry collection item ${geomIndex} for alert ${index}:`, err);
                        skippedCount++;
                    }
                });
            } else {
                console.warn(`Alert ${index} has unsupported geometry type: ${geometry.type}`);
                skippedCount++;
            }
        } catch (err) {
            console.error(`Error processing alert ${index} (${props.event}):`, err, geometry);
            skippedCount++;
        }

        return { drawnCount, skippedCount };
    }

    async displayAlertsOnMap(prioritizeLocal = false) {
        // Clear existing markers and polygons
        this.markers.forEach(marker => this.map.removeLayer(marker));
        this.polygons.forEach(polygon => this.map.removeLayer(polygon));
        this.markers = [];
        this.polygons = [];

        let drawnCount = 0;
        let skippedCount = 0;
        let nullGeometryCount = 0;
        let zoneFetchCount = 0;

        // First pass: Draw all alerts that already have geometry (fast)
        console.log('Phase 1: Drawing alerts with existing geometry...');
        for (const [index, alert] of this.alerts.entries()) {
            if (alert.geometry) {
                const result = this.drawAlertGeometry(alert, index, alert.geometry, drawnCount, skippedCount);
                drawnCount = result.drawnCount;
                skippedCount = result.skippedCount;
            }
        }
        console.log(`Phase 1 complete: ${drawnCount} polygons drawn`);

        // Second pass: Fetch zones for alerts without geometry
        const alertsWithNullGeometry = this.alerts.filter(a => !a.geometry && a.properties.geocode?.UGC);
        if (alertsWithNullGeometry.length === 0) {
            console.log(`Map display complete: ${drawnCount} polygons drawn, ${skippedCount} skipped out of ${this.alerts.length} total alerts`);
            return;
        }

        console.log(`Phase 2: Fetching zone geometries for ${alertsWithNullGeometry.length} alerts...`);

        // Separate alerts into local (priority) and others
        let alertsToFetch = alertsWithNullGeometry;

        if (prioritizeLocal && this.hasLocalAlerts && this.localAlerts.length > 0) {
            // Create a Set of local alert IDs for quick lookup
            const localAlertIds = new Set(this.localAlerts.map(a => a.id));

            // Partition alerts into local and non-local
            const localAlerts = alertsToFetch.filter(a => localAlertIds.has(a.id));
            const otherAlerts = alertsToFetch.filter(a => !localAlertIds.has(a.id));

            // Process local alerts first, then others
            alertsToFetch = [...localAlerts, ...otherAlerts];
            console.log(`Prioritizing ${localAlerts.length} local alerts, then ${otherAlerts.length} others`);
        }

        for (const alert of alertsToFetch) {
            const props = alert.properties;
            const index = this.alerts.indexOf(alert);
            let geometry = null;
            const color = this.getSeverityColor(props.severity);

            nullGeometryCount++;

            // Try to fetch geometry from zone/county codes
            const ugcCodes = props.geocode.UGC;
            for (const ugcCode of ugcCodes) {
                const zoneGeometry = await this.fetchZoneGeometry(ugcCode);
                if (zoneGeometry) {
                    geometry = zoneGeometry;
                    zoneFetchCount++;
                    console.log(`Fetched zone geometry for ${ugcCode} (${props.event})`);

                    // Draw the geometry immediately after fetching
                    const result = this.drawAlertGeometry(alert, index, geometry, drawnCount, skippedCount);
                    drawnCount = result.drawnCount;
                    skippedCount = result.skippedCount;
                    break; // Use first successful geometry
                }
            }

            if (!geometry) {
                console.warn(`Alert ${index} (${props.event}) has null geometry and no zone data available`);
            }
        }

        console.log(`Map display complete: ${drawnCount} polygons drawn, ${skippedCount} skipped, ${nullGeometryCount} null geometries (${zoneFetchCount} fetched from zones) out of ${this.alerts.length} total alerts`);
    }

    createPopupContent(props) {
        return `
            <div class="popup-content">
                <strong>${props.event || 'Unknown Event'}</strong><br>
                <em>${props.areaDesc || 'Unknown Area'}</em><br>
                <span style="color: ${this.getSeverityColor(props.severity)};">
                    ${props.severity || 'Unknown'} Severity
                </span>
            </div>
        `;
    }

    showAlertDetails(alert) {
        const props = alert.properties;
        const modal = document.getElementById('modal');
        const modalBody = document.getElementById('modalBody');

        modalBody.innerHTML = `
            <h2>${props.event || 'Unknown Event'}</h2>
            <div class="detail-section">
                <h3>Severity</h3>
                <span class="alert-severity" style="background: ${this.getSeverityColor(props.severity)};">
                    ${props.severity || 'Unknown'}
                </span>
            </div>
            <div class="detail-section">
                <h3>Area</h3>
                <p>${props.areaDesc || 'Unknown Area'}</p>
            </div>
            <div class="detail-section">
                <h3>Time</h3>
                <p><strong>Onset:</strong> ${props.onset ? new Date(props.onset).toLocaleString() : 'Unknown'}</p>
                <p><strong>Expires:</strong> ${props.expires ? new Date(props.expires).toLocaleString() : 'Unknown'}</p>
            </div>
            <div class="detail-section">
                <h3>Description</h3>
                <p>${props.description || 'No description available.'}</p>
            </div>
            <div class="detail-section">
                <h3>Instructions</h3>
                <p>${props.instruction || 'No instructions provided.'}</p>
            </div>
            ${props.response ? `
                <div class="detail-section">
                    <h3>Recommended Response</h3>
                    <p>${props.response}</p>
                </div>
            ` : ''}
        `;

        modal.style.display = 'block';
    }

    async locateUser() {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                async (position) => {
                    const lat = position.coords.latitude;
                    const lng = position.coords.longitude;

                    this.map.setView([lat, lng], 8);

                    // Remove existing user location marker if any
                    if (this.userLocationMarker) {
                        this.map.removeLayer(this.userLocationMarker);
                    }

                    // Create custom icon HTML for location marker
                    const locationIcon = L.divIcon({
                        className: 'custom-location-marker',
                        html: `
                            <div class="location-marker-wrapper">
                                <div class="location-marker-pin"></div>
                                <div class="location-marker-pulse"></div>
                            </div>
                        `,
                        iconSize: [40, 40],
                        iconAnchor: [20, 40],
                        popupAnchor: [0, -40]
                    });

                    this.userLocationMarker = L.marker([lat, lng], {
                        icon: locationIcon
                    })
                        .addTo(this.map)
                        .bindPopup('You are here - Fetching local alerts...')
                        .openPopup();

                    // Fetch alerts for this location
                    await this.fetchAlertsForLocation(lat, lng);

                    // Update all alerts display with local priority
                    await this.displayAlertsOnMap(true);

                    this.userLocationMarker.setPopupContent(
                        `You are here<br><strong>${this.localAlerts.length}</strong> alert(s) for your location`
                    );
                },
                (error) => {
                    alert('Unable to get your location: ' + error.message);
                }
            );
        } else {
            alert('Geolocation is not supported by your browser.');
        }
    }

    populateStateFilter() {
        const select = document.getElementById('stateFilter');
        const currentValue = select.value;

        // Clear existing options and add "All States"
        select.innerHTML = '<option value="">All States</option>';

        // Add all US states alphabetically
        Object.keys(this.US_STATES).sort().forEach(stateCode => {
            const option = document.createElement('option');
            option.value = stateCode;
            option.textContent = `${stateCode} - ${this.US_STATES[stateCode]}`;
            select.appendChild(option);
        });

        select.value = currentValue;
    }

    filterByState(state) {
        if (!state) {
            // Show all alerts - restore from allAlerts
            this.alerts = this.allAlerts;
            this.updateStats();
            this.displayAlerts();
            this.displayAlertsOnMap();
            return;
        }

        // Filter alerts by state from the full list
        const filtered = this.allAlerts.filter(alert => {
            const areaDesc = alert.properties.areaDesc || '';
            const geocode = alert.properties.geocode;

            // Check in area description
            if (areaDesc.includes(state)) {
                return true;
            }

            // Also check in geocode.UGC for state codes
            if (geocode && geocode.UGC) {
                return geocode.UGC.some(code => code.startsWith(state));
            }

            return false;
        });

        // Update alerts array with filtered results
        this.alerts = filtered;

        this.displayAlerts();
        this.displayAlertsOnMap();

        // Update total count with filtered count
        document.getElementById('totalAlerts').textContent =
            `${filtered.length} (of ${this.allAlerts.length})`;
    }
}

// Initialize the app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new NWSAlertsApp();
});
