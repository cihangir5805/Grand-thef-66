import {
  AIRPORT_RUNWAY,
  ROAD_LINES_X,
  ROAD_LINES_Y,
  SEHITLIK_BOUNDS,
  QUARRY_BOUNDS,
  POWER_PLANT_BOUNDS,
  YEMEKSEPETI_BOUNDS,
  YENISEHIR_BOUNDS,
  YENISEHIR_FIELDS,
  WORLD_SIZE,
  distanceToDirtRoad,
  getTerrainHeight,
  isInsideAirport,
  isInsideYeniSehir,
  isOnPavedRoad,
  isOnRunway,
  isWaterAt,
} from './terrain';
import { AIRCRAFT, ROLES } from '../data/gameCatalog';
import type {
  CityBuilding,
  FarmAnimal,
  InteractiveLocation,
  NpcPedestrian,
  VehicleId,
  WorkplaceNpc,
  WorldCollider,
  WorldVehicle,
} from '../types/game';

export { AIRPORT_RUNWAY, ROAD_LINES_X, ROAD_LINES_Y, ROAD_WIDTH, WORLD_SIZE } from './terrain';

export const CITY_LOCATIONS: InteractiveLocation[] = [
  {
    id: 'loc_municipality',
    name: 'Belediye Meydanı',
    kind: 'municipality',
    x: 1120,
    y: 1120,
    radius: 78,
    description: 'Selim ile şehir bakım ve kamu düzeni görevlerini koordine et.',
    actionText: 'Belediye İşlemi',
    roleOwnerId: 'selim',
  },
  {
    id: 'loc_mosque',
    name: 'Merkez Camii',
    kind: 'mosque',
    x: 915,
    y: 1025,
    radius: 78,
    description: 'İmam Lütfi yönetimindeki Merkez Camii ve mahalle dayanışma avlusu.',
    actionText: 'Avlu & Dayanışma',
    roleOwnerId: 'lutfi',
  },
  {
    id: 'loc_park',
    name: 'Şehir Parkı',
    kind: 'park',
    x: 1520,
    y: 1120,
    radius: 78,
    description: 'Dinlenme bankları, ağaçlık yürüyüş yolu ve park bakım noktası.',
    actionText: 'Parkta Dinlen',
    roleOwnerId: 'selim',
  },
  {
    id: 'loc_school',
    name: 'Atatürk İlkokulu',
    kind: 'school',
    x: 520,
    y: 620,
    radius: 75,
    description: 'Kasaba çocuklarının eğitim gördüğü Atatürk İlkokulu ve güvenli yaya geçidi.',
    actionText: 'Okul Çevresi Kontrolü',
    roleOwnerId: 'selim',
  },
  {
    id: 'loc_dealer',
    name: 'Oto Galeri',
    kind: 'dealer',
    x: 1720,
    y: 620,
    radius: 78,
    description: 'Tofaş Şahin, Hyundai ix35, Motosiklet, Bisiklet ve araç filonu buradan satın al.',
    actionText: 'Oto Galeriye Gir',
  },
  {
    id: 'loc_gas_1',
    name: 'Yozgat Akaryakıt',
    kind: 'gas',
    x: 2040,
    y: 620,
    radius: 82,
    description: 'Aracının yakıtını doldur, bakım yaptır ve yola devam et.',
    actionText: 'Yakıt ve Bakım',
  },
  {
    id: 'loc_garage',
    name: 'Erdem Oto Servis',
    kind: 'garage',
    x: 1320,
    y: 1795,
    radius: 80,
    description: 'Erdemin sahibi olduğu tamir ve modifiye atölyesi. Boya ve motor ayarı.',
    actionText: 'Servise Gir',
    roleOwnerId: 'erdem',
  },
  {
    id: 'loc_warehouse',
    name: 'Lojistik Deposu',
    kind: 'warehouse',
    x: 1840,
    y: 1840,
    radius: 80,
    description: 'Orhanın sarı forkliftiyle palet yüklediği büyük lojistik ambarı.',
    actionText: 'Depo Yükleme',
    roleOwnerId: 'orhan',
  },
  {
    id: 'loc_boiler',
    name: 'Teknik Servis',
    kind: 'boiler',
    x: 1715,
    y: 1410,
    radius: 78,
    description: 'Muhteremin kombi ve kalorifer tesisatı malzeme merkezi.',
    actionText: 'Teknik Servis İşlemi',
    roleOwnerId: 'muhterem',
  },
  {
    id: 'loc_poultry',
    name: 'Pazar - Muammer Tavukçu',
    kind: 'poultry',
    x: 520,
    y: 1415,
    radius: 80,
    description: 'Muammerin taze tavuk tezgahı ve kasaba pazarı.',
    actionText: 'Pazara Gir',
    roleOwnerId: 'muammer',
  },
  {
    id: 'loc_hospital',
    name: 'Sağlık Ocağı',
    kind: 'hospital',
    x: 915,
    y: 1805,
    radius: 82,
    description: 'Acil tedavi ve sağlık kontrolüyle sağlığını tamamen yenile.',
    actionText: 'Sağlık Ocağına Gir',
  },
  {
    id: 'loc_gunshop',
    name: 'Tez Av & Silah Bayii',
    kind: 'gunshop',
    x: 2118,
    y: 1805,
    radius: 80,
    description: 'Avcı Kemalden ruhsatlı tabanca, pompalı, otomatik ve av tüfeği satın al.',
    actionText: 'Silahçıya Gir',
  },
  {
    id: 'loc_airport',
    name: 'Tez Uluslararası Havalimanı',
    kind: 'airport',
    x: 2440,
    y: 1220,
    radius: 95,
    description: 'Uzatılmış 2580m ana pist, çapraz pist, dev yolcu uçakları (A380, B787, 737 MAX, A320neo) ve savaş jeti filosu (KAAN, F-35, F-16, Hürkuş).',
    actionText: 'Uçuş Brifingi',
  },
  {
    id: 'loc_farm',
    name: 'Çiftlik',
    kind: 'farm',
    x: 1640,
    y: 2980,
    radius: 92,
    description: 'Battalın tarım çiftliği. Ekin ekme, hasat ve taze ürün sevkiyatı.',
    actionText: 'Çiftlik Görevi',
    roleOwnerId: 'battal',
  },
  {
    id: 'loc_livestock',
    name: 'Hayvan Çiftliği',
    kind: 'livestock',
    x: 2560,
    y: 2980,
    radius: 95,
    description: 'Ali Varışın inek, koyun ve kümes hayvanlarıyla ilgilendiği besi çiftliği.',
    actionText: 'Besi & Sağım',
    roleOwnerId: 'alivaris',
  },
  {
    id: 'loc_concrete',
    name: 'Beton Santrali',
    kind: 'concrete',
    x: 2920,
    y: 2380,
    radius: 92,
    description: 'Mustafanın işlettiği silolu beton üretim santrali.',
    actionText: 'Santral Kontrolü',
    roleOwnerId: 'mustafa',
  },
  {
    id: 'loc_marble',
    name: 'Mermer Atölyesi',
    kind: 'marble',
    x: 3420,
    y: 3110,
    radius: 92,
    description: 'Polatın dağ eteğindeki mermer kesim ve cilalama atölyesi.',
    actionText: 'Mermer İşlemi',
    roleOwnerId: 'polat',
  },
  {
    id: 'loc_construction',
    name: 'Güney Yayla Şantiyesi',
    kind: 'construction',
    x: 2150,
    y: 3260,
    radius: 92,
    description: 'Güney yaylasındaki büyük konut ve beton döküm alanı.',
    actionText: 'Şantiye Kontrolü',
    roleOwnerId: 'mustafa',
  },
  {
    id: 'loc_viewpoint',
    name: 'Seyir Tepesi',
    kind: 'viewpoint',
    x: 3620,
    y: 2460,
    radius: 95,
    description: 'Tüm kasabayı, havalimanını ve dağı kuş bakışı izleyen doğa terası.',
    actionText: 'Manzarayı İzle',
  },
  {
    id: 'loc_port',
    name: 'Güney Köprü İskelesi',
    kind: 'port',
    x: 440,
    y: 1840,
    radius: 78,
    description: 'Kıyı tekne iskelesi ve su kenarı yürüyüş alanı.',
    actionText: 'Kıyı Kontrolü',
  },
  {
    id: 'loc_sehitlik',
    name: 'Kasaba Şehitliği',
    kind: 'sehitlik',
    x: SEHITLIK_BOUNDS.x,
    y: SEHITLIK_BOUNDS.y,
    radius: 95,
    description: 'Vatan için canını feda eden aziz şehitlerimizin huzurlu anıt mezarı. Toprak yollardan tamamen ayrılmış sessiz bölge.',
    actionText: 'Saygı Duruşu & Dua',
  },
  {
    id: 'loc_quarry',
    name: 'Toprak ve Agrega Ocağı',
    kind: 'quarry',
    x: QUARRY_BOUNDS.centerX,
    y: QUARRY_BOUNDS.centerY,
    radius: 115,
    description: 'Ekskavatör ile kazı yapıp damperli kamyona veya traktöre verimli toprak ve agrega yükleme sahası.',
    actionText: 'Toprak / Agrega Yükle',
  },
  {
    id: 'loc_power_plant',
    name: 'Termik & Enerji Santrali',
    kind: 'power_plant',
    x: POWER_PLANT_BOUNDS.centerX,
    y: POWER_PLANT_BOUNDS.centerY,
    radius: 110,
    description: 'Ocaktan damperli kamyonla getirilen agrega ve dolgu toprağının teslim edildiği enerji tesisi.',
    actionText: 'Agrega Boşalt / Teslim Et',
  },
  {
    id: 'loc_yenisehir',
    name: 'Yenişehir Sanayi & Liman',
    kind: 'yenisehir',
    x: 5200,
    y: 4860,
    radius: 105,
    description: 'İkinci şehir merkezi: modern konutlar, lojistik ambarları, sanayi bulvarı ve liman vinci.',
    actionText: 'Yenişehir Bölge Kontrolü',
  },
  {
    id: 'loc_yemeksepeti',
    name: 'Yemeksepeti Dağıtım Merkezi',
    kind: 'yemeksepeti',
    x: YEMEKSEPETI_BOUNDS.x,
    y: YEMEKSEPETI_BOUNDS.y,
    radius: 92,
    description: 'Yenişehir sıcak sipariş merkezi. Motosiklet (S1000RR, R7, R6) veya otomobilinle paket alıp teslim et!',
    actionText: 'Sıcak Sipariş Al',
  },
  {
    id: 'loc_ys_fields',
    name: 'Yenişehir Tarım Tarlaları',
    kind: 'field',
    x: 5380,
    y: 3525,
    radius: 112,
    description: 'Yenişehir çevresindeki verimli buğday ve sebze tarlaları. Traktörle toprak dök veya hasat kontrolü yap.',
    actionText: 'Tarla İşi / Toprak Dök',
    roleOwnerId: 'battal',
  },
];

