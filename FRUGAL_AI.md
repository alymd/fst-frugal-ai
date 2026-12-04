# Mnémo : un assistant frugal pour le musée

Frugal AI Challenge 2026, FST, Université de Nouakchott.

Mnémo aide à **trouver**, **comprendre** et **s'orienter** dans le « Musée des Réussites de l'Humanité (2006–2046) », l'application de notre défi national, en hassaniya, arabe, français et anglais, sans serveur ni modèle distant.

## Lancer

Prérequis : Node.js 18 ou plus récent, un navigateur récent. Aucune dépendance npm.

```sh
npm start        # http://127.0.0.1:8046/
npm test         # 60 tests
npm run build    # page autonome + version du service worker
```

Sans serveur : double-cliquer sur `musee-2046-autonome.html` (musée et assistant dans un seul fichier de 15 Mo, surtout les narrations).

Après une modification des fiches : `node tools/build_assistant.mjs`, puis `npm run build`.
Après une modification de `tools/d1.csv` : `node tools/csv_to_corpus.mjs`, puis `npm run build`.

## Comment il répond

| Couche | Rôle | Fichier |
|---|---|---|
| 1. Réponses préparées | salutations, heure, identité | `frugal-ai/hassaniya.json` |
| 2. Recherche BM25 | 25 fiches (12 pièces, 13 d'orientation), tolérante aux fautes | `frugal-ai/site_index.json` |
| 3. Traduction sur demande | phrase la plus proche parmi 3 002 (`ترجم:`, `traduis :`, `translate:`) | `frugal-ai/hassaniya_corpus.json` |
| Sinon | refus explicite et trois sujets proches | |

Ce n'est pas un modèle de langage : il ne rédige pas de réponses libres. Les faits français viennent du catalogue du musée (`app.js`, `sources.js`) ; un test échoue si l'index n'est plus à jour.

Chaque réponse du musée affiche sa confiance, sa fiche source, les références externes, et un bouton qui conduit sur place (cartel, visite guidée, salle, 3D, accessibilité, mur).

## Réponses incertaines et données personnelles

- Sous le seuil de confiance : « je n'ai pas cette information », sans rien inventer.
- Les souvenirs de 2046 portent l'étiquette « Fiction 2046 » ; les limites connues des sources sont affichées.
- Aucun compte, aucun cookie, aucun envoi. L'historique reste dans `localStorage` ; la corbeille l'efface.
- Pas de micro : la dictée du navigateur enverrait la voix à un serveur. La lecture à voix haute n'utilise que les voix installées sur l'appareil.
- Les liens vers les références sortent du site, uniquement si l'on clique.

## Hors ligne

- Gardé dès la première visite : musée en 2D, assistant, corpus.
- Gardé à la première utilisation : moteur 3D et chaque narration. Hors ligne, ce qui n'a jamais été ouvert n'est pas disponible.
- La première visite doit se faire en ligne, en HTTPS ou sur `localhost`.

## Mesures

Environnement : Windows 11, Intel i5-10210U (4 cœurs), 15,8 Go de RAM, Chromium 158 piloté par Playwright, serveur local, 4 décembre 2026. **Aucun téléphone physique** : « processeur ralenti ×4 » est une émulation.

| Mesure | Valeur |
|---|---|
| Gardé à la première visite | 21 fichiers, environ 1 050 Ko bruts, 510 Ko compressés (gzip) |
| dont musée en 2D | 541 Ko bruts, 319 Ko gzip |
| dont code de l'assistant | 120 Ko bruts, 38 Ko gzip |
| dont fiches et réponses préparées | 93 Ko bruts, 29 Ko gzip |
| dont corpus de traduction | 297 Ko bruts, 123 Ko gzip |
| Modèle d'IA à télécharger | aucun |
| Réponse (processeur ×4) | médiane 0,7 ms, 95ᵉ centile 2,8 ms ; première, chargement des données compris : 76 ms |
| Réponse (sans ralentissement) | médiane 0,1 ms, 95ᵉ centile 0,7 ms sur 120 questions |
| Première traduction (index compris, sans ralentissement) | environ 100 à 190 ms |
| Mémoire JS (page en 2D) | 1,4 Mo sans assistant, 1,5 Mo avec, 2,0 Mo après questions, 3,8 Mo après traduction |
| Réseau par question | 0 octet (les réponses fonctionnent réseau coupé) |

Les chiffres de mémoire ne couvrent que le tas JavaScript, pas la page entière ni la 3D.

Comparaison : une API de chat distante échangerait de l'ordre de 4 à 15 Ko par question. C'est une **estimation**, non mesurée ici ; elle exigerait surtout une connexion à chaque question.

## Démonstration

**En ligne**
1. Ouvrir le musée, puis « Demander à Mnémo » (ou Ctrl+K).
2. « Parle-moi du télescope James Webb » → réponse sourcée → « Ouvrir le cartel ».
3. « گولي على التلسكوب » → réponse en hassaniya.
4. « La fusion ITER, c'est vrai ? » → étiquette « Fiction 2046 ».
5. « Prix du pétrole à Tokyo » → refus.

**Hors ligne** (couper le réseau, recharger)

6. « Comment visiter hors ligne ? »
7. « Je veux une visite guidée » → « Commencer la visite ».
8. « traduis : I am at home ».
9. Ouvrir la 3D (à avoir ouverte une fois en ligne avant la démonstration).

## Limites connues

- Les textes en hassaniya et les traductions arabes et anglaises des fiches ont été rédigés pour cette version et **doivent être relus** par un locuteur natif. Les récits arabes des pièces viennent des transcriptions de l'équipe.
- L'origine et la licence de `d1.csv` sont à préciser avant toute diffusion.
- Les questions très libres ou mal orthographiées peuvent être refusées, ou mener à une fiche voisine.
- Non testé sur téléphone réel, Firefox, Safari ni avec un lecteur d'écran.
- Le musée lui-même reste en français ; seul l'assistant est multilingue.
