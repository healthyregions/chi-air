import {createSearchParams} from "react-router-dom";
import centroid from "@turf/centroid";

// Chicago boundary layers (community areas, ZIP codes, wards) used for area selection

export const getBoundariesPath = (key) => {
  switch (key) {
    case 'community':
      return '/geojson/community_areas.geojson';
    case 'zip':
      return '/geojson/chiZipCodes.geojson';
    case 'ward':
      return '/geojson/boundaries_wards_2023_.geojson';
    default:
      console.error('Unrecognized selection key encountered: ' + key)
  }
};

export const getBoundaries = (key) => {
  return fetch(getBoundariesPath(key));
}

export const getFeature = (boundaries, name, key) => {
  return boundaries?.features?.find(b => b?.properties[key] === name);
}

export const flyToCenter = (boundaries, name, key, navigate) => {
  const feature = getFeature(boundaries, name, key);
  if (!feature) {
    console.error('Feature not found:', `${key}=${name}`);
    return;
  }
  const centerPoint = centroid(feature);
  const [lon, lat] = centerPoint?.geometry?.coordinates;
  if (!lon || !lat) {
    console.error(`Failed to navigate to user selection ${key}=${name} - Invalid lon/lat:`, [lon, lat]);
    return;
  }

  navigate({
    pathname: "/map",
    search: createSearchParams({
      lon,
      lat,
      key,
      z: 12
    }).toString()
  });
}
