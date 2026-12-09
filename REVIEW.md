# The Lost Nations Bureau: review notes

Things a human should check before this is shown to anyone. In December 2026 every case in `data/cases.json` was fact-checked against the text and infobox wikitext of its English Wikipedia article (fetched via the MediaWiki API), plus a few linked articles (Dissolution of Czechoslovakia, Kingdom of Prussia, Harare, Mali, Ho Chi Minh City, Alcock and Brown, Rumble in the Jungle). See "Fact-check log" below.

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

## Fact-check log (December 2026)

**Checked:** for all 22 cases, the years, capital, currency, how it ended, successor states, curator's note, informant's tip, timeline entries and telegram clues, against the English Wikipedia article and its infobox. Puzzle content that depends on facts was checked too: timeline arrays are all in chronological order, no year is hard-coded in `js/`, and the telegram text is generated from the length of `successors` (unchanged), so it still matches. No successor `iso` ids or map shapes were changed.

**Changed (old -> new):**

| Case | Field | Old -> New |
|---|---|---|
| Hatay | currency | Turkish lira and the French-mandate Syrian pound -> Turkish lira (preceded by the Syrian pound) (infobox) |
| Hatay | ended | now gives 2 Sep 1938 proclamation, the 29 Jun 1939 vote (called rigged), and 7 / 23 Jul 1939 annexation |
| Gran Colombia | currency | Real / peso (Spanish-style silver coinage) -> Piastre and real (infobox) |
| Tibet | name / years | 1913 -> 1912 (infobox: 1912, 4 April) |
| Tibet | currency, region | tangka, srang, paper notes -> skar, srang and tangka (plus notes); Central Asia -> East Asia |
| Tibet | flagNote, hint | removed unsupported "(from 1916)"; hint now cites the 1913 proclamation rather than a "declaration of independence in 1913" |
| Czechoslovakia | years | 1918-1992 -> 1918-1993 (infobox: 1 Jan 1993; the article body says 31 Dec 1992, now in `ended`) |
| Czechoslovakia | fact | "polls suggested many opposed" -> most opposed; a Sept 1992 poll had only 36-37% in favour (Dissolution of Czechoslovakia article) |
| East Germany | fact | "usually played without words from the early 1970s" -> words no longer sung from the early 1970s until the end of 1989 |
| Ottoman Empire | years | 1299-1922 -> 1299-1923 (infobox end year). The 1922 sultanate abolition stays in the timeline and `ended` |
| Prussia | years, official, capital, currency | 1701 -> 1525 (infobox: Duchy of Prussia); Duchy added to `official`; capital Berlin (from 1701; Konigsberg earlier); currency made more exact |
| Rhodesia | official, ended | removed "briefly Zimbabwe Rhodesia in 1979" from the name; `ended` now mentions Zimbabwe Rhodesia (1 Jun 1979) and British control from Dec 1979. End year 1979 kept (infobox) |
| Zaire | fact, official | the "country, currency and river all called Zaire" claim could not be sourced; replaced by the authenticite naming policy; `official` notes the 1965-71 DR Congo name |
| Newfoundland | ended | 52.3% -> "about 52%" (the article says 52 to 48) |
| UAR | fact, ended, currency | North Yemen "joined it" -> the UAR was in the United Arab States with the Mutawakkilite Kingdom of Yemen; coup date 28 Sep 1961; "no common currency" -> an Arab dinar was planned |
| Hawaii | fact | "US Congress passed" -> "US Senate passed" (as the article states) |
| Danzig | currency, ended | Papiermark noted before 1923; "annexed on 1 Sep 1939" -> September 1939, formally incorporated in October; "awarded to Poland" after 1945 |
| Serbia and Montenegro | capital, currency, ended | no official capital after 2003 (Podgorica had the Supreme Court); German mark until 2002; Serbia's parliament declared independence on 5 Jun 2006 |
| Tanganyika | source | the old link was not the 1961-64 state; now `Tanganyika_(1961-1964)` |
| Texas | currency, fact | removed the unsourced "redbacks"; the "claimed Colorado, Kansas, Oklahoma, Wyoming" claim is replaced by the sourced Rio Grande / New Mexico claim |

**Confirmed unchanged:** Yugoslavia, Soviet Union, Austria-Hungary, South Vietnam, Federation of Rhodesia and Nyasaland, Mali Federation, plus the Hawaii start year 1795 (infobox; 1810 is in the timeline), Prussia end year 1947, Rhodesia end year 1979, Mali Federation dates, Serbia and Montenegro referendum figures (21 May 2006, 55.5%), Texas dates and capital (Austin from 1839), Newfoundland dates, Hatay timeline, Danzig 1923 gulden and timeline order, and the Ottoman "c.1299" date (infobox).

**Deliberately not following the infobox** (the case covers a narrower period than the article):

- **Zaire**: the infobox says 1965-1997 (the Mobutu state); the case uses 1971-1997, the period the name Zaire was used.
- **United Arab Republic**: the infobox says 1958-1971; the case is the Egypt-Syria union, 1958-1961.
- **Serbia and Montenegro**: the infobox says 1992-2006 (including the FRY); the case is the 2003-2006 State Union, and the Yugoslavia case covers the 1992-2003 FRY.
- **Yugoslavia**: the infobox start (1 Dec 1918) and end (27 Apr 1992) match.

## Still uncertain

1. **Czechoslovakia end year**: Wikipedia is internally inconsistent (infobox 1993, body text and the Dissolution article 31 Dec 1992). 1993 is used.
2. **Tibet**: the neutral wording was kept. "Incorporated" is used in the game; the article says "annexed". Check that the Tibet fact and the flag appear in a neutral light for your audience.
3. **Items not in the fetched Wikipedia article** but confirmed elsewhere: Alcock and Brown (14 Jun 1919, from St. John's), Harare rename (18 Apr 1982), Republic of Mali (22 Sep 1960), Rumble in the Jungle (Kinshasa, 30 Oct 1974), "King in Prussia" until 1772. Others (Belovezha / Alma-Ata dates, Tanzania renaming 29 Oct 1964, Tibet Autonomous Region 1965, Kariba Dam 1955-59, Tanzimat 1839, Gran Colombia and Yugoslav details) are standard but were not re-fetched from separate articles.
4. **Rhodesia end year** 1979 (infobox: 1 Jun 1979 Zimbabwe Rhodesia). A reader may expect 1980.
5. **Hawaii start year**: 1795 (infobox); some sources prefer 1810.
6. **Ottoman end year**: 1923 (infobox) versus 1922 (sultanate abolished).
7. **Clue text for Austria-Hungary, Prussia and the Ottoman Empire** (`succClue`): deliberately vague telegrams, not precise counts. Still consistent with the facts.
8. **Flags, shapes and hidden-object labels** are approximations and not fact-checked against the sources.

## Shortcuts taken

- **Runtime CDN dependencies**: d3, topojson-client and world-atlas come from jsDelivr, and the fonts come from Google Fonts. Without network access, the maps show "MAP ARCHIVE OFFLINE", the successor puzzle falls back to labelled filing slots, and the rest still works.
- **Flag jigsaw** is tap-to-swap (3x3), not free-form dragging.
- **Timeline puzzle** uses up and down buttons rather than drag-to-reorder.
- **Scoring** is simple. You get 3 seals for at most 3 clues and 2 for at most 5; each wrong accusation costs one; the minimum is 1.
- **Sound** is a handful of WebAudio blips (click, paper, stamp, chime, buzz). It is off by default.
