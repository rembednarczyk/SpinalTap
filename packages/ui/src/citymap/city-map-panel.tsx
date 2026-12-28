import { memo, useCallback, useMemo, useState } from "react";
import "./citymap.css";
import { CityLabels, type CityIndex, CityShapes, EMPTY_CITY, indexCity } from "../hud/city-layer";
import { useT } from "../i18n/use-t";
import type { MapLabelKind } from "../store/map-vm";
import type { MapMarkerVm, MapPlayerVm, MapRectVm, MapVm } from "../store/ui-store";
import { useKeptFocus } from "../menus/use-kept-focus";
import { useMapIntents, useUi } from "../use-ui";
import { RouteLine, RouteMetro, WaypointPin } from "../hud/gps-layer";
import { MetroLayer } from "../metro/metro-layer";
import { liftDistricts } from "../metro/metro-labels";
import { type CityMapView, type MapTap, useMapView } from "./use-map-view";
import { CityCrimes, CrimeCard } from "./crime-layer";

/**
 * Names on the map tab by zoom: streets and landmarks only close enough to read them, the venues
 * (ADR-0100, some 330 of them) only from one step in from the default view; the metro layer names its own stations.
 * The listed houses (G-1013) stand a few metres apart round the Rynek, so their names come in closer than the landmarks'
 * (a lower rank in the labels' hierarchy, as on a town plan: the building names only at the large scale).
 */
const VENUE_SPAN = 300;
const HERITAGE_SPAN = 500;
const kindsAt = (span: number, metro: boolean): ReadonlySet<MapLabelKind> => {
  const kinds: MapLabelKind[] = span <= 900 ? ["street", "district", "landmark", "station"] : span <= 1500 ? ["district", "landmark", "station"] : ["district", "station"];
  if (span <= HERITAGE_SPAN) kinds.push("heritage");
  if (span <= VENUE_SPAN) kinds.push("venue");
  return new Set(metro ? kinds.filter((k) => k !== "station") : kinds);
};

/** Text heights in metres, growing with the view so they stay about the same size on screen. */
const sizeAt =
  (span: number) =>
  (kind: MapLabelKind): number => {
    const base = span / 75;
    if (kind === "venue") return Math.max(2, base * 0.8);
    if (kind === "heritage") return Math.max(2, base * 0.9);
    return kind === "district" ? base * 2.4 : kind === "street" ? Math.max(2.5, base) : base * 1.15;
  };

const rect = (r: MapRectVm, className: string, key: number) => <rect key={key} className={className} x={r.x - r.w / 2} y={-(r.z + r.d / 2)} width={r.w} height={r.d} />;

/** The whole city, drawn once per map: the view moves over it. */
const Base = memo(({ map, city }: { map: MapVm; city: CityIndex }) => (
  <>
    {(map.ground ?? [map.bounds]).map((g, i) => rect(g, "citymap__ground", i))}
    <CityShapes city={city} window={null} prefix="citymap" />
    {map.water?.map((w, i) => rect(w, "citymap__water", i))}
    {map.blocks.map((b, i) => rect(b, "citymap__block", i))}
  </>
));
Base.displayName = "Base";

const Marker = ({ m, k }: { m: MapMarkerVm; k: number }) => (
  <g className={`citymap__marker citymap__marker--${m.kind}`} transform={`translate(${m.x.toFixed(1)} ${(-m.z).toFixed(1)})`} data-testid={`citymap-marker-${m.kind}`}>
    {m.radius !== undefined ? <circle className="citymap__area" r={m.radius} /> : <circle r={(m.kind === "quest" ? 7 : 4) * k} />}
  </g>
);

const Player = ({ p, k }: { p: MapPlayerVm; k: number }) => (
  <g className="citymap__player" transform={`translate(${p.x.toFixed(1)} ${(-p.z).toFixed(1)}) rotate(${((p.yaw * 180) / Math.PI).toFixed(1)}) scale(${k.toFixed(2)})`} data-testid="citymap-player">
    <path d="M0 -7 L5 5 L0 2.5 L-5 5 Z" />
  </g>
);

/** The player's waypoint (ADR-0106): a pin, `k` metres a unit. */
const Pin = ({ at, k }: { at: { x: number; z: number }; k: number }) => (
  <g className="gps-pin citymap__waypoint" transform={`translate(${at.x.toFixed(1)} ${(-at.z).toFixed(1)}) scale(${(1.6 * k).toFixed(2)})`} data-testid="citymap-waypoint">
    <WaypointPin />
  </g>
);

/** A tap this close to the pin (metres at a 420 m view) takes the waypoint away. */
const PIN_REACH = 8;

/**
 * The waypoint's taps (ADR-0106): a tap on the map puts it there, a tap on it takes it away; a
 * tap on a crime's badge is the badge's own.
 */
const useWaypointTap = (waypoint: { x: number; z: number } | null): MapTap => {
  const intents = useMapIntents();
  return useCallback(
    (at, target, view) => {
      if (target instanceof Element && target.closest(".crime")) return;
      if (waypoint && Math.hypot(at.x - waypoint.x, at.z - waypoint.z) < (PIN_REACH * view.span) / 420) intents.clearWaypoint();
      else intents.setWaypoint(at.x, at.z);
    },
    [intents, waypoint],
  );
};