export const CITY_BUILDINGS: CityBuilding[] = [
  // Row 1 (y: 420..605)
  {
    id: 'b_school',
    x: 415,
    y: 420,
    w: 205,
    h: 170,
    height: 82,
    wallColor: '#FDE68A',
    sideColor: '#D97706',
    roofColor: '#991B1B',
    label: 'ATATÜRK İLKOKULU',
    brandKind: 'school',
    windowGlow: '#FEF3C7',
  },
  {
    id: 'b_ev_1',
    x: 820,
    y: 425,
    w: 190,
    h: 165,
    height: 88,
    wallColor: '#E7E5E4',
    sideColor: '#A8A29E',
    roofColor: '#9A3412',
    label: 'KONUT MAHALLESİ',
    brandKind: 'house',
    enterableId: 'ev_1',
    doorX: 915,
    doorY: 620,
    windowGlow: '#FCD34D',
  },
  {
    id: 'b_a101',
    x: 1218,
    y: 430,
    w: 205,
    h: 170,
    height: 68,
    wallColor: '#0284C7',
    sideColor: '#0369A1',
    roofColor: '#E0F2FE',
    label: 'A101 SÜPERMARKET',
    brandKind: 'a101',
    enterableId: 'a101',
    doorX: 1322,
    doorY: 625,
    windowGlow: '#BAE6FD',
  },
  {
    id: 'b_oto_galeri',
    x: 1618,
    y: 430,
    w: 205,
    h: 165,
    height: 76,
    wallColor: '#1E293B',
    sideColor: '#0F172A',
    roofColor: '#38BDF8',
    label: 'OTO GALERİ',
    brandKind: 'dealer',
    enterableId: 'oto_galeri',
    doorX: 1720,
    doorY: 620,
    windowGlow: '#93C5FD',
  },
  {
    id: 'b_gas_station',
    x: 2010,
    y: 430,
    w: 205,
    h: 165,
    height: 48,
    wallColor: '#0F766E',
    sideColor: '#115E59',
    roofColor: '#14B8A6',
    label: 'YOZGAT AKARYAKIT',
    brandKind: 'gas',
    windowGlow: '#99F6E4',
  },

  // Row 2 (y: 820..1010)
  {
    id: 'b_berber',
    x: 420,
    y: 830,
    w: 185,
    h: 160,
    height: 64,
    wallColor: '#2B3548',
    sideColor: '#1D2433',
    roofColor: '#3E4C66',
    label: 'YOZGAT BERBER',
    brandKind: 'barber',
    enterableId: 'berber',
    doorX: 512,
    doorY: 1015,
    windowGlow: '#93C5FD',
  },
  {
    id: 'b_cami',
    x: 815,
    y: 820,
    w: 200,
    h: 180,
    height: 92,
    wallColor: '#F1F5F9',
    sideColor: '#CBD5E1',
    roofColor: '#065F46',
    label: 'MERKEZ CAMİİ',
    brandKind: 'mosque',
    enterableId: 'cami',
    doorX: 915,
    doorY: 1025,
    windowGlow: '#FDE68A',
  },
  {
    id: 'b_bim',
    x: 1218,
    y: 825,
    w: 205,
    h: 170,
    height: 68,
    wallColor: '#B91C1C',
    sideColor: '#991B1B',
    roofColor: '#EFF6FF',
    label: 'BİM SÜPERMARKET',
    brandKind: 'bim',
    enterableId: 'bim',
    doorX: 1322,
    doorY: 1020,
    windowGlow: '#FECACA',
  },
  {
    id: 'b_restoran',
    x: 1622,
    y: 830,
    w: 190,
    h: 165,
    height: 70,
    wallColor: '#572B1C',
    sideColor: '#3E1E13',
    roofColor: '#783B26',
    label: 'TEZ OCAKBAŞI',
    brandKind: 'restaurant',
    enterableId: 'restoran',
    doorX: 1718,
    doorY: 1015,
    windowGlow: '#FDBA74',
  },
  {
    id: 'b_airport_terminal',
    x: 2020,
    y: 820,
    w: 195,
    h: 200,
    height: 110,
    wallColor: '#334155',
    sideColor: '#1E293B',
    roofColor: '#475569',
    label: 'HAVALİMANI TERMİNALİ',
    brandKind: 'airport_terminal',
    windowGlow: '#38BDF8',
  },

  // Row 3 (y: 1220..1405)
  {
    id: 'b_tavukcu',
    x: 418,
    y: 1225,
    w: 200,
    h: 165,
    height: 62,
    wallColor: '#7F1D1D',
    sideColor: '#450A0A',
    roofColor: '#F59E0B',
    label: 'PAZAR - MUAMMER TAVUKÇU',
    brandKind: 'poultry',
    enterableId: 'tavukcu',
    doorX: 520,
    doorY: 1415,
    windowGlow: '#FDE68A',
  },
  {
    id: 'b_municipality',
    x: 820,
    y: 1220,
    w: 200,
    h: 185,
    height: 128,
    wallColor: '#E2E8F0',
    sideColor: '#94A3B8',
    roofColor: '#1E3A8A',
    label: 'BELEDİYE MEYDANI',
    brandKind: 'municipality',
    hasHelipad: true,
    windowGlow: '#E5A93C',
  },
  {
    id: 'b_butik',
    x: 1218,
    y: 1225,
    w: 175,
    h: 155,
    height: 68,
    wallColor: '#312E4B',
    sideColor: '#221F36',
    roofColor: '#45406B',
    label: 'KÖŞE BUTİK',
    brandKind: 'shop',
    enterableId: 'butik',
    doorX: 1305,
    doorY: 1405,
    windowGlow: '#C4B5FD',
  },
  {
    id: 'b_teknik_servis',
    x: 1620,
    y: 1225,
    w: 195,
    h: 160,
    height: 76,
    wallColor: '#334155',
    sideColor: '#1E293B',
    roofColor: '#DC2626',
    label: 'TEKNİK SERVİS',
    brandKind: 'boiler',
    windowGlow: '#FCA5A5',
  },
  {
    id: 'b_precinct',
    x: 2020,
    y: 1245,
    w: 185,
    h: 165,
    height: 105,
    wallColor: '#1F2A3C',
    sideColor: '#161E2B',
    roofColor: '#2D3C54',
    label: 'EMNİYET MÜDÜRLÜĞÜ',
    windowGlow: '#60A5FA',
  },

  // Row 4 (y: 1615..1810)
  {
    id: 'b_apartman_1',
    x: 425,
    y: 1615,
    w: 185,
    h: 165,
    height: 122,
    wallColor: '#D6D3D1',
    sideColor: '#A8A29E',
    roofColor: '#7C2D12',
    label: 'YILDIZ APARTMANI',
    brandKind: 'apartment',
    windowGlow: '#FBBF24',
  },
  {
    id: 'b_saglik',
    x: 815,
    y: 1615,
    w: 205,
    h: 170,
    height: 92,
    wallColor: '#F1F5F9',
    sideColor: '#CBD5E1',
    roofColor: '#DC2626',
    label: 'SAĞLIK OCAĞI',
    brandKind: 'hospital',
    enterableId: 'saglik_ocagi',
    doorX: 915,
    doorY: 1805,
    windowGlow: '#F87171',
  },
  {
    id: 'b_garage',
    x: 1218,
    y: 1615,
    w: 205,
    h: 160,
    height: 66,
    wallColor: '#1E3A8A',
    sideColor: '#172554',
    roofColor: '#F59E0B',
    label: 'ERDEM OTO SERVİS',
    brandKind: 'garage',
    enterableId: 'garaj',
    doorX: 1320,
    doorY: 1795,
    windowGlow: '#F59E0B',
  },
  {
    id: 'b_warehouse',
    x: 1620,
    y: 1620,
    w: 200,
    h: 170,
    height: 82,
    wallColor: '#2A2F38',
    sideColor: '#1B1F26',
    roofColor: '#EAB308',
    label: 'LOJİSTİK DEPOSU',
    brandKind: 'logistics',
    windowGlow: '#FDE047',
  },
  {
    id: 'b_silahci',
    x: 2020,
    y: 1615,
    w: 195,
    h: 165,
    height: 70,
    wallColor: '#292524',
    sideColor: '#1C1917',
    roofColor: '#B45309',
    label: 'TEZ AV & SİLAH BAYİİ',
    brandKind: 'gunshop',
    enterableId: 'silahci',
    doorX: 2118,
    doorY: 1805,
    windowGlow: '#F59E0B',
  },

  // Expanded San Andreas-Style International Airport Complex (x: 2460..3900)
  {
    id: 'b_airport_tower',
    x: 2515,
    y: 1090,
    w: 110,
    h: 110,
    height: 245,
    wallColor: '#CBD5E1',
    sideColor: '#64748B',
    roofColor: '#0F172A',
    label: 'HAVA TRAFİK KULESİ',
    brandKind: 'airport_tower',
    windowGlow: '#38BDF8',
  },
  {
    id: 'b_hangar_1',
    x: 2490,
    y: 440,
    w: 225,
    h: 195,
    height: 98,
    wallColor: '#3F4A59',
    sideColor: '#2B333E',
    roofColor: '#475569',
    label: 'HANGAR 1 · İŞ JETLERİ',
    brandKind: 'hangar',
  },
  {
    id: 'b_hangar_2',
    x: 2490,
    y: 740,
    w: 225,
    h: 195,
    height: 98,
    wallColor: '#334155',
    sideColor: '#1E293B',
    roofColor: '#64748B',
    label: 'HANGAR 2 · KARGO & BAKIM',
    brandKind: 'hangar',
  },
  {
    id: 'b_hangar_3',
    x: 2490,
    y: 1580,
    w: 225,
    h: 195,
    height: 98,
    wallColor: '#475569',
    sideColor: '#334155',
    roofColor: '#3F4A59',
    label: 'HANGAR 3 · HAVA FİLOSU',
    brandKind: 'hangar',
  },
  {
    id: 'b_fuel_depot',
    x: 2500,
    y: 1320,
    w: 170,
    h: 145,
    height: 76,
    wallColor: '#E2E8F0',
    sideColor: '#94A3B8',
    roofColor: '#EA580C',
    label: 'AVGAS & JET YAKIT DEPOSU',
    brandKind: 'fuel_depot',
  },

  // Rural & Industrial / Countryside Landmarks
  {
    id: 'b_ciftlik',
    x: 1540,
    y: 2780,
    w: 200,
    h: 165,
    height: 74,
    wallColor: '#F5EFE6',
    sideColor: '#D6CFC2',
    roofColor: '#B45309',
    label: 'ÇİFTLİK (BATTAL)',
    brandKind: 'farm',
    windowGlow: '#FDE68A',
  },
  {
    id: 'b_hayvan_ciftligi',
    x: 2460,
    y: 2780,
    w: 210,
    h: 165,
    height: 72,
    wallColor: '#78350F',
    sideColor: '#451A03',
    roofColor: '#991B1B',
    label: 'HAYVAN ÇİFTLİĞİ',
    brandKind: 'livestock',
    windowGlow: '#FDBA74',
  },
  {
    id: 'b_beton_santrali',
    x: 2820,
    y: 2180,
    w: 205,
    h: 165,
    height: 118,
    wallColor: '#64748B',
    sideColor: '#475569',
    roofColor: '#EA580C',
    label: 'BETON SANTRALİ',
    brandKind: 'concrete',
    windowGlow: '#FB923C',
  },
  {
    id: 'b_marble_workshop',
    x: 3320,
    y: 2920,
    w: 200,
    h: 160,
    height: 68,
    wallColor: '#94A3B8',
    sideColor: '#64748B',
    roofColor: '#F8FAFC',
    label: 'MERMER ATÖLYESİ',
    brandKind: 'marble',
    windowGlow: '#E2E8F0',
  },
  {
    id: 'b_construction_site',
    x: 2050,
    y: 3140,
    w: 195,
    h: 155,
    height: 98,
    wallColor: '#7C2D12',
    sideColor: '#57200D',
    roofColor: '#EA580C',
    label: 'YAYLA ŞANTİYESİ',
    brandKind: 'construction',
  },
  // Quarry & Power Plant Industrial Buildings
  {
    id: 'b_quarry_office',
    x: 4760,
    y: 2010,
    w: 165,
    h: 120,
    height: 54,
    wallColor: '#475569',
    sideColor: '#334155',
    roofColor: '#F59E0B',
    label: 'TOPRAK OCAĞI ŞEFİ',
    brandKind: 'quarry_office',
    windowGlow: '#FDE68A',
  },
  {
    id: 'b_power_plant_main',
    x: 4740,
    y: 3140,
    w: 220,
    h: 195,
    height: 112,
    wallColor: '#334155',
    sideColor: '#1E293B',
    roofColor: '#F97316',
    label: 'TERMİK SANTRAL',
    brandKind: 'power_plant',
    windowGlow: '#FB923C',
  },
  // 2nd City District: Yenişehir Sanayi & Liman (x: 4380..6080, y: 4040..5740)
  {
    id: 'b_ys_apart_1',
    x: 4820,
    y: 4480,
    w: 240,
    h: 210,
    height: 152,
    wallColor: '#CBD5E1',
    sideColor: '#64748B',
    roofColor: '#0F172A',
    label: 'YENİŞEHİR REZİDANS',
    brandKind: 'apartment',
    windowGlow: '#7DD3FC',
  },
  {
    id: 'b_ys_trade',
    x: 5340,
    y: 4480,
    w: 260,
    h: 210,
    height: 136,
    wallColor: '#1E293B',
    sideColor: '#0F172A',
    roofColor: '#10B981',
    label: 'YENİŞEHİR TİCARET',
    brandKind: 'shop',
    windowGlow: '#6EE7B7',
  },
  {
    id: 'b_ys_warehouse',
    x: 4820,
    y: 5020,
    w: 260,
    h: 210,
    height: 92,
    wallColor: '#374151',
    sideColor: '#1F2937',
    roofColor: '#EAB308',
    label: 'YENİŞEHİR LOJİSTİK',
    brandKind: 'logistics',
    windowGlow: '#FDE047',
  },
  {
    id: 'b_ys_port_crane',
    x: 5360,
    y: 5020,
    w: 230,
    h: 210,
    height: 84,
    wallColor: '#0E7490',
    sideColor: '#155E75',
    roofColor: '#F97316',
    label: 'LİMAN KONTEYNER VİNCİ',
    brandKind: 'port_crane',
    windowGlow: '#67E8F9',
  },
  {
    id: 'b_ys_gas',
    x: 4405,
    y: 4490,
    w: 170,
    h: 185,
    height: 52,
    wallColor: '#0F766E',
    sideColor: '#115E59',
    roofColor: '#2DD4BF',
    label: 'YENİŞEHİR AKARYAKIT',
    brandKind: 'gas',
    windowGlow: '#99F6E4',
  },
  {
    id: 'b_ys_yemeksepeti',
    x: 5340,
    y: 4065,
    w: 260,
    h: 175,
    height: 74,
    wallColor: '#DB2777',
    sideColor: '#9D174D',
    roofColor: '#FCE7F3',
    label: 'YEMEKSEPETİ MERKEZİ',
    brandKind: 'yemeksepeti',
    windowGlow: '#FBCFE8',
  },
];

