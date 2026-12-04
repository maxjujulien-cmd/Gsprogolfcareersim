# Vidéo promo (décembre 2026, v464)

Une publicité d'environ 1 minute tournée dans le vrai jeu (Playwright, capture à 30 images/s) avec une musique originale synthétisée (aucun son externe, donc aucun problème de droits).

1. Une grosse partie de test (mode simulé, une quarantaine de saisons) en JSON.
2. `node tools/promo/make.cjs partie.json` : tourne chaque scène dans `tools/promo/clips/` (cartes titres, ronde en direct, résultats, ligues, fiche, recrues, intersaison « télé », voyage, handicap). Une scène seule : `node tools/promo/make.cjs partie.json round`.
3. La ronde est accélérée au milieu (repères dans `clips/round-marks.json`) : voir la commande ffmpeg `trim … setpts=/6` qui produit `round-ff.mp4`.
4. `python3 tools/promo/montage.py sortie.mp4` (chemins des clips en tête du fichier) : fondus entre scènes.
5. `python3 tools/promo/music.py musique.wav DURÉE DÉBUT_RONDE DÉBUT_FIN`, puis mixage ffmpeg (loudnorm −16 LUFS).

À savoir : la photo du trophée est remplacée par le paysage pendant le tournage ; la photo du trou (`hole-img.webp`) et le paysage (`hero-img.webp`) restent visibles : vérifier leur provenance avant une diffusion publique.