const viewBox = (v: CityMapView) => `${(v.x - v.span / 2).toFixed(1)} ${(-v.z - v.span / 2).toFixed(1)} ${v.span.toFixed(1)} ${v.span.toFixed(1)}`;

/**
 * The map tab of the character screen (M, ADR-0045): Lublin from the map data with its street
 * names, the districts, landmarks and metro stations, the metro line as a layer (ADR-0071), the
 * player and what is worth finding.
 * Drag to move, the wheel or the buttons to zoom; the district buttons jump there, and the arrows and the pad walk them.
 */
export const CityMapPanel = () => {
  const map = useUi((s) => s.map);
  const player = useUi((s) => s.mapPlayer);
  const markers = useUi((s) => s.mapMarkers);
  const showMarkers = useUi((s) => s.settings.mapMarkers);
  const crimes = useUi((s) => s.crimeMarkers);
  const waypoint = useUi((s) => s.mapWaypoint);
  const route = useUi((s) => s.mapRoute);
  const mapIntents = useMapIntents();
  // The crime whose card is open (ADR-0091 stage 6); gone with its board.
  const [picked, setPicked] = useState<string | null>(null);
  const pickedCrime = crimes.find((c) => c.id === picked) ?? null;
  const t = useT();
  const city = useMemo(() => (map ? indexCity(map) : EMPTY_CITY), [map]);
  const onTap = useWaypointTap(waypoint);
  const { view, zoomIn, zoomOut, centre, handlers } = useMapView({ x: player?.x ?? 0, z: player?.z ?? 0, span: 420 }, onTap);
  // The metro layer (ADR-0071), on until the tool button turns it off.
  const [metroOn, setMetroOn] = useState(true);
  const metro = metroOn ? (map?.metro ?? null) : null;
  const kinds = useMemo(() => kindsAt(view.span, metro !== null), [view.span, metro]);
  const size = useMemo(() => sizeAt(view.span), [view.span]);
  // Icons keep their size on screen: 1 at a 420 m view.
  const k = view.span / 420;
  // With the metro on, the district names make room for its stations; zoomed out, for each other (G-321).
  const named = useMemo(() => ({ ...city, labels: liftDistricts(city.labels, metro?.stations ?? [], k, size("district")) }), [city, metro, k, size]);
  const panel = useKeptFocus();
  if (!map) return <p className="sheet__empty">{t("map.none")}</p>;
  return (
    <div ref={panel} className="citymap" data-testid="city-map">
      <svg className="citymap__svg" viewBox={viewBox(view)} preserveAspectRatio="xMidYMid meet" role="img" aria-label={t("map.label")} {...handlers}>
        <Base map={map} city={city} />
        <CityLabels city={named} window={null} prefix="citymap" kinds={kinds} size={size} />
        {metro && <MetroLayer metro={metro} k={k} />}
        {showMarkers && markers.map((m) => <Marker key={m.id} m={m} k={k} />)}
        {showMarkers && <CityCrimes crimes={crimes} k={k} onPick={setPicked} />}
        {route && <RouteLine route={route} width={2.4 * k} prefix="citymap" />}
        {route && <RouteMetro route={route} width={2.4 * k} prefix="citymap" />}
        {waypoint && <Pin at={waypoint} k={k} />}
        {player && <Player p={player} k={k} />}
      </svg>
      <div className="citymap__tools">
        <button type="button" className="citymap__btn" onClick={zoomIn} aria-label={t("map.zoomIn")}>
          +
        </button>
        <button type="button" className="citymap__btn" onClick={zoomOut} aria-label={t("map.zoomOut")}>
          −
        </button>
        {map.metro && (
          <button type="button" className="citymap__btn citymap__btn--wide" aria-pressed={metroOn} aria-label={t("metro.layer.toggle")} onClick={() => setMetroOn((on) => !on)} data-testid="citymap-metro">
            {t("metro.layer")}
          </button>
        )}
        {waypoint && (
          <button type="button" className="citymap__btn citymap__btn--wide" onClick={() => mapIntents.clearWaypoint()} data-testid="citymap-clear-waypoint">
            {t("map.waypoint.clear")}
          </button>
        )}
        {player && (
          <button type="button" className="citymap__btn citymap__btn--wide" onClick={() => centre(player.x, player.z)}>
            {t("map.me")}
          </button>
        )}
        {(map.places ?? []).map((p) => (
          <button key={p.name} type="button" className="citymap__btn citymap__btn--wide" onClick={() => centre(p.x, p.z)}>
            {p.name}
          </button>
        ))}
      </div>
      {showMarkers && pickedCrime && <CrimeCard crime={pickedCrime} onClose={() => setPicked(null)} />}
      <div className="citymap__credit" data-testid="map-attribution">
        {t("map.attribution")}
      </div>
    </div>
  );
};
