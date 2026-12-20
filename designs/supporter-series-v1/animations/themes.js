// Yalnızca görsel hareket tanımları; oyun fiziği, süreleri ve puanlar değişmez.
export const THEMES = [
  { id: 'sun_sovereign', name: 'Güneş Hükümdarı', image: '../sun_sovereign-v1.png', color: '#ffcf58', secondary: '#fff0b8', motif: 'sun', signature: 'Güneş Darbesi', detail: 'Altın kıvılcımlar, güneş halkaları ve sıcak ışık izleri.' },
  { id: 'cosmic_oracle', name: 'Kozmik Kâhin', image: '../cosmic_oracle-v1.png', color: '#aab4ff', secondary: '#60eadb', motif: 'star', signature: 'Yıldız Çekimi', detail: 'Yörüngeler, takımyıldızları ve opal parıltılar.' },
  { id: 'dragon_legacy', name: 'Ejderha Mirası', image: '../dragon_legacy-v1.png', color: '#54e5a6', secondary: '#ffbd59', motif: 'scale', signature: 'Ejderha Deparı', detail: 'Yeşim pulları, kehribar kıvılcımlar ve keskin enerji yayları.' },
  { id: 'night_emperor', name: 'Gece İmparatoru', image: '../night_emperor-v1.png', color: '#c68bff', secondary: '#d5dcff', motif: 'diamond', signature: 'Gölge Yarığı', detail: 'Obsidyen gölgeleri, mor kristaller ve geometrik yarıklar.' },
];
export const MODES = [
  { id: 'idle', name: 'Bekleme', duration: 3.6, description: 'Sakin nefes hareketi ve kostüme özgü parıltılar.' },
  { id: 'walk', name: 'Hareket', duration: 2.4, description: 'Yumuşak salınım, hafif esneme ve malzemeye özel izler.' },
  { id: 'jump', name: 'Zıplama', duration: 2.8, description: 'Hazırlık, yay çizerek duvarı aşma ve yumuşak iniş.' },
  { id: 'boost', name: 'Boost', duration: 2, description: 'Öne eğilme, hız çizgileri ve katmanlı hareket izi.' },
  { id: 'magnet', name: 'Mıknatıs', duration: 3.2, description: 'Yörüngeli çekim alanı ve karaktere akan yemler.' },
  { id: 'shield', name: 'Hasar görmezlik', duration: 3.4, description: 'Kostümün temasını kullanan koruma alanı.' },
  { id: 'feast', name: 'Hayalet yeme', duration: 3.2, description: 'Her kostüme özgü hazırlık, darbe ve çözülme sahnesi.' },
];
