/**
 * Ways whose carriageway a checked conflict of the data measures instead of BDOT10k (the user's
 * decision of 27.11: the order OSM → BDOT10k → the orthophoto stays, a conflict checked on the ground
 * is an exception of its own, with a T row in `docs/topografia.md`): its width and how far left of
 * the way's line it lies (m), as `bdotMatch` gives them. The street graph reads the width for the
 * part of a way it lays (`sourcedWidth`), the offset where BDOT10k measures the way (`bdotWays`: its
 * middle in a district on the graph).
 */
export const KERBS_CHECKED: ReadonlyMap<string, { readonly width: number; readonly offset: number; readonly reason: string }> = new Map([
  // OSM's bollard lines along both kerbs, w1514057822 4.48 m left of the way and w1514057823 3.95 m right of it, the
  // posts 0.3 m behind the kerb: 4.2 m and 3.7 m. BDOT10k one line of 9 m (its class's width, droga zbiorcza) over
  // the left line, the orthophoto 7.5 m (3.25 m and 4.25 m) over the right one (T-360).
  ["w40050981", { width: 7.9, offset: 0.25, reason: "Lubartowska, Bajkowskiego to Plac Łokietka: the kerbs by OSM's bollard lines (T-360)" }],
  // Królewska from Plac Łokietka south-east, the same BDOT10k class width of 9 m: the graph laid its first metres in
  // Krakowskie 4.5 m a side, over OSM's bollard lines w1514057825 (4.13-4.32 m left of the way) and w1514057828
  // (3.95-4.09 m); 3.95 m a side by them. Its middle lies in Stare Miasto, laid the old way: no offset read (T-360).
  ["w40052496", { width: 7.9, offset: 0, reason: "Królewska by Plac Łokietka: the kerbs by OSM's bollard lines (T-360)" }],
  // The street graph's districts of E4 (the curator's review of 27.11, `docs/plany/e4-przeglad/raport-kuratora.md` P1, the
  // orthophoto PZGiK 2025-04 in sections centred on OSM's axis, the offset their median):
  // Kowalska east, two-way, setts: the kerb 3.0–3.6 m left of the way, the parking lane's dashed line 3.6–4.2 m right of it;
  // BDOT10k 3.6 m (one lane) laid half the carriageway as a sidewalk, its posts on the road.
  ["w438384687", { width: 6.6, offset: -0.3, reason: "Kowalska east of the Brama Grodzka steps: two lanes between the kerb and the parking lane's line (T-362)" }],
  // Ciasna: 5 m between the wall and the kiosk at Lubartowska, the car park's aisle 7 m between the rows; BDOT10k 3 m on another line.
  ["w227679341", { width: 6.4, offset: 0, reason: "Ciasna: the mouth between the walls (5 m) and the car park's aisle (7 m), as main laid it, room for the strip's car (T-363)" }],
  // Lubartowska by Probostwo: kerbs −5.2…+5.4 m round a double line on the axis; BDOT10k 8.7 m sat 1 m right of it.
  ["w215632413", { width: 10.6, offset: -0.1, reason: "Lubartowska by Probostwo: kerb to kerb (T-364)" }],
  // Aleja Unii Lubelskiej south of Rondo Dmowskiego: four lanes (OSM lanes=4, merge_to_left) −5.7…+8.7 m; BDOT10k 10.7 m is three.
  ["w60610301", { width: 14.4, offset: -1.5, reason: "Aleja Unii Lubelskiej: four lanes kerb to kerb (T-365)" }],
  // Turystyczna (w210273909): two lanes −3.9…+5.0 m; BDOT10k 7.1 m laid 2.4 m of the right lane as a sidewalk.
  ["w210273909", { width: 8.8, offset: -0.6, reason: "Turystyczna by the river: two lanes kerb to kerb (T-366)" }],
  // Turystyczna (w90972510): three lanes, the asphalt −5.1…+7.3 m; BDOT10k 11 m is the left edge line to the right kerb.
  ["w90972510", { width: 12.4, offset: -1.1, reason: "Turystyczna to Rondo Cybulskiego: three lanes kerb to kerb (T-367)" }],
  // Rondo Cybulskiego: four lanes −8.2…+7.2 m, as the orthophoto's both sides (8.45/7.25); BDOT10k 14 m left the left lane bare.
  ["w215632448", { width: 15.5, offset: 0.5, reason: "Rondo Cybulskiego: four lanes kerb to kerb (T-368)" }],
  // Andersa's link to Mełgiewska: asphalt −4.0…+2.0 m at the zebra and above it; BDOT10k 7.5 m (its class) laid the lanes on the verge.
  ["w40051729", { width: 6, offset: -0.2, reason: "Andersa's link to Mełgiewska: the link's asphalt (T-369)" }],
  // Cerkiewna's northern branch: 9.8 m at z 355, 11.2 m in the mouth at the zebra (z 348); BDOT10k 8 m.
  ["w739432830", { width: 9.8, offset: -0.2, reason: "Cerkiewna's northern branch: kerb to kerb (T-370)" }],
  // Round 2 of the review (P2 r2): Podzamcze north of the Lwowska link, 7.6 m on the photo where BDOT10k's 10 m took in the
  // merging lane; south of it 9 m; Mełgiewska by Andersa's node 7.7 m on both sides where BDOT10k has 9.5 m.
  ["w1282489910", { width: 7.6, offset: 0, reason: "Podzamcze north of the Lwowska link: kerb to kerb (T-372)" }],
  ["w233334279", { width: 9, offset: -0.3, reason: "Podzamcze south of the Lwowska link: kerb to kerb (T-373)" }],
  ["w931927880", { width: 7.7, offset: -0.1, reason: "Mełgiewska by Andersa's node: kerb to kerb (T-374)" }],
  // Round 3 of the review (conflicts with both sides measured, PZGiK 2025-04, sections on OSM's axis):
  // Grafa south of Nabrzeże: two lanes and a 1.3 m shoulder, asphalt −3.8…+4.8 m; BDOT10k 7 m left both edges as square.
  // Its middle lies outside Nabrzeże, so only the width applies; the offset is the orthophoto's.
  ["w143716181", { width: 8.6, offset: -0.5, reason: "Emanuela Grafa south of Nabrzeże: the lanes and the shoulder kerb to kerb (T-375)" }],
  // Grafa to Rondo Cybulskiego: three lanes (through|through|merge_to_left) −4.2…+7.0 m; BDOT10k 7 m is two, the merging lane a sidewalk.
  ["w225998474", { width: 11.2, offset: -1.4, reason: "Emanuela Grafa to Rondo Cybulskiego: three lanes kerb to kerb (T-376)" }],
  // Grafa's northbound arm: three lanes −4.5…+4.0 m; BDOT10k 7 m put the right kerb 0.8 m in the asphalt.
  ["w229613172", { width: 8.5, offset: 0.3, reason: "Emanuela Grafa northbound: three lanes kerb to kerb (T-377)" }],
  // Lubartowska by Aleja Tysiąclecia: three lanes with the trolleybus contraflow, asphalt −4.6…+4.0 m between granite kerbs;
  // BDOT10k 10 m laid both kerbs 0.6–0.75 m on the sidewalks.
  ["w263054588", { width: 8.7, offset: 0.3, reason: "Lubartowska by Aleja Tysiąclecia: kerb to kerb (T-378)" }],
  ["w719381318", { width: 8.7, offset: 0.3, reason: "Lubartowska north of Kowalska: kerb to kerb (T-379)" }],
  // 3 Maja: four lanes, kerbs −6.0…+5.9 m; BDOT10k 11 m laid the left kerb 0.7 m in the left lane.
  ["w757848901", { width: 11.9, offset: 0, reason: "3 Maja by Krakowskie Przedmieście: four lanes kerb to kerb (T-380)" }],
  // Held (T-381, T-384): Rondo Dmowskiego w330086794 (14 m, offset 0) and Podzamcze southbound w1004768546 (6.2 m,
  // offset -0.4) wait for the traffic by Ruska and Lwowska, held up twice as long with them (G-999).
  // Rondo Mohyły: two lanes −3.8…+3.2 m, the painted island beyond them (G-994); BDOT10k 12.5 m laid 2.5 m on the central island's lawn.
  ["w330086796", { width: 7, offset: 0.3, reason: "Rondo Mohyły: its two lanes, the painted island apart (T-382)" }],
  // Turystyczna by Rondo Cybulskiego: three lanes −4.8…+5.5 m; BDOT10k 7.1 m laid the left lane as a sidewalk.
  ["w384719820", { width: 10.3, offset: -0.4, reason: "Turystyczna by Rondo Cybulskiego: three lanes kerb to kerb (T-383)" }],
  // Aleja Unii Lubelskiej in Podwale, its eastern carriageway to the car park's aisle w177167032 (G-1514): PZGiK 2025-04,
  // sections every 2 m on OSM's axis, the left kerb (the dividing strip's) from 5.7 m at the z −20 end out to 8.2 m by
  // the aisle, the right one 8.0–8.5 m all along: 14 m widening to 16.3 m, medians clear of the ends −7.75…+8.25 m.
  // One width for the way: the median, 15.7 m and more over its last 32 m. BDOT10k 10.4 m is three lanes; OSM gives none (left_of:4).
  ["w227651579", { width: 16, offset: -0.25, reason: "Aleja Unii Lubelskiej in Podwale: four to five lanes kerb to kerb (T-407)" }],
  // Żołnierzy Niepodległej in Krakowskie Przedmieście (x −183…−141): the north kerb 2.65 m left of the way on the orthophoto,
  // the south 3.5 m as BDOT10k; BDOT10k's 3.5 m a side laid the north kerb 0.75–1.25 m on T-245's paving.
  ["w107667221", { width: 6.15, offset: -0.43, reason: "Żołnierzy Niepodległej in Krakowskie Przedmieście: the north kerb by the orthophoto, T-245's paving (T-416)" }],
]);
