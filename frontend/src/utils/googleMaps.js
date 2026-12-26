const GOOGLE_MAPS_API_KEY =
  import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim() || "";

let googleMapsPromise = null;

export function hasGoogleMapsApiKey() {
  return Boolean(GOOGLE_MAPS_API_KEY);
}

export function getGoogleMapsApiKey() {
  return GOOGLE_MAPS_API_KEY;
}

export function getGoogleMapsEmbedUrl(lat, lng) {
  return `https://maps.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}&z=15&output=embed`;
}

export function getGoogleMapsLink(lat, lng) {
  return `https://www.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}`;
}

export function loadGoogleMapsScript() {
  if (!GOOGLE_MAPS_API_KEY) {
    return Promise.reject(
      new Error("VITE_GOOGLE_MAPS_API_KEY is not configured.")
    );
  }

  if (window.google?.maps) {
    return Promise.resolve(window.google.maps);
  }

  if (googleMapsPromise) {
    return googleMapsPromise;
  }

  googleMapsPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-google-maps="true"]');
    if (existing) {
      existing.addEventListener("load", () => resolve(window.google.maps));
      existing.addEventListener("error", () =>
        reject(new Error("Failed to load Google Maps script."))
      );
      return;
    }

    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(GOOGLE_MAPS_API_KEY)}`;
    script.async = true;
    script.defer = true;
    script.dataset.googleMaps = "true";

    script.onload = () => {
      if (window.google?.maps) {
        resolve(window.google.maps);
      } else {
        reject(new Error("Google Maps loaded without google.maps object."));
      }
    };

    script.onerror = () => {
      googleMapsPromise = null;
      reject(
        new Error(
          "Could not load Google Maps API. Check your VITE_GOOGLE_MAPS_API_KEY and billing/restrictions."
        )
      );
    };

    document.head.appendChild(script);
  });

  return googleMapsPromise;
}

function parseGoogleAddressComponents(components = []) {
  const find = (type) =>
    components.find((comp) => comp.types?.includes(type))?.long_name || "";

  return {
    city:
      find("locality") ||
      find("administrative_area_level_2") ||
      find("sublocality_level_1"),
    state: find("administrative_area_level_1"),
    postalCode: find("postal_code"),
    country: find("country"),
  };
}

function parseNominatimAddress(data = {}) {
  const addr = data.address || {};
  return {
    formattedAddress: data.display_name || "",
    city: addr.city || addr.town || addr.village || addr.county || "",
    state: addr.state || "",
    postalCode: addr.postcode || "",
    country: addr.country || "",
  };
}

export async function reverseGeocode(lat, lng) {
  // Prefer Google Maps Geocoding API when loaded with a valid API key
  if (window.google?.maps?.Geocoder) {
    try {
      const geocoder = new window.google.maps.Geocoder();
      const response = await geocoder.geocode({ location: { lat, lng } });
      const first = response?.results?.[0];
      if (first) {
        return {
          ...parseGoogleAddressComponents(first.address_components),
          formattedAddress: first.formatted_address || "",
          source: "google-maps",
        };
      }
    } catch {
      // Fall through to free OpenStreetMap fallback if Google Geocoder fails
    }
  }

  // Free ₹0 fallback: OpenStreetMap Nominatim reverse geocoding
  const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&addressdetails=1`;
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
  });

  if (!res.ok) {
    throw new Error("Could not fetch address for these coordinates.");
  }

  const data = await res.json();
  return {
    ...parseNominatimAddress(data),
    source: "nominatim",
  };
}

export async function searchAddress(query) {
  const trimmed = query.trim();
  if (!trimmed) {
    throw new Error("Enter an area, city, or pincode to search.");
  }

  // Prefer Google Maps Geocoding API when loaded
  if (window.google?.maps?.Geocoder) {
    try {
      const geocoder = new window.google.maps.Geocoder();
      const response = await geocoder.geocode({ address: trimmed });
      const first = response?.results?.[0];
      if (first?.geometry?.location) {
        return {
          lat: first.geometry.location.lat(),
          lng: first.geometry.location.lng(),
          formattedAddress: first.formatted_address || trimmed,
          ...parseGoogleAddressComponents(first.address_components),
          source: "google-maps",
        };
      }
    } catch {
      // Fall through to OpenStreetMap fallback
    }
  }

  // Free ₹0 fallback: OpenStreetMap Nominatim search
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&addressdetails=1&q=${encodeURIComponent(trimmed)}`;
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
  });

  if (!res.ok) {
    throw new Error("Address search failed. Please try again.");
  }

  const results = await res.json();
  if (!Array.isArray(results) || results.length === 0) {
    throw new Error("No matching location found. Try a city or pincode.");
  }

  const match = results[0];
  return {
    lat: Number(match.lat),
    lng: Number(match.lon),
    ...parseNominatimAddress(match),
    source: "nominatim",
  };
}
