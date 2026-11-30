# Chapter 2 figure credits

## Original figures

The two SVG schematics are original editable vector drawings of geometry,
polarization, reference planes, and boundary conditions. The six PNG figures
are copied byte-for-byte from tagged Matplotlib outputs in the executed Chapter 2
notebook by `scripts/export_chapter02.py`.

The plots show exact restricted planar analytical models. In particular, the
TIR map is an analytical field reconstruction, not a discretized simulation of a
patterned surface. Preserve captions, assumptions, and the generating notebook
when editing or sharing the figures.

`retrieval-conditioning.png` comes from the `ch02-retrieval-conditioning`
notebook cell. It compares a deterministic model-consistent complex perturbation
with the local inverse derivative; it is not measured uncertainty or a material
retrieval. Its numerical arrays are retained under `retrieval_conditioning` in
`data/chapter-02/waves-reference.json`.

## Illustrations from Open-Photonics

The Open-Photonics authors retain copyright in these three illustrations (© 2026). The original chapter and its preface identify the figures as original tutorial artwork available under Creative Commons Attribution 4.0 International. The SVG files are reproduced unchanged. The Metasurface.ir captions provide English and Persian descriptions, with a note on the reflected TM basis for the phase plot. Credit travels with each caption and with this record. [Source chapter](https://www.kithminrw.com/silicon-photonics-lasers-tutorial/part-1/ch02/) · [Open-Photonics provenance and license statement](https://www.kithminrw.com/silicon-photonics-lasers-tutorial/preface/#open-material-only) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

The upstream SVGs were retrieved on 2026-11-30. SHA-256 values are for the retrieved files with their original LF endings.

| Book section | Tutorial figure | Local file | Direct source SVG | SHA-256 |
| --- | --- | --- | --- | --- |
| 2.5 | [Figure 2.1, plane wave](https://www.kithminrw.com/silicon-photonics-lasers-tutorial/part-1/ch02/#fig-2-1) | `open-photonics-plane-wave.svg` | [ch02_planewave.svg](https://www.kithminrw.com/silicon-photonics-lasers-tutorial/assets/figs/ch02_planewave.svg) | `ef7c1d33c9d0d2feabd5fa66236c9a42aff81d8466bf2d9dc883e213fb889294` |
| 2.12.3 | [Figure 2.3, s and p polarization](https://www.kithminrw.com/silicon-photonics-lasers-tutorial/part-1/ch02/#fig-2-3) | `open-photonics-fresnel-polarizations.svg` | [ch02_sp.svg](https://www.kithminrw.com/silicon-photonics-lasers-tutorial/assets/figs/ch02_sp.svg) | `fa3efba4641969f38406b3ded7637ab18bb41082e85ddc200b4cf286c2144372` |
| 2.12.5 | [Figure 2.4, total internal reflection](https://www.kithminrw.com/silicon-photonics-lasers-tutorial/part-1/ch02/#fig-2-4) | `open-photonics-total-internal-reflection.svg` | [ch02_tir.svg](https://www.kithminrw.com/silicon-photonics-lasers-tutorial/assets/figs/ch02_tir.svg) | `0995e3e6c0884b5177d9fdbe613060c7f41503d30250a6696bc196f649e335d0` |
