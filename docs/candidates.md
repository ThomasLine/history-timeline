# M5 candidate events

> **Status: reviewed 2026-12-10. All candidates and both re-scorings were accepted and are
> in `data/events.json`.** Kept as a record of why each event was added (decision 0006).

Proposed additions to fill the gaps found by `tests/dataset.test.ts`, and to make the
dataset tell world history rather than mostly European history. Scores follow
`docs/significance.md` (judged relative to the era).

**How to review:** for each row, keep it, strike it, or change the proposed score. Add any
event you think is missing. Rows marked _gap_ fill a 500-year window that has no event of
significance 4+ today.

## A. Ancient world (gap: 2500–600 BCE has nothing of significance 4)

| #   | Event                             | When               | Sig | Category | Why it matters                                                                                          |
| --- | --------------------------------- | ------------------ | --- | -------- | ------------------------------------------------------------------------------------------------------- |
| A1  | Indus Valley Civilisation         | c. 2600–1900 BCE   | 4   | culture  | _gap._ Planned cities like Mohenjo-daro with drains and grids; one of the three earliest civilisations. |
| A2  | Sargon founds the Akkadian Empire | c. 2334 BCE        | 4   | politics | _gap._ Often called the first empire: one ruler over the city-states of Mesopotamia.                    |
| A3  | Shang dynasty                     | c. 1600–1046 BCE   | 3   | politics | China's first dynasty with writing (oracle bones), the root of Chinese script.                          |
| A4  | New Kingdom of Egypt              | c. 1550–1070 BCE   | 4   | politics | _gap._ Egypt at its height: Hatshepsut, Akhenaten, Tutankhamun, Ramesses II.                            |
| A5  | Phoenician alphabet               | c. 1050 BCE        | 4   | culture  | _gap._ The ancestor of the Greek, Latin, Hebrew and Arabic alphabets.                                   |
| A6  | Founding of Rome                  | 753 BCE (legend)   | 3   | politics | The traditional start of Roman history; Romans counted years from it.                                   |
| A7  | Achaemenid Persian Empire         | 550–330 BCE        | 4   | politics | The largest empire the world had yet seen, from Egypt to India.                                         |
| A8  | The Buddha teaches in India       | c. 5th century BCE | 4   | religion | The founding of Buddhism, which spread across Asia.                                                     |
| A9  | Maurya Empire                     | 322–185 BCE        | 3   | politics | First empire over most of India; under Ashoka it spread Buddhism.                                       |

## B. Early Middle Ages (gap: 700–1200 has nothing of significance 4)

| #   | Event                      | When         | Sig | Category    | Why it matters                                                                             |
| --- | -------------------------- | ------------ | --- | ----------- | ------------------------------------------------------------------------------------------ |
| B1  | Abbasid Caliphate          | 750–1258     | 4   | politics    | _gap._ Baghdad becomes a world centre of science and translation (the Islamic Golden Age). |
| B2  | Viking Age                 | 793–1066     | 3   | exploration | Raids, trade and settlement from Dublin to Kyiv; Norse reach North America.                |
| B3  | Song dynasty               | 960–1279     | 4   | politics    | _gap._ Paper money, the compass in navigation, gunpowder weapons and movable type.         |
| B4  | East–West Schism           | 1054         | 3   | religion    | Christianity splits into Catholic and Orthodox churches.                                   |
| B5  | Norman conquest of England | 1066         | 3   | war         | William wins at Hastings; English language and rule are reshaped.                          |
| B6  | Angkor Wat built           | c. 1113–1150 | 2   | culture     | The Khmer Empire builds the largest religious monument in the world.                       |

## C. The wider world, 250–1900

| #   | Event                            | When         | Sig | Category | Why it matters                                                                       |
| --- | -------------------------------- | ------------ | --- | -------- | ------------------------------------------------------------------------------------ |
| C1  | Classic Maya civilisation        | c. 250–900   | 3   | culture  | City-states, writing, astronomy and a precise calendar in Mesoamerica.               |
| C2  | Mansa Musa's pilgrimage to Mecca | 1324         | 2   | economy  | The Mali Empire's ruler carries so much gold that he upsets prices in Cairo.         |
| C3  | Tenochtitlan founded             | c. 1325      | 2   | politics | The Aztec capital, later one of the largest cities in the world.                     |
| C4  | Inca Empire                      | 1438–1533    | 3   | politics | The largest empire in pre-Columbian America, along the Andes.                        |
| C5  | Mughal Empire                    | 1526–1857    | 3   | politics | Rules most of India; builds the Taj Mahal.                                           |
| C6  | Atlantic slave trade             | c. 1526–1867 | 4   | economy  | About 12.5 million Africans are shipped to the Americas; it shapes three continents. |
| C7  | Haitian Revolution               | 1791–1804    | 3   | politics | Enslaved people overthrow French rule and found the first free Black republic.       |
| C8  | Meiji Restoration                | 1868         | 3   | politics | Japan opens up and modernises within a generation.                                   |

## D. 20th century

| #   | Event                          | When            | Sig | Category | Why it matters                                                                  |
| --- | ------------------------------ | --------------- | --- | -------- | ------------------------------------------------------------------------------- |
| D1  | United Nations founded         | 24 October 1945 | 3   | politics | The international organisation meant to keep the peace after WW II.             |
| D2  | India and Pakistan independent | 15 August 1947  | 3   | politics | The end of British rule in South Asia, and a partition that displaces millions. |
| D3  | People's Republic of China     | 1 October 1949  | 3   | politics | Mao proclaims the PRC after the civil war.                                      |
| D4  | Year of Africa                 | 1960            | 3   | politics | Seventeen African countries become independent in one year.                     |

## E. Re-scoring existing events (to review together with the list)

| Event                       | Now | Proposed | Why                                                                                 |
| --------------------------- | --- | -------- | ----------------------------------------------------------------------------------- |
| Code of Hammurabi           | 3   | 4        | One of the defining achievements of its millennium (judge relative to the era).     |
| Bronze Age collapse         | 3   | 4        | Ends several civilisations at once; the great turning point of the late Bronze Age. |
| Great Pyramid of Giza       | 4   | 4        | Keep.                                                                               |
| Charlemagne crowned emperor | 3   | 3        | Keep: with the Abbasids and Song added, 700–1200 no longer depends on it.           |
| Crucifixion of Jesus        | 4   | 4        | Keep.                                                                               |

## Open issue: the "Ancient world" era view

The era view 3300–500 BCE spans 2,800 years, so only significance 5 is shown. Even with
the additions above, few ancient events deserve a 5 by the scale. If the density test for
that view still fails after this review, the fix is in the threshold rule, not the data
(see the M5 plan: an adaptive threshold). We decide that after the data is in.
