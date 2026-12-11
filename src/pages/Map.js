import { useCallback, useRef } from "react";
import { useSelector } from "react-redux";
import { fitBounds } from "@math.gl/web-mercator";
import MapSection from "../components/map/MapSection";
import DataPanel from "../components/panel/DataPanel";

import { selectMapParams } from "../store/slices/mapSlice";
import { AQColorScale } from "../components/map/AQColorScale";
import { ExploreOverTime } from "../components/panel/ExploreOverTime";
import { chicagoBounds } from "../config";

// Chicago bounds, fit to the full window. MapSection re-fits to the map's
// actual size on load (smaller on mobile, where the DataPanel sits below it).
export const defaultBounds = fitBounds({
  width: window.innerWidth,
  height: window.innerHeight,
  bounds: chicagoBounds,
});

function Map() {
  const mapParams = useSelector(selectMapParams);
  const mapRef = useRef(null);

  const handlePanMap = useCallback((viewState) => {
    mapRef?.current?.flyTo({
      center: [viewState.longitude, viewState.latitude],
      zoom: viewState.zoom,
      bearing: viewState.bearing,
      pitch: viewState.pitch,
    });
  }, [mapRef]);

  return (
    <div className="Map-App">
      {/*<NavBar showMapControls={true} bounds={defaultBounds} />*/}
      <div id="mainContainer">
        { mapParams && <>
            <MapSection bounds={defaultBounds} mapRef={mapRef} handlePanMap={handlePanMap} />
            {/*{mapParams?.variableName && <Legend />}*/}
            {/*<VariablePanel />*/}
            <DataPanel mapRef={mapRef} handlePanMap={handlePanMap} onResetView={() => handlePanMap({ ...defaultBounds, bearing: 0, pitch: 0 })} />
            <AQColorScale />
            <ExploreOverTime />
          </>
        }
      </div>
    </div>
  );
}

export default Map;
