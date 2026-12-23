// Original Cortex teaching illustrations of the findings in Velasco (1992).
// Coordinates are fractions of the full plate. The guide marks are HTML overlays.
(() => {
  'use strict';

  const plates = [
    {
      dimensions: [3000, 2100],
      title: 'Start with the whole section',
      label: 'Cortex',
      panels: ['CPS I · Alzheimer’s disease', 'CPS I · Age-matched control'],
      power: 'Both panels ×40',
      alt: 'Two low-power temporal lobe sections. Numerous dark lesions and a band marked with three arrows appear in A. B shows small, evenly scattered dots.',
      prompt:
        'At low power, look for a pattern before trying to name any individual lesion. How does the band at the arrow tips in A compare with B?',
      targets: [
        [
          'A',
          'Thread band',
          0.197,
          0.396,
          0.16,
          'The three arrows point to a gray band at the edge of Ammon’s horn. Velasco identified this band as a dense layer of neuropil threads.',
        ],
        [
          'B',
          'Control cortex',
          0.75,
          0.43,
          0.19,
          'Compare the small, evenly distributed nuclei with the larger, irregular black deposits in A.',
        ],
      ],
      explanation:
        'A shows many silver-stained lesions in the gray matter. The control in B lacks that pattern. Use Figure 2 to resolve individual lesions at higher magnification.',
    },
    {
      dimensions: [3000, 2100],
      title: 'Recognize three shapes',
      label: 'Lesions',
      panels: ['CPS I · Cortex', 'CPS I · Dense threads'],
      power: 'A ×300 · B ×400',
      alt: 'CPS I cortex at high power. A shows round black deposits and smaller curved profiles. B has a dense network of very fine dark lines.',
      prompt:
        'Find a round cluster, a compact curved bundle and a fine winding line. Which shape belongs to each lesion?',
      targets: [
        [
          'A',
          'Plaque',
          0.112,
          0.675,
          0.148,
          'Look at the large round cluster near the lower left. Its irregular, grainy outline spans a wider area than a single tangle.',
        ],
        [
          'A',
          'Tangle',
          0.279,
          0.483,
          0.068,
          'Follow the smaller hooked profile near the middle. Look for a compact bundle shaped like a flame or a curve.',
        ],
        [
          'B',
          'Neuropil threads',
          0.792,
          0.778,
          0.139,
          'Trace the thin, curling strands between larger profiles. They are much finer than the dense black clusters.',
        ],
      ],
      explanation:
        'Plaques form broad deposits. Neurofibrillary tangles are compact bundles within neurons. Neuropil threads appear as slender, irregular filaments between cells. Small round nuclei are a separate feature.',
    },
    {
      dimensions: [3000, 2100],
      title: 'Separate threads from the background',
      label: 'Contrast',
      panels: ['Modified Bielschowsky', 'CPS I'],
      power: 'Both panels ×400',
      alt: 'Adjacent sections at the boundary between cortex and white matter. Fine fibers fill A. In B the lower field has scattered nuclei on a much lighter background.',
      prompt:
        'Start in the white matter at the bottom. Move up into the cortex. Where is it easier to follow a single curly thread?',
      targets: [
        [
          'A',
          'Background fibers',
          0.244,
          0.794,
          0.2,
          'In this comparison stain, normal nerve fibers contribute to the busy background. Avoid counting every dark line as a thread.',
        ],
        [
          'B',
          'White matter',
          0.758,
          0.84,
          0.18,
          'Find the small round nuclei in the lower field. Notice how little of the surrounding axon network takes up silver.',
        ],
        [
          'B',
          'Cortical threads',
          0.782,
          0.307,
          0.102,
          'Trace the thin curls between the round nuclei above the white matter. Compare their width with the larger black profiles nearby.',
        ],
        [
          'A',
          'Brown plaque',
          0.136,
          0.219,
          0.151,
          'Notice the brown deposit around darker fragments. Fine stained fibers in the surrounding tissue make the border harder to see.',
        ],
        [
          'B',
          'Black plaque',
          0.647,
          0.206,
          0.156,
          'Here the plaque stands out in black against a lighter background. Adjacent slices cut through it at slightly different depths.',
        ],
      ],
      explanation:
        'Velasco compared adjacent sections. CPS I left normal axons unstained in this field, making the cortical neuropil threads easier to distinguish. The two panels do not show exactly the same cells.',
    },
    {
      dimensions: [3000, 2100],
      title: 'Trace the plaque rim',
      label: 'Plaque rim',
      panels: ['CPS II · Cortex', 'CPS II · High power'],
      power: 'A ×400 · B ×1,000',
      alt: 'The arrow in A points to a plaque in cortex. B shows thick, twisting dark profiles around a pale center.',
      prompt:
        'Follow the arrow in A. In the higher-power view in B, is the strongest signal at the center or around the edge?',
      targets: [
        [
          'A',
          'Arrowed plaque',
          0.286,
          0.789,
          0.16,
          'Look just below and to the right of the arrowhead. A cluster of dark, bent profiles outlines a lighter region.',
        ],
        [
          'B',
          'Pale center',
          0.76,
          0.543,
          0.11,
          'The center takes up little silver. A pale core can be part of a plaque.',
        ],
        [
          'B',
          'Neuritic crown',
          0.856,
          0.578,
          0.115,
          'The short, thick, twisting profiles at the edge are dystrophic neurites, or abnormal nerve cell processes.',
        ],
      ],
      explanation:
        'CPS II suppresses silver staining of the amyloid component. This reveals a crown of dark dystrophic neurites at the periphery. A weak signal in the center does not establish that amyloid is absent.',
    },
    {
      dimensions: [3000, 1800],
      title: 'Compare the same plaque',
      label: 'CPS I & II',
      panels: ['CPS I · First stain', 'CPS II · Restained'],
      power: 'Both panels ×600',
      alt: 'The same section stained two ways. The plaque in A is densely black. In B, a lighter center is surrounded by dark irregular processes.',
      prompt:
        'Switch between CPS I and CPS II below the image. Keep your eyes on the plaque center, then follow a nearby thread. Which one changes?',
      targets: [
        [
          'A',
          'Dense core',
          0.231,
          0.413,
          0.199,
          'Look near the middle of the left panel. Silver marks both the center and rim, making the surrounding processes hard to separate.',
        ],
        [
          'B',
          'Neuritic crown',
          0.731,
          0.413,
          0.199,
          'The same plaque now has a pale center. Follow the irregular dark processes around the rim, then switch to CPS I to compare.',
        ],
        [
          'B',
          'Nearby threads',
          0.873,
          0.423,
          0.082,
          'Follow the thin, winding line to the right of the plaque. Switch to CPS I to see the same thread.',
        ],
        [
          'A',
          'Tangle',
          0.384,
          0.203,
          0.086,
          'Look above and to the right of the plaque. This curved, dark bundle represents a tangle inside a neuron. Switch to CPS II and check how much of the bundle stays visible.',
        ],
      ],
      explanation:
        'Velasco stained, destained and restained the same section. The plaque is still there. CPS II suppresses amyloid staining and reveals the surrounding dystrophic neurites. Tangles and threads retain similar intensity in both views.',
    },
    {
      dimensions: [3000, 2100],
      title: 'Recognize a different target',
      label: 'GFAP',
      panels: ['GFAP immunostain', 'GFAP + silver enhancement'],
      power: 'Both panels ×600',
      alt: 'Adjacent GFAP-immunostained sections. Faint branching astrocytes in A contrast with a prominent dark web of cell processes in B.',
      prompt:
        'This is a separate immunostaining experiment. Look for branching cells in A. How much of their network can you trace in B?',
      targets: [
        [
          'A',
          'Faint astrocyte',
          0.157,
          0.376,
          0.14,
          'Look for a faint central body with several fine branches extending outward.',
        ],
        [
          'B',
          'Branching processes',
          0.708,
          0.438,
          0.186,
          'Trace the intersecting black branches. These represent processes of astrocytes in a GFAP immunostain.',
        ],
      ],
      explanation:
        'GFAP stands for glial fibrillary acidic protein. Velasco used silver enhancement after GFAP immunostaining on an adjacent section. More astrocytes and their branches become visible. This figure illustrates signal enhancement, separate from the CPS I and CPS II plaque comparison.',
    },
  ];

  window.mountCpsAtlas = (host, figureNumber = 5) => {
    const atlas = document.createElement('section');
    atlas.className = 'cps-atlas';
    atlas.setAttribute('aria-label', 'Illustrated guide to Velasco’s findings');
    atlas.innerHTML = `
      <nav class="cps-atlas-nav" aria-label="Choose an illustration">
        ${plates.map((p, i) => `<button type="button" data-figure="${i + 1}" aria-label="Figure ${i + 1}, ${p.label}"><span>${i + 1}</span>${p.label}</button>`).join('')}
      </nav>
      <div class="cps-atlas-content"></div>`;
    const status = document.createElement('div');
    status.className = 'cps-atlas-status';
    status.setAttribute('role', 'status');
    atlas.appendChild(status);
    host.replaceChildren(atlas);
    const content = atlas.querySelector('.cps-atlas-content');
    const choices = atlas.querySelectorAll('[data-figure]');
    choices.forEach(button => button.addEventListener('click', () => show(Number(button.dataset.figure))));

    function show(n) {
      const plate = plates[n - 1];
      status.textContent = 'Figure ' + n + ' of 6. ' + plate.title;
      choices.forEach((button, i) => button.setAttribute('aria-pressed', String(i === n - 1)));
      content.innerHTML = `
        <figure class="cps-atlas-plate">
          <div class="cps-atlas-view" role="group" aria-label="Figure ${n}. Zoom with plus or minus. Drag or use arrow keys to pan when zoomed. Press Home to reset." tabindex="0">
            <img src="/assets/lab/cps-atlas/plate-${n}.webp?v=1" width="${plate.dimensions[0]}" height="${plate.dimensions[1]}" alt="Teaching illustration. ${plate.alt}" draggable="false">
            <span class="cps-atlas-mark" hidden aria-hidden="true"></span>
          </div>
          <div class="cps-atlas-tools" role="group" aria-label="Inspect illustration">
            <button type="button" data-fit>Fit</button>
            <button type="button" data-panel="A">${n === 5 ? 'CPS I' : 'Panel A'}</button>
            <button type="button" data-panel="B">${n === 5 ? 'CPS II' : 'Panel B'}</button>
            <button type="button" data-less aria-label="Zoom out">−</button>
            <output aria-label="Digital zoom"></output>
            <button type="button" data-more aria-label="Zoom in">+</button>
          </div>
          <figcaption class="cps-atlas-credit"><strong>Cortex teaching illustration</strong> based on Fig. ${n}, p. ${457 + n} of <a href="https://pubmed.ncbi.nlm.nih.gov/1495951/" target="_blank" rel="noopener noreferrer">Manuel E. Velasco’s study</a>, <i>Modern Pathology</i> 5(4), 455–463 (1992).</figcaption>
        </figure>
        <div class="cps-atlas-guide">
          <div class="cps-atlas-kicker">Fig. ${n} of 6 · Source magnification<br>${plate.power}</div>
          <h3>${plate.title}</h3>
          <div class="cps-atlas-pair">${plate.panels.map((label, i) => `<span><b>${i ? 'B' : 'A'}</b>${label}</span>`).join('')}</div>
          <p class="cps-atlas-prompt">${plate.prompt}</p>
          <div class="cps-atlas-find">Locate a feature</div>
          <div class="cps-atlas-targets">${plate.targets.map(([panel, name], i) => `<button type="button" data-target="${i}" data-side="${panel}" aria-pressed="false"><b>${panel}</b>${name}</button>`).join('')}</div>
          <div class="cps-atlas-note" role="status"></div>
          <details><summary>Reveal the interpretation</summary><p>${plate.explanation}</p></details>
        </div>`;
      const query = selector => content.querySelector(selector);
      const frame = query('.cps-atlas-view');
      const img = query('img');
      const marker = query('.cps-atlas-mark');
      const note = query('.cps-atlas-note');
      const targets = content.querySelectorAll('[data-target]');
      const panels = content.querySelectorAll('[data-panel]');
      const less = query('[data-less]');
      const more = query('[data-more]');
      const scaleLabel = query('output');
      const clamp = (x, hi) => Math.max(0, Math.min(hi, x));
      let zoom = 1,
        left = 0,
        top = 0,
        selected = -1,
        drag = null;
      function position(x, y) {
        left = clamp(x, zoom - 1);
        top = clamp(y, zoom - 1);
        img.style.transform = `translate(${-left * 100}%, ${-top * 100}%) scale(${zoom})`;
        // Indicate the panel only when it fills the viewing area.
        panels.forEach((button, i) => {
          const showing = i ? left >= zoom / 2 - 1e-6 : left + 1 <= zoom / 2 + 1e-6;
          button.setAttribute('aria-pressed', String(showing));
        });
        marker.hidden = selected < 0;
        if (selected >= 0) {
          const [, , cx, cy, diameter] = plate.targets[selected];
          marker.style.left = (cx * zoom - left) * 100 + '%';
          marker.style.top = (cy * zoom - top) * 100 + '%';
          marker.style.width = diameter * zoom * 100 + '%';
        }
      }
      // Constrain a matched crop to one panel so the divider cannot shift it.
      function matchedX(center, side, scale) {
        const offset = 0.5 / scale;
        const local = offset + clamp((center % 0.5) - offset, 0.5 - 2 * offset);
        return side * 0.5 + local;
      }
      function inspect(scale, cx = (left + 0.5) / zoom, cy = (top + 0.5) / zoom, index = selected) {
        zoom = Math.max(1, Math.min(4, scale));
        selected = index;
        frame.classList.toggle('cps-atlas-zoomed', zoom > 1);
        scaleLabel.textContent = Math.round(zoom * 100) + '%';
        less.disabled = zoom === 1;
        more.disabled = zoom === 4;
        targets.forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === selected)));
        note.classList.toggle('cps-atlas-active', selected >= 0);
        note.textContent =
          selected >= 0
            ? plate.targets[selected][5]
            : n === 5
              ? 'Choose a feature to zoom in. Switch stains to compare the same spot.'
              : 'Choose a feature to see it circled. Drag to pan when zoomed.';
        position(cx * zoom - 0.5, cy * zoom - 0.5);
      }
      query('[data-fit]').onclick = () => inspect(1, 0.5, 0.5, -1);
      panels.forEach((button, i) => {
        button.onclick = () => {
          // Only Fig. 5 shows a restain of exactly the same tissue. Keep the
          // same part of the field under the viewer as the stain changes.
          if (n === 5 && zoom >= 2) {
            const center = (left + 0.5) / zoom;
            inspect(zoom, matchedX(center, i, zoom), (top + 0.5) / zoom, -1);
          } else inspect(2, i ? 0.75 : 0.25, 0.5, -1);
        };
      });
      more.onclick = () => inspect(zoom + 0.5);
      less.onclick = () => inspect(zoom - 0.5);
      targets.forEach((btn, i) => {
        btn.onclick = e => {
          const [, , x, y, d] = plate.targets[i];
          if (i === selected) inspect(1, 0.5, 0.5, -1);
          else {
            const scale = d > 0.16 ? 2 : d > 0.1 ? 2.5 : 3.5;
            inspect(scale, n === 5 ? matchedX(x, x >= 0.5 ? 1 : 0, scale) : x, y, i);
            if (e.detail && atlas.clientWidth <= 810) frame.scrollIntoView?.({ block: 'start', behavior: 'instant' });
          }
        };
      });
      frame.onkeydown = e => {
        if (e.key === 'Home') inspect(1, 0.5, 0.5, -1);
        else if (e.key === '+' || e.key === '=') more.click();
        else if (e.key === '-') less.click();
        else if (zoom > 1 && e.key === 'ArrowLeft') position(left - 0.15, top);
        else if (zoom > 1 && e.key === 'ArrowRight') position(left + 0.15, top);
        else if (zoom > 1 && e.key === 'ArrowUp') position(left, top - 0.15);
        else if (zoom > 1 && e.key === 'ArrowDown') position(left, top + 0.15);
        else return;
        e.preventDefault();
      };
      frame.onpointerdown = e => {
        if (!e.isPrimary || e.button !== 0 || zoom <= 1) return;
        frame.setPointerCapture(e.pointerId);
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, left, top };
      };
      frame.onpointermove = e => {
        if (!drag || e.pointerId !== drag.id) return;
        position(
          drag.left - (e.clientX - drag.x) / frame.clientWidth,
          drag.top - (e.clientY - drag.y) / frame.clientHeight
        );
      };
      frame.onlostpointercapture = () => {
        drag = null;
      };
      img.onerror = () => {
        frame.textContent = 'This illustration could not be loaded. Reopen the figure to try again.';
      };
      inspect(1);
    }
    const initial = Number(figureNumber);
    show(Number.isInteger(initial) && initial >= 1 && initial <= plates.length ? initial : 5);
    return {
      destroy() {
        atlas.remove();
      },
    };
  };
})();