// Build deterministic static colliders: trees (town sidewalks, parks, forest), boulders/rocks, stalls, silos
function generateWorldColliders(): WorldCollider[] {
  const list: WorldCollider[] = [];

  const isClear = (x: number, y: number, pad: number): boolean => {
    if (
      isInsideAirport(x, y) ||
      isInsideYeniSehir(x, y) ||
      isOnPavedRoad(x, y) ||
      isOnRunway(x, y) ||
      isWaterAt(x, y)
    ) {
      return false;
    }
    if (Math.hypot(x - SEHITLIK_BOUNDS.x, y - SEHITLIK_BOUNDS.y) < SEHITLIK_BOUNDS.radius + 30) {
      return false;
    }
    if (
      x >= QUARRY_BOUNDS.xMin - 40 &&
      x <= QUARRY_BOUNDS.xMax + 40 &&
      y >= QUARRY_BOUNDS.yMin - 40 &&
      y <= QUARRY_BOUNDS.yMax + 40
    ) {
      return false;
    }
    if (
      x >= POWER_PLANT_BOUNDS.xMin - 40 &&
      x <= POWER_PLANT_BOUNDS.xMax + 40 &&
      y >= POWER_PLANT_BOUNDS.yMin - 40 &&
      y <= POWER_PLANT_BOUNDS.yMax + 40
    ) {
      return false;
    }
    for (const f of YENISEHIR_FIELDS) {
      if (x >= f.x - 28 && x <= f.x + f.w + 28 && y >= f.y - 28 && y <= f.y + f.h + 28) {
        return false;
      }
    }
    if (distanceToDirtRoad(x, y) < 82) return false;
    for (const b of CITY_BUILDINGS) {
      if (x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad) {
        return false;
      }
      if (b.doorX && b.doorY && Math.hypot(x - b.doorX, y - b.doorY) < 95) return false;
    }
    for (const loc of CITY_LOCATIONS) {
      if (Math.hypot(x - loc.x, y - loc.y) < 75) return false;
    }
    return true;
  };

  // Curated park & neighborhood trees
  const fixedTrees: Array<[number, number, number]> = [
    [1415, 1250, 1.15],
    [1440, 1345, 1.05],
    [1520, 1245, 1.1],
    [660, 1185, 1.0],
    [660, 785, 1.0],
    [1060, 785, 1.05],
    [1460, 785, 1.0],
    [1860, 785, 1.0],
    [660, 1585, 1.0],
    [1060, 1585, 1.05],
    [1860, 1585, 1.05],
    [350, 1985, 1.1],
    [760, 1985, 1.1],
    [1460, 1985, 1.15],
    [1860, 1985, 1.15],
  ];

  fixedTrees.forEach(([x, y, scale], idx) => {
    if (isClear(x, y, 28)) {
      list.push({ id: `tree_city_${idx}`, kind: 'tree', x, y, radius: 13 * scale, scale, variant: idx % 3 });
    }
  });

  // Countryside & mountain forest trees + boulders
  for (let i = 0; i < 165; i++) {
    const px = 220 + ((i * 587 + 193) % (WORLD_SIZE - 440));
    const py = 200 + ((i * 733 + 419) % (WORLD_SIZE - 420));
    const inTownBox = px > 240 && px < 4160 && py > 220 && py < 2050;
    if (inTownBox) continue;
    if (!isClear(px, py, 44)) continue;

    const elev = getTerrainHeight(px, py);
    if (elev > 58 && i % 3 === 0) {
      const sc = 0.85 + (i % 4) * 0.25;
      list.push({ id: `rock_${i}`, kind: 'rock', x: px, y: py, radius: 22 * sc, scale: sc, variant: i % 3 });
    } else {
      const sc = 0.95 + (i % 4) * 0.22;
      list.push({ id: `tree_wild_${i}`, kind: 'tree', x: px, y: py, radius: 14 * sc, scale: sc, variant: i % 3 });
    }
  }

  // Pazar wooden stalls outside Muammer's shop
  const stalls: Array<[number, number]> = [
    [400, 1418],
    [625, 1418],
  ];
  stalls.forEach(([sx, sy], idx) => {
    list.push({ id: `stall_${idx}`, kind: 'stall', x: sx, y: sy, radius: 18, scale: 1, variant: idx });
  });

  return list;
}

