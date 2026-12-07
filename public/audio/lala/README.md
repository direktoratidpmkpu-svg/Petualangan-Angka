# Paket Audio Statis Lala (Opsional)

Letakkan file MP3 hasil generasi offline (mis. Gemini TTS) di folder ini agar **Petualangan Angka** memutarnya secara otomatis sebelum menggunakan cadangan Web Speech API browser:

- **Angka**: `0.mp3` sampai `20.mp3` (dan otomatis mendukung hingga `50.mp3` bila tersedia)
- **Operasi & frasa**: `tambah.mp3`, `kurang.mp3`, `kali.mp3`, `bagi.mp3`, `sama-dengan-berapa.mp3`, `berapa-semuanya.mp3`, `berapa-tersisa.mp3`
- **Ucapan Lala**: `lala-sapa.mp3`, `lala-temani.mp3`, `lala-salah.mp3`, `lala-benar.mp3`, `lala-selesai.mp3`

Jika sebagian atau seluruh file MP3 belum tersedia, aplikasi tetap berjalan lancar menggunakan Web Speech API bahasa Indonesia (`id-ID`) dan efek bunyi Web Audio API tanpa error.
