import { useEffect, useRef, useState } from "react";
import { useLocation } from "../context/LocationContext";
import {
  getGoogleMapsEmbedUrl,
  getGoogleMapsLink,
  loadGoogleMapsScript,
  reverseGeocode,
  searchAddress,
} from "../utils/googleMaps";

// Default preview center (Chennai, India) before user picks a location
const DEFAULT_COORDS = { lat: 13.0827, lng: 80.2707 };

function permissionLabel(state) {
  if (state === "granted") return "Permission Granted";
  if (state === "denied") return "Permission Blocked";
  if (state === "unsupported") return "Not Supported";
  return "Permission Required";
}

function LocationPickerDialog() {
  const {
    location,
    permissionState,
    isLoading,
    error,
    setError,
    closeModal,
    hasApiKey,
    requestCurrentLocation,
    saveLocation,
    clearLocation,
  } = useLocation();

  const [draft, setDraft] = useState(() => ({
    lat: location?.lat ?? null,
    lng: location?.lng ?? null,
    formattedAddress: location?.formattedAddress ?? "",
    city: location?.city ?? "",
    state: location?.state ?? "",
    postalCode: location?.postalCode ?? "",
    country: location?.country ?? "",
    houseFlat: location?.houseFlat ?? "",
    landmark: location?.landmark ?? "",
    source: location?.source ?? "manual",
  }));
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [mapLoadError, setMapLoadError] = useState("");

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);

  const previewLat = draft.lat ?? DEFAULT_COORDS.lat;
  const previewLng = draft.lng ?? DEFAULT_COORDS.lng;

  // Load interactive Google Maps JS API when VITE_GOOGLE_MAPS_API_KEY is configured
  useEffect(() => {
    if (!hasApiKey || !mapContainerRef.current) return undefined;

    let cancelled = false;

    loadGoogleMapsScript()
      .then((maps) => {
        if (cancelled || !mapContainerRef.current) return;

        const center = { lat: previewLat, lng: previewLng };
        const map = new maps.Map(mapContainerRef.current, {
          center,
          zoom: 15,
          mapTypeControl: false,
          streetViewControl: false,
        });

        const marker = new maps.Marker({
          position: center,
          map,
          draggable: true,
          title: "Drag to set delivery location",
        });

        const applyPickedCoords = async (latLng) => {
          const lat = Number(latLng.lat().toFixed(6));
          const lng = Number(latLng.lng().toFixed(6));
          marker.setPosition({ lat, lng });
          map.panTo({ lat, lng });
          setDraft((prev) => ({ ...prev, lat, lng, source: "google-maps" }));

          try {
            const addr = await reverseGeocode(lat, lng);
            setDraft((prev) => ({
              ...prev,
              lat,
              lng,
              formattedAddress: addr.formattedAddress || prev.formattedAddress,
              city: addr.city || prev.city,
              state: addr.state || prev.state,
              postalCode: addr.postalCode || prev.postalCode,
              country: addr.country || prev.country,
              source: addr.source || "google-maps",
            }));
          } catch {
            // Keep picked coordinates even if reverse geocode fails
          }
        };

        map.addListener("click", (e) => {
          if (e?.latLng) applyPickedCoords(e.latLng);
        });
        marker.addListener("dragend", (e) => {
          if (e?.latLng) applyPickedCoords(e.latLng);
        });

        mapInstanceRef.current = map;
        markerRef.current = marker;
        setMapReady(true);
        setMapLoadError("");
      })
      .catch((err) => {
        if (!cancelled) {
          setMapLoadError(err.message || "Google Maps failed to load.");
        }
      });

    return () => {
      cancelled = true;
    };
    // Initialize the Google Map instance once on modal open
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasApiKey]);

  // Keep Google Map marker synced when draft coordinates change (via GPS / search)
  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current || !markerRef.current) return;
    if (draft.lat == null || draft.lng == null) return;
    const pos = { lat: draft.lat, lng: draft.lng };
    markerRef.current.setPosition(pos);
    mapInstanceRef.current.panTo(pos);
  }, [draft.lat, draft.lng, mapReady]);

  async function handleUseCurrentLocation() {
    const result = await requestCurrentLocation();
    if (result.success && result.location) {
      setDraft((prev) => ({
        ...prev,
        ...result.location,
        houseFlat: prev.houseFlat,
        landmark: prev.landmark,
      }));
    }
  }

  async function handleSearch(event) {
    event.preventDefault();
    setError("");
    setSearching(true);
    try {
      const found = await searchAddress(searchQuery);
      setDraft((prev) => ({
        ...prev,
        ...found,
      }));
    } catch (err) {
      setError(err.message || "Could not find that address.");
    } finally {
      setSearching(false);
    }
  }

  function handleSave(event) {
    event.preventDefault();
    if (!draft.formattedAddress.trim() && !draft.city.trim()) {
      setError(
        "Detect your GPS location, search an address, or enter your delivery address."
      );
      return;
    }

    saveLocation({
      ...draft,
      lat: draft.lat ?? DEFAULT_COORDS.lat,
      lng: draft.lng ?? DEFAULT_COORDS.lng,
      formattedAddress:
        draft.formattedAddress.trim() ||
        [draft.houseFlat, draft.city, draft.state, draft.postalCode]
          .filter(Boolean)
          .join(", "),
    });
  }

  return (
    <div
      className="payment-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="location-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeModal();
      }}
    >
      <div className="payment-modal location-modal">
        <div className="payment-header">
          <div>
            <span className="test-mode-badge">
              {hasApiKey
                ? "GOOGLE MAPS API • INTERACTIVE"
                : "GOOGLE MAPS EMBED • FREE MODE"}
            </span>
            <h2 id="location-modal-title">Choose Delivery Location</h2>
            <p className="payment-subtitle">
              Grant location permission to auto-detect your address on Google
              Maps.
            </p>
          </div>
          <button
            type="button"
            className="payment-close-btn"
            onClick={closeModal}
            aria-label="Close location picker"
          >
            ✕
          </button>
        </div>

        <div className="location-permission-bar">
          <span
            className={`status-badge permission-${permissionState.toLowerCase()}`}
          >
            Location: {permissionLabel(permissionState)}
          </span>
          <button
            type="button"
            className="gps-detect-btn"
            onClick={handleUseCurrentLocation}
            disabled={isLoading || permissionState === "unsupported"}
          >
            {isLoading ? "Detecting GPS..." : "Use Current Location"}
          </button>
        </div>

        {permissionState === "denied" && (
          <div className="gateway-alert error">
            Browser location permission is blocked. Click the lock / site
            settings icon in your address bar → <strong>Location</strong> →{" "}
            <strong>Allow</strong>, then click{" "}
            <strong>Use Current Location</strong> again.
          </div>
        )}

        <form className="location-search-row" onSubmit={handleSearch}>
          <input
            type="text"
            className="field-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search area, city, or pincode (e.g. Madurai 625001)"
          />
          <button
            type="submit"
            className="secondary-btn"
            disabled={searching}
          >
            {searching ? "Finding..." : "Search"}
          </button>
        </form>

        <div className="map-preview-box">
          {hasApiKey && !mapLoadError ? (
            <div ref={mapContainerRef} className="google-map-canvas" />
          ) : (
            <iframe
              title="Google Maps location preview"
              className="google-map-iframe"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              src={getGoogleMapsEmbedUrl(previewLat, previewLng)}
            />
          )}
        </div>

        <div className="map-meta-row">
          <span className="order-meta">
            {draft.lat != null && draft.lng != null
              ? `Coords: ${draft.lat.toFixed(5)}, ${draft.lng.toFixed(5)}`
              : "Preview: Default (click Use Current Location or Search)"}
          </span>
          <a
            href={getGoogleMapsLink(previewLat, previewLng)}
            target="_blank"
            rel="noreferrer"
            className="maps-link"
          >
            Open in Google Maps ↗
          </a>
        </div>

        {!hasApiKey && (
          <p className="helper-text">
            Running in free mode (Browser GPS + Google Maps Embed). To enable
            draggable Google Maps pin &amp; Google Geocoding, add{" "}
            <code>VITE_GOOGLE_MAPS_API_KEY</code> in <code>frontend/.env</code>.
          </p>
        )}

        {mapLoadError && (
          <p className="helper-text error">{mapLoadError}</p>
        )}

        <form onSubmit={handleSave} className="location-form">
          <label className="field-label" htmlFor="loc-address-input">
            Delivery Address
          </label>
          <input
            id="loc-address-input"
            type="text"
            className="field-input"
            value={draft.formattedAddress}
            onChange={(e) =>
              setDraft((prev) => ({
                ...prev,
                formattedAddress: e.target.value,
              }))
            }
            placeholder="Street, Area, City, State, Pincode"
          />

          <div className="card-row">
            <div>
              <label className="field-label" htmlFor="loc-house-input">
                House / Flat / Door No.
              </label>
              <input
                id="loc-house-input"
                type="text"
                className="field-input"
                value={draft.houseFlat}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, houseFlat: e.target.value }))
                }
                placeholder="e.g. 12B, 2nd Floor"
              />
            </div>

            <div>
              <label className="field-label" htmlFor="loc-landmark-input">
                Landmark
              </label>
              <input
                id="loc-landmark-input"
                type="text"
                className="field-input"
                value={draft.landmark}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, landmark: e.target.value }))
                }
                placeholder="Near Bus Stand"
              />
            </div>
          </div>

          <div className="card-row">
            <div>
              <label className="field-label" htmlFor="loc-city-input">
                City
              </label>
              <input
                id="loc-city-input"
                type="text"
                className="field-input"
                value={draft.city}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, city: e.target.value }))
                }
                placeholder="Chennai"
              />
            </div>

            <div>
              <label className="field-label" htmlFor="loc-pincode-input">
                Pincode
              </label>
              <input
                id="loc-pincode-input"
                type="text"
                className="field-input"
                value={draft.postalCode}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    postalCode: e.target.value.replace(/\D/g, "").slice(0, 6),
                  }))
                }
                placeholder="600001"
              />
            </div>
          </div>

          {error && (
            <div className="gateway-alert error" role="alert">
              {error}
            </div>
          )}

          <div className="location-modal-actions">
            {location && (
              <button
                type="button"
                className="chip-btn"
                onClick={() => {
                  clearLocation();
                  closeModal();
                }}
              >
                Clear Saved Location
              </button>
            )}
            <button type="submit" className="pay-submit-btn">
              Save Delivery Location
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function LocationPickerModal() {
  const { isModalOpen } = useLocation();
  if (!isModalOpen) return null;
  return <LocationPickerDialog />;
}

export default LocationPickerModal;