export const WORLD_COLLIDERS: WorldCollider[] = generateWorldColliders();

export function createWorkplaceNpcs(): WorkplaceNpc[] {
  const npcs: WorkplaceNpc[] = ROLES.map((role) => ({
    id: `npc_role_${role.id}`,
    roleId: role.id,
    name: role.characterName,
    title: `${role.profession} (${role.workplace})`,
    x: role.spawnX,
    y: role.spawnY,
    homeX: role.spawnX,
    homeY: role.spawnY,
    angle: Math.PI * 0.5,
    dialogue: role.dialogueGreeting,
    interiorId:
      role.id === 'erdem'
        ? 'garaj'
        : role.id === 'lutfi'
          ? 'cami'
          : role.id === 'muammer'
            ? 'tavukcu'
            : undefined,
    appearance: role.appearance,
  }));

  // Airport terminal & apron staff
  npcs.push(
    {
      id: 'npc_airport_staff_1',
      name: 'Havalimanı Görevlisi Hakan',
      title: 'Apron & Uçuş Koordinatörü',
      x: 2385,
      y: 1190,
      homeX: 2385,
      homeY: 1190,
      angle: 0,
      dialogue:
        'Tez Havalimanına hoş geldiniz! Pist açık; pervaneli Cessna veya jet ile kalkış yapabilirsiniz.',
      locationId: 'loc_airport',
      appearance: {
        hairStyle: 'cap',
        hairHex: '#1F2937',
        hatHex: '#0284C7',
        skinHex: '#E0B294',
        shirtHex: '#E0F2FE',
        jacketHex: '#0F172A',
        pantsHex: '#0F172A',
        bodyWidthScale: 1.0,
        bodyHeightScale: 1.01,
        propKind: 'clipboard',
      },
    },
    {
      id: 'npc_airport_staff_2',
      name: 'Güvenlik Görevlisi Deniz',
      title: 'Terminal Yolcu Karşılama',
      x: 2245,
      y: 950,
      homeX: 2245,
      homeY: 950,
      angle: Math.PI * 0.5,
      dialogue: 'Terminal bekleme alanı ve apron servis araçları hazır durumda.',
      locationId: 'loc_airport',
      appearance: {
        hairStyle: 'slick',
        hairHex: '#18181B',
        skinHex: '#E6BCA2',
        shirtHex: '#38BDF8',
        jacketHex: '#1E293B',
        pantsHex: '#0F172A',
        bodyWidthScale: 0.98,
        bodyHeightScale: 1.02,
      },
    }
  );

  return npcs;
}

