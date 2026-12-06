# The Lost Nations Bureau: review notes

Things a human should check before this is shown to anyone. The facts in `data/cases.json` were written from general knowledge and summarised against the linked Wikipedia article for each case. They were **not** re-fetched and checked line by line in this session, so treat every line as "probably right, verify before publishing".

## How to run

```
cd lost-nations
python -m http.server 8000
# open http://localhost:8000
```

`fetch()` of `data/cases.json` does not work from `file://`, so serve the folder over HTTP. Progress is stored in `localStorage` under `lostNationsBureau.v1`. Every read and write is wrapped in try/catch, so the game still runs without storage; it just won't save.

## Data sources and licences

| What | Source | Licence |
|---|---|---|
| Facts per case | English Wikipedia, linked per case (`source` field) | CC BY-SA 4.0 (summarised, not copied) |
| Present-day country shapes | Natural Earth 1:110m via `world-atlas@2.0.2` (jsDelivr) | Public domain |
| Map code | `d3@7.9.0`, `topojson-client@3.1.0` (jsDelivr) | ISC |
| Fonts | Special Elite, Courier Prime, Caveat (Google Fonts) | OFL / Apache 2.0 |
| Flags, artefacts, desk, stamps, seal | Drawn for this project in SVG/CSS | Original |

**The historical-basemaps GeoJSON (aourednik) was not used.** It is GPL-3.0, it is large, and its snapshot years don't line up with most of these states' lifespans. Shapes are instead:

- the **union of present-day countries** for states whose borders roughly match modern ones (USSR, Yugoslavia, Czechoslovakia, Gran Colombia, UAR, Zaire, Rhodesia, the Federation of Rhodesia and Nyasaland, Serbia and Montenegro, Tanganyika, the Mali Federation, and the Ottoman core), or
- a **hand-drawn approximate outline** (`shape.poly`) for East Germany, Austria-Hungary, Prussia, South Vietnam, Tibet, Texas, Newfoundland and Labrador, Hatay, Hawaii and Danzig.

Every map in the game is labelled "approximate". The hand-drawn outlines have only about 10 to 60 vertices each.

## Known approximations

- **Ottoman Empire shape**: it uses modern Turkey, Syria, Lebanon, Israel, Palestine, Jordan and Iraq only. Arabia, North Africa and the Balkans are omitted. It is very rough.
- **Czechoslovakia shape**: Carpathian Ruthenia (interwar) is not included.
- **Tanganyika shape**: it uses modern Tanzania, so it includes Zanzibar.
- **Yugoslavia and Serbia and Montenegro**: Kosovo is included in the silhouette and shown as context only. It is not a drag target. The exhibit text says that its recognition is disputed.
- **Austria-Hungary, Prussia and the Ottoman Empire**: the "successor states" puzzle is not used for these, because their successors are not clean modern-country unions. The `successors` list for them is partial, and the note explains this.
- **Flags are simplified redrawings**, not official artwork:
  - USSR hammer and sickle, GDR emblem, Rhodesian arms, Zaire torch and Mali kanaga figure are stylised.
  - Tibetan snow lions are omitted.
  - Austria-Hungary, Gran Colombia and Prussia coats of arms are omitted.
  - Newfoundland uses the Red Ensign. The Union Flag was also used and, from 1931, was the official national flag.
- **No flag is drawn for Hatay State or the Federation of Rhodesia and Nyasaland.** I was not confident of the exact designs. The flag clue is skipped for those cases, and the exhibit shows "No flag on file".
- **Hidden-object artefacts** are generic icons (coin, stamp, radio...) with era-themed labels. They are not depictions of real objects.
- **Spot-the-difference** differences are in the decorative map markings, not in the borders.

## Facts to double-check (most uncertain first)

1. **Hatay State currency**: given as "Turkish lira and the French-mandate Syrian pound". Not confident.
2. **Gran Colombia currency**: given as "Real / peso (Spanish-style silver coinage)". Not confident about the official unit.
3. **Tibet (1913-1951)**: its status is politically contested. The wording is meant to be neutral ("de facto independence... never widely recognised... remains politically contested"). The user asked for the range 1913-1951; Wikipedia titles the article 1912-1951. The claim that "stamps, coins and banknotes" were issued in this period should be checked (stamps from 1912).
4. **Czechoslovakia**: "polls suggested many citizens opposed it [the split]". Commonly stated; verify the wording.
5. **GDR anthem**: lyrics not sung from the early 1970s because of "Deutschland, einig Vaterland". Verify the date.
6. **Kingdom of Hawaii start year 1795** (Battle of Nu'uanu). Some sources prefer 1810, when Kaua'i submitted.
7. **Prussia end year 1947** (Allied Control Council Law No. 46, 25 Feb 1947). The kingdom itself ended in 1918.
8. **Rhodesia end year 1979**: Zimbabwe Rhodesia ended and British control returned in December 1979. Zimbabwe became independent on 18 April 1980.
9. **Mali Federation**: formed 4 April 1959, independent 20 June 1960, Senegal withdrew 20 August 1960, Republic of Mali proclaimed 22 September 1960.
10. **Serbia and Montenegro**: referendum 21 May 2006, 55.5% against a 55% threshold, independence declared 3 June 2006. Description of the capital: "Belgrade (some institutions in Podgorica)".
11. **Newfoundland**: second 1948 referendum, 52.3% for confederation. Joined Canada 31 March 1949.
12. **Republic of Texas**: admitted 29 December 1845, transfer of power 19 February 1846. Capital "Austin (from 1839)".
13. **Hatay timeline**: 1921 Treaty of Ankara, 1937 League of Nations arrangement, 1938 proclamation, 29 June 1939 assembly vote.
14. **Danzig gulden introduced 1923**, and the timeline order "1919 Versailles, 1920 Free City established".
15. **Ottoman founding "c.1299"**: this is the traditional date.
16. **Clue text for Austria-Hungary, Prussia and the Ottoman Empire** (`succClue`): a deliberately vague telegram, not a precise count.

## Shortcuts taken

- **Runtime CDN dependencies**: d3, topojson-client and world-atlas come from jsDelivr, and the fonts come from Google Fonts. Without network access, the maps show "MAP ARCHIVE OFFLINE", the successor puzzle falls back to labelled filing slots, and the rest still works.
- **Flag jigsaw** is tap-to-swap (3x3), not free-form dragging.
- **Timeline puzzle** uses up and down buttons rather than drag-to-reorder.
- **Scoring** is simple. You get 3 seals for at most 3 clues and 2 for at most 5; each wrong accusation costs one; the minimum is 1.
- **Sound** is a handful of WebAudio blips (click, paper, stamp, chime, buzz). It is off by default.
