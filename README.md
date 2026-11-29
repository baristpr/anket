# FoodDecision – AHP & TOPSIS Karar Destek Sistemi

## Çalıştırma
1. `FoodDecision` klasörünü bilgisayarınıza çıkarın.
2. `index.html` dosyasına çift tıklayarak tarayıcıda açın. (Alternatif: VS Code Live Server.)
3. **Anket Formu** bölümünden profil bilgilerini, 10 AHP ikili karşılaştırmasını ve 25 TOPSIS puanını doldurun.
4. Yanıt kaydedilince analiz ekranı otomatik açılır.

## İçerik
- Katılımcı profili ve anket formu
- 5 kriter için 10 ikili karşılaştırmalı AHP
- Geometrik ortalama ile grup karar matrisi
- Normalize matris üzerinden kriter ağırlıkları
- λmax, CI ve CR tutarlılık ölçümü (5 kriter için RI=1,12)
- 5 alternatif x 5 kriter ortalama karar matrisi
- Vektör normu normalizasyonu, ağırlıklı normalize matris ve TOPSIS ideal çözümleri
- Göreli yakınlık katsayısı ve alternatif sıralaması
- Yanıt listesi ve CSV dışa aktarma

## Önemli veri saklama notu
Bu sürüm statik HTML/CSS/JavaScript prototipidir. Yanıtlar `localStorage` ile yalnızca formun doldurulduğu tarayıcıda saklanır. Başka kişilerin internet üzerinden aynı ortak veri havuzuna yanıt göndermesi için Firebase, Supabase veya bir sunucu/veritabanı entegrasyonu eklenmelidir. Bu nedenle farklı cihazlardaki yanıtlar otomatik olarak birleşmez.

## Hesaplama yaklaşımı
- AHP ikili karşılaştırma değerleri: sol taraf lehine 9,7,5,3; eşitlik 1; sağ taraf lehine 1/3,1/5,1/7,1/9.
- Katılımcı matrisleri her ikili karşılaştırma için geometrik ortalama ile birleştirilir.
- AHP ağırlıkları normalize edilmiş grup matrisinin satır ortalamalarıyla hesaplanır.
- TOPSIS karar matrisi her alternatif/kriter için katılımcı puanlarının aritmetik ortalamasıdır.
- Tüm kriterler anket PDF'sinde belirtildiği gibi fayda kriteri kabul edilmiştir.
- En yüksek TOPSIS C* skoru en iyi alternatifi gösterir.

Bu çalışma, ders kapsamında gösterim ve akademik değerlendirme amacıyla hazırlanmış bir prototiptir. Sonuçlar, sisteme girilen katılımcı verilerine bağlıdır.