export function createFarmAnimals(): FarmAnimal[] {
  return [
    { id: 'cow_1', species: 'cow', x: 2495, y: 3020, homeX: 2495, homeY: 3020, angle: 0.4, walkPhase: 0 },
    { id: 'cow_2', species: 'cow', x: 2635, y: 3045, homeX: 2635, homeY: 3045, angle: 2.1, walkPhase: 1.4 },
    { id: 'sheep_1', species: 'sheep', x: 2440, y: 2955, homeX: 2440, homeY: 2955, angle: -0.7, walkPhase: 2.2 },
    { id: 'sheep_2', species: 'sheep', x: 2690, y: 2950, homeX: 2690, homeY: 2950, angle: 1.2, walkPhase: 3.1 },
    { id: 'chicken_1', species: 'chicken', x: 1590, y: 2960, homeX: 1590, homeY: 2960, angle: 0.2, walkPhase: 0.6 },
    { id: 'chicken_2', species: 'chicken', x: 1700, y: 2965, homeX: 1700, homeY: 2965, angle: -1.1, walkPhase: 2.0 },
    { id: 'chicken_3', species: 'chicken', x: 565, y: 1445, homeX: 565, homeY: 1445, angle: 1.7, walkPhase: 1.1 },
  ];
}

export function createInitialVehicles(
  playerPreferredType: VehicleId,
  customColor?: string
): WorldVehicle[] {
  return [
    {
      id: 'veh_player_main',
      type: playerPreferredType,
      isAircraft: false,
      x: 1120,
      y: 1050,
      z: 0,
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: 0,
      speed: 0,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: false,
      color: customColor || '#F1F5F9',
      occupiedByPlayer: false,
    },
    {
      id: 'veh_tofas_parked',
      type: 'tofas',
      isAircraft: false,
      x: 1380,
      y: 1740,
      z: 0,
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: Math.PI / 2,
      speed: 0,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: false,
      color: '#F1F5F9',
      occupiedByPlayer: false,
    },
    {
      id: 'veh_ix35_parked',
      type: 'ix35',
      isAircraft: false,
      x: 1680,
      y: 665,
      z: 0,
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: 0,
      speed: 0,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: false,
      color: '#334155',
      occupiedByPlayer: false,
    },
    {
      id: 'veh_motor_parked',
      type: 'motor',
      isAircraft: false,
      x: 1270,
      y: 665,
      z: 0,
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: 0.4,
      speed: 0,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: false,
      color: '#DC2626',
      occupiedByPlayer: false,
    },
    {
      id: 'veh_bisiklet_parked',
      type: 'bisiklet',
      isAircraft: false,
      x: 560,
      y: 1055,
      z: 0,
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: -0.3,
      speed: 0,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: false,
      color: '#16A34A',
      occupiedByPlayer: false,
    },
    {
      id: 'veh_forklift_parked',
      type: 'forklift',
      isAircraft: false,
      x: 1865,
      y: 1765,
      z: 0,
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: Math.PI,
      speed: 0,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: false,
      color: '#EAB308',
      occupiedByPlayer: false,
    },
    {
      id: 'veh_airport_service',
      type: 'havalimani_araci',
      isAircraft: false,
      x: 2475,
      y: 1295,
      z: 0,
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: -Math.PI / 2,
      speed: 0,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: false,
      color: '#FACC15',
      occupiedByPlayer: false,
    },
    {
      id: 'veh_farm_van',
      type: 'van',
      isAircraft: false,
      x: 1580,
      y: 2995,
      z: getTerrainHeight(1580, 2995),
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: 0,
      speed: 0,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: false,
      color: '#3F6212',
      occupiedByPlayer: false,
    },
    {
      id: 'veh_police_1',
      type: 'police',
      isAircraft: false,
      isPolice: true,
      x: 1965,
      y: 1320,
      z: 0,
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: 0,
      speed: 0,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: false,
      color: '#0F172A',
      occupiedByPlayer: false,
    },
    // Heavy Farm & Construction Machinery (Traktör, Ekskavatör, Damperli Kamyon)
    {
      id: 'veh_farm_tractor',
      type: 'traktor',
      isAircraft: false,
      x: 1755,
      y: 2995,
      z: getTerrainHeight(1755, 2995),
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: Math.PI * 0.5,
      speed: 0,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: false,
      color: '#DC2626',
      occupiedByPlayer: false,
      hasCargo: false,
      cargoType: 'none',
    },
    {
      id: 'veh_quarry_excavator',
      type: 'ekskavator',
      isAircraft: false,
      x: 4520,
      y: 2210,
      z: getTerrainHeight(4520, 2210),
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: 0.4,
      speed: 0,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: false,
      color: '#F59E0B',
      occupiedByPlayer: false,
      hasCargo: false,
      cargoType: 'none',
    },
    {
      id: 'veh_quarry_dump_1',
      type: 'damperli_kamyon',
      isAircraft: false,
      x: 4615,
      y: 2350,
      z: getTerrainHeight(4615, 2350),
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: Math.PI * 0.5,
      speed: 0,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: false,
      color: '#EA580C',
      occupiedByPlayer: false,
      hasCargo: false,
      cargoType: 'none',
    },
    {
      id: 'veh_farm_dump_2',
      type: 'damperli_kamyon',
      isAircraft: false,
      x: 1490,
      y: 3040,
      z: getTerrainHeight(1490, 3040),
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: 0,
      speed: 0,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: false,
      color: '#CA8A04',
      occupiedByPlayer: false,
      hasCargo: false,
      cargoType: 'none',
    },
    {
      id: 'veh_plant_excavator',
      type: 'ekskavator',
      isAircraft: false,
      x: 4545,
      y: 3340,
      z: getTerrainHeight(4545, 3340),
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: -0.3,
      speed: 0,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: false,
      color: '#EAB308',
      occupiedByPlayer: false,
      hasCargo: false,
      cargoType: 'none',
    },
    // 5 Featured Cars + 3 Superbikes across Merkez & Yenişehir
    {
      id: 'veh_bmw_m3_dealer',
      type: 'bmw_m3',
      isAircraft: false,
      x: 1785,
      y: 665,
      z: 0,
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: 0,
      speed: 0,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: false,
      color: '#1D4ED8',
      occupiedByPlayer: false,
    },
    {
      id: 'veh_peugeot_307_merkez',
      type: 'peugeot_307',
      isAircraft: false,
      x: 1210,
      y: 1050,
      z: 0,
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: Math.PI,
      speed: 0,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: false,
      color: '#94A3B8',
      occupiedByPlayer: false,
    },
    {
      id: 'veh_megane_4_merkez',
      type: 'megane_4',
      isAircraft: false,
      x: 1580,
      y: 1050,
      z: 0,
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: 0,
      speed: 0,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: false,
      color: '#E2E8F0',
      occupiedByPlayer: false,
    },
    {
      id: 'veh_s1000rr_dealer',
      type: 'bmw_s1000rr',
      isAircraft: false,
      x: 1625,
      y: 665,
      z: 0,
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: 0.25,
      speed: 0,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: false,
      color: '#F8FAFC',
      occupiedByPlayer: false,
    },
    {
      id: 'veh_r7_merkez',
      type: 'yamaha_r7',
      isAircraft: false,
      x: 1040,
      y: 1050,
      z: 0,
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: -0.2,
      speed: 0,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: false,
      color: '#1E40AF',
      occupiedByPlayer: false,
    },
    {
      id: 'veh_r6_yemeksepeti',
      type: 'yamaha_r6',
      isAircraft: false,
      x: 5400,
      y: 4325,
      z: 0,
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: 0,
      speed: 0,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: false,
      color: '#0F172A',
      occupiedByPlayer: false,
    },
    {
      id: 'veh_s1000rr_yemeksepeti',
      type: 'bmw_s1000rr',
      isAircraft: false,
      x: 5545,
      y: 4325,
      z: 0,
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: Math.PI,
      speed: 0,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: false,
      color: '#DB2777',
      occupiedByPlayer: false,
    },
    // Yenişehir 2nd City Parked Cars
    {
      id: 'veh_ys_sedan',
      type: 'megane_4',
      isAircraft: false,
      x: 5150,
      y: 4810,
      z: 0,
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: 0,
      speed: 0,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: false,
      color: '#0EA5E9',
      occupiedByPlayer: false,
    },
    {
      id: 'veh_ys_coupe',
      type: 'bmw_m3',
      isAircraft: false,
      x: 5690,
      y: 4810,
      z: 0,
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: Math.PI,
      speed: 0,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: false,
      color: '#10B981',
      occupiedByPlayer: false,
    },
    {
      id: 'veh_ys_tractor',
      type: 'traktor',
      isAircraft: false,
      x: 5470,
      y: 3530,
      z: getTerrainHeight(5470, 3530),
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: 0,
      speed: 0,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: false,
      color: '#16A34A',
      occupiedByPlayer: false,
      hasCargo: false,
      cargoType: 'none',
    },
    // === 5 NEW TRACTORS & 2 COMBINE HARVESTERS (Rent First, Then Buy) ===
    {
      id: 'veh_farm_nh_60_66s',
      type: 'nh_60_66s',
      isAircraft: false,
      x: 1445,
      y: 2925,
      z: getTerrainHeight(1445, 2925),
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: 0,
      speed: 0,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: false,
      color: '#0055A4',
      occupiedByPlayer: false,
      hasCargo: false,
      cargoType: 'none',
    },
    {
      id: 'veh_farm_mf_6s',
      type: 'mf_6s',
      isAircraft: false,
      x: 1855,
      y: 2925,
      z: getTerrainHeight(1855, 2925),
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: Math.PI,
      speed: 0,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: false,
      color: '#C8102E',
      occupiedByPlayer: false,
      hasCargo: false,
      cargoType: 'none',
    },
    {
      id: 'veh_farm_nh_t55',
      type: 'nh_t55',
      isAircraft: false,
      x: 1855,
      y: 3060,
      z: getTerrainHeight(1855, 3060),
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: Math.PI,
      speed: 0,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: false,
      color: '#0284C7',
      occupiedByPlayer: false,
      hasCargo: false,
      cargoType: 'none',
    },
    {
      id: 'veh_farm_nh_5080',
      type: 'nh_5080',
      isAircraft: false,
      x: 1320,
      y: 3045,
      z: getTerrainHeight(1320, 3045),
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: 0,
      speed: 0,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: false,
      color: '#FACC15',
      occupiedByPlayer: false,
      hasCargo: false,
      cargoType: 'none',
    },
    {
      id: 'veh_ys_mf_5s',
      type: 'mf_5s',
      isAircraft: false,
      x: 5255,
      y: 3525,
      z: getTerrainHeight(5255, 3525),
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: 0,
      speed: 0,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: false,
      color: '#DC2626',
      occupiedByPlayer: false,
      hasCargo: false,
      cargoType: 'none',
    },
    {
      id: 'veh_ys_nh_t110',
      type: 'nh_t110',
      isAircraft: false,
      x: 5600,
      y: 3525,
      z: getTerrainHeight(5600, 3525),
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: Math.PI,
      speed: 0,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: false,
      color: '#0066CC',
      occupiedByPlayer: false,
      hasCargo: false,
      cargoType: 'none',
    },
    {
      id: 'veh_ys_nh_590',
      type: 'nh_590',
      isAircraft: false,
      x: 5415,
      y: 3675,
      z: getTerrainHeight(5415, 3675),
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: 0,
      speed: 0,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: false,
      color: '#EAB308',
      occupiedByPlayer: false,
      hasCargo: false,
      cargoType: 'none',
    },
    // 24 Flyable Airplanes, Widebody Airliners & Fighter Jets Across Extended Airport
    ...(
      [
        { type: 'plane_prop', x: 2850, y: 520, angle: 0 },
        { type: 'plane_jet', x: 2850, y: 690, angle: 0 },
        { type: 'plane_vip', x: 2850, y: 860, angle: 0 },
        { type: 'plane_airliner', x: 2860, y: 1060, angle: 0 },
        { type: 'plane_cargo', x: 2860, y: 1295, angle: 0 },
        { type: 'plane_twin', x: 2850, y: 1505, angle: 0 },
        { type: 'plane_rescue', x: 2850, y: 1680, angle: 0 },
        { type: 'plane_fire', x: 2850, y: 1850, angle: 0 },
        { type: 'plane_fighter', x: 3190, y: 2380, angle: -Math.PI / 2 },
        { type: 'plane_kaan', x: 3190, y: 2645, angle: -Math.PI / 2 },
        { type: 'plane_stunt', x: 3190, y: 310, angle: Math.PI / 2 },
        { type: 'plane_crop', x: 3480, y: 1410, angle: -Math.PI / 2 },
        { type: 'plane_vintage', x: 3650, y: 1410, angle: -Math.PI / 2 },
        { type: 'plane_glider', x: 3820, y: 1410, angle: -Math.PI / 2 },
        { type: 'plane_bush', x: 3980, y: 1410, angle: -Math.PI / 2 },
        { type: 'plane_seaplane', x: 3980, y: 1620, angle: Math.PI },
        // Widebody & Narrowbody Airliners on North-East Heavy Pad
        { type: 'plane_a380', x: 3610, y: 500, angle: Math.PI },
        { type: 'plane_b787', x: 3610, y: 740, angle: Math.PI },
        { type: 'plane_b737_max', x: 3930, y: 540, angle: Math.PI },
        { type: 'plane_a320', x: 3930, y: 740, angle: Math.PI },
        { type: 'plane_a320neo', x: 3930, y: 940, angle: Math.PI },
        // Fighter Jets & Trainer on South-East Military Alert Apron
        { type: 'plane_f35', x: 3560, y: 1660, angle: Math.PI },
        { type: 'plane_f16', x: 3560, y: 1860, angle: Math.PI },
        { type: 'plane_hurkus', x: 3560, y: 2060, angle: Math.PI },
      ] as const
    ).map((slot, idx) => {
      const def = AIRCRAFT.find((a) => a.id === slot.type) ?? AIRCRAFT[0];
      return {
        id: `aircraft_${slot.type}_${idx + 1}`,
        type: def.id,
        isAircraft: true,
        x: slot.x,
        y: slot.y,
        z: 0,
        pitch: 0,
        roll: 0,
        gearDown: true,
        angle: slot.angle,
        speed: 0,
        health: 100,
        doorOpenTimer: 0,
        isTraffic: false,
        color: def.colorPrimary,
        occupiedByPlayer: false,
      };
    }),
    // AI Traffic Vehicles
    {
      id: 'traffic_1',
      type: 'tofas',
      isAircraft: false,
      x: 720,
      y: 500,
      z: 0,
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: Math.PI / 2,
      speed: 115,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: true,
      color: '#F1F5F9',
      occupiedByPlayer: false,
      roadAxis: 'y',
      laneDir: 1,
    },
    {
      id: 'traffic_2',
      type: 'ix35',
      isAircraft: false,
      x: 1520,
      y: 1650,
      z: 0,
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: -Math.PI / 2,
      speed: 110,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: true,
      color: '#334155',
      occupiedByPlayer: false,
      roadAxis: 'y',
      laneDir: -1,
    },
    {
      id: 'traffic_3',
      type: 'motor',
      isAircraft: false,
      x: 600,
      y: 1120,
      z: 0,
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: 0,
      speed: 145,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: true,
      color: '#DC2626',
      occupiedByPlayer: false,
      roadAxis: 'x',
      laneDir: 1,
    },
    {
      id: 'traffic_4',
      type: 'sedan',
      isAircraft: false,
      x: 1750,
      y: 720,
      z: 0,
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: Math.PI,
      speed: 120,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: true,
      color: '#1E3A5F',
      occupiedByPlayer: false,
      roadAxis: 'x',
      laneDir: -1,
    },
    {
      id: 'traffic_5',
      type: 'van',
      isAircraft: false,
      x: 1120,
      y: 1700,
      z: 0,
      pitch: 0,
      roll: 0,
      gearDown: true,
      angle: -Math.PI / 2,
      speed: 100,
      health: 100,
      doorOpenTimer: 0,
      isTraffic: true,
      color: '#475569',
      occupiedByPlayer: false,
      roadAxis: 'y',
      laneDir: -1,
    },
  ];
}

