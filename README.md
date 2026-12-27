# Sınıf Savaşları

Tarayıcıda (PC + telefon) oynanan 3D arena nişancı. Sınıfta PUBG mantığı: 40×40 m sınıf haritası, 5 silah, botlarla 1v1/3v3.

## Canlı
https://shadowchess44.github.io/sinif-savasalari/

## Kontroller (PC)
- WASD: hareket
- Fare: bakış / ateş (sol tık)
- Boşluk: zıpla
- Shift: atıl (dash)
- 1 / 2: silah slotu
- Q: ıslak peçete at
- E: kalkan (Deneme Kitapçığı)
- C: TPS/FPS kamera
- Sağ tık: zoom (Silgi)

## Telefon
Sol sanal kol hareket, sağ alan kamerayı çevirir. Ateş/Zıpla/Atıl/Peçete/Kalkan butonları, 1-2 silah slotu ve Kamera (TPS/FPS) düğmesi vardır.

## Silahlar
- **Silgi**: keskin nişancı, kafa vuruşu ×2 (zoom: sağ tık)
- **Öğretmen Cetveli**: pompalı, yakın mesafede güçlü
- **Islak Peçete**: kaygan alan bombası (Q)
- **Deneme Kitapçığı**: 120 kalkan (E)
- **Uçlu Kalem**: yakın dövüş + dash (Shift)

Envanter: en fazla 2 silah + 2 bomba. 20 saniye hazırlık ekranı.

## Grafik
Düşük / Orta / Yüksek. Düşük: 512px doku, gölge kapalı, basit malzeme, düşük çözünürlük, min parçacık. Orta/Yüksek: albedo + roughness + normal + AO PBR doku, yumuşak gölge. Telefonda Düşük, PC'de Orta otomatik seçilir; Ayarlar'dan değiştirilir.

## Çalıştırma
```bash
npm install
npm run dev
```

## Test / Build
```bash
npm run typecheck
npm test
npm run build
```

## Not
Bu sürüm offline: botlarla 1v1 ve 3v3. Online (Firebase oda kodu) sonraki turda.
