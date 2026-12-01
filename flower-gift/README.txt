FLOWER GIFT WEBSITE

FILES
- index.html       = Page 1, opening page
- gifts.html       = Page 2, bouquet / article / music
- thankyou.html    = Page 3, closing page
- style.css        = Shared styling and soft-blue color palette
- script.js        = Article and playlist links + scroll animation
- bouquet.js       = Bouquet 3D ASCII (port dari Python)

RUN LOCALLY
1. Extract the ZIP.
2. Open the extracted "flower-gift" folder in VS Code.
3. Install the "Live Server" extension if you have not already.
4. Open index.html, then click "Go Live" at the bottom-right of VS Code.
5. The browser opens the first page. Use the buttons to move between pages.

EDIT KATA-KATA (HALAMAN 2)
Buka gifts.html, cari komentar "KATA-KATAMU DI SINI", ganti teks di dalam <p>.
Tambah paragraf = copy satu baris <p data-reveal>...</p>.

ADD YOUR LINKS
Open script.js and replace the empty values:
article: "YOUR ARTICLE URL",
playlist: "YOUR PLAYLIST URL"

BOUQUET
- bouquet.js = versi JavaScript dari bouquet.py, dirender langsung di canvas (halaman 2).
- Ketuk kotak bouquet untuk memperbesar (layar penuh). Tutup: ketuk di mana saja / tombol X / Esc.
- Tidak butuh Python / video. Aman untuk hosting statis.
- Pengaturan (kecepatan putar, tulisan "for you", jumlah hati) ada di bagian atas bouquet.js.
- Kredit pembuat asli ada di komentar bouquet.js. Set SHOW_CREDIT = true untuk menampilkannya.

PUBLISH
When all three pages work locally, upload the entire folder contents to a GitHub repository and enable GitHub Pages. Keep all three HTML files, style.css, script.js, and the assets folder together.