export function createInitialPedestrians(): NpcPedestrian[] {
  const coats = ['#334155', '#475569', '#57534E', '#3F3F46', '#1E3A8A', '#7C2D12'];
  const hairs = ['#18181B', '#451A03', '#71717A', '#27272A'];
  const peds: NpcPedestrian[] = [];

  for (let i = 0; i < 24; i++) {
    const roadX = ROAD_LINES_X[i % ROAD_LINES_X.length];
    const roadY = ROAD_LINES_Y[(i * 2 + 1) % ROAD_LINES_Y.length];
    const onHorizontal = i % 2 === 0;
    const x = onHorizontal
      ? 380 + ((i * 193) % 1650)
      : roadX + (i % 4 === 0 ? -74 : 74);
    const y = onHorizontal
      ? roadY + (i % 4 === 0 ? -74 : 74)
      : 380 + ((i * 211) % 1500);
    const speed = 34 + (i % 4) * 5;
    const dir = i % 2 === 0 ? 1 : -1;

    peds.push({
      id: `ped_${i}`,
      x,
      y,
      vx: onHorizontal ? speed * dir : 0,
      vy: onHorizontal ? 0 : speed * dir,
      knockVx: 0,
      knockVy: 0,
      hitTimer: 0,
      isPolice: i === 5 || i === 13,
      coatColor: i === 5 || i === 13 ? '#0F172A' : coats[i % coats.length],
      skinColor: i % 3 === 0 ? '#D8A281' : '#E5BA9E',
      hairColor: hairs[i % hairs.length],
      walkPhase: i * 0.8,
      turnTimer: 3 + (i % 5),
    });
  }
  return peds;
}

