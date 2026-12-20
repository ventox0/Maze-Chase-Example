// Yeni ürün kimlikleri sabittir; kayıtlar ve multiplayer aynı kataloğu kullanır.
const designs = [
  ["red_fez", "Kırmızı Fes", "Red Fez", 2250],
  ["bunny_ears", "Tavşan Kulakları", "Bunny Ears", 1750],
  ["aviator_cap", "Pilot Başlığı", "Aviator Cap", 3500],
  ["spartan_helm", "Sparta Miğferi", "Spartan Helm", 6000],
  ["flat_cap", "Kasket", "Flat Cap", 1500],
  ["gas_mask", "Gaz Maskesi", "Gas Mask", 4500],
  ["cyber_visor", "Siber Vizör", "Cyber Visor", 5000],
  ["bucket_hat", "Balıkçı Şapkası", "Bucket Hat", 1250],
  ["flower_crown", "Çiçek Tacı", "Flower Crown", 2000],
  ["ushanka", "Uşanka", "Ushanka", 3000],
  ["pirate_bandana", "Korsan Bandanası", "Pirate Bandana", 1250],
  ["police_cap", "Polis Şapkası", "Police Cap", 2500],
  ["fire_helmet", "İtfaiyeci Kaskı", "Fire Helmet", 3500],
  ["winter_beanie", "Kışlık Bere", "Winter Beanie", 1250],
  ["snorkel_mask", "Şnorkel Maskesi", "Snorkel Mask", 2750],
];

export const NEW_HEADS = designs.map(([id, tr, en, price], index) => ({
  id, category: "head", atlas: "newHeads", index, price,
  name: { tr, en }, exclusive: false, original: false,
  preserveBounds: true,
}));

// Atlas alpha sınırlarından ölçülmüş kırpmalar; komşu aksesuarlar alınmaz.
export const NEW_HEAD_REGIONS = [
  [41, 126, 264, 233],
  [326, 53, 319, 309],
  [633, 108, 298, 295],
  [942, 54, 264, 347],
  [1215, 155, 310, 203],
  [32, 412, 299, 281],
  [325, 484, 292, 164],
  [608, 437, 314, 212],
  [918, 445, 306, 204],
  [1207, 417, 317, 283],
  [3, 740, 325, 242],
  [327, 712, 296, 242],
  [613, 710, 329, 258],
  [941, 688, 276, 287],
  [1226, 714, 286, 271],
];

// Açıklığın kafa dairesi, sabit kırpma alanına göre normalize edilir.
export const NEW_HEAD_MOUNTS = Object.fromEntries(NEW_HEADS.map((item, index) => {
  const [left, top, width, height] = NEW_HEAD_REGIONS[index];
  const [x, y, radius] = [
    [177, 366, 110],
    [475, 338, 106],
    [810, 318, 96],
    [1091, 308, 109],
    [1381, 360, 110],
    [172, 537, 109],
    [485, 591, 108],
    [762, 660, 105],
    [1067, 645, 110],
    [1395, 618, 96],
    [210, 940, 96],
    [490, 959, 106],
    [794, 936, 103],
    [1095, 965, 108],
    [1376, 882, 102],
  ][index];
  return [item.id, [(x - left) / width, (y - top) / height, radius / width]];
}));
