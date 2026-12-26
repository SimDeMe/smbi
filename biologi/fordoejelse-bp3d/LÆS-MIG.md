# Fordøjelsessystemet i 3D — prøveudgave med BodyParts3D

Siden er `biologi/fordoejelse-bp3d/`. Den kan det samme som `../fordoejelse/` og ligger
ved siden af den, så de to kan sammenlignes. Den er ikke linket fra `biologi.html` og har
`noindex`.

Tekster, opgaver, molekyler og stil hentes fra `../fordoejelse/` (`indhold.js`,
`opgaver.js`, `molekyler.js`, `side.css`). `index.html`, `side.js` og `visning.js` er
kopier, hvor kun stier og forklaringen om modellen er ændret — rettes originalen, skal
rettelsen med her.

## Modellen

Organerne er fra BodyParts3D, hentet fra den pakkede udgave i
[anaba5is/anatomy-studio](https://github.com/anaba5is/anatomy-studio) (`public/models`).

> BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International

Krediteringen skal blive stående på siden. Kun den del af Anatomy Studios data, der er
BodyParts3D (CC BY 4.0), er brugt — ikke Z-Anatomy, BP43-nerverne eller de øvrige tillæg.

Ikke i datasættet: ørespytkirtlen med udførselsgang (lånt fra `../fordoejelse/`,
`byg/oerespytkirtel.json`), mandlerne, øretrompeterne og slimhinden i svælget og den bløde
gane. Leveren er sat sammen af de hepatovenøse segmenter.

## Byg igen

```bash
git clone --depth 1 https://github.com/anaba5is/anatomy-studio /tmp/anatomy-studio
sh biologi/fordoejelse-bp3d/byg/byg.sh /tmp/anatomy-studio
```

Kræver Python med numpy og Node. `byg.py` vælger delene, skærer arme, ben og kønsdele af huden,
laver formnøglen `synk` og beregner `forloeb.json` (madens vej). Mavesækkens, mundens og
svælgets punkter er sat i hånden; resten følger netten. Koordinaterne er de samme som i
originalen (cm, nul ved navlen).