export function resolveBuildingCollisions(
  x: number,
  y: number,
  radius: number,
  altitude = 0
): { x: number; y: number; hit: boolean } {
  let nx = Math.max(85, Math.min(WORLD_SIZE - 85, x));
  let ny = Math.max(85, Math.min(WORLD_SIZE - 85, y));
  let hit = nx !== x || ny !== y;

  // Deep water channel shoreline collision (ground & low-skimming craft only)
  if (altitude <= 8 && isWaterAt(nx, ny)) {
    hit = true;
    if (ny < 2310) ny = 2055;
    else ny = 2565;
  }

  // Helper to push circle (nx, ny, radius) out of solid cylinder (cx, cy, cRadius)
  const pushOutCircle = (cx: number, cy: number, cRadius: number) => {
    const minDist = radius + cRadius;
    const dx = nx - cx;
    const dy = ny - cy;
    const distSq = dx * dx + dy * dy;
    if (distSq < minDist * minDist) {
      hit = true;
      const dist = Math.sqrt(distSq);
      if (dist > 0.001) {
        const push = minDist - dist;
        nx += (dx / dist) * push;
        ny += (dy / dist) * push;
      } else {
        nx += minDist;
      }
    }
  };

  // Run 2 iterations so corner pushes or overlapping structures never shove an entity inside another wall
  for (let pass = 0; pass < 2; pass++) {
    for (const b of CITY_BUILDINGS) {
      const topHeight =
        b.brandKind === 'airport_tower'
          ? b.height + 78
          : b.brandKind === 'power_plant'
            ? b.height + 165
            : b.brandKind === 'port_crane'
              ? b.height + 118
              : b.brandKind === 'hangar'
                ? b.height + 48
                : b.brandKind === 'farm'
                  ? b.height + 58
                  : b.height + 18;

      // Clear roof/tower tops cleanly when flying strictly higher than the structure
      if (altitude > topHeight) continue;

      // Solid main footprint (all ground & airborne craft below roof level)
      const baseTop = b.height + 14;
      if (altitude <= baseTop) {
        const closestX = Math.max(b.x, Math.min(nx, b.x + b.w));
        const closestY = Math.max(b.y, Math.min(ny, b.y + b.h));
        const dx = nx - closestX;
        const dy = ny - closestY;
        const distSq = dx * dx + dy * dy;

        if (distSq < radius * radius) {
          hit = true;
          const dist = Math.sqrt(distSq);
          if (dist > 0.001) {
            const push = radius - dist;
            nx += (dx / dist) * push;
            ny += (dy / dist) * push;
          } else {
            const leftPen = nx - b.x;
            const rightPen = b.x + b.w - nx;
            const topPen = ny - b.y;
            const botPen = b.y + b.h - ny;
            const minPen = Math.min(leftPen, rightPen, topPen, botPen);
            if (minPen === leftPen) nx = b.x - radius;
            else if (minPen === rightPen) nx = b.x + b.w + radius;
            else if (minPen === topPen) ny = b.y - radius;
            else ny = b.y + b.h + radius;
          }
        }
      }

      // Airport Control Tower glass cab, collar & radar shaft (wider than base box)
      if (b.brandKind === 'airport_tower' && altitude >= b.height - 6 && altitude <= b.height + 78) {
        pushOutCircle(b.x + b.w * 0.5, b.y + b.h * 0.5, b.w * 0.78);
      }

      // Power Plant Hyperbolic Cooling Tower & Exhaust Stack (extend above roof)
      if (b.brandKind === 'power_plant') {
        if (altitude <= b.height + 128) {
          pushOutCircle(b.x + b.w * 0.25, b.y + b.h * 0.3, 49);
        }
        if (altitude <= b.height + 165) {
          pushOutCircle(b.x + b.w * 0.82, b.y + b.h * 0.26, 14);
        }
      }
    }

    // Tree trunk, rock, boulder & market stall capsule collisions
    if (altitude <= 58) {
      for (const col of WORLD_COLLIDERS) {
        pushOutCircle(col.x, col.y, col.radius);
      }
    }

    // Re-clamp to world boundaries after push-out
    const clampedX = Math.max(85, Math.min(WORLD_SIZE - 85, nx));
    const clampedY = Math.max(85, Math.min(WORLD_SIZE - 85, ny));
    if (clampedX !== nx || clampedY !== ny) {
      hit = true;
      nx = clampedX;
      ny = clampedY;
    }
  }

  return { x: nx, y: ny, hit };
}
