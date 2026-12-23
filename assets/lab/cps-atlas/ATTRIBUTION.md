# Cortex illustrated CPS atlas

These six pairs are original, computer-drawn teaching illustrations for Cortex Medical Academy. The scientific reference is Manuel E. Velasco, “The Copper-peroxide-silver Method: A Highly Sensitive Procedure for the Demonstration of Alzheimer's Disease Lesions and for Signal Intensification in Immunocytochemistry.” *Modern Pathology* 5(4), 455–463 (1992). [PubMed 1495951](https://pubmed.ncbi.nlm.nih.gov/1495951/).

Velasco authored the study and its photomicrographs. Cortex generated new tissue, fibers, cells and deposits from seeded drawing instructions. No photograph, traced contour, scan or journal artwork is used as an input to the renderer. The arrows, panel lettering and interactive markers belong to the new illustrations. Keep the study reference and the teaching-illustration label with the figures.

| Illustration | Velasco figure and printed page | Source magnification | Reading the two panels |
| --- | --- | --- | --- |
| plate-1.webp | Fig. 1, p. 458 | Both ×40 | CPS I in temporal cortex. A shows lesions and a thread-rich band along Ammon’s horn. B shows nuclei in the age-matched control. |
| plate-2.webp | Fig. 2, p. 459 | A ×300, B ×400 | Plaques, tangles and neuropil threads with CPS I. B shows a thread-rich field. |
| plate-3.webp | Fig. 3, p. 460 | Both ×400 | Adjacent sections at the cortical junction. Normal fibers appear in modified Bielschowsky (A). CPS I (B) leaves the white matter below largely clear except for nuclei. |
| plate-4.webp | Fig. 4, p. 461 | A ×400, B ×1,000 | The arrow marks a CPS II plaque. A high-power example shows a pale center and twisting dystrophic neurites. |
| plate-5.webp | Fig. 5, p. 462 | Both ×600 | One section stained with CPS I and restained with CPS II. The plaque, tangles and threads share coordinates. The deposit in the center becomes much less conspicuous. |
| plate-6.webp | Fig. 6, p. 463 | Both ×600 | Adjacent sections immunostained for GFAP. Silver intensification in B emphasizes astrocytes and their processes. This is a separate experiment. |

The illustrations convey reported differences in shape and contrast. Positions, colors, sizes and counts are illustrative. Source magnifications describe the original study. The rendered fields have no calibrated physical scale and cannot be used for measurements, diagnosis or validation of a laboratory procedure.

## Regenerating the artwork

With the project's dependencies and Playwright Chromium installed, run `node scripts/cps-plates/render.mjs` from the project root to rebuild the six WebP files. Add a figure number to rebuild an individual pair. For PNG proofs use `--preview` or for full-resolution PNG use `--print`. Both PNG modes write to `output/cps-plates` unless `CPS_PREVIEW` is set. Recheck the interactive targets in `lab-cps-atlas.js` if a landmark moves, and increment the image revision in the atlas and in the final tutorial challenge when publishing changed artwork.
