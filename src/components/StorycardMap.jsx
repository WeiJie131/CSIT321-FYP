import { useEffect, useState, useRef } from "react";
import {
    MapContainer,
    TileLayer,
    CircleMarker,
    Circle,
    Popup,
    useMap
} from "react-leaflet";

import {
    getStorycardLocations,
    getNearbyStorycardLocations
} from "../services/storycardService";

import { Link } from "react-router-dom";
import { latLng } from "leaflet";

import "leaflet/dist/leaflet.css";
import "../styles/StorycardMap.css";


// Automatically adjust the map to fit all recorded locations
function FitMap({ locations }) {
    const map = useMap();

    useEffect(() => {
        const positions = locations.map(location => [
            location.latitude,
            location.longitude
        ]);

        if (positions.length === 1) {
            map.setView(positions[0], 18);
        } else if (positions.length > 1) {
            map.fitBounds(positions, {
                padding: [30, 30],
                maxZoom: 20
            });
        }
    }, [locations, map]);

    return null;
}


function StorycardMap({ storycardId, name }) {
    const [locations, setLocations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [nearbyLocations, setNearbyLocations] = useState([]);
    const [nearbyError, setNearbyError] = useState("");
    const [userLocation, setUserLocation] = useState(null);
    const [locationEnabled, setLocationEnabled] = useState(false);
    const [locationMessage, setLocationMessage] = useState("");

    const mapRef = useRef(null);

    useEffect(() => {
        const controller = new AbortController();

        async function loadLocations() {
            setLoading(true);
            setError("");
            setLocations([]);

            try {
                const data = await getStorycardLocations(
                    storycardId,
                    controller.signal
                );

                if (!controller.signal.aborted) {
                    setLocations(data);
                }
            } catch (err) {
                if (!controller.signal.aborted) {
                    setError(err.message);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        loadLocations();

        return () => controller.abort();

    }, [storycardId]);

    useEffect(() => {
        const controller = new AbortController();

        async function loadNearbyLocations() {
            setNearbyLocations([]);
            setNearbyError("");

            try {
                const data = await getNearbyStorycardLocations(
                    storycardId,
                    controller.signal
                );

                if (!controller.signal.aborted) {
                    setNearbyLocations(data);
                }

            } catch (err) {
                if (!controller.signal.aborted) {
                    setNearbyError(err.message);
                }
            }
        }

        loadNearbyLocations();

        return () => controller.abort();

    }, [storycardId]);

    useEffect(() => {
        if (!locationEnabled) return;

        const watchId = navigator.geolocation.watchPosition(

            (position) => {
                setUserLocation({
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude,
                    accuracy: position.coords.accuracy
                });

                setLocationMessage("");
            },

            (error) => {
                setUserLocation(null);
                setLocationEnabled(false);

                if (error.code === 1) {
                    setLocationMessage("Location permission was denied.");
                } else {
                    setLocationMessage("Unable to retrieve your location.");
                }
            },

            {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 5000
            }
        );

        return () => {
            navigator.geolocation.clearWatch(watchId);
        };

    }, [locationEnabled]);

    function toggleUserLocation() {
        if (locationEnabled) {
            setLocationEnabled(false);
            setUserLocation(null);
            setLocationMessage("");
            return;
        }

        if (!window.isSecureContext) {
            setLocationMessage(
                "Location access requires a secure HTTPS connection."
            );
            return;
        }

        if (!navigator.geolocation) {
            setLocationMessage(
                "Location services are not supported by this browser."
            );
            return;
        }

        setLocationMessage("Finding your location...");
        setLocationEnabled(true);
    }


    function centreOnUser() {
        if (!mapRef.current || !userLocation) return;

        mapRef.current.setView([
            userLocation.latitude,
            userLocation.longitude
        ], 19);
    }

    let nearestSpecimen = null;

    if (userLocation && locations.length > 0) {
        const userPoint = latLng(
            userLocation.latitude,
            userLocation.longitude
        );

        for (const location of locations) {
            const distance = userPoint.distanceTo([
                location.latitude,
                location.longitude
            ]);

            if (!nearestSpecimen || distance < nearestSpecimen.distance) {
                nearestSpecimen = {
                    ...location,
                    distance
                };
            }
        }
    }

    return (
        <section className="storycard-map-section">

            <h2>Location in Garden</h2>

            {loading ? (
                <p>Loading map locations...</p>

            ) : error ? (
                <p role="alert">{error}</p>

            ) : locations.length === 0 ? (
                <p>No map locations recorded yet.</p>

            ) : (
                <>
                    <p className="storycard-map-count">
                        {locations.length} recorded{" "}
                        {locations.length === 1 ? "location" : "locations"}
                    </p>

                    <div className="storycard-map-legend">

                        <span>
                            <i className="selected-map-dot" />
                            Selected plant
                        </span>

                        <span>
                            <i className="nearby-map-dot" />
                            Nearby plants
                        </span>

                        {nearestSpecimen && (
                            <span>
                                <i className="nearest-map-dot" />
                                Nearest specimen
                            </span>
                        )}

                        {userLocation && (
                            <span>
                                <i className="user-map-dot" />
                                Your location
                            </span>
                        )}

                    </div>

                    <MapContainer
                        ref={mapRef}
                        center={[
                            locations[0].latitude,
                            locations[0].longitude
                        ]}
                        zoom={18}
                        maxZoom={22}
                        scrollWheelZoom={false}
                        className="storycard-map"
                    >
                        <TileLayer
                            url={`https://api.maptiler.com/maps/streets-v4/256/{z}/{x}/{y}.png?key=${import.meta.env.VITE_MAPTILER_API_KEY}`}
                            crossOrigin="anonymous"
                            maxZoom={22}
                            attribution='&copy; <a href="https://www.maptiler.com/copyright/">MapTiler</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        />

                        <FitMap locations={locations} />

                        {nearbyLocations.map(location => (
                            <CircleMarker
                                key={location.id}
                                center={[
                                    location.latitude,
                                    location.longitude
                                ]}
                                radius={5}
                                pathOptions={{
                                    color: "#ffffff",
                                    fillColor: "#a0aa8a",
                                    fillOpacity: 0.9,
                                    weight: 1.5
                                }}
                            >
                                <Popup>
                                    <strong>{location.name}</strong>
                                    <br />
                                    Location {location.specimen_number}
                                    <br />

                                    <Link
                                        to={`/storycards/${location.storycard_id}`}
                                        className="nearby-storycard-link"
                                    >
                                        View storycard
                                    </Link>
                                </Popup>
                            </CircleMarker>
                        ))}

                        {locations.map(location => (
                            <CircleMarker
                                key={location.id}
                                center={[
                                    location.latitude,
                                    location.longitude
                                ]}

                                radius={nearestSpecimen?.id === location.id ? 10 : 8}
                                pathOptions={{
                                    color: nearestSpecimen?.id === location.id
                                        ? "#d5ad52"
                                        : "#ffffff",
                                    fillColor: "#315c42",
                                    fillOpacity: 1,
                                    weight: nearestSpecimen?.id === location.id ? 3 : 2
                                }}
                            >
                                <Popup>
                                    <strong>{name}</strong>
                                    <br />
                                    Location {location.specimen_number}
                                </Popup>
                            </CircleMarker>
                        ))}

                        {/* User's live location */}
                        {userLocation && (
                            <>
                                <Circle
                                    center={[
                                        userLocation.latitude,
                                        userLocation.longitude
                                    ]}
                                    radius={userLocation.accuracy}
                                    interactive={false}
                                    pathOptions={{
                                        color: "#4285f4",
                                        fillColor: "#4285f4",
                                        fillOpacity: 0.12,
                                        weight: 1
                                    }}
                                />

                                <CircleMarker
                                    center={[
                                        userLocation.latitude,
                                        userLocation.longitude
                                    ]}
                                    radius={8}
                                    pathOptions={{
                                        color: "#ffffff",
                                        fillColor: "#4285f4",
                                        fillOpacity: 1,
                                        weight: 3
                                    }}
                                >
                                    <Popup>Your current location</Popup>
                                </CircleMarker>
                            </>
                        )}

                        <a
                            href="https://www.maptiler.com/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="maptiler-logo"
                        >
                            <img
                                src="https://api.maptiler.com/resources/logo.svg"
                                alt="MapTiler"
                            />
                        </a>

                    </MapContainer>

                    <div className="storycard-location-controls">

                        <button
                            type="button"
                            onClick={toggleUserLocation}
                        >
                            {locationEnabled
                                ? "Stop location"
                                : "Use my location"}
                        </button>

                        {userLocation && (
                            <button
                                type="button"
                                onClick={centreOnUser}
                            >
                                Centre on me
                            </button>
                        )}

                    </div>

                    {nearestSpecimen && (
                        <div className="storycard-nearest-specimen">

                            <div className="storycard-nearest-info">
                                <strong>Nearest {name}</strong>
                                <p>Location {nearestSpecimen.specimen_number}</p>
                            </div>

                            <div className="storycard-nearest-distance">
                                <strong>
                                    {nearestSpecimen.distance >= 1000
                                        ? `${(nearestSpecimen.distance / 1000).toFixed(1)} km`
                                        : `${Math.round(nearestSpecimen.distance)} m`
                                    }
                                </strong>

                                <span>away</span>
                            </div>

                        </div>
                    )}

                    {locationMessage && (
                        <p className="storycard-location-message">
                            {locationMessage}
                        </p>
                    )}

                    {nearbyError && (
                        <p role="alert">
                            Nearby plants are temporarily unavailable.
                        </p>
                    )}

                </>
            )}

        </section>
    );
}

export default StorycardMap;