/* Rounds — Anatomy: the skeleton */

/* ---------- bone metadata (fallback; data/bones.json enriches the 62 named bones) ---------- */
const BONE_META = {
  // overview targets (skeleton view only)
  skull: {
    name: 'Skull',
    latin: 'Cranium',
    paired: false,
    blurb: 'The bony framework of the head — 22 bones (8 cranial + 14 facial) enclosing the brain and face.',
    pearl: 'Open the Skull region to label the bones you can see from the front.',
    region: 'overview',
  },
  'vertebral-column': {
    name: 'Vertebral column',
    latin: 'Columna vertebralis',
    paired: false,
    blurb: '33 vertebrae in 5 regions (cervical, thoracic, lumbar, sacral, coccygeal) forming the central axis.',
    pearl: 'Open the Spine region to drill into each segment.',
    region: 'overview',
  },
  sternum: {
    name: 'Sternum',
    latin: 'Sternum',
    paired: false,
    blurb: 'Flat breastbone of the anterior chest: manubrium, body, and xiphoid process.',
    pearl: 'The sternal angle (of Louis) marks rib 2 and the T4/T5 disc.',
    region: 'overview',
  },
  ribs: {
    name: 'Ribs',
    latin: 'Costae',
    paired: true,
    blurb: '12 pairs of curved flat bones forming the thoracic cage and protecting the heart and lungs.',
    pearl: 'Open the Thorax region to tell true ribs from false ribs.',
    region: 'overview',
  },
  'hip-bone': {
    name: 'Hip bone (os coxae)',
    latin: 'Os coxae',
    paired: true,
    blurb: 'Each hip bone fuses three bones — ilium, ischium, pubis — meeting at the acetabulum.',
    pearl: 'The three parts fuse at the triradiate cartilage of the acetabulum by the late teens.',
    region: 'overview',
  },
  hand: {
    name: 'Hand & wrist',
    latin: 'Manus',
    paired: true,
    blurb: '27 bones: 8 carpals, 5 metacarpals, 14 phalanges.',
    pearl: 'Open the Hand region to label every carpal individually.',
    region: 'overview',
  },
  foot: {
    name: 'Foot & ankle',
    latin: 'Pes',
    paired: true,
    blurb: '26 bones: 7 tarsals, 5 metatarsals, 14 phalanges.',
    pearl: 'Open the Foot region to label every tarsal individually.',
    region: 'overview',
  },

  // cranial
  frontal: {
    name: 'Frontal bone',
    latin: 'Os frontale',
    paired: false,
    blurb: 'Forms the forehead and the roofs of the orbits and nasal cavity.',
    pearl: 'Houses the frontal sinuses; the metopic suture normally fuses in early childhood.',
    region: 'cranial',
  },
  parietal: {
    name: 'Parietal bone',
    latin: 'Os parietale',
    paired: true,
    blurb: 'Paired bones forming most of the superior and lateral walls of the cranial vault.',
    pearl: 'The two parietals meet at the sagittal suture; bregma and lambda are key landmarks.',
    region: 'cranial',
  },
  temporal: {
    name: 'Temporal bone',
    latin: 'Os temporale',
    paired: true,
    blurb: 'Forms the lower lateral skull; houses the middle and inner ear.',
    pearl: 'Its squamous part is the thinnest skull bone — vulnerable to epidural hematoma (middle meningeal a.).',
    region: 'cranial',
  },
  occipital: {
    name: 'Occipital bone',
    latin: 'Os occipitale',
    paired: false,
    blurb: 'Forms the back and base of the skull around the foramen magnum.',
    pearl: 'The foramen magnum transmits the medulla/spinal cord junction and vertebral arteries.',
    region: 'cranial',
  },
  sphenoid: {
    name: 'Sphenoid bone',
    latin: 'Os sphenoidale',
    paired: false,
    blurb: 'Butterfly-shaped central skull-base bone articulating with all other cranial bones.',
    pearl: 'The sella turcica cradles the pituitary gland.',
    region: 'cranial',
  },
  ethmoid: {
    name: 'Ethmoid bone',
    latin: 'Os ethmoidale',
    paired: false,
    blurb: 'Light, spongy bone between the orbits forming part of the nasal cavity and septum.',
    pearl: 'The cribriform plate transmits olfactory nerves; fractures cause CSF rhinorrhea and anosmia.',
    region: 'cranial',
  },

  // facial
  maxilla: {
    name: 'Maxilla',
    latin: 'Maxilla',
    paired: true,
    blurb: 'Paired upper-jaw bones forming the central midface, orbit floor, and hard palate.',
    pearl: 'Houses the maxillary sinus (largest paranasal sinus) and the upper teeth.',
    region: 'facial',
  },
  zygomatic: {
    name: 'Zygomatic bone',
    latin: 'Os zygomaticum',
    paired: true,
    blurb: 'The cheekbone; forms the prominence of the cheek and lateral orbit.',
    pearl: 'Common site of facial fracture (tripod/ZMC fracture).',
    region: 'facial',
  },
  nasal: {
    name: 'Nasal bone',
    latin: 'Os nasale',
    paired: true,
    blurb: 'Paired bones forming the bridge of the nose.',
    pearl: 'The most commonly fractured facial bone.',
    region: 'facial',
  },
  lacrimal: {
    name: 'Lacrimal bone',
    latin: 'Os lacrimale',
    paired: true,
    blurb: 'Smallest, most fragile facial bone, in the medial orbital wall.',
    pearl: 'Forms the lacrimal fossa for the tear sac (nasolacrimal duct).',
    region: 'facial',
  },
  palatine: {
    name: 'Palatine bone',
    latin: 'Os palatinum',
    paired: true,
    blurb: 'L-shaped bone forming the posterior hard palate and part of the orbit/nasal cavity.',
    pearl: 'Cleft palate can involve failure of palatine shelf fusion.',
    region: 'facial',
  },
  'inferior-nasal-concha': {
    name: 'Inferior nasal concha',
    latin: 'Concha nasalis inferior',
    paired: true,
    blurb: 'Scroll-like bone on the lateral nasal wall that warms and humidifies air.',
    pearl: 'The only nasal concha that is a separate bone (others are part of the ethmoid).',
    region: 'facial',
  },
  vomer: {
    name: 'Vomer',
    latin: 'Vomer',
    paired: false,
    blurb: 'Thin midline bone forming the inferior/posterior nasal septum.',
    pearl: 'Deviation contributes to a deviated nasal septum.',
    region: 'facial',
  },
  mandible: {
    name: 'Mandible',
    latin: 'Mandibula',
    paired: false,
    blurb: 'The lower jaw — the only freely movable skull bone, holding the lower teeth.',
    pearl: 'Articulates at the TMJ; often fractures in two places due to its ring shape.',
    region: 'facial',
  },

  // ossicles + hyoid
  malleus: {
    name: 'Malleus',
    latin: 'Malleus',
    paired: true,
    blurb: 'Hammer-shaped ear ossicle attached to the tympanic membrane.',
    pearl: 'First in the ossicular chain: malleus → incus → stapes.',
    region: 'ossicles-hyoid',
  },
  incus: {
    name: 'Incus',
    latin: 'Incus',
    paired: true,
    blurb: 'Anvil-shaped middle ear ossicle between the malleus and stapes.',
    pearl: 'The most commonly disrupted ossicle in traumatic conductive hearing loss.',
    region: 'ossicles-hyoid',
  },
  stapes: {
    name: 'Stapes',
    latin: 'Stapes',
    paired: true,
    blurb: 'Stirrup-shaped ossicle; its footplate sits in the oval window.',
    pearl: 'The smallest bone in the body; fixation causes otosclerosis.',
    region: 'ossicles-hyoid',
  },
  hyoid: {
    name: 'Hyoid bone',
    latin: 'Os hyoideum',
    paired: false,
    blurb: 'U-shaped neck bone anchoring the tongue and larynx.',
    pearl: 'The only bone that articulates with no other bone; fracture suggests strangulation.',
    region: 'ossicles-hyoid',
  },

  // vertebral
  atlas: {
    name: 'Atlas (C1)',
    latin: 'Atlas',
    paired: false,
    blurb: 'The ring-shaped first cervical vertebra that supports the skull.',
    pearl: 'No body and no spinous process; nods "yes" at the atlanto-occipital joint. Jefferson burst fracture.',
    region: 'vertebral',
  },
  axis: {
    name: 'Axis (C2)',
    latin: 'Axis',
    paired: false,
    blurb: 'Second cervical vertebra; its dens (odontoid) is the pivot for head rotation.',
    pearl: 'Hangman fracture = bilateral pars fracture of C2; odontoid fractures are common in elderly falls.',
    region: 'vertebral',
  },
  'cervical-vertebrae': {
    name: 'Cervical vertebrae (C3–C7)',
    latin: 'Vertebrae cervicales',
    paired: false,
    blurb: 'Small neck vertebrae with transverse foramina for the vertebral arteries.',
    pearl: 'C7 (vertebra prominens) has the longest spinous process — a palpable landmark.',
    region: 'vertebral',
  },
  'thoracic-vertebrae': {
    name: 'Thoracic vertebrae (T1–T12)',
    latin: 'Vertebrae thoracicae',
    paired: false,
    blurb: 'Twelve vertebrae with costal facets that articulate with the ribs.',
    pearl: 'Long, downward-sloping spinous processes; kyphosis is the normal thoracic curve.',
    region: 'vertebral',
  },
  'lumbar-vertebrae': {
    name: 'Lumbar vertebrae (L1–L5)',
    latin: 'Vertebrae lumbales',
    paired: false,
    blurb: 'Five large weight-bearing vertebrae of the lower back.',
    pearl: 'L4/L5 is the most common level for disc herniation; LP is done below L2 (cord ends ~L1).',
    region: 'vertebral',
  },
  sacrum: {
    name: 'Sacrum',
    latin: 'Os sacrum',
    paired: false,
    blurb: 'Five fused vertebrae forming the posterior pelvis, articulating with the hip bones.',
    pearl: 'Transmits sacral nerve roots; the SI joints are a common low-back pain source.',
    region: 'vertebral',
  },
  coccyx: {
    name: 'Coccyx',
    latin: 'Os coccygis',
    paired: false,
    blurb: 'The tailbone — 3–5 fused rudimentary vertebrae.',
    pearl: 'Injured in falls onto the buttocks (coccydynia).',
    region: 'vertebral',
  },

  // thorax
  manubrium: {
    name: 'Manubrium',
    latin: 'Manubrium sterni',
    paired: false,
    blurb: 'Upper part of the sternum, articulating with the clavicles and first ribs.',
    pearl: 'Meets the body at the sternal angle (rib 2 landmark).',
    region: 'thorax',
  },
  'sternum-body': {
    name: 'Body of sternum',
    latin: 'Corpus sterni',
    paired: false,
    blurb: 'The long middle part of the sternum.',
    pearl: 'Overlies the heart — the site for sternal compressions/midline sternotomy.',
    region: 'thorax',
  },
  'xiphoid-process': {
    name: 'Xiphoid process',
    latin: 'Processus xiphoideus',
    paired: false,
    blurb: 'Small cartilaginous-to-bony tip at the inferior sternum.',
    pearl: 'Landmark for hand placement in CPR; can fracture during compressions.',
    region: 'thorax',
  },
  'true-ribs': {
    name: 'True ribs (1–7)',
    latin: 'Costae verae',
    paired: true,
    blurb: 'Ribs that attach directly to the sternum by their own costal cartilage.',
    pearl: '"Vertebrosternal" ribs — direct sternal attachment.',
    region: 'thorax',
  },
  'false-ribs': {
    name: 'False ribs (8–10 shown)',
    latin: 'Costae spuriae',
    paired: true,
    blurb: 'Ribs whose cartilages join the rib above rather than the sternum directly.',
    pearl: 'Form the costal margin.',
    region: 'thorax',
  },
  'floating-ribs': {
    name: 'Floating ribs (11–12)',
    latin: 'Costae fluitantes',
    paired: true,
    blurb: 'Ribs with no anterior attachment, ending in the posterior abdominal wall.',
    pearl: 'Overlie the kidneys; rib 12 is a landmark for the costovertebral angle.',
    region: 'thorax',
  },

  // upper limb
  clavicle: {
    name: 'Clavicle',
    latin: 'Clavicula',
    paired: true,
    blurb: 'S-shaped collarbone connecting the sternum to the scapula.',
    pearl: 'One of the most commonly fractured bones in children; usually breaks at the middle third.',
    region: 'upper-limb',
  },
  scapula: {
    name: 'Scapula',
    latin: 'Scapula',
    paired: true,
    blurb: 'The shoulder blade — a flat triangular bone with the glenoid fossa.',
    pearl: 'Scapular fracture implies high-energy trauma; check for associated injuries.',
    region: 'upper-limb',
  },
  humerus: {
    name: 'Humerus',
    latin: 'Humerus',
    paired: true,
    blurb: 'The long bone of the upper arm, from shoulder to elbow.',
    pearl: 'Surgical neck fracture risks the axillary nerve; midshaft risks the radial nerve.',
    region: 'upper-limb',
  },
  radius: {
    name: 'Radius',
    latin: 'Radius',
    paired: true,
    blurb: 'The lateral (thumb-side) forearm bone.',
    pearl: 'Distal radius fracture = Colles (dorsal) or Smith (volar) — the most common forearm fracture.',
    region: 'upper-limb',
  },
  ulna: {
    name: 'Ulna',
    latin: 'Ulna',
    paired: true,
    blurb: 'The medial forearm bone; its olecranon forms the point of the elbow.',
    pearl: 'Nightstick fracture = isolated ulnar shaft from a direct blow.',
    region: 'upper-limb',
  },
  scaphoid: {
    name: 'Scaphoid',
    latin: 'Os scaphoideum',
    paired: true,
    blurb: 'Boat-shaped lateral carpal in the proximal row.',
    pearl: 'Most commonly fractured carpal; risk of avascular necrosis; tender in the anatomical snuffbox.',
    region: 'upper-limb',
  },
  lunate: {
    name: 'Lunate',
    latin: 'Os lunatum',
    paired: true,
    blurb: 'Moon-shaped proximal-row carpal next to the scaphoid.',
    pearl: 'Most commonly dislocated carpal; can cause acute carpal tunnel syndrome.',
    region: 'upper-limb',
  },
  triquetrum: {
    name: 'Triquetrum',
    latin: 'Os triquetrum',
    paired: true,
    blurb: 'Pyramidal proximal-row carpal on the medial side.',
    pearl: 'Second most commonly fractured carpal.',
    region: 'upper-limb',
  },
  pisiform: {
    name: 'Pisiform',
    latin: 'Os pisiforme',
    paired: true,
    blurb: 'Pea-shaped sesamoid carpal sitting on the triquetrum.',
    pearl: 'A sesamoid within the flexor carpi ulnaris tendon.',
    region: 'upper-limb',
  },
  trapezium: {
    name: 'Trapezium',
    latin: 'Os trapezium',
    paired: true,
    blurb: 'Distal-row carpal at the base of the thumb.',
    pearl: 'Forms the saddle joint of the thumb — a common site of osteoarthritis.',
    region: 'upper-limb',
  },
  trapezoid: {
    name: 'Trapezoid',
    latin: 'Os trapezoideum',
    paired: true,
    blurb: 'Small wedge-shaped distal-row carpal beside the trapezium.',
    pearl: 'The least commonly fractured carpal.',
    region: 'upper-limb',
  },
  capitate: {
    name: 'Capitate',
    latin: 'Os capitatum',
    paired: true,
    blurb: 'The largest carpal, central in the distal row.',
    pearl: 'First carpal to ossify; the keystone of the wrist.',
    region: 'upper-limb',
  },
  hamate: {
    name: 'Hamate',
    latin: 'Os hamatum',
    paired: true,
    blurb: 'Wedge-shaped medial distal-row carpal with a hook (hamulus).',
    pearl: 'Hook fractures occur in racquet/club sports; risks the ulnar nerve (Guyon canal).',
    region: 'upper-limb',
  },
  metacarpals: {
    name: 'Metacarpals (I–V)',
    latin: 'Ossa metacarpi',
    paired: true,
    blurb: 'Five long bones of the palm connecting the carpus to the fingers.',
    pearl: 'Boxer fracture = neck of the 5th metacarpal.',
    region: 'upper-limb',
  },
  'hand-proximal-phalanges': {
    name: 'Proximal phalanges (hand)',
    latin: 'Phalanges proximales',
    paired: true,
    blurb: 'The first row of finger bones, one per digit including the thumb.',
    pearl: 'The thumb has only two phalanges (proximal + distal).',
    region: 'upper-limb',
  },
  'hand-middle-phalanges': {
    name: 'Middle phalanges (hand)',
    latin: 'Phalanges mediae',
    paired: true,
    blurb: 'The middle row of finger bones in digits 2–5.',
    pearl: 'Absent in the thumb.',
    region: 'upper-limb',
  },
  'hand-distal-phalanges': {
    name: 'Distal phalanges (hand)',
    latin: 'Phalanges distales',
    paired: true,
    blurb: 'The fingertip bones bearing the nail beds.',
    pearl: 'Tuft fractures are common crush injuries.',
    region: 'upper-limb',
  },

  // lower limb
  ilium: {
    name: 'Ilium',
    latin: 'Os ilium',
    paired: true,
    blurb: 'The large flaring superior part of the hip bone.',
    pearl: 'The iliac crest is a landmark (supracristal line ~ L4) and bone-marrow biopsy site.',
    region: 'lower-limb',
  },
  ischium: {
    name: 'Ischium',
    latin: 'Os ischii',
    paired: true,
    blurb: 'The posteroinferior part of the hip bone you sit on.',
    pearl: 'The ischial tuberosity bears weight when sitting; ischial spine is a pudendal block landmark.',
    region: 'lower-limb',
  },
  pubis: {
    name: 'Pubis',
    latin: 'Os pubis',
    paired: true,
    blurb: 'The anterior part of the hip bone meeting at the pubic symphysis.',
    pearl: 'Straddle injuries can fracture the pubic rami and damage the urethra.',
    region: 'lower-limb',
  },
  femur: {
    name: 'Femur',
    latin: 'Femur',
    paired: true,
    blurb: 'The thigh bone — the longest and strongest bone in the body.',
    pearl: 'Femoral neck fractures in the elderly risk avascular necrosis of the head.',
    region: 'lower-limb',
  },
  patella: {
    name: 'Patella',
    latin: 'Patella',
    paired: true,
    blurb: 'The kneecap — the largest sesamoid bone, within the quadriceps tendon.',
    pearl: 'Protects the knee and improves quadriceps leverage.',
    region: 'lower-limb',
  },
  tibia: {
    name: 'Tibia',
    latin: 'Tibia',
    paired: true,
    blurb: 'The shinbone — the larger, weight-bearing medial leg bone.',
    pearl: 'A commonly fractured long bone; its subcutaneous shaft makes open fractures more likely.',
    region: 'lower-limb',
  },
  fibula: {
    name: 'Fibula',
    latin: 'Fibula',
    paired: true,
    blurb: 'The thin lateral leg bone; bears little weight.',
    pearl: 'Neck fracture endangers the common fibular (peroneal) nerve → foot drop.',
    region: 'lower-limb',
  },
  calcaneus: {
    name: 'Calcaneus',
    latin: 'Calcaneus',
    paired: true,
    blurb: 'The heel bone — the largest tarsal.',
    pearl: 'Fractured in falls from height; look for an associated L-spine burst fracture.',
    region: 'lower-limb',
  },
  talus: {
    name: 'Talus',
    latin: 'Talus',
    paired: true,
    blurb: 'The ankle bone transmitting body weight from the tibia to the foot.',
    pearl: 'No muscle attachments; fractures risk avascular necrosis.',
    region: 'lower-limb',
  },
  navicular: {
    name: 'Navicular',
    latin: 'Os naviculare',
    paired: true,
    blurb: 'Boat-shaped medial midfoot tarsal between the talus and cuneiforms.',
    pearl: 'Site of the accessory navicular and of stress fractures in athletes.',
    region: 'lower-limb',
  },
  cuboid: {
    name: 'Cuboid',
    latin: 'Os cuboideum',
    paired: true,
    blurb: 'Lateral midfoot tarsal anterior to the calcaneus.',
    pearl: 'Grooved by the fibularis longus tendon.',
    region: 'lower-limb',
  },
  'medial-cuneiform': {
    name: 'Medial cuneiform',
    latin: 'Os cuneiforme mediale',
    paired: true,
    blurb: 'Largest cuneiform, at the base of the first metatarsal.',
    pearl: 'Part of the Lisfranc (tarsometatarsal) joint complex.',
    region: 'lower-limb',
  },
  'intermediate-cuneiform': {
    name: 'Intermediate cuneiform',
    latin: 'Os cuneiforme intermedium',
    paired: true,
    blurb: 'Smallest cuneiform, at the base of the second metatarsal.',
    pearl: 'The recessed 2nd metatarsal base is the keystone of the Lisfranc joint.',
    region: 'lower-limb',
  },
  'lateral-cuneiform': {
    name: 'Lateral cuneiform',
    latin: 'Os cuneiforme laterale',
    paired: true,
    blurb: 'Cuneiform at the base of the third metatarsal, beside the cuboid.',
    pearl: 'Three cuneiforms: medial, intermediate, lateral (1st–3rd metatarsals).',
    region: 'lower-limb',
  },
  metatarsals: {
    name: 'Metatarsals (I–V)',
    latin: 'Ossa metatarsi',
    paired: true,
    blurb: 'Five long bones of the midfoot connecting the tarsus to the toes.',
    pearl: 'Jones fracture = base of the 5th metatarsal (poor healing); march fracture = stress fracture.',
    region: 'lower-limb',
  },
  'foot-proximal-phalanges': {
    name: 'Proximal phalanges (foot)',
    latin: 'Phalanges proximales',
    paired: true,
    blurb: 'First row of toe bones, one per toe including the great toe.',
    pearl: 'The hallux (great toe) has only two phalanges.',
    region: 'lower-limb',
  },
  'foot-middle-phalanges': {
    name: 'Middle phalanges (foot)',
    latin: 'Phalanges mediae',
    paired: true,
    blurb: 'Middle row of toe bones in toes 2–5.',
    pearl: 'Absent in the great toe.',
    region: 'lower-limb',
  },
  'foot-distal-phalanges': {
    name: 'Distal phalanges (foot)',
    latin: 'Phalanges distales',
    paired: true,
    blurb: 'The tip bones of the toes.',
    pearl: 'Stub injuries commonly fracture the distal phalanx of the hallux.',
    region: 'lower-limb',
  },
};

/* ---------- geometry: each view = clickable schematic ---------- */
/* Shapes carry data-bone (quiz id) or data-route (jump to another view). */

// Tap areas, traced from the pictures in assets/: one SVG path per structure, in % of the picture.
// Bigger ones come first, so a small structure stays on top and wins the tap.
const SKELETON_HOTSPOTS = [
  {
    id: 'ribs',
    route: 'thorax',
    d: 'M54.35 18.4 50.09 19.1 49.8 19.75 49.97 20.46 48.78 21.07 48.72 21.49 49.18 21.99 48.66 22.16 48.72 22.78 48.32 23.13 48.66 23.63 48.44 24.87 48.72 25.16 48.55 25.57 48.1 25.75 48.55 26.34 47.93 26.78 47.19 26.96 48.61 28.19 48.38 28.84 49.01 29.46 48.49 29.9 48.49 30.4 49.29 31.13 48.49 31.6 48.95 32.54 48.49 32.87 48.44 33.28 49.4 34.13 50.94 34.72 51.28 35.16 54.52 36.49 55.26 36.63 56.79 36.49 57.36 36.01 57.36 35.37 59.52 36.28 60.94 36.4 62.07 35.84 61.96 35.1 62.98 34.19 62.76 32.99 63.32 32.37 63.38 31.46 64.12 30.72 64.06 29.93 63.1 29.04 63.27 28.16 62.59 27.43 62.64 26.4 62.13 25.81 62.53 25.04 61.22 24.9 59.35 24.19 60.09 23.72 60.26 23.25 58.72 22.37 59.12 21.9 58.84 21.25 57.47 20.57 57.7 19.93 57.41 19.57 57.93 18.99zM40.2 18.1 38.61 18.31 38.89 18.81 36.56 19.31 35.77 19.66 35.54 20.1 36.05 20.57 34.8 21.07 34.35 21.51 34.86 22.25 33.32 22.96 33.49 23.51 34.46 23.99 32.53 24.49 31.9 24.93 32.13 25.4 32.98 25.87 32.19 26.1 30.71 25.93 30.37 26.25 30.65 27.34 29.97 28.07 30.2 28.96 29.63 29.72 29.86 30.75 29.29 31.43 29.29 32.04 30.03 32.81 29.91 33.96 30.99 34.78 30.94 35.66 32.13 36.19 33.38 36.1 34.97 35.43 35.77 36.4 36.39 36.54 37.47 36.49 41.16 35.37 41.96 34.66 43.32 34.16 44.06 33.49 44.12 32.99 43.55 32.46 44.12 31.63 43.38 31.07 44.35 30.19 43.89 29.46 44.4 28.93 44.4 27.84 45.26 27.66 45.99 27.07 45.82 26.81 44.46 27.04 44.4 26.63 45.43 26.16 44.69 25.31 45.14 24.69 44.46 23.54 44.91 23.16 44.74 22.37 44.01 21.99 44.63 21.51 44.69 21.13 43.38 20.46 43.78 19.1 42.24 18.46zM53.55 16.99 52.53 16.43 51.68 16.72 50.71 16.78 50.09 17.07 49.06 17.07 48.38 17.66 49.01 17.96 50.65 17.69 52.93 17.69zM40.31 16.66 41.05 17.4 43.15 17.57 44.18 17.9 45.09 17.66 44.35 17.1 43.32 17.13 42.76 16.78 42.02 16.9 40.82 16.49z',
  },
  {
    id: 'femur',
    d: 'M32.81 44.66 31.85 45.9 31.45 46.01 29.69 45.93 28.27 46.37 27.41 47.87 27.41 48.46 29.12 49.96 31.11 53.1 35.43 62.37 35.77 65.66 35.43 66.99 34.35 68.4 34.23 69.51 34.69 70.04 36.45 70.34 37.24 69.54 38.84 69.04 39.91 68.99 41.39 69.37 42.59 70.19 44.63 70.1 45.54 69.28 45.88 68.16 44.01 66.51 42.41 64.4 34.52 50.63 34.57 48.4 35.31 47.6 36.39 47.28 37.07 46.43 35.88 45.22 34.46 44.66 33.49 44.81zM59.29 45.16 55.54 45.28 54.74 46.69 55.88 47.57 56.68 47.78 57.59 48.37 57.53 48.78 56.79 49.31 57.41 50.75 56.22 53.34 53.72 57.22 52.19 60.87 50.26 64.13 48.49 66.4 46.79 67.84 46.73 69.43 47.07 69.9 47.93 70.07 49.57 70.16 50.31 69.54 52.3 68.99 54.12 69.22 55.65 70.16 57.3 69.93 57.76 69.54 57.64 67.69 56.62 66.9 56.34 66.31 56.28 63.01 58.27 58.75 60.09 56.1 60.71 54.13 62.19 51.31 63.32 49.66 64.74 48.4 64.12 47.25 64.23 46.78 63.32 46.07 62.47 45.78 61.22 45.78 60.2 46.01z',
  },
  {
    id: 'tibia',
    d: 'M57.24 69.99 55.65 70.22 54.57 71.31 52.93 71.87 51.45 71.72 49.86 70.78 49.52 70.16 47.19 70.01 46.68 70.31 46.56 71.93 47.93 75.9 48.15 78.6 47.3 85.96 46.85 87.46 45.82 89.01 45.31 88.49 44.18 85.34 44.29 82.34 43.78 78.6 44.12 75.78 45.48 72.04 45.43 70.49 44.8 70.1 42.7 70.22 40.99 71.57 39.18 71.9 37.93 71.51 36.45 70.37 35.14 70.1 34.63 70.16 34.69 71.81 35.65 72.1 37.19 73.34 37.98 75.69 38.44 79.28 39.8 84.49 39.86 90.04 40.54 90.6 43.44 91.31 44.06 91.31 44.8 91.04 45.54 91.04 45.88 91.28 46.96 91.25 48.38 90.81 49.86 90.78 51.62 89.96 52.02 84.07 53.49 78.96 54.12 75.19 54.91 73.16 56.51 71.9 57.41 71.57 57.53 70.22z',
  },
  {
    id: 'hand',
    route: 'hand',
    d: 'M17.47 49.1 16.16 49.25 15.31 49.69 13.55 49.99 13.15 52.43 12.7 53.34 13.15 54.93 13.89 56.4 13.89 57.04 14.57 57.9 15.99 58.34 16.39 59.07 17.07 59.51 20.03 59.66 22.7 58.46 23.44 57.78 24.29 53.57 26.34 54.25 27.36 54.28 28.55 53.78 28.66 53.1 26.79 51.96 26.05 51.22 23.04 49.72 20.82 49.57 19.46 49.16 18.21 49.28zM77.98 48.54 77.02 49.1 76.05 49.34 76.05 49.81 76.39 50.25 76.34 51.04 77.07 53.46 77.93 54.22 78.21 55.01 79.12 56.07 80.54 56.99 82.07 57.1 83.49 58.1 86.85 58.31 87.7 57.99 88.78 57.13 88.89 55.96 88.32 55.37 87.7 52.75 85.82 50.37 86.39 50.28 87.59 50.72 88.66 50.87 90.94 52.04 91.9 52.25 93.04 52.19 93.84 51.84 94.01 51.07 92.41 49.93 88.49 48.46 84.23 48.25 82.24 48.43 80.54 48.22z',
  },
  {
    id: 'hip-bone',
    d: 'M62.07 39.46 60.09 38.51 57.41 38.01 54.23 38.1 51.79 38.81 50.71 39.87 51.16 40.34 51.05 40.69 51.73 41.04 52.19 41.87 52.07 42.9 51.39 43.57 51.85 44.28 50.03 45.37 50.14 46.19 48.1 47.16 44.35 47.22 41.62 45.84 41.9 44.99 40.09 44.07 40.88 43.66 40.37 42.78 40.65 41.63 41.34 41.13 42.07 40.96 41.51 40.63 42.87 40.04 40.88 38.81 36.79 38.28 34.8 38.28 33.38 38.57 31.51 39.46 30.26 40.37 29.52 41.28 29.46 42.07 29.91 42.84 32.19 43.6 32.87 44.6 33.44 44.78 34.46 44.63 36.39 45.46 37.13 46.6 36.34 47.37 36.34 48.57 37.24 49.19 38.84 49.78 40.31 49.99 42.64 49.93 43.72 49.69 45.14 49.07 46.68 49.04 49.74 49.9 52.64 50.04 54.57 49.63 55.71 48.78 55.94 47.66 54.69 46.78 55.37 45.34 57.3 45.1 59.46 45.1 60.2 43.9 61.85 43.49 63.55 42.43 63.49 40.99z',
  },
  {
    id: 'humerus',
    d: 'M29.01 19.63 26.73 19.63 25.2 20.19 24.12 20.34 23.44 20.81 23.1 23.46 21.79 26.99 16.85 33.72 15.03 35.07 14.91 35.72 15.37 36.16 18.95 36.31 20.71 36.78 22.07 36.93 22.53 36.57 23.32 36.49 23.89 36.1 24.18 35.25 22.64 34.25 22.76 32.51 25.03 29.1 27.13 25.19 28.95 22.9 28.95 22.43 30.2 21.84 30.54 21.43 30.43 20.57zM65.43 19.54 64.18 19.81 63.15 21.34 63.66 21.81 65.09 22.13 64.97 22.66 66.28 24.54 67.98 31.87 67.59 34.78 67.02 36.16 69.18 37.34 70.03 36.87 70.94 36.84 71.96 36.46 75.6 35.81 75.71 35.54 74.46 33.93 72.64 32.25 71.85 30.81 70.99 24.37 70.14 22.19 70.14 20.54 69.8 20.16 68.95 19.84 68.1 19.81 67.53 19.54z',
  },
  {
    id: 'vertebral-column',
    route: 'spine',
    d: 'M47.64 27.37 47.24 28.54 46.73 28.9 46.05 28.69 45.6 27.54 44.46 27.84 44.46 28.93 43.95 29.46 44.4 30.19 43.44 31.07 44.18 31.63 43.61 32.46 44.18 32.99 44.12 33.49 43.38 34.16 42.36 34.49 41.45 35.28 41.9 35.63 40.99 36.16 41.39 37.04 40.37 37.72 40.43 38.31 41.45 38.78 41.79 39.46 42.93 39.99 41.56 40.63 42.13 40.96 41.34 41.16 40.71 41.63 40.43 42.19 40.6 43.13 42.59 45.43 43.32 45.69 44.8 46.84 45.99 47.13 47.47 47.01 48.1 46.78 49.18 45.51 51.11 44.22 51.28 43.63 52.02 42.9 52.13 41.87 51.73 41.1 50.99 40.69 51.11 40.34 50.65 39.84 51.51 39.25 51.73 38.49 52.7 37.99 52.64 37.43 51.73 36.9 51.85 36.22 50.71 35.6 51.22 35.28 51.11 34.93 49.35 34.13 48.38 33.28 48.44 32.87 48.89 32.54 48.44 31.6 49.23 31.07 48.44 30.4 48.44 29.9 48.95 29.51 48.32 28.84 48.55 28.19zM40.71 16.22 40.88 16.49 42.02 16.87 42.76 16.75 43.32 17.1 44.52 17.13 45.14 17.57 44.46 17.9 44.91 18.46 47.07 18.69 48.72 18.31 48.89 17.96 48.32 17.57 49.06 17.04 49.91 17.07 50.71 16.75 51.79 16.66 52.53 16.4 52.59 16.04 51.73 14.81 50.31 14.75 49.29 15.01 44.97 15.04 42.87 14.54 41.39 14.93 41.28 15.69zM45.26 26.4 44.46 26.63 44.52 27.04 45.43 26.78z',
  },
  {
    id: 'foot',
    route: 'foot',
    d: 'M63.15 95.6 62.24 94.6 59.35 93.34 56.51 91.49 54.91 90.96 53.44 90.96 51.56 90.04 50.2 90.72 48.38 90.84 46.96 91.28 45.71 91.31 44.8 91.07 44.06 91.34 43.44 91.34 40.54 90.63 39.91 90.19 38.1 91.01 35.94 91.16 34.35 91.87 32.19 93.43 29.52 94.63 28.66 95.6 28.66 96.01 29.52 96.75 31.22 97.49 32.81 97.87 34.46 97.66 35.14 97.96 36.16 97.99 38.38 97.13 42.07 94.96 43.55 94.54 45.54 93.57 48.04 94.78 49.63 95.19 52.02 96.6 52.87 96.81 53.49 97.37 55.43 98.13 56.56 98.22 57.59 97.84 59.23 97.99 60.88 97.51 62.41 96.72 63.1 96.04z',
  },
  {
    id: 'skull',
    route: 'skull',
    d: 'M51.35 2.65 47.65 2.11 43.75 2.25 40.82 3.03 38.35 4.65 37.72 6.14 37.72 7.05 38.25 8.16 37.82 9.68 38.22 9.99 38.28 10.16 37.82 10.39 39.18 13.75 40.25 14.49 41.28 14.8 42.75 14.56 43.12 14.56 44.95 15.01 49.35 14.99 50.82 14.77 51.95 14.82 53.75 13.86 54.58 12.92 55.12 10.66 54.62 10.47 54.55 10.3 55.28 9.45 55.28 8.88 54.92 8.59 55.28 7.36 55.28 5.43 54.68 4.53 53.58 3.63z',
  },
  {
    id: 'fibula',
    d: 'M34.12 71.9 33.49 72.66 33.49 73.34 34.12 74.04 34.23 76.13 35.14 78.75 36.05 83.9 36.9 86.54 36.39 90.54 36.62 90.99 37.36 91.1 38.44 90.9 39.8 90.13 39.97 86.99 39.69 84.1 37.19 73.43 35.43 72.01zM57.98 71.69 56.73 71.81 54.97 73.16 54.01 75.81 53.55 78.96 52.13 83.75 51.68 89.99 53.78 90.99 54.63 90.93 55.03 90.34 54.69 88.87 54.69 86.25 55.65 83.57 56.73 78.57 57.7 76.13 57.93 73.9 58.61 73.13 58.61 72.49z',
  },
  {
    id: 'radius',
    d: 'M72.93 36.34 72.76 36.69 73.38 37.13 73.49 37.84 74.29 38.69 75.26 41.16 77.59 45.28 78.44 47.87 79.69 48.4 80.54 48.19 82.24 48.4 84.01 48.25 84.06 47.31 82.93 46.13 80.77 42.31 77.02 38.01 76.85 35.93 76.34 35.63zM14.46 36.13 14.06 36.9 15.14 37.66 15.37 38.57 15.94 38.96 17.24 38.72 17.7 38.87 18.78 40.84 18.72 44.07 17.53 47.96 17.64 49.07 18.21 49.25 19.46 49.13 20.82 49.54 22.24 49.57 22.47 49.4 22.13 46.9 22.41 42.54 21.45 39.57 21.11 39.22 19.74 39.16 18.21 37.25 17.76 36.25z',
  },
  {
    id: 'scapula',
    d: 'M28.21 16.46 24.86 17.81 24.4 18.28 24.4 18.87 25.48 19.57 29.23 19.66 29.46 20.01 30.43 20.51 30.6 21.43 30.26 21.84 29.06 22.37 29.01 23.01 30.65 25.84 32.19 26.07 32.93 25.81 31.9 25.22 32.02 24.72 34.4 23.99 33.44 23.51 33.27 22.96 34.8 22.25 34.29 21.51 34.74 21.07 35.99 20.57 35.54 20.22 35.54 19.84 36.56 19.28 38.95 18.69 38.38 18.4 35.94 18.72 33.55 18.16 30.09 18.16 28.72 17.66 28.89 17.04zM65.94 16.69 64.74 17.75 63.61 18.19 59.57 18.51 58.15 18.93 57.47 19.57 57.76 19.93 57.53 20.57 59.12 21.51 58.78 22.37 60.31 23.25 60.31 23.54 59.4 24.19 61.51 24.93 62.59 24.96 64.74 23.25 65.09 22.19 63.66 21.84 63.1 21.34 64.12 19.81 65.43 19.51 68.32 19.54 69.12 19.07 69.12 18.43 68.66 17.96zM38.32 24.78 36.45 24.46 34.63 24.87 34.46 25.13 35.37 25.43zM58.66 25.1 58.32 24.84 57.24 24.6 54.97 24.9 57.87 25.43zM58.27 23.4 58.21 23.16 57.3 22.87 55.14 23.19 57.47 23.72zM38.95 21.16 38.1 20.96 36.85 21.28 36.45 21.6 37.24 21.69 38.66 21.4zM36.16 23.28 36.85 23.46 38.61 23.07 36.96 22.78zM33.95 26.72 34.63 26.99 36.22 26.57 34.63 26.31 34.01 26.51zM54.86 21.37 56.79 21.84 57.19 21.75 57.07 21.51 56.22 21.19zM59.06 26.51 58.38 26.31 56.62 26.6 58.84 26.81zM53.78 19.72 54.06 19.93 55.71 20.07 55.09 19.63 54.23 19.51zM39.63 19.66 38.89 19.63 38.15 19.99 39.06 20.01zM53.61 22.22 53.95 22.4 54.86 22.31 54.12 22.1zM54.29 25.75 54.8 25.96 55.48 25.9 54.57 25.66z',
  },
  {
    id: 'ulna',
    d: 'M72.19 36.46 70.94 36.87 70.03 36.9 68.61 37.66 69.52 38.46 73.27 45.78 75.43 48.93 76.11 49.28 77.02 49.07 77.87 48.54 79.23 48.31 78.27 47.69 77.53 45.28 75.2 41.16 74.23 38.69 73.44 37.84 73.32 37.13 72.7 36.69 72.98 36.43zM17.36 38.75 15.88 39.07 13.95 47.49 13.32 48.84 13.32 49.49 13.78 49.84 15.09 49.72 16.05 49.25 17.59 49.01 17.41 48.25 18.55 44.69 18.84 41.46 18.27 39.63zM18.15 36.34 18.15 37.07 19.8 39.16 21.22 39.16 22.81 37.1 20.71 36.81 18.95 36.34z',
  },
  {
    id: 'clavicle',
    d: 'M65.65 16.66 64.52 16.46 60.77 16.37 53.78 16.93 53.1 17.69 50.65 17.72 49.06 17.99 48.61 18.66 49.63 19.07 50.26 19.07 52.19 18.63 54.46 18.37 55.09 18.6 57.98 18.96 60.03 18.4 62.41 18.37 63.61 18.16 64.86 17.63zM28.44 16.43 28.95 17.04 28.72 17.6 29.18 17.93 30.09 18.13 33.55 18.13 36.05 18.69 39.4 18.07 40.2 18.07 42.24 18.43 43.78 19.07 44.91 18.72 44.35 17.96 43.15 17.6 40.94 17.4 40.03 16.63 36.34 16.4 31.51 16.37 30.2 16.19z',
  },
  {
    id: 'mandible',
    also: 'skull',
    route: 'skull',
    d: 'M50.62 12.9 49.9 12.86 48.9 12.88 47.75 12.95 45.7 12.95 44.6 12.88 43.6 12.88 42.75 12.92 42.3 12.46 42.07 11.54 41.51 11.25 40.09 10.99 39.06 10.16 37.81 10.34 39.18 13.75 40.2 14.46 41.34 14.81 42.87 14.51 44.97 15.01 49.29 14.99 50.31 14.72 51.96 14.81 53.72 13.84 54.57 12.9 55.09 10.63 53.89 10.31 51.45 11.1 51.16 12.31z',
  },
  {
    id: 'sternum',
    route: 'thorax',
    d: 'M48.55 18.46 47.07 18.72 45.09 18.51 44.91 18.78 43.72 19.22 43.44 20.46 44.74 21.13 44.69 21.51 44.12 21.9 44.74 22.16 44.97 22.93 44.63 23.49 44.74 24.28 45.2 24.49 44.91 25.16 45.48 25.96 45.48 26.75 46.05 26.93 45.65 27.49 46.11 28.69 46.51 28.87 47.19 28.54 47.53 27.43 47.13 26.96 47.93 26.72 47.98 25.78 48.49 25.57 48.66 25.16 48.27 24.78 48.66 24.4 48.27 23.13 48.66 22.78 48.61 22.16 49.12 21.99 48.66 21.49 48.72 21.07 49.91 20.46 49.74 19.75 50.09 19.34 48.61 18.72z',
  },
  {
    id: 'patella',
    d: 'M39.91 69.01 38.84 69.07 37.24 69.57 36.62 70.19 37.02 70.93 38.21 71.63 39.18 71.87 40.99 71.54 42.47 70.28 42.19 69.81 41.39 69.4zM52.3 69.01 49.97 69.75 49.69 70.46 51.45 71.69 52.93 71.84 54.52 71.31 55.54 70.13 54.12 69.25z',
  },
];

const SKULL_HOTSPOTS = [
  {
    id: 'frontal',
    d: 'M10.9 16.6 11.13 16.98 9.1 20.56 8.4 22.73 8.75 28.85 8.23 32.06 8.58 33.77 9.22 34.98 13.05 39.1 11.08 44.44 11.6 44.23 11.83 44.48 12.3 44.44 12.41 45.23 13.87 43.77 14.45 43.85 14.85 44.48 19.62 46.73 21.72 47.52 22.7 47.6 28.4 43.31 29.51 42.27 29.16 42.06 32.24 40.19 32.7 40.31 33.81 39.6 41.08 43.48 42.01 44.4 42.76 44.81 43.75 45.06 44.85 45.94 45.73 45.65 48.81 43.9 50.38 43.65 53.46 43.69 54.8 43.94 56.48 45.19 56.72 46.1 57.3 46.6 57.94 45.44 58.75 44.77 59.04 44.77 59.45 43.98 60.73 43.06 67.01 40.23 68.63 39.23 70.09 39.27 71.02 40.69 72.88 42.15 76.02 43.98 77.35 44.98 78.11 44.94 77.76 45.94 80.67 45.19 80.73 45.65 80.32 46.6 81.25 45.94 81.6 45.98 82.24 45.23 82.47 45.31 82.76 46.06 83.87 45.1 85.15 44.56 88.75 44.19 89.39 42.98 89.39 42.56 87.7 40.52 87.41 39.52 87.47 38.1 87.88 36.44 88.69 36.35 89.22 35.9 90.03 34.6 91.13 31.9 91.54 29.81 91.54 28.35 90.73 26.02 91.66 26.23 91.72 25.94 90.84 23.77 91.02 23.65 91.72 23.77 91.19 21.94 92.65 21.98 92.47 20.44 90.67 17.48 90.78 16.85 88.17 13.65 84.8 10.27 81.72 8.27 74.74 5.15 71.37 4.02 66.37 2.81 60.15 1.9 54.62 1.35 50.26 1.19 46.95 1.27 36.66 2.44 33.4 3.1 29.39 4.27 25.26 5.9 22.18 7.4 19.04 9.23 15.61 11.69 13.11 13.94z',
  },
  {
    id: 'maxilla',
    d: 'M79.39 56.77 76.42 55.4 69.91 55.4 67.53 54.85 66.08 53.77 64.91 51.52 62.65 49.81 61.48 49.52 61.83 51.19 62.94 52.73 62.01 52.4 59.85 50.9 57.35 47.85 57.18 46.6 56.66 46.1 56.48 45.27 55.67 44.65 54.74 45.85 54.51 46.73 54.74 47.65 56.08 49.77 56.37 50.65 56.13 54.85 55.09 53.48 54.85 52.35 54.33 52.35 53.98 52.69 55.15 54.9 55.09 59.48 55.61 61.31 56.89 64.1 56.95 64.77 56.66 65.6 56.08 66.31 55.32 66.77 54.39 66.98 53.63 66.9 52.59 66.35 51.31 64.77 50.78 64.65 50.38 64.1 49.91 65.4 49.33 65.6 48.98 66.19 48.4 66.6 47.24 66.9 45.84 66.9 44.33 66.6 43.17 65.77 42.99 64.65 43.63 62.85 45.78 59.4 46.19 58.31 46.08 55.44 46.42 54.23 46.13 54.1 45.67 54.23 45.26 53.65 45.15 51.44 45.49 50.15 47.18 47.02 47.12 45.94 46.42 45.27 45.09 45.98 44.39 45.73 44.51 47.15 44.04 48.35 43.05 49.65 42.47 49.98 41.72 51.15 40.61 52.15 40.44 49.1 40.73 48.19 40.32 48.06 38.17 49.69 36.89 51.73 36.08 53.94 34.97 53.35 34.33 53.27 32.94 54.48 32.06 54.85 31.19 56.02 29.62 56.81 27.88 57.19 24.51 57.27 23.63 58.52 23.92 58.94 23.58 59.48 22.59 60.19 20.26 61.27 20.03 61.69 20.32 62.02 17.88 64.6 17.01 65.98 14.8 65.9 13.92 66.15 14.8 66.98 16.66 67.77 20.32 68.77 22.47 69.1 23.17 69.56 26.48 70.1 28.05 70.85 28.58 71.6 28.75 72.56 27.76 76.48 27.76 77.44 28.69 79.9 29.56 80.4 29.91 80.35 30.44 79.9 31.02 78.44 32.24 79.35 32.65 79.4 32.94 79.23 33.28 78.48 33.69 78.27 33.98 78.31 34.62 78.94 35.03 78.98 36.37 78.19 36.83 78.19 37.53 78.52 38.34 78.48 39.74 77.56 40.67 77.6 41.66 78.15 42.65 78.1 43.63 77.31 44.51 77.19 45.44 77.9 46.6 77.85 47.12 77.65 47.82 76.73 49.04 76.02 49.51 76.06 50.61 77.1 51.66 76.69 52.76 76.77 53.52 76.1 54.04 76.02 55.32 76.69 56.31 77.77 57.35 78.02 57.99 77.85 58.52 77.06 59.1 76.98 60.09 77.48 60.78 78.31 61.42 78.27 62.24 77.4 62.99 77.19 64.04 77.44 65.03 78.6 65.38 78.56 66.19 77.81 66.95 77.73 67.53 78.02 67.99 78.65 68.34 78.69 69.04 77.9 69.62 77.73 70.03 77.98 70.32 78.69 70.84 78.85 72.24 77.77 72.76 78.85 73.34 79.06 74.22 78.52 74.68 77.6 74.8 73.98 74.56 71.48 74.8 70.35 75.26 69.56 76.31 68.65 77.7 67.98 78.52 67.27 82.65 65.98 82.41 65.02 81.72 64.73 81.83 63.77 81.6 63.19 80.61 62.15 79.56 61.94 79.04 61.52 79.68 60.27 78.46 59.27 78.4 58.94 78.63 58.56 79.91 57.81 78.63 57.48z',
  },
  {
    id: 'mandible',
    d: 'M9.04 60.94 9.1 63.27 9.8 66.48 14.56 78.65 15.9 85.44 16.42 86.77 17.24 88.02 19.16 89.65 20.84 90.52 26.19 92.6 35.03 96.48 39.68 98.15 43.63 98.65 58.46 98.15 64.39 98.4 65.96 98.27 68.23 97.73 70.84 96.65 73.23 95.23 82.41 88.23 84.62 86.23 85.73 84.94 87.82 81.48 88.52 79.6 88.87 76.02 89.91 71.85 90.73 64.35 91.25 61.98 91.08 61.73 90.61 61.77 87.82 63.98 85.96 64.9 83.46 65.9 78.52 67.31 77.99 67.81 78.17 72.85 77.82 75.56 77.41 76.9 76.48 78.77 75.26 80.31 72.65 82.35 72.94 83.6 72.18 84.4 71.19 84.73 69.97 85.6 69.1 85.1 68.69 85.15 67.76 85.69 66.25 85.4 64.74 86.44 64.27 86.1 63.92 85.44 63.4 85.27 62.47 85.52 61.66 86.56 60.78 85.6 58.98 85.77 58.17 86.73 57.01 85.81 55.44 85.81 54.68 86.73 54.04 86.98 53.69 86.81 53.34 86.02 52.99 85.77 50.9 85.69 50.55 85.9 50.2 86.65 49.62 86.81 49.04 86.4 48.52 85.56 47.01 85.4 46.42 85.56 45.78 86.56 45.26 86.77 44.45 85.31 44.1 85.1 43.17 84.98 42.65 85.15 42.24 86.15 41.77 86.56 40.38 84.6 39.8 84.77 39.45 85.73 38.87 86.4 37.24 85.35 35.78 85.65 34.8 85.1 34.39 85.06 33.69 85.52 33.17 85.4 32.3 84.65 30.96 84.02 30.55 83.31 30.67 82.52 27.88 80.6 26.13 78.52 24.51 75.27 22.99 69.52 22.47 69.15 20.32 68.81 17.18 67.98 14.8 67.02 12.35 64.98 9.56 60.9z',
  },
  {
    id: 'zygomatic',
    d: 'M89.68 42.6 88.63 44.31 86.77 44.35 85.15 44.6 83.87 45.15 82.76 46.1 82.24 45.27 81.66 45.98 81.25 45.98 80.03 46.85 79.22 48.02 78.63 48.44 77.65 48.65 77.47 49.31 76.6 49.27 76.48 49.85 75.44 50.31 74.45 52.27 73.52 52.6 72.47 53.56 69.62 53.31 67.12 52.65 66.54 52.9 66.66 54.23 67.35 54.73 68.34 55.1 70.67 55.4 76.42 55.35 79.45 56.77 78.69 57.48 79.85 57.65 79.97 57.81 78.69 58.56 78.46 58.94 78.52 59.27 79.74 60.27 79.1 61.52 79.56 61.9 81.02 62.27 80.96 62.48 81.83 63.56 81.77 64.73 82.47 65.02 82.82 65.94 84.62 65.44 87.35 64.19 90.61 61.73 91.37 61.73 92.76 60.81 93.4 60.02 94.04 58.06 95.73 54.56 95.96 53.31 95.78 52.02 95.38 51.35 94.51 50.85 93.58 50.9 93.17 51.35 91.54 52.35 89.91 52.44 88.87 52.98 90.03 50.9 90.55 48.85 90.55 45.48zM13.87 43.81 12.53 45.27 12.24 45.1 12.18 44.4 11.83 44.52 11.6 44.27 11.08 44.48 10.2 46.23 9.97 48.56 11.08 53.35 11.02 54.1 10.2 54.02 8.92 54.4 6.77 53.06 6.25 53.06 5.78 53.85 5.15 56.23 6.83 57.52 8.98 60.73 9.62 60.9 12.01 64.48 13.63 66.02 14.8 65.85 17.01 65.94 17.82 64.6 20.26 62.02 19.97 61.69 20.2 61.27 22.59 60.15 23.52 59.48 23.87 58.94 23.58 58.52 24.39 57.31 24.91 57.15 27.41 57.19 28.98 56.98 31.02 56.1 31.95 54.94 31.72 54.77 30.9 54.81 28.75 55.6 26.66 55.52 26.25 51.81 26.42 51.02 26.08 50.85 26.19 50.6 25.61 50.48 24.39 49.65 22.3 48.9 22.06 48.52 22.41 48.06 21.95 47.69 14.56 44.31 14.56 43.98z',
  },
  {
    id: 'sphenoid',
    d: 'M68.63 39.27 67.01 40.27 60.73 43.1 59.33 44.23 59.1 44.73 59.51 46.65 61.6 49.48 61.89 49.65 62.53 49.52 63.11 50.19 64.97 51.52 68.87 53.1 70.49 53.4 72.06 53.44 72.65 53.31 74.51 51.85 75.38 50.31 76.42 49.85 76.54 49.27 77.47 49.27 77.59 48.65 78.63 48.4 79.16 48.02 80.32 46.44 80.67 45.23 77.76 45.98 78.05 44.94 77.35 45.02 76.02 44.02 72.88 42.19 70.96 40.69 70.09 39.31zM34.04 39.65 32.7 40.35 32.24 40.23 29.22 42.15 29.56 42.27 27.99 43.69 22.82 47.6 22.01 47.65 22.47 48.06 22.12 48.52 22.3 48.85 24.39 49.6 25.61 50.44 26.25 50.6 26.13 50.85 26.48 51.02 26.31 51.81 26.54 54.94 26.77 55.44 27.12 55.6 27.82 55.48 36.25 52.1 37.01 51.52 38.11 49.69 38.4 47.35 38.63 47.35 38.63 48.65 39.1 48.85 39.74 48.35 41.37 45.9 41.72 44.27 41.25 43.65zM10.61 36.73 10.67 36.94 9.62 37.77 9.56 38.44 10.84 40.94 11.54 41.52 11.95 41.6 12.7 40.23 12.99 39.1 12.3 38.19zM88.87 36.35 87.94 36.44 87.47 38.48 87.65 40.23 88.69 41.73 89.27 41.1 89.62 40.15 89.56 38.9z',
  },
  {
    id: 'parietal',
    d: 'M91.02 16.98 90.78 17.02 90.67 17.35 92.3 19.9 92.76 21.81 92.53 22.1 91.25 21.94 91.77 23.77 90.9 23.77 91.77 25.94 91.66 26.27 90.78 26.02 91.48 27.69 91.6 29.81 90.73 33.19 89.74 35.23 88.92 36.27 89.62 39.06 90.09 38.23 90.55 37.94 91.42 38.31 92.53 37.56 93.11 38.06 93.69 37.65 94.51 37.9 95.03 36.23 95.67 35.77 96.25 31.65 96.08 27.4 95.44 24.69 92.41 18.52zM10.9 16.69 9.62 17.56 8.23 19.48 6.66 22.98 5.67 26.1 4.51 32.35 4.62 35.9 5.67 38.94 6.02 38.77 6.42 37.44 7.82 37.85 8.28 37.65 9.27 38.4 9.68 37.6 10.61 36.94 8.52 33.77 8.17 31.23 8.69 28.85 8.34 22.73 9.04 20.56 11.08 16.98z',
  },
  {
    id: 'temporal',
    d: 'M95.49 36.06 95.09 36.23 94.45 37.98 93.69 37.69 93.11 38.1 92.53 37.6 91.42 38.35 90.78 37.98 90.44 38.02 89.85 38.73 89.56 40.56 88.81 41.85 89.45 42.6 89.8 42.65 90.44 44.52 90.67 46.19 90.61 48.85 90.09 50.9 88.92 52.98 89.91 52.4 91.54 52.31 93.11 51.35 93.4 50.94 93.58 45.77 94.04 43.52 95.73 38.15 95.78 36.77zM6.54 37.44 5.78 39.15 7.01 42.48 7.53 44.73 7.76 53.15 8.05 53.77 9.04 54.35 10.2 53.98 11.02 54.02 9.91 48.56 9.91 47.35 10.15 46.23 11.89 41.69 10.78 40.94 9.91 39.52 9.51 38.27 9.22 38.44 8.28 37.69 7.82 37.9z',
  },
  {
    id: 'nasal',
    d: 'M48.81 43.94 46.6 45.15 47.18 45.94 47.24 47.02 45.32 50.85 45.2 53.1 45.44 53.9 45.78 54.23 46.13 54.06 46.48 54.15 48.34 52.27 48.98 52.81 49.74 52.69 51.54 52.81 52.18 52.44 52.76 51.69 52.99 52.27 53.34 52.52 53.87 52.56 54.62 52.23 54.91 52.35 55.15 53.48 56.13 54.81 56.31 50.65 56.02 49.77 54.68 47.65 54.45 46.73 54.56 46.06 55.61 44.56 54.8 43.98 53.92 43.77 50.38 43.69z',
  },
  {
    id: 'ethmoid',
    d: 'M59.27 46.73 58.81 47.1 58.81 48.27 59.39 49.98 58.87 49.73 60.38 51.27 62.88 52.73 61.77 51.19 61.31 49.69 61.48 49.35 60.15 47.4zM41.6 46.73 41.02 46.81 40.38 47.77 40.78 48.19 40.49 49.1 40.73 50.94 40.61 52.1 41.95 50.81 42.53 49.81 42.41 48.69z',
  },
  {
    id: 'lacrimal',
    d: 'M42.18 44.85 41.19 46.65 41.77 46.81 42.76 49.85 44.1 48.15 44.45 47.15 44.33 45.6 43.75 45.1zM58.75 44.81 57.47 46.27 57.24 47.4 57.94 48.6 59.33 49.98 58.75 48.27 58.75 47.1 59.33 46.48 59.04 44.94z',
  },
];

const THORAX_HOTSPOTS = [
  {
    id: 'true-ribs',
    d: 'M0.02 39.67 0.02 42.83 0.37 43.77 1.8 46.73 3.08 48.17 3.97 49.52 4.76 50.27 6.39 50.92 7.63 51.77 10.49 53.23 18.19 55.88 19.18 56.02 21.94 55.88 24.16 56.17 23.91 57.02 23.91 58.52 23.52 58.98 20.61 60.17 18.53 61.77 17.25 61.88 14.44 61.38 13.2 60.77 11.82 59.73 10.09 59.23 8.07 59.02 5.01 57.42 3.53 55.27 1.75 53.58 1.65 53.02 2.54 51.92 2.59 51.62 1.21 49.17 0.86 48.88 0.42 49.08 0.02 52.17 0.02 53.62 1.21 56.02 2.1 58.42 3.68 60.58 4.76 61.58 9.7 65.08 10.64 65.58 12.36 66.12 17.55 66.97 17.5 67.92 17.99 69.62 17.89 70.72 17.1 71.78 15.62 72.78 14.59 72.92 10.19 71.67 9.16 71.12 8.07 70.12 5.75 67.58 3.97 65.08 3.04 63.12 3.04 62.83 3.58 61.77 2.79 59.92 2.2 59.52 1.46 59.48 0.91 59.67 0.52 60.17 0.47 60.98 2.15 66.92 2.74 68.03 4.27 69.83 5.45 72.47 10.24 76.53 11.23 77.08 12.66 77.53 14.09 77.78 15.23 77.53 16.51 76.62 18.68 76.72 19.32 76.53 20.01 75.92 20.9 74.58 23.08 72.42 26.97 69.33 30.18 67.72 31.02 67.62 31.56 67.88 33.24 66.28 35.07 65.22 37.19 63.12 39.12 61.77 42.52 57.98 44.1 56.88 45.93 55.23 47.21 51.77 47.16 51.02 46.62 50.12 46.38 48.72 45.44 46.87 44.88 46.42 44.33 46.42 43.62 46.76 42.1 48.04 38.03 50.73 37.44 51.33 36.75 52.42 36.15 52.92 32.9 53.92 31.61 53.88 31.27 53.67 34.48 52.38 36.99 50.27 40.45 46.88 41.98 46.02 42.92 45.17 42.97 44.67 43.61 43.52 43.66 42.88 43.51 42.52 42.67 41.83 41.49 41.73 38.18 44.58 34.62 46.33 33.44 47.17 31.76 48.02 30.63 48.77 29.54 49.98 28.65 50.52 26.14 51.17 20.36 50.98 18.19 50.62 16.31 50.08 14.39 49.23 10.14 48.67 8.56 47.88 7.68 47.62 5.01 44.83 3.68 43.17 3.58 42.12 2.99 41.17 2 38.83 1.46 38.48 1.01 38.52 0.52 38.92zM99.98 39.17 99.14 38.52 98.69 38.58 98.3 38.92 97.36 41.17 96.72 42.27 96.62 43.23 95.29 44.92 92.82 47.58 90.2 48.73 85.76 49.33 82.95 50.48 79.34 51.08 74.56 51.27 71.74 50.62 70.95 50.17 69.87 48.98 68.63 48.12 66.86 47.23 65.77 46.42 62.56 44.92 59.11 41.98 58.37 41.58 57.77 41.52 56.64 43.08 56.49 43.67 56.64 44.23 57.28 45.12 58.46 46.17 60.09 47.12 63.6 50.58 65.77 52.38 68.88 53.58 69.03 53.77 68.09 54.02 67.35 53.98 63.99 52.88 62.41 50.88 58.38 48.22 56.67 46.79 55.91 46.45 55.57 46.49 54.9 47.06 53.91 48.81 53.23 50.92 52.79 51.88 53.78 54.33 55.06 55.98 57.72 57.98 61.48 62.08 63.35 63.38 65.18 65.22 67 66.28 68.68 67.88 69.32 67.67 70.26 67.83 72.98 69.12 77.12 72.38 79.34 74.53 80.38 76.03 81.22 76.67 82.11 76.83 83.79 76.67 85.07 77.58 86.2 77.83 87.88 77.53 89.12 77.12 90.15 76.53 94.84 72.58 96.03 69.92 97.56 68.12 98.1 67.17 99.83 61.12 99.78 60.17 99.38 59.73 98.79 59.52 98 59.62 97.46 60.08 96.77 61.77 97.31 63.17 96.32 65.17 94.1 68.17 91.49 70.92 90.4 71.62 86.06 72.92 85.27 73.03 84.77 72.88 83.14 71.78 82.45 70.83 82.35 69.58 82.85 67.83 82.75 67.08 82.9 66.92 84.33 66.83 88.23 66.12 89.71 65.62 95.43 61.73 96.87 60.38 98.2 58.52 99.19 55.92 99.98 54.52 99.98 49.27 99.58 48.92 99.19 49.12 97.75 51.62 97.8 52.02 98.69 53.12 98.64 53.52 96.77 55.38 95.38 57.42 92.42 59.02 90.25 59.27 88.52 59.77 87.14 60.83 85.76 61.48 83.19 61.92 81.76 61.83 79.44 60.08 76.73 58.98 76.38 58.48 76.38 56.88 76.14 56.27 78.5 55.92 80.18 56.08 82.21 55.92 87.93 53.83 89.86 53.27 92.72 51.83 93.85 51.02 95.63 50.27 96.27 49.67 97.36 48.08 98.64 46.62 99.98 43.77zM6 17.88 5.7 19.12 5.85 22.23 6.19 22.98 7.97 24.57 9.35 27.12 10.04 27.93 12.81 29.68 14.09 30.18 17.74 30.52 22.88 31.82 25.64 32.02 27.52 32.48 29.99 32.42 32.6 32.02 36.5 32.02 40.3 30.98 41.73 29.88 42.72 29.43 43.51 28.43 43.9 26.93 43.81 26.23 43.21 25.38 42.67 25.27 40.79 25.52 38.67 26.38 35.76 26.52 31.56 27.77 25.1 27.02 22.53 26.98 18.09 26.07 16.12 25.32 12.17 23.12 10.54 21.93 9.75 21.07 9.16 20.07 9.01 19.27 10.49 16.88 10.44 16.18 10.04 15.72 8.66 15.57 7.13 16.02 6.49 16.62zM94.25 17.68 93.76 16.57 93.07 16.02 91.58 15.62 90.7 15.62 90.2 15.82 89.86 16.27 89.81 16.82 91.19 18.98 91.34 19.48 90.7 20.98 89.56 22.18 88.08 23.23 86.15 24.18 84.62 25.18 82.45 26.07 77.86 27.02 75.3 27.07 70.26 27.77 68.68 27.82 64.54 26.57 61.62 26.43 59.06 25.48 57.33 25.38 57.03 25.48 56.89 25.77 57.08 26.93 56.69 28.07 56.69 28.82 57.33 29.38 58.42 29.82 60.09 31.07 62.66 31.88 63.7 32.08 68.24 32.12 70.21 32.48 72.88 32.52 74.75 32.08 76.88 31.98 82.35 30.62 85.12 30.43 86.6 30.12 89.07 28.82 90.45 27.82 90.94 27.23 92.32 24.68 94.1 23.07 94.5 22.23 94.64 19.38zM2.69 29.32 2.74 30.23 3.13 31.62 3.23 33.27 3.58 34.42 4.22 35.48 5.95 37.02 7.43 38.02 9.21 38.88 14.29 40.12 18.24 41.98 20.11 42.48 23.72 42.73 26.83 42.73 29.34 42.08 31.22 42.02 35.32 41.33 36.7 40.83 39.31 39.38 41.68 38.77 42.37 37.92 42.92 36.17 42.67 35.42 42.13 35.02 37.64 36.23 33.24 38.12 29.05 37.52 25.69 37.62 23.37 37.42 17.89 37.33 15.52 36.58 13.25 36.23 8.17 34.48 7.23 33.88 5.45 31.93 5.5 29.68 4.27 28.12 3.92 27.98 3.33 28.12 2.94 28.62zM97.66 29.48 97.26 28.48 96.92 28.12 96.42 28.02 95.93 28.27 94.84 29.73 94.84 32.02 93.16 33.88 92.08 34.58 87.09 36.27 84.82 36.62 82.5 37.38 74.75 37.67 70.71 37.62 68.44 38.08 66.95 38.17 62.66 36.27 58.22 35.08 58.02 35.23 58.27 35.98 57.77 37.33 57.82 37.98 58.12 38.52 58.66 38.98 61.13 39.48 63.94 41.02 65.97 41.58 69.03 42.08 71.25 42.17 72.78 42.67 74.21 42.83 79.89 42.58 81.02 42.38 82.85 41.73 85.46 40.38 89.76 39.38 91.39 38.83 92.82 38.12 94.84 36.73 96.22 35.38 96.82 34.33zM11.77 10.12 11.72 11.12 12.02 12.12 12.66 13.28 13.65 14.32 17.35 17.07 19.67 18.23 21.79 19.77 23.62 20.38 27.12 20.73 28.5 21.02 32.16 22.43 35.17 22.48 38.77 21.93 40.25 21.88 44.05 20.68 44.55 20.23 45.34 17.98 45.19 17.52 44.6 16.93 43.51 16.52 42.13 16.68 38.97 17.48 35.86 17.57 30.92 16.68 28.36 16.52 26.48 15.97 24.11 15.03 21.2 12.93 16.86 11.03 16.31 10.18 16.26 9.38 16.61 7.83 16.21 7.42 15.28 7.62 13.8 8.38 12.31 9.32zM88.57 10.28 88.13 9.47 86.5 8.43 85.02 7.67 84.08 7.53 83.74 7.88 84.03 9.18 84.03 10.07 83.54 11.03 79.05 13.03 75.74 15.32 72.24 16.52 69.42 16.73 64.63 17.62 61.67 17.57 58.22 16.82 56.84 18.38 56.39 19.18 56.24 19.88 56.69 20.52 57.53 21.12 59.8 21.88 66.16 22.57 67.89 22.52 68.78 22.32 70.8 21.43 72.43 20.93 77.42 20.27 78.46 19.88 80.08 18.62 83 17.12 86.8 14.28 87.64 13.38 88.33 12.12 88.62 10.97zM21.35 1.23 21.15 1.82 21.15 3.17 21.5 4.12 22.09 4.67 26.48 7.53 27.47 8.47 29 8.97 32.9 9.32 37.14 10.93 38.43 11.18 38.87 11.07 38.92 9.97 38.08 7.38 38.08 6.03 38.28 5.12 37.69 4.78 37.54 4.47 32.75 3.98 31.37 3.62 29.49 2.27 29.24 1.12 29.34 0.03 23.52 0.03 21.94 0.68zM78.9 1.18 78.26 0.68 76.58 0.03 70.95 0.03 71.05 1.52 70.8 2.38 68.88 3.73 67.65 4.03 63.3 4.42 62.22 4.67 62.12 5.22 62.27 5.53 62.36 8.03 62.17 8.82 61.43 10.18 61.48 10.78 62.41 11.18 67.5 9.38 71.4 9.03 72.78 8.57 74.06 7.42 78.11 4.83 78.9 4.08 79.15 3.48 79.2 2.48z',
  },
  {
    id: 'false-ribs',
    d: 'M68.93 67.92 68.88 68.38 69.72 69.78 71.94 71.92 74.01 75.53 76.09 77.22 78.26 79.53 78.9 80.92 79.44 81.67 79.2 82.83 79.2 84.22 79.54 86.12 80.33 87.22 82.11 88.92 81.56 89.12 80.73 89.83 80.43 90.42 80.43 91.03 80.73 91.72 82.21 93.17 82.35 94.78 82.75 95.72 85.27 98.22 87.39 99.78 87.98 99.97 89.66 99.97 91.54 98.78 92.62 97.67 93.61 95.62 96.32 91.78 96.92 90.42 97.11 89.17 97.01 87.88 96.52 87.17 95.78 86.88 95.68 86.67 96.17 86.08 96.37 85.53 96.52 83.92 97.26 81.72 97.61 79.08 97.36 78.58 98.15 77.58 98.64 75.78 98.84 73.28 98.84 71.62 98.64 71.03 98.15 70.67 97.46 70.67 96.67 71.03 96.13 71.58 95.53 72.83 95.63 74.12 95.14 75.53 94.2 76.78 92.82 78.12 90.75 79.28 88.18 79.47 86.85 79.97 85.91 80.12 85.76 79.92 86.35 78.28 86.15 77.83 85.07 77.62 83.79 76.72 82.11 76.88 81.02 76.62 80.03 75.67 79.29 74.53 77.76 73.03 73.47 69.53 70.26 67.88 69.32 67.72zM31.47 67.92 31.02 67.67 30.18 67.78 26.97 69.38 23.08 72.47 20.95 74.58 20.06 75.92 19.32 76.58 18.68 76.78 16.51 76.67 15.23 77.58 14.14 77.78 13.99 78.38 14.59 79.92 14.44 80.08 11.92 79.38 9.6 79.22 7.72 78.22 6.59 77.22 5.16 75.42 4.71 74.22 4.76 72.67 4.12 71.42 3.43 70.83 2.89 70.62 2.1 70.62 1.65 70.97 1.46 71.78 1.65 75.58 2.2 77.58 2.94 78.47 2.74 78.92 2.94 81.08 3.83 83.97 3.97 85.58 4.37 86.33 3.48 87.03 3.28 87.47 3.23 88.97 3.38 89.88 3.83 91.03 6.54 94.88 7.63 97.08 8.61 98.17 10.44 99.42 10.98 99.58 12.46 99.47 13.4 99.08 14.34 98.38 17.5 95.38 17.99 94.22 18.04 92.88 19.47 91.42 19.92 90.47 19.87 89.92 19.57 89.33 18.58 88.47 20.16 86.97 20.85 85.88 21.1 84.62 21.1 82.42 20.85 81.62 21.45 80.83 21.99 79.58 24.11 77.28 26.38 75.38 27.91 72.53 28.6 71.62 30.68 69.62 31.42 68.38zM95.34 89.58 95.34 90.03 94.94 91.03 92.42 94.28 91.88 94.78 91.14 95.08 89.96 95.92 89.12 96.22 86.01 96.17 84.97 93.88 83.44 92.17 83.09 90.92 83.24 90.78 84.18 91.92 84.92 92.42 85.96 92.72 87.29 92.72 90.15 92.17 91.73 91.38 92.62 90.78 94.69 88.42 94.89 88.53zM5.01 89.03 5.5 88.22 7.97 90.92 9.8 91.97 11.03 92.33 13.06 92.67 14.34 92.67 15.67 92.22 16.95 90.92 17.05 91.17 16.71 91.97 15.28 93.53 14.29 95.72 10.93 95.72 8.37 94.28 5.45 90.67 5.01 89.62zM94.89 80.92 94.6 82.22 93.95 83.78 93.41 84.53 92.23 85.58 88.47 87.62 86.55 87.67 85.91 87.38 86.55 86.42 89.56 85.12 89.81 84.83 89.71 84.17 93.16 82.38zM5.45 80.92 7.18 82.33 10.54 84.08 10.69 84.28 10.49 84.72 10.69 85.03 13.65 86.28 14.19 86.83 14.39 87.38 13.7 87.62 11.87 87.58 8.46 85.78 7.38 84.92 6.44 83.83 5.95 82.83z',
  },
  {
    id: 'sternum-body',
    d: 'M45.24 18.52 44.6 20.18 44.64 22.88 44.5 23.68 44.15 24.43 43.36 25.43 43.95 26.57 43.66 28.23 42.87 29.27 43.26 30.32 43.36 31.27 43.07 31.93 42.13 33.02 41.78 33.88 41.98 34.62 42.82 35.58 42.97 36.17 42.28 38.23 41.44 39.12 41.34 40.33 41.63 41.52 41.93 41.77 42.87 41.88 43.66 42.73 43.66 43.52 43.02 44.67 43.02 45.08 43.71 46.08 43.75 46.72 44.33 46.42 44.88 46.42 45.44 46.87 46.38 48.72 46.62 50.08 46.96 50.48 53.87 50.48 53.7 49.98 53.91 48.81 54.9 47.06 55.57 46.49 55.91 46.45 56.67 46.79 57.2 47.2 57.28 46.48 56.54 44.33 56.49 43.38 57.63 41.58 57.82 40.67 58.66 39.58 58.61 39.08 57.97 38.38 57.72 37.62 58.22 35.88 57.92 35.12 57.13 34.23 56.89 33.62 56.98 32.02 57.53 30.62 57.53 30.18 56.59 28.98 56.64 28.07 56.98 27.27 57.03 26.57 56.84 26.02 56.93 25.43 56.44 24.27 56.39 23.32 57.33 21.88 57.53 21.23 56.24 20.02 56.19 19.62 56.59 18.52z',
  },
  {
    id: 'manubrium',
    d: 'M37.69 4.58 37.69 4.72 38.33 5.12 38.13 6.03 38.13 7.38 38.97 9.97 39.02 11.22 39.71 11.97 41.34 12.68 42.23 13.43 42.62 13.97 43.16 15.32 44.6 16.57 45.38 17.68 45.24 18.48 56.69 18.48 58.32 16.68 58.32 15.32 58.56 14.53 60.44 12.88 62.17 12.28 62.56 11.93 62.46 11.43 61.38 10.68 61.38 10.18 62.12 8.82 62.31 8.03 62.22 5.53 62.02 4.67 60.14 4.12 57.63 2.52 56.74 2.17 55.11 2.08 53.28 2.88 50.52 2.98 45.93 1.77 43.85 1.57 42.97 1.88 41.88 2.98 40.89 3.62 38.97 4.38z',
  },
  {
    id: 'xiphoid-process',
    d: 'M53.63 50.52 47.01 50.58 47.31 51.38 47.26 51.77 46.42 53.77 46.08 55.08 46.08 61.98 46.27 62.73 46.67 63.38 47.95 64.53 49.09 65.12 49.53 65.12 49.93 64.83 51.6 61.58 52.84 59.58 52.89 57.42 53.28 55.48 53.28 54.42 53.08 53.48 52.54 52.33 52.54 51.88z',
  },
];

const SPINE_HOTSPOTS = [
  {
    id: 'thoracic-vertebrae',
    d: 'M43.45 17.09 43.64 17.59 45.53 18.41 43.74 18.51 35.3 19.73 34.41 20.07 36.69 20.45 39.28 21.85 42.25 22.09 41.56 22.97 44.44 23.55 47.02 24.69 48.91 25.03 51.79 24.95 49.7 25.69 50.99 27.35 53.18 27.87 57.05 27.87 54.67 28.53 53.97 29.85 57.55 30.99 60.53 31.05 70.75 29.95 71.85 29.69 72.84 28.81 75.32 30.51 73.83 30.77 69.66 30.75 62.91 31.05 59.33 31.51 58.54 31.97 59.33 34.19 61.02 34.39 71.35 33.75 75.12 33.81 78.5 33.35 79.79 34.37 77.51 34.61 74.13 34.23 61.02 34.49 59.63 35.31 59.93 37.47 61.92 37.83 68.97 37.59 75.52 37.63 77.71 37.33 78.7 36.81 81.78 36.27 82.67 36.85 81.88 38.43 75.12 38.73 70.26 38.55 58.44 38.55 56.36 38.93 55.46 41.25 56.95 41.67 71.95 42.05 73.54 41.93 78 40.83 80.49 40.49 78.8 42.13 72.94 42.13 67.68 42.37 64.9 42.21 56.85 42.25 54.87 42.53 52.28 43.91 52.68 44.87 54.17 45.21 67.08 45.73 69.56 45.63 71.85 45.03 75.02 44.53 76.51 44.51 76.32 45.21 74.03 46.59 71.05 46.89 67.28 46.97 62.91 46.47 51.09 45.71 48.41 46.33 44.54 48.75 45.63 49.07 52.98 49.75 60.92 49.79 67.87 49.25 64.2 50.95 60.13 51.35 53.38 50.21 45.13 49.71 40.17 50.43 37.09 51.83 37.49 52.45 43.15 53.15 51.89 53.57 59.04 53.25 56.36 54.85 52.18 54.93 45.53 53.97 35.2 53.29 31.63 53.75 27.06 55.33 27.26 56.09 30.93 56.63 43.05 57.57 47.62 57.59 50.5 57.35 46.52 58.37 41.86 58.39 27.06 56.87 24.98 56.85 22.49 57.33 17.92 59.65 20.11 60.23 33.81 61.35 36.79 61.27 40.37 60.57 39.28 61.09 42.95 61.51 47.22 61.23 53.67 61.47 57.45 60.23 61.62 61.15 64.6 61.39 67.58 60.87 69.17 59.75 67.48 58.79 63.51 57.83 67.78 57.69 70.85 58.29 73.34 58.23 74.83 57.77 75.22 56.79 73.93 56.03 70.95 55.25 71.65 54.79 73.73 54.37 78.3 54.05 81.18 54.47 82.57 54.43 83.76 54.09 83.57 52.45 81.98 51.55 79.1 50.85 79.29 50.41 83.17 49.97 84.86 50.85 87.14 51.09 89.03 50.81 90.52 49.97 90.02 48.89 86.44 47.45 84.26 45.41 86.84 45.29 87.84 45.41 90.22 46.67 92.5 47.15 94.29 47.13 95.88 46.55 95.78 45.39 93.79 43.93 94.09 43.37 88.23 42.53 86.94 41.67 86.64 40.67 87.34 40.31 89.13 40.47 90.81 40.83 92.8 41.83 95.18 42.25 97.57 42.27 99.35 41.91 99.75 41.17 98.76 40.35 96.67 39.49 93.1 38.77 90.81 36.49 91.11 36.31 92.9 37.33 94.89 37.75 97.67 37.81 99.95 37.49 99.95 36.09 97.67 35.45 97.37 34.39 95.18 32.83 97.57 32.49 98.06 31.95 96.67 31.21 93.69 30.39 89.62 29.63 84.56 29.23 83.96 29.01 84.36 28.41 86.84 27.57 91.81 28.29 93.89 28.21 94.79 27.87 93.2 26.53 88.33 25.97 84.96 25.35 80.88 24.97 82.87 24.47 82.77 23.75 87.44 23.97 89.42 23.71 90.62 23.03 90.32 22.55 87.34 22.11 72.24 21.69 71.55 21.49 72.05 20.75 69.96 20.27 73.83 20.33 82.37 20.87 84.06 20.33 83.27 19.33 81.88 19.13 78.4 19.29 72.44 19.05 63.41 18.33 55.16 17.39 53.28 17.43 50.99 17.83 48.81 17.87z',
  },
  {
    id: 'lumbar-vertebrae',
    d: 'M53.97 61.49 47.22 61.25 42.95 61.53 38.98 61.11 36.1 61.79 33.81 62.89 32.52 62.45 27.95 61.71 15.54 60.69 12.36 61.23 7.7 63.69 7.7 64.09 9.19 64.41 13.85 64.67 21.8 65.45 26.86 65.55 32.13 64.93 30.83 66.39 29.25 66.55 27.36 66.55 25.07 65.97 22.39 65.69 12.56 65.43 6.7 65.01 5.31 65.33 2.33 67.13 2.33 68.57 4.52 69.11 20.71 69.59 23.49 69.27 26.17 68.33 28.05 68.23 29.64 69.63 27.86 70.23 24.98 70.61 22.69 70.21 19.12 70.07 7.8 70.17 3.23 70.05 0.05 70.45 0.05 73.95 1.04 74.05 14.55 73.97 19.12 74.13 23.09 73.65 25.07 72.59 30.64 72.91 30.04 73.95 27.56 74.77 24.98 75.17 21.7 74.75 16.93 74.69 10.18 75.03 3.43 75.09 1.14 75.65 2.93 78.97 5.01 79.47 11.87 79.01 22.89 78.63 24.88 78.33 28.25 76.95 29.84 76.89 31.03 77.05 31.03 78.37 32.22 78.45 31.73 78.65 30.93 78.63 29.34 79.05 26.86 78.89 23.19 79.03 16.63 80.05 9.09 80.65 7.6 80.99 8.29 81.83 15.24 84.33 16.63 84.57 20.61 84.39 31.73 82.71 33.81 81.99 34.51 80.61 37.29 81.21 40.96 80.67 43.64 79.75 45.63 79.47 44.24 78.73 46.82 78.71 46.23 77.93 54.17 78.81 57.15 78.69 59.14 78.07 59.63 76.89 58.74 75.95 57.25 75.71 50.2 75.57 44.34 74.99 43.84 74.39 45.83 74.31 51.79 75.05 56.75 74.93 59.73 74.39 61.72 73.69 62.71 72.97 62.12 72.43 59.93 72.09 57.35 71.97 39.47 71.95 41.86 71.35 44.14 71.09 50.6 71.57 54.67 71.43 59.73 70.63 63.01 69.67 62.21 68.91 56.36 68.15 60.03 67.87 63.01 67.33 64.5 66.67 64 66.19 60.13 65.59 48.01 64.85 48.91 64.35 53.38 63.53 56.85 64.27 59.43 64.53 62.02 64.47 64 63.99 64.3 63.49 62.81 62.87z',
  },
  {
    id: 'sacrum',
    d: 'M44.34 78.73 45.73 79.47 43.74 79.75 42.35 80.37 38.88 81.11 37.29 81.23 35.3 80.65 34.21 80.69 34.51 81.03 40.17 81.91 40.27 82.15 32.13 83.35 25.07 84.67 22.39 85.45 22.49 86.13 25.07 86.49 30.44 86.55 30.24 88.05 35.5 89.11 44.84 89.99 64.2 91.23 68.07 91.69 72.44 92.91 74.63 94.83 86.64 94.69 88.33 93.53 88.23 92.01 90.22 90.53 85.75 88.93 85.05 87.39 83.96 86.79 80.09 86.11 70.36 85.21 70.16 84.01 68.87 83.61 59.04 83.35 54.77 82.87 51.79 82.27 53.28 82.05 59.63 83.05 61.52 83.19 63.8 83.11 65.19 82.71 65.49 81.83 62.71 80.21 59.83 79.81 52.18 79.71 47.52 79.33 46.92 78.73z',
  },
  {
    id: 'cervical-vertebrae',
    d: 'M23.09 6.25 21.7 6.83 21.7 7.99 22.59 8.57 24.18 8.89 21.9 9.53 21.4 10.49 22.1 11.53 23.78 11.89 23.58 13.83 25.27 14.23 28.15 14.15 26.86 14.79 26.56 15.55 27.06 16.25 28.35 16.69 30.83 16.77 35.1 16.25 36.99 16.51 33.32 17.03 31.13 17.67 31.13 18.31 32.82 19.05 35.7 19.25 42.25 18.27 43.74 17.91 43.05 17.15 43.94 17.07 46.13 17.57 48.81 17.85 50.99 17.81 54.67 17.35 72.74 19.05 76.81 19.23 80.69 19.09 81.98 18.67 81.98 18.05 78.6 17.15 70.46 16.63 61.52 16.75 64.1 16.37 65.09 15.73 63.6 15.09 59.24 14.61 60.92 14.21 60.92 13.59 59.24 12.83 56.65 12.37 58.74 12.01 58.54 11.47 54.87 10.61 47.42 9.97 44.54 9.13 42.25 8.81 43.45 8.63 46.72 8.75 53.08 9.75 55.66 9.83 56.85 9.57 57.05 9.05 54.27 7.87 47.72 6.91 40.96 6.55 36.1 5.49 28.15 6.07z',
  },
  {
    id: 'axis',
    d: 'M21 4.05 20.41 5.31 21.4 5.93 22.99 6.21 28.15 6.05 36.1 5.47 40.67 6.45 42.2 6.74 43.6 6.76 44.9 6.55 45 6.25 45.63 6.05 56.16 7.23 58.54 7.25 60.43 6.87 60.33 5.89 57.94 4.73 55.36 4.05 52.09 3.63 48.11 3.53 44.6 3.62 43.4 3.38 41.6 3.38 39.6 3.02 38 2.62 37 3.2 36.3 3.6 34.91 3.71 24.68 3.43 22.59 3.57z',
  },
  {
    id: 'atlas',
    d: 'M22.1 1.19 22.29 1.63 23.78 1.97 23.58 3.13 24.28 3.31 27.46 3.13 32.13 3.61 35.1 3.67 37.69 3.27 40.27 2.27 51.89 3.09 53.87 2.99 55.26 2.55 55.06 2.05 53.67 1.67 50.6 1.53 44.54 1.77 41.86 1.71 42.55 1.11 41.16 0.73 35.1 0.39 32.13 0.01 26.07 0.01 23.88 0.45z',
  },
  {
    id: 'coccyx',
    d: 'M86.94 94.79 85.25 94.65 74.03 94.85 71.85 96.33 60.53 99.19 59.83 99.97 68.47 99.99 70.66 99.69 74.73 98.71z',
  },
];

const HAND_HOTSPOTS = [
  // Generated from assets/hand.svg by scripts/build-hand-hotspots.py.
  {
    id: 'metacarpals',
    points: [
      [74.01, 48.777],
      [73.754, 48.449],
      [73.356, 48.132],
      [72.855, 47.837],
      [71.7, 47.352],
      [70.601, 47.079],
      [69.833, 46.998],
      [69.076, 46.974],
      [67.549, 47.053],
      [66.718, 47.216],
      [65.876, 47.525],
      [65.15, 47.924],
      [64.668, 48.354],
      [64.064, 49.28],
      [63.582, 50.227],
      [63.507, 50.505],
      [63.531, 50.757],
      [63.786, 51.212],
      [64.181, 51.645],
      [64.548, 52.112],
      [64.785, 52.639],
      [64.891, 53.178],
      [64.89, 53.723],
      [64.803, 54.265],
      [64.278, 56.028],
      [63.629, 57.78],
      [62.979, 59.443],
      [62.148, 61.078],
      [61.503, 62.396],
      [61.165, 63.066],
      [60.74, 63.679],
      [60.446, 63.913],
      [60.102, 64.035],
      [59.253, 64.255],
      [58.898, 64.437],
      [58.648, 64.662],
      [58.32, 65.178],
      [57.995, 65.684],
      [57.747, 65.895],
      [57.397, 66.059],
      [57.081, 67.268],
      [57.084, 67.856],
      [57.077, 68.063],
      [57.137, 68.19],
      [57.201, 68.558],
      [57.013, 68.898],
      [56.737, 69.499],
      [56.584, 70.065],
      [56.509, 70.644],
      [56.506, 71.247],
      [57.014, 71.359],
      [57.389, 71.567],
      [57.738, 71.793],
      [58.166, 71.956],
      [58.624, 71.978],
      [59.137, 72.009],
      [59.539, 72.16],
      [59.756, 72.227],
      [60.048, 72.244],
      [60.613, 72.121],
      [61.066, 71.877],
      [61.473, 71.594],
      [61.899, 71.358],
      [62.424, 71.209],
      [63.053, 71.14],
      [63.655, 71.198],
      [63.905, 71.289],
      [64.099, 71.429],
      [64.531, 71.223],
      [64.954, 70.933],
      [64.575, 70.961],
      [64.835, 70.314],
      [65.114, 69.57],
      [65.397, 69.284],
      [65.729, 69.125],
      [66.196, 68.999],
      [66.17, 68.771],
      [65.727, 67.217],
      [65.62, 66.428],
      [65.658, 66.029],
      [65.78, 65.629],
      [66.94, 62.826],
      [68.151, 60.033],
      [69.396, 57.533],
      [70.143, 56.31],
      [71.031, 55.115],
      [71.461, 54.688],
      [71.987, 54.28],
      [73.115, 53.477],
      [73.609, 53.058],
      [73.983, 52.613],
      [74.184, 52.13],
      [74.157, 51.598],
      [74.03, 50.961],
      [73.999, 50.351],
      [74.085, 49.107],
    ],
  },
  {
    id: 'metacarpals',
    points: [
      [65.397, 69.284],
      [65.114, 69.57],
      [64.835, 70.314],
      [64.575, 70.961],
      [65.006, 70.929],
      [65.358, 70.963],
      [65.642, 71.056],
      [65.868, 71.196],
      [66.193, 71.585],
      [66.42, 72.054],
      [66.784, 72.573],
      [67.327, 72.925],
      [68.044, 73.187],
      [68.93, 73.435],
      [69.427, 73.17],
      [69.975, 72.948],
      [70.414, 72.915],
      [70.807, 72.882],
      [71.344, 72.654],
      [71.78, 72.356],
      [71.856, 72.106],
      [71.867, 71.894],
      [72.185, 71.547],
      [72.666, 71.224],
      [73.748, 70.662],
      [74.164, 70.417],
      [74.366, 70.206],
      [74.567, 69.591],
      [74.74, 69.181],
      [74.856, 68.88],
      [75.062, 68.837],
      [75.239, 68.817],
      [75.435, 68.385],
      [75.523, 68.162],
      [75.703, 67.956],
      [75.853, 67.889],
      [76.016, 67.866],
      [76.173, 67.848],
      [76.301, 67.794],
      [76.478, 67.498],
      [76.592, 67.178],
      [76.953, 66.608],
      [77.386, 66.062],
      [78.222, 65.198],
      [79.01, 64.315],
      [80.841, 61.492],
      [81.223, 61.01],
      [81.665, 60.566],
      [82.65, 59.697],
      [83.072, 59.228],
      [83.531, 58.771],
      [84.046, 58.489],
      [84.297, 58.349],
      [84.499, 58.176],
      [84.625, 57.961],
      [84.67, 57.73],
      [84.623, 57.237],
      [84.569, 56.724],
      [84.717, 56.222],
      [85.007, 55.888],
      [85.075, 55.739],
      [85.04, 55.516],
      [84.822, 55.104],
      [84.478, 54.724],
      [84.024, 54.385],
      [83.476, 54.096],
      [82.809, 53.85],
      [81.997, 53.639],
      [81.148, 53.513],
      [80.369, 53.52],
      [79.705, 53.645],
      [79.152, 53.828],
      [78.699, 54.062],
      [78.33, 54.338],
      [77.795, 54.986],
      [77.438, 55.705],
      [77.402, 56.014],
      [77.487, 56.335],
      [77.7, 56.964],
      [77.7, 57.476],
      [77.572, 57.982],
      [77.338, 58.48],
      [77.019, 58.969],
      [76.209, 59.908],
      [75.307, 60.782],
      [74.743, 61.447],
      [74.334, 62.145],
      [73.952, 62.847],
      [73.473, 63.525],
      [71.915, 65.343],
      [70.265, 67.135],
      [70.008, 67.448],
      [69.702, 67.742],
      [68.98, 68.136],
      [68.138, 68.457],
      [66.335, 68.962],
      [65.729, 69.125],
    ],
  },
  {
    id: 'metacarpals',
    points: [
      [54.914, 72.04],
      [55.022, 71.878],
      [55.284, 71.565],
      [55.906, 71.375],
      [56.43, 71.25],
      [56.584, 70.065],
      [56.737, 69.499],
      [57.013, 68.898],
      [57.201, 68.558],
      [57.137, 68.19],
      [56.838, 67.554],
      [56.686, 67.136],
      [56.511, 66.981],
      [56.163, 66.848],
      [56.32, 66.568],
      [56.34, 66.251],
      [56.104, 65.548],
      [55.72, 64.829],
      [55.456, 64.184],
      [55.377, 63.516],
      [55.384, 62.852],
      [55.536, 61.524],
      [55.764, 59.764],
      [56.052, 58.008],
      [56.384, 56.577],
      [56.917, 55.171],
      [57.292, 54.331],
      [57.512, 53.481],
      [57.747, 51.706],
      [57.965, 50.821],
      [58.331, 49.963],
      [58.805, 49.355],
      [59.404, 48.771],
      [59.934, 48.176],
      [60.113, 47.862],
      [60.202, 47.531],
      [60.178, 47.254],
      [60.059, 46.988],
      [59.612, 46.505],
      [59.096, 45.996],
      [58.818, 45.393],
      [58.444, 44.522],
      [58.028, 43.653],
      [57.847, 43.11],
      [57.73, 42.947],
      [57.322, 42.927],
      [56.821, 42.798],
      [55.74, 42.444],
      [55.675, 42.43],
      [55.067, 42.393],
      [52.682, 42.438],
      [51.658, 42.519],
      [50.204, 42.809],
      [49.888, 42.815],
      [49.822, 42.831],
      [49.206, 43.133],
      [48.71, 43.553],
      [47.949, 44.462],
      [47.536, 45.023],
      [47.26, 45.585],
      [47.162, 46.164],
      [47.282, 46.774],
      [47.498, 47.194],
      [47.778, 47.591],
      [48.344, 48.397],
      [49.334, 50.465],
      [49.694, 51.517],
      [49.95, 52.582],
      [50.146, 54.217],
      [50.155, 55.878],
      [50.007, 57.537],
      [49.731, 59.163],
      [49.339, 60.579],
      [48.937, 61.985],
      [48.802, 62.632],
      [48.569, 63.274],
      [47.995, 64.091],
      [47.461, 64.92],
      [46.859, 66.672],
      [46.616, 67.572],
      [46.467, 68.479],
      [46.242, 69.1],
      [46.114, 69.406],
      [46.108, 69.44],
      [46.298, 69.679],
      [46.725, 70.16],
      [47.084, 70.68],
      [47.115, 70.759],
      [47.38, 70.911],
      [47.796, 71.024],
      [48.245, 71.014],
      [48.723, 71.081],
      [49.211, 71.213],
      [51.874, 71.837],
      [53.295, 72.207],
      [54.081, 72.297],
      [54.437, 72.268],
      [54.747, 72.17],
    ],
  },
  {
    id: 'metacarpals',
    points: [
      [34.374, 70.073],
      [34.309, 69.811],
      [34.173, 69.672],
      [34.036, 69.603],
      [33.714, 69.451],
      [33.201, 68.907],
      [32.709, 68.362],
      [32.327, 68.128],
      [31.881, 67.944],
      [30.952, 67.599],
      [30.37, 67.299],
      [29.843, 66.956],
      [28.902, 66.225],
      [27.274, 64.857],
      [25.783, 63.437],
      [25.312, 62.882],
      [24.805, 62.337],
      [24.133, 61.785],
      [23.845, 61.494],
      [23.66, 61.173],
      [23.624, 60.896],
      [23.747, 60.763],
      [24.332, 60.61],
      [24.672, 60.564],
      [24.794, 60.539],
      [24.927, 60.44],
      [24.963, 60.163],
      [24.908, 59.873],
      [24.753, 59.626],
      [24.486, 59.377],
      [24.131, 59.207],
      [23.927, 59.178],
      [23.71, 59.199],
      [23.147, 58.512],
      [22.39, 57.953],
      [21.479, 57.534],
      [20.451, 57.265],
      [19.346, 57.157],
      [18.203, 57.22],
      [17.06, 57.465],
      [15.958, 57.903],
      [15.338, 58.286],
      [14.782, 58.769],
      [14.362, 59.297],
      [14.152, 59.814],
      [14.163, 60.151],
      [14.286, 60.513],
      [14.772, 61.274],
      [15.417, 62.01],
      [16.029, 62.635],
      [16.916, 63.462],
      [17.788, 64.296],
      [18.036, 64.73],
      [18.3, 65.125],
      [18.833, 65.359],
      [19.413, 65.583],
      [19.861, 65.922],
      [20.22, 66.311],
      [20.571, 66.713],
      [20.994, 67.088],
      [22.364, 68.052],
      [22.994, 68.554],
      [23.541, 69.101],
      [23.896, 69.594],
      [24.171, 70.098],
      [24.75, 71.097],
      [24.941, 71.49],
      [25.006, 71.883],
      [25.061, 72.27],
      [25.224, 72.648],
      [25.579, 72.972],
      [26.098, 73.217],
      [26.719, 73.382],
      [27.378, 73.467],
      [27.923, 73.908],
      [28.579, 74.144],
      [29.32, 74.213],
      [30.118, 74.158],
      [31.779, 73.836],
      [33.346, 73.503],
      [34.502, 73.269],
      [34.99, 73.065],
      [35.305, 72.765],
      [35.532, 72.063],
      [35.509, 71.708],
      [35.378, 71.358],
      [35.163, 71.089],
      [34.881, 70.845],
      [34.605, 70.601],
      [34.406, 70.332],
    ],
  },
  {
    id: 'metacarpals',
    points: [
      [42.966, 65.233],
      [42.455, 64.519],
      [42.029, 63.786],
      [41.718, 62.963],
      [41.567, 62.122],
      [41.556, 60.431],
      [41.515, 59.133],
      [41.342, 57.838],
      [41.171, 56.542],
      [41.135, 55.24],
      [41.437, 52.504],
      [41.527, 51.13],
      [41.427, 49.771],
      [41.412, 49.1],
      [41.508, 48.425],
      [41.582, 47.758],
      [41.501, 47.11],
      [41.13, 46.431],
      [41.104, 46.054],
      [41.056, 45.679],
      [40.727, 45.18],
      [40.219, 44.746],
      [39.565, 44.378],
      [38.8, 44.076],
      [37.957, 43.841],
      [37.071, 43.673],
      [36.174, 43.572],
      [35.303, 43.538],
      [34.368, 43.54],
      [33.489, 43.59],
      [32.681, 43.759],
      [32.309, 43.91],
      [31.96, 44.115],
      [31.278, 44.693],
      [30.776, 45.332],
      [30.466, 46.012],
      [30.359, 46.711],
      [30.419, 47.177],
      [30.58, 47.602],
      [31.076, 48.46],
      [31.759, 49.944],
      [32.454, 51.46],
      [33.303, 52.639],
      [33.717, 53.223],
      [34.015, 53.822],
      [34.422, 55.124],
      [34.729, 56.437],
      [35.09, 57.877],
      [35.552, 59.308],
      [36.017, 60.741],
      [36.387, 62.185],
      [36.768, 64.417],
      [36.819, 65.538],
      [36.692, 66.656],
      [36.346, 67.622],
      [35.907, 68.632],
      [35.75, 69.141],
      [35.686, 69.646],
      [35.754, 70.141],
      [35.992, 70.622],
      [36.434, 71.006],
      [36.906, 71.374],
      [37.042, 71.643],
      [37.153, 71.909],
      [37.441, 72.183],
      [37.848, 72.425],
      [38.327, 72.622],
      [38.835, 72.763],
      [39.409, 72.814],
      [39.847, 72.717],
      [40.735, 72.316],
      [41.273, 72.141],
      [41.827, 72.023],
      [42.404, 71.972],
      [43.008, 71.998],
      [43.83, 72.162],
      [44.633, 72.403],
      [45.448, 72.621],
      [46.302, 72.712],
      [46.795, 72.646],
      [47.124, 72.473],
      [47.314, 72.22],
      [47.391, 71.914],
      [47.309, 71.245],
      [47.084, 70.68],
      [46.725, 70.16],
      [46.298, 69.679],
      [45.912, 69.192],
      [45.678, 68.653],
      [45.449, 68.113],
      [45.055, 67.613],
      [44.116, 66.628],
    ],
  },
  {
    id: 'hand-proximal-phalanges',
    points: [
      [72.143, 47.279],
      [73.978, 47.358],
      [74.426, 47.346],
      [74.693, 47.287],
      [75.11, 46.974],
      [75.708, 46.517],
      [76.235, 46.027],
      [76.39, 45.625],
      [76.37, 45.187],
      [76.232, 44.752],
      [76.032, 44.362],
      [75.499, 43.39],
      [75.328, 42.894],
      [75.266, 42.368],
      [75.331, 41.611],
      [75.483, 40.866],
      [75.836, 39.375],
      [76.055, 37.371],
      [76.276, 35.365],
      [76.585, 34.093],
      [76.847, 33.451],
      [77.215, 32.878],
      [77.593, 32.556],
      [78.048, 32.282],
      [78.464, 32.006],
      [78.724, 31.678],
      [78.817, 31.225],
      [78.801, 30.665],
      [78.642, 30.123],
      [78.309, 29.719],
      [77.723, 29.424],
      [77.45, 29.337],
      [76.277, 29.535],
      [75.683, 29.537],
      [75.138, 29.44],
      [73.979, 29.183],
      [72.928, 29.066],
      [72.732, 29.017],
      [72.596, 29.02],
      [72.697, 29.071],
      [72.565, 29.021],
      [72.299, 29.026],
      [71.489, 29.017],
      [71.116, 29.054],
      [70.744, 29.143],
      [70.132, 29.41],
      [69.718, 29.733],
      [69.474, 30.098],
      [69.368, 30.492],
      [69.453, 31.31],
      [69.729, 32.079],
      [69.867, 32.538],
      [69.901, 32.964],
      [69.728, 33.757],
      [68.941, 35.379],
      [68.652, 36.159],
      [68.441, 36.947],
      [68.133, 38.538],
      [67.778, 40.13],
      [67.509, 40.919],
      [67.137, 41.701],
      [66.64, 42.365],
      [65.998, 42.973],
      [65.354, 43.458],
      [65.07, 43.73],
      [64.971, 43.991],
      [64.692, 44.105],
      [64.515, 44.3],
      [64.405, 44.842],
      [64.508, 45.424],
      [64.692, 45.853],
      [64.882, 46.071],
      [65.122, 46.219],
      [65.721, 46.365],
      [66.422, 46.419],
      [67.157, 46.506],
      [68.689, 46.899],
      [69.032, 46.976],
      [69.076, 46.974],
      [69.833, 46.998],
      [70.601, 47.079],
      [71.174, 47.221],
    ],
  },
  {
    id: 'hand-proximal-phalanges',
    points: [
      [87.268, 40.668],
      [86.853, 40.892],
      [86.558, 41.199],
      [86.359, 41.559],
      [86.23, 41.943],
      [86.082, 42.657],
      [85.843, 43.675],
      [85.5, 44.667],
      [85.003, 45.637],
      [84.301, 46.594],
      [82.91, 48.37],
      [81.54, 50.135],
      [81.185, 50.474],
      [80.766, 50.799],
      [80.363, 51.121],
      [80.055, 51.452],
      [79.921, 51.77],
      [79.867, 52.138],
      [79.778, 52.85],
      [80.167, 52.822],
      [80.534, 52.843],
      [81.217, 52.997],
      [82.448, 53.481],
      [83.157, 53.671],
      [83.869, 53.76],
      [84.582, 53.823],
      [85.292, 53.939],
      [85.633, 54.058],
      [85.909, 54.199],
      [86.173, 54.328],
      [86.48, 54.405],
      [87.04, 54.328],
      [87.543, 54.174],
      [87.845, 54.002],
      [88.063, 53.793],
      [88.3, 53.303],
      [88.362, 52.774],
      [88.358, 52.278],
      [88.422, 50.481],
      [88.563, 49.6],
      [88.827, 48.704],
      [89.425, 47.471],
      [90.137, 46.259],
      [90.612, 45.344],
      [90.888, 44.892],
      [91.246, 44.464],
      [91.674, 44.121],
      [92.136, 43.802],
      [92.512, 43.467],
      [92.684, 43.072],
      [92.624, 42.704],
      [92.583, 42.367],
      [92.755, 42.057],
      [92.988, 41.756],
      [91.962, 41.389],
      [90.856, 41.06],
      [90.711, 41.025],
      [90.403, 41.043],
      [89.459, 41.032],
      [88.581, 40.886],
      [88.164, 40.74],
      [87.808, 40.56],
    ],
  },
  {
    id: 'hand-proximal-phalanges',
    points: [
      [59.702, 41.457],
      [59.603, 41.145],
      [59.692, 40.801],
      [59.783, 40.462],
      [59.603, 39.975],
      [59.224, 39.467],
      [58.398, 38.513],
      [57.704, 37.5],
      [57.503, 36.994],
      [57.409, 36.501],
      [57.452, 35.534],
      [57.835, 33.572],
      [57.92, 31.859],
      [57.928, 30.149],
      [57.8, 28.095],
      [57.881, 27.102],
      [58.037, 26.607],
      [58.299, 26.112],
      [58.528, 25.689],
      [58.667, 25.258],
      [58.71, 24.826],
      [58.649, 24.4],
      [58.476, 23.988],
      [58.186, 23.598],
      [57.769, 23.235],
      [57.22, 22.909],
      [56.695, 22.719],
      [56.586, 22.72],
      [55.286, 22.602],
      [54.488, 22.518],
      [53.757, 22.512],
      [53.042, 22.581],
      [52.296, 22.722],
      [51.556, 22.808],
      [50.824, 22.775],
      [50.529, 22.748],
      [50.146, 22.934],
      [49.868, 23.192],
      [49.68, 23.487],
      [49.504, 24.099],
      [49.258, 25.442],
      [49.295, 25.708],
      [49.428, 25.951],
      [49.847, 26.468],
      [50.097, 26.859],
      [50.269, 27.27],
      [50.426, 28.132],
      [50.413, 29.012],
      [50.325, 29.872],
      [50.183, 32.151],
      [50.095, 33.291],
      [49.905, 34.422],
      [49.548, 35.652],
      [49.063, 36.882],
      [48.466, 38.097],
      [47.772, 39.279],
      [47.321, 39.975],
      [47.171, 40.335],
      [47.152, 40.702],
      [47.481, 41.395],
      [48.178, 42.138],
      [48.628, 42.453],
      [49.125, 42.69],
      [49.655, 42.819],
      [50.204, 42.809],
      [52.352, 42.38],
      [53.404, 42.238],
      [54.568, 42.24],
      [55.174, 42.318],
      [55.74, 42.444],
      [56.821, 42.798],
      [57.322, 42.927],
      [57.802, 42.951],
      [58.251, 42.887],
      [58.661, 42.749],
      [59.021, 42.552],
      [59.322, 42.313],
      [59.707, 41.769],
    ],
  },
  {
    id: 'hand-proximal-phalanges',
    points: [
      [21.51, 54.52],
      [21.016, 54.204],
      [19.887, 53.652],
      [18.658, 52.908],
      [17.584, 52.133],
      [16.678, 51.322],
      [15.95, 50.473],
      [15.414, 49.582],
      [15.08, 48.645],
      [14.96, 47.659],
      [15.065, 46.619],
      [15.26, 45.973],
      [15.277, 45.668],
      [15.141, 45.332],
      [14.794, 44.903],
      [14.33, 44.521],
      [13.746, 44.208],
      [13.038, 43.986],
      [12.536, 43.92],
      [12.054, 43.934],
      [11.222, 44.108],
      [10.364, 44.517],
      [9.694, 44.72],
      [8.912, 44.811],
      [8.312, 44.784],
      [7.762, 44.698],
      [7.491, 44.655],
      [7.239, 44.699],
      [6.7, 44.965],
      [6.434, 45.317],
      [6.39, 45.728],
      [6.52, 46.172],
      [6.771, 46.624],
      [7.094, 47.057],
      [7.756, 47.762],
      [8.33, 48.444],
      [8.741, 49.151],
      [9.737, 50.796],
      [10.671, 52.463],
      [11.238, 53.601],
      [11.464, 54.175],
      [11.585, 54.763],
      [11.634, 55.254],
      [11.587, 55.738],
      [11.395, 56.072],
      [11.266, 56.43],
      [11.418, 56.791],
      [11.784, 57.098],
      [12.217, 57.393],
      [12.575, 57.716],
      [12.647, 57.898],
      [12.656, 58.048],
      [12.748, 58.163],
      [13.073, 58.24],
      [13.335, 58.226],
      [13.596, 58.15],
      [14.077, 57.964],
      [15.169, 57.596],
      [15.735, 57.446],
      [16.328, 57.372],
      [17.21, 57.433],
      [18.203, 57.22],
      [19.346, 57.157],
      [20.109, 57.232],
      [20.65, 57.08],
      [21.173, 56.803],
      [21.485, 56.398],
      [21.693, 55.87],
      [21.79, 55.327],
      [21.767, 54.879],
    ],
  },
  {
    id: 'hand-proximal-phalanges',
    points: [
      [40.005, 42.77],
      [40.067, 42.481],
      [40.11, 42.181],
      [40.216, 41.905],
      [40.411, 41.561],
      [40.472, 41.265],
      [40.364, 40.972],
      [40.053, 40.635],
      [39.43, 40.223],
      [38.761, 39.837],
      [38.162, 39.346],
      [37.718, 38.798],
      [37.399, 38.205],
      [37.178, 37.583],
      [36.918, 36.305],
      [36.71, 35.075],
      [36.317, 33.51],
      [35.814, 31.963],
      [35.682, 31.452],
      [35.62, 30.929],
      [35.503, 29.882],
      [35.48, 29.433],
      [35.57, 28.998],
      [35.888, 28.15],
      [36.015, 27.726],
      [36.055, 27.297],
      [35.956, 26.857],
      [35.668, 26.402],
      [35.152, 25.966],
      [34.96, 25.884],
      [34.818, 25.932],
      [34.018, 26.119],
      [32.337, 26.361],
      [30.859, 26.47],
      [30.253, 26.453],
      [29.706, 26.357],
      [28.679, 26.003],
      [28.547, 25.95],
      [28.136, 26.029],
      [27.6, 26.291],
      [27.239, 26.646],
      [27.028, 27.065],
      [26.938, 27.521],
      [26.942, 27.987],
      [27.121, 28.837],
      [27.358, 29.398],
      [27.667, 29.94],
      [28.312, 31.026],
      [28.44, 31.419],
      [28.47, 31.814],
      [28.504, 32.614],
      [28.692, 33.237],
      [28.962, 33.855],
      [29.22, 34.474],
      [29.374, 35.101],
      [29.487, 36.326],
      [29.527, 37.574],
      [29.441, 38.815],
      [29.179, 40.02],
      [28.733, 40.964],
      [28.286, 41.892],
      [28.204, 42.343],
      [28.291, 42.782],
      [28.603, 43.205],
      [29.198, 43.61],
      [29.955, 44.096],
      [30.337, 44.244],
      [30.854, 44.25],
      [31.391, 44.121],
      [31.924, 43.922],
      [32.464, 43.713],
      [33.023, 43.555],
      [33.731, 43.454],
      [34.431, 43.409],
      [35.866, 43.353],
      [36.838, 43.353],
      [37.999, 43.381],
      [39.088, 43.31],
      [39.524, 43.198],
      [39.845, 43.014],
    ],
  },
  {
    id: 'hand-middle-phalanges',
    points: [
      [72.005, 28.723],
      [72.48, 28.955],
      [72.928, 29.066],
      [73.979, 29.183],
      [75.138, 29.44],
      [75.683, 29.537],
      [76.277, 29.535],
      [77.709, 29.293],
      [78.489, 29.107],
      [79.023, 28.914],
      [79.238, 28.69],
      [79.416, 28.407],
      [79.676, 28.194],
      [79.874, 28.154],
      [80.137, 28.181],
      [80.153, 27.779],
      [80.016, 27.437],
      [79.814, 27.097],
      [79.635, 26.698],
      [79.501, 26.083],
      [79.44, 25.437],
      [79.416, 24.149],
      [79.4, 22.639],
      [79.458, 21.876],
      [79.611, 21.142],
      [79.861, 20.585],
      [80.192, 20.071],
      [80.504, 19.568],
      [80.695, 19.046],
      [80.716, 18.595],
      [80.651, 18.17],
      [80.506, 17.37],
      [80.582, 16.585],
      [80.481, 16.22],
      [80.331, 16.05],
      [80.088, 15.89],
      [79.509, 15.694],
      [78.936, 15.614],
      [78.474, 15.705],
      [77.16, 15.806],
      [76.504, 15.784],
      [75.864, 15.705],
      [75.25, 15.561],
      [75.042, 15.484],
      [74.77, 15.492],
      [74.38, 15.553],
      [74.078, 15.656],
      [73.661, 16.039],
      [73.314, 16.618],
      [72.897, 17.686],
      [72.859, 18.085],
      [72.951, 18.422],
      [73.191, 19.117],
      [73.231, 20.109],
      [73.119, 21.134],
      [72.896, 22.153],
      [72.603, 23.122],
      [72.263, 24.023],
      [71.816, 24.911],
      [71.217, 25.754],
      [70.424, 26.521],
      [70.075, 26.831],
      [69.834, 27.156],
      [69.763, 27.497],
      [69.927, 27.855],
      [70.146, 28.053],
      [70.442, 28.229],
      [71.183, 28.533],
      [71.989, 28.802],
      [72.697, 29.071],
    ],
  },
  {
    id: 'hand-middle-phalanges',
    points: [
      [58.98, 21.0],
      [58.717, 20.49],
      [58.427, 19.977],
      [58.228, 19.477],
      [58.067, 18.254],
      [58.061, 17.03],
      [58.064, 15.808],
      [57.931, 14.59],
      [57.894, 14.209],
      [57.956, 13.865],
      [58.129, 13.54],
      [58.423, 13.214],
      [59.027, 12.598],
      [59.199, 12.245],
      [59.193, 11.84],
      [58.807, 10.888],
      [58.467, 10.39],
      [58.032, 10.031],
      [57.665, 9.887],
      [57.247, 9.799],
      [56.884, 9.779],
      [56.517, 9.95],
      [55.969, 10.11],
      [55.453, 10.192],
      [54.98, 10.197],
      [54.541, 10.145],
      [53.679, 9.961],
      [53.251, 9.893],
      [52.696, 9.915],
      [52.209, 9.932],
      [51.925, 9.97],
      [51.748, 10.086],
      [51.584, 10.334],
      [51.441, 10.681],
      [51.399, 11.017],
      [51.526, 11.67],
      [51.786, 12.317],
      [51.999, 12.983],
      [52.018, 13.451],
      [51.921, 13.897],
      [51.571, 14.789],
      [51.287, 15.825],
      [51.107, 16.872],
      [50.865, 18.147],
      [50.68, 18.787],
      [50.406, 19.398],
      [50.034, 19.812],
      [49.527, 20.198],
      [49.066, 20.591],
      [48.91, 20.801],
      [48.833, 21.027],
      [48.933, 21.424],
      [49.193, 21.823],
      [49.4, 22.227],
      [49.418, 22.432],
      [49.343, 22.64],
      [50.824, 22.775],
      [51.556, 22.808],
      [52.296, 22.722],
      [53.042, 22.581],
      [53.757, 22.512],
      [54.488, 22.518],
      [55.286, 22.602],
      [56.586, 22.72],
      [57.228, 22.712],
      [57.823, 22.642],
      [58.338, 22.497],
      [58.743, 22.265],
      [59.007, 21.933],
      [59.097, 21.49],
    ],
  },
  {
    id: 'hand-middle-phalanges',
    points: [
      [36.592, 24.767],
      [36.571, 24.493],
      [36.271, 23.926],
      [35.377, 22.926],
      [34.966, 22.378],
      [34.631, 21.798],
      [34.181, 20.576],
      [34.007, 19.328],
      [34.092, 18.12],
      [34.287, 17.262],
      [34.346, 16.828],
      [34.317, 16.394],
      [34.209, 16.13],
      [34.186, 15.86],
      [34.416, 15.545],
      [34.544, 15.382],
      [34.61, 15.196],
      [34.594, 14.932],
      [34.496, 14.723],
      [34.324, 14.564],
      [34.087, 14.448],
      [33.452, 14.325],
      [32.654, 14.312],
      [29.178, 14.429],
      [28.193, 14.435],
      [27.899, 14.528],
      [27.691, 14.79],
      [27.503, 15.389],
      [27.414, 15.992],
      [27.461, 16.347],
      [27.631, 16.69],
      [28.165, 17.337],
      [28.493, 17.783],
      [28.682, 18.243],
      [28.757, 18.715],
      [28.744, 19.193],
      [28.551, 20.156],
      [28.306, 21.1],
      [28.135, 21.814],
      [27.888, 22.515],
      [27.538, 23.057],
      [27.023, 23.749],
      [26.6, 24.42],
      [26.503, 24.695],
      [26.525, 24.901],
      [26.879, 25.213],
      [27.475, 25.518],
      [28.679, 26.003],
      [29.706, 26.357],
      [30.253, 26.453],
      [30.859, 26.47],
      [32.337, 26.361],
      [34.018, 26.119],
      [34.818, 25.932],
      [35.528, 25.691],
      [36.101, 25.39],
      [36.49, 25.022],
    ],
  },
  {
    id: 'hand-middle-phalanges',
    points: [
      [91.519, 32.842],
      [90.981, 32.97],
      [90.555, 33.209],
      [90.258, 33.51],
      [90.106, 33.825],
      [89.746, 35.619],
      [89.454, 36.526],
      [88.952, 37.385],
      [88.489, 37.908],
      [87.939, 38.397],
      [87.42, 38.706],
      [86.946, 39.02],
      [86.791, 39.237],
      [86.738, 39.447],
      [86.882, 39.844],
      [87.262, 40.208],
      [87.761, 40.536],
      [88.164, 40.74],
      [88.581, 40.886],
      [89.459, 41.032],
      [90.403, 41.043],
      [91.419, 40.985],
      [92.446, 40.952],
      [93.451, 40.861],
      [93.847, 40.761],
      [94.025, 40.663],
      [94.16, 40.351],
      [94.293, 39.995],
      [94.305, 39.719],
      [93.967, 39.078],
      [93.713, 38.511],
      [93.668, 37.937],
      [93.774, 37.357],
      [93.972, 36.775],
      [94.163, 36.349],
      [94.413, 35.97],
      [94.763, 35.618],
      [95.255, 35.272],
      [95.795, 34.841],
      [95.932, 34.628],
      [95.973, 34.419],
      [95.915, 34.216],
      [95.752, 34.021],
      [95.481, 33.835],
      [95.097, 33.661],
      [94.302, 33.465],
      [93.493, 33.325],
      [92.55, 32.999],
      [92.062, 32.864],
    ],
  },
  {
    id: 'hand-distal-phalanges',
    points: [
      [80.403, 15.255],
      [81.015, 14.977],
      [81.235, 14.809],
      [81.368, 14.62],
      [81.39, 14.41],
      [81.278, 14.178],
      [80.823, 13.767],
      [80.242, 13.386],
      [79.69, 12.988],
      [79.321, 12.524],
      [79.184, 12.008],
      [79.166, 11.47],
      [79.214, 10.399],
      [79.763, 10.6],
      [80.128, 10.623],
      [80.339, 10.503],
      [80.427, 10.277],
      [80.349, 9.658],
      [80.133, 9.061],
      [79.774, 8.519],
      [79.173, 7.995],
      [78.379, 7.58],
      [77.927, 7.443],
      [77.445, 7.367],
      [76.937, 7.366],
      [76.488, 7.446],
      [76.096, 7.592],
      [75.757, 7.789],
      [75.226, 8.28],
      [74.869, 8.803],
      [74.696, 9.299],
      [74.641, 9.937],
      [74.709, 10.206],
      [74.869, 10.389],
      [75.141, 10.443],
      [75.545, 10.328],
      [75.55, 11.23],
      [75.443, 11.67],
      [75.239, 12.102],
      [74.96, 12.503],
      [74.577, 12.867],
      [73.92, 13.231],
      [73.166, 13.649],
      [72.887, 13.878],
      [72.746, 14.121],
      [72.797, 14.377],
      [73.095, 14.647],
      [73.851, 15.004],
      [74.673, 15.346],
      [75.25, 15.561],
      [75.864, 15.705],
      [76.504, 15.784],
      [77.16, 15.806],
      [78.474, 15.705],
      [79.718, 15.459],
    ],
  },
  {
    id: 'hand-distal-phalanges',
    points: [
      [96.81, 33.475],
      [96.984, 33.404],
      [97.103, 33.194],
      [97.093, 32.928],
      [97.164, 32.644],
      [97.298, 32.289],
      [97.204, 32.138],
      [96.972, 31.954],
      [96.376, 31.505],
      [96.136, 31.256],
      [95.969, 30.981],
      [95.893, 30.544],
      [95.974, 30.027],
      [96.255, 29.588],
      [96.482, 29.449],
      [96.775, 29.389],
      [97.45, 29.368],
      [97.609, 29.278],
      [97.761, 29.052],
      [97.913, 28.562],
      [97.96, 28.04],
      [97.878, 27.587],
      [97.829, 27.122],
      [97.736, 26.922],
      [97.55, 26.743],
      [97.256, 26.471],
      [96.907, 26.231],
      [96.661, 26.197],
      [96.379, 26.205],
      [95.801, 26.203],
      [95.425, 26.147],
      [95.048, 26.149],
      [94.63, 26.279],
      [94.151, 26.511],
      [93.727, 26.776],
      [93.478, 27.008],
      [93.416, 27.283],
      [93.367, 27.585],
      [93.137, 28.233],
      [92.91, 28.479],
      [92.839, 28.611],
      [92.9, 28.762],
      [93.11, 28.894],
      [93.376, 28.937],
      [93.646, 28.9],
      [93.865, 28.792],
      [93.932, 28.952],
      [93.918, 29.132],
      [93.712, 29.524],
      [93.075, 30.208],
      [92.327, 30.856],
      [91.814, 31.131],
      [91.537, 31.205],
      [91.249, 31.218],
      [91.366, 31.445],
      [91.023, 31.592],
      [90.837, 31.764],
      [90.718, 32.217],
      [90.641, 32.286],
      [90.661, 32.399],
      [90.834, 32.49],
      [91.043, 32.551],
      [91.769, 32.852],
      [92.062, 32.864],
      [92.55, 32.999],
      [93.493, 33.325],
      [93.701, 33.361],
      [94.562, 33.406],
      [95.513, 33.299],
      [95.592, 33.498],
      [95.849, 33.563],
      [96.526, 33.518],
    ],
  },
  {
    id: 'hand-distal-phalanges',
    points: [
      [55.969, 10.11],
      [56.517, 9.95],
      [56.988, 9.731],
      [57.273, 9.47],
      [57.872, 9.531],
      [58.459, 9.556],
      [58.967, 9.463],
      [59.17, 9.346],
      [59.328, 9.168],
      [59.459, 8.843],
      [59.476, 8.492],
      [59.384, 8.145],
      [59.188, 7.832],
      [58.426, 7.151],
      [58.05, 6.817],
      [57.756, 6.446],
      [57.405, 5.594],
      [57.351, 4.716],
      [57.686, 4.757],
      [57.991, 4.845],
      [58.601, 5.045],
      [58.831, 4.828],
      [58.939, 4.591],
      [59.009, 4.301],
      [59.186, 4.21],
      [59.339, 4.144],
      [59.422, 3.787],
      [59.382, 3.385],
      [59.114, 2.581],
      [58.697, 2.082],
      [57.938, 1.553],
      [57.026, 1.114],
      [56.573, 0.966],
      [56.152, 0.886],
      [55.671, 0.879],
      [55.125, 0.929],
      [54.174, 1.12],
      [53.704, 1.318],
      [53.43, 1.554],
      [53.06, 2.161],
      [52.63, 2.842],
      [52.466, 3.196],
      [52.393, 3.55],
      [52.468, 3.892],
      [52.659, 4.18],
      [52.87, 4.455],
      [53.005, 4.758],
      [53.438, 4.668],
      [53.857, 4.538],
      [53.976, 4.719],
      [54.02, 4.948],
      [53.936, 5.487],
      [53.72, 6.028],
      [53.482, 6.445],
      [52.875, 7.219],
      [52.077, 7.924],
      [51.574, 8.206],
      [51.467, 8.346],
      [51.476, 8.593],
      [51.742, 9.163],
      [51.968, 9.465],
      [52.217, 9.669],
      [52.513, 9.765],
      [52.917, 9.84],
      [53.679, 9.961],
      [54.541, 10.145],
      [54.98, 10.197],
      [55.453, 10.192],
    ],
  },
  {
    id: 'hand-distal-phalanges',
    points: [
      [34.366, 9.604],
      [34.435, 9.489],
      [34.402, 9.181],
      [34.2, 8.639],
      [34.337, 8.34],
      [34.512, 8.063],
      [34.459, 7.685],
      [34.151, 7.371],
      [33.314, 6.805],
      [32.699, 6.276],
      [32.314, 6.072],
      [31.743, 5.923],
      [30.789, 5.852],
      [30.294, 5.888],
      [29.888, 5.995],
      [29.56, 6.198],
      [29.275, 6.387],
      [28.927, 6.471],
      [28.556, 6.601],
      [28.339, 6.828],
      [28.209, 7.102],
      [27.961, 7.646],
      [27.645, 8.211],
      [27.623, 8.492],
      [27.694, 8.813],
      [27.839, 9.128],
      [28.056, 9.355],
      [28.191, 9.401],
      [28.345, 9.385],
      [28.707, 9.111],
      [28.899, 9.361],
      [28.92, 9.705],
      [28.756, 10.361],
      [28.579, 11.241],
      [28.406, 11.707],
      [28.089, 12.058],
      [27.674, 12.217],
      [27.244, 12.29],
      [26.866, 12.405],
      [26.605, 12.693],
      [26.559, 12.959],
      [26.617, 13.263],
      [26.783, 13.542],
      [27.057, 13.733],
      [27.012, 13.839],
      [27.58, 13.94],
      [28.108, 13.998],
      [28.624, 14.081],
      [29.152, 14.256],
      [29.492, 14.418],
      [32.654, 14.312],
      [33.452, 14.325],
      [33.565, 14.347],
      [34.362, 14.207],
      [34.676, 14.043],
      [34.674, 13.934],
      [34.52, 13.804],
      [35.019, 13.765],
      [35.308, 13.604],
      [35.423, 13.367],
      [35.396, 13.1],
      [35.262, 12.868],
      [35.052, 12.693],
      [34.51, 12.346],
      [34.125, 12.001],
      [33.825, 11.625],
      [33.418, 10.812],
      [32.941, 9.166],
      [33.564, 9.478],
      [33.933, 9.633],
      [34.215, 9.673],
    ],
  },
  {
    id: 'hand-distal-phalanges',
    points: [
      [14.071, 42.157],
      [13.905, 41.753],
      [13.513, 41.407],
      [12.946, 41.063],
      [12.653, 40.925],
      [12.403, 40.86],
      [11.782, 40.763],
      [11.297, 40.616],
      [10.885, 40.406],
      [10.196, 39.905],
      [9.675, 39.479],
      [9.203, 38.985],
      [8.961, 38.459],
      [8.983, 38.194],
      [9.131, 37.935],
      [9.792, 37.916],
      [9.82, 37.487],
      [9.68, 37.006],
      [9.401, 36.547],
      [9.012, 36.187],
      [8.101, 35.668],
      [7.668, 35.408],
      [7.138, 35.205],
      [5.755, 34.723],
      [5.066, 34.593],
      [4.29, 34.626],
      [3.978, 34.804],
      [3.408, 34.814],
      [2.209, 35.041],
      [1.994, 35.352],
      [1.843, 35.749],
      [1.844, 36.139],
      [1.929, 36.304],
      [2.084, 36.432],
      [1.932, 36.815],
      [1.836, 37.326],
      [1.87, 37.563],
      [1.99, 37.752],
      [2.22, 37.866],
      [2.585, 37.879],
      [2.375, 38.121],
      [2.396, 38.398],
      [2.57, 38.674],
      [2.815, 38.91],
      [3.255, 39.192],
      [3.649, 39.293],
      [4.727, 39.26],
      [4.747, 39.759],
      [4.918, 40.26],
      [5.103, 40.763],
      [5.162, 41.267],
      [5.037, 41.628],
      [4.779, 41.816],
      [3.977, 42.091],
      [3.648, 42.218],
      [3.779, 42.497],
      [4.113, 42.852],
      [4.473, 43.191],
      [4.557, 43.484],
      [4.558, 43.792],
      [4.608, 44.089],
      [4.842, 44.347],
      [5.237, 44.492],
      [5.688, 44.526],
      [6.645, 44.521],
      [7.762, 44.698],
      [8.312, 44.784],
      [8.912, 44.811],
      [9.694, 44.72],
      [10.364, 44.517],
      [11.571, 43.942],
      [12.95, 43.392],
      [13.581, 43.073],
      [13.812, 42.885],
      [13.961, 42.672],
    ],
  },
  {
    id: 'trapezium',
    points: [
      [29.465, 74.265],
      [29.338, 74.927],
      [29.248, 75.599],
      [29.08, 76.182],
      [29.108, 76.469],
      [29.297, 76.757],
      [29.635, 76.988],
      [30.066, 77.143],
      [31.051, 77.336],
      [31.554, 77.449],
      [31.922, 77.588],
      [32.654, 77.971],
      [33.248, 78.184],
      [33.936, 78.292],
      [34.688, 78.314],
      [35.478, 78.271],
      [37.061, 78.075],
      [38.462, 77.868],
      [39.651, 77.712],
      [40.232, 77.602],
      [40.757, 77.452],
      [41.22, 77.192],
      [41.28, 77.076],
      [41.104, 76.946],
      [41.005, 76.741],
      [40.836, 76.29],
      [40.383, 75.925],
      [39.819, 75.613],
      [39.36, 75.259],
      [39.069, 74.861],
      [38.801, 74.111],
      [38.754, 74.085],
      [38.465, 73.804],
      [38.35, 73.415],
      [38.336, 72.998],
      [38.258, 72.594],
      [37.848, 72.425],
      [37.441, 72.183],
      [37.204, 71.957],
      [36.619, 71.866],
      [35.855, 71.851],
      [35.519, 71.865],
      [35.532, 72.063],
      [35.305, 72.765],
      [34.99, 73.065],
      [34.502, 73.269],
      [33.346, 73.503],
      [31.779, 73.836],
      [30.118, 74.158],
      [29.509, 74.2],
    ],
  },
  {
    id: 'trapezoid',
    points: [
      [45.805, 77.389],
      [46.122, 77.298],
      [46.349, 77.172],
      [46.578, 76.837],
      [46.577, 76.416],
      [46.225, 75.463],
      [46.043, 75.0],
      [45.97, 74.594],
      [46.081, 74.056],
      [46.266, 73.457],
      [46.333, 72.882],
      [46.285, 72.71],
      [45.448, 72.621],
      [44.633, 72.403],
      [43.83, 72.162],
      [43.008, 71.998],
      [42.404, 71.972],
      [41.827, 72.023],
      [41.273, 72.141],
      [40.735, 72.316],
      [39.847, 72.717],
      [39.409, 72.814],
      [38.996, 72.777],
      [38.977, 72.798],
      [38.734, 73.392],
      [38.754, 73.978],
      [39.069, 74.861],
      [39.36, 75.259],
      [39.819, 75.613],
      [40.383, 75.925],
      [40.836, 76.29],
      [41.005, 76.741],
      [41.104, 76.946],
      [41.343, 77.122],
      [41.778, 77.248],
      [42.379, 77.345],
      [43.498, 77.451],
      [44.863, 77.45],
    ],
  },
  {
    id: 'capitate',
    points: [
      [47.137, 70.813],
      [47.309, 71.245],
      [47.391, 71.914],
      [47.314, 72.22],
      [47.124, 72.473],
      [46.795, 72.646],
      [46.302, 72.712],
      [46.285, 72.71],
      [46.333, 72.882],
      [46.266, 73.457],
      [46.081, 74.056],
      [45.97, 74.594],
      [46.043, 75.0],
      [46.225, 75.463],
      [46.577, 76.416],
      [46.578, 76.837],
      [46.349, 77.172],
      [46.147, 77.284],
      [46.16, 77.399],
      [46.297, 77.897],
      [46.518, 78.38],
      [46.728, 78.949],
      [46.836, 79.527],
      [47.006, 80.098],
      [47.4, 80.646],
      [48.099, 81.286],
      [48.849, 81.831],
      [49.278, 82.056],
      [49.763, 82.243],
      [50.317, 82.387],
      [50.955, 82.483],
      [52.245, 82.636],
      [52.901, 82.677],
      [53.523, 82.646],
      [53.79, 82.578],
      [53.731, 82.346],
      [53.818, 82.022],
      [53.996, 81.819],
      [54.254, 81.637],
      [54.78, 81.274],
      [55.443, 80.491],
      [55.865, 80.163],
      [56.158, 80.037],
      [56.528, 79.945],
      [56.765, 79.926],
      [56.829, 79.572],
      [56.812, 78.822],
      [56.688, 77.359],
      [56.695, 77.061],
      [56.796, 76.926],
      [57.125, 76.753],
      [57.097, 76.474],
      [57.084, 75.602],
      [56.929, 74.577],
      [56.885, 74.065],
      [56.986, 73.576],
      [57.229, 73.121],
      [57.589, 72.628],
      [57.833, 72.378],
      [57.619, 72.264],
      [57.304, 72.171],
      [55.147, 71.729],
      [55.022, 71.878],
      [54.914, 72.04],
      [54.747, 72.17],
      [54.437, 72.268],
      [54.081, 72.297],
      [53.295, 72.207],
      [51.874, 71.837],
      [49.211, 71.213],
      [48.723, 71.081],
      [48.245, 71.014],
      [47.796, 71.024],
      [47.38, 70.911],
      [47.163, 70.786],
    ],
  },
  {
    id: 'hamate',
    points: [
      [66.614, 75.735],
      [67.582, 75.495],
      [67.802, 75.458],
      [67.953, 75.331],
      [68.367, 75.12],
      [68.868, 74.981],
      [69.443, 74.93],
      [71.352, 74.934],
      [71.675, 74.968],
      [71.727, 74.839],
      [71.714, 74.612],
      [71.611, 74.368],
      [71.21, 73.857],
      [70.681, 73.376],
      [70.178, 72.992],
      [70.104, 72.938],
      [69.975, 72.948],
      [69.427, 73.17],
      [68.93, 73.435],
      [68.044, 73.187],
      [67.327, 72.925],
      [66.784, 72.573],
      [66.42, 72.054],
      [66.193, 71.585],
      [65.868, 71.196],
      [65.642, 71.056],
      [65.358, 70.963],
      [65.006, 70.929],
      [64.954, 70.933],
      [64.531, 71.223],
      [64.099, 71.429],
      [63.905, 71.289],
      [63.655, 71.198],
      [63.053, 71.14],
      [62.424, 71.209],
      [61.899, 71.358],
      [61.473, 71.594],
      [61.066, 71.877],
      [60.613, 72.121],
      [60.048, 72.244],
      [59.756, 72.227],
      [59.539, 72.16],
      [59.137, 72.009],
      [58.624, 71.978],
      [58.337, 71.964],
      [58.036, 72.171],
      [57.589, 72.628],
      [57.229, 73.121],
      [56.986, 73.576],
      [56.885, 74.065],
      [56.929, 74.577],
      [57.084, 75.602],
      [57.097, 76.474],
      [57.183, 77.335],
      [57.381, 78.197],
      [57.736, 79.069],
      [58.009, 79.482],
      [58.364, 79.866],
      [58.817, 80.21],
      [59.382, 80.503],
      [60.537, 80.903],
      [61.054, 80.999],
      [61.538, 81.018],
      [61.997, 80.956],
      [62.436, 80.807],
      [62.863, 80.566],
      [63.285, 80.228],
      [63.847, 79.801],
      [64.489, 79.417],
      [64.627, 79.295],
      [64.599, 78.852],
      [64.645, 78.194],
      [64.77, 77.501],
      [65.08, 76.844],
      [65.337, 76.551],
      [65.411, 76.495],
      [65.576, 76.305],
      [66.087, 75.975],
      [66.544, 75.799],
      [66.264, 75.805],
      [66.157, 75.801],
    ],
  },
  {
    id: 'scaphoid',
    points: [
      [46.865, 79.926],
      [46.638, 79.477],
      [46.471, 79.013],
      [46.238, 78.549],
      [45.954, 78.277],
      [45.545, 78.082],
      [45.04, 77.952],
      [44.471, 77.876],
      [43.257, 77.834],
      [42.143, 77.856],
      [41.045, 77.917],
      [39.954, 78.043],
      [37.834, 78.434],
      [36.352, 78.706],
      [35.61, 78.886],
      [35.048, 79.13],
      [34.877, 79.287],
      [34.781, 79.471],
      [34.772, 79.887],
      [34.945, 80.312],
      [35.221, 80.682],
      [35.739, 81.091],
      [36.387, 81.426],
      [37.815, 82.019],
      [39.275, 82.774],
      [39.646, 83.107],
      [40.006, 83.414],
      [40.34, 83.47],
      [40.686, 83.523],
      [41.252, 83.919],
      [41.755, 84.242],
      [42.339, 84.513],
      [43.65, 84.95],
      [44.98, 85.334],
      [46.384, 85.625],
      [47.918, 85.788],
      [50.658, 85.976],
      [52.063, 85.99],
      [52.729, 85.941],
      [53.354, 85.841],
      [53.788, 85.714],
      [54.051, 85.56],
      [54.169, 85.384],
      [54.173, 85.189],
      [53.954, 84.753],
      [53.626, 84.279],
      [53.121, 83.317],
      [52.829, 82.836],
      [52.673, 82.663],
      [52.245, 82.636],
      [50.955, 82.483],
      [50.317, 82.387],
      [49.763, 82.243],
      [49.278, 82.056],
      [48.849, 81.831],
      [48.099, 81.286],
      [47.4, 80.646],
      [47.006, 80.098],
      [46.994, 80.058],
    ],
  },
  {
    id: 'lunate',
    points: [
      [53.731, 82.346],
      [53.804, 82.632],
      [54.16, 83.193],
      [54.345, 83.712],
      [54.401, 84.242],
      [54.482, 84.595],
      [54.648, 84.889],
      [54.892, 85.133],
      [55.206, 85.336],
      [56.024, 85.652],
      [57.05, 85.902],
      [58.358, 86.17],
      [59.708, 86.373],
      [61.078, 86.437],
      [61.763, 86.395],
      [62.443, 86.291],
      [62.881, 86.226],
      [63.156, 86.24],
      [63.901, 86.363],
      [64.265, 86.369],
      [64.578, 86.321],
      [65.192, 86.145],
      [65.842, 85.942],
      [66.456, 85.69],
      [66.957, 85.374],
      [67.267, 84.976],
      [67.262, 84.65],
      [67.237, 84.323],
      [67.436, 83.992],
      [67.519, 83.762],
      [66.787, 83.36],
      [65.977, 82.878],
      [64.553, 82.309],
      [63.831, 81.973],
      [63.567, 81.798],
      [63.406, 81.618],
      [63.351, 81.424],
      [63.382, 81.308],
      [63.01, 81.156],
      [62.668, 80.919],
      [62.505, 80.768],
      [62.436, 80.807],
      [61.997, 80.956],
      [61.538, 81.018],
      [61.054, 80.999],
      [60.537, 80.903],
      [59.382, 80.503],
      [58.817, 80.21],
      [58.491, 79.962],
      [57.788, 79.919],
      [57.148, 79.894],
      [56.528, 79.945],
      [56.158, 80.037],
      [55.865, 80.163],
      [55.443, 80.491],
      [54.78, 81.274],
      [54.254, 81.637],
      [53.996, 81.819],
      [53.818, 82.022],
    ],
  },
  {
    id: 'triquetrum',
    points: [
      [65.337, 76.551],
      [65.08, 76.844],
      [64.77, 77.501],
      [64.645, 78.194],
      [64.599, 78.852],
      [64.648, 79.633],
      [64.627, 80.037],
      [64.473, 80.387],
      [64.125, 80.674],
      [63.702, 80.949],
      [63.398, 81.25],
      [63.351, 81.424],
      [63.406, 81.618],
      [63.567, 81.798],
      [63.831, 81.973],
      [64.553, 82.309],
      [65.977, 82.878],
      [66.787, 83.36],
      [67.591, 83.801],
      [68.025, 83.938],
      [68.501, 83.983],
      [69.03, 83.908],
      [69.629, 83.687],
      [70.259, 83.349],
      [70.773, 82.991],
      [71.184, 82.614],
      [71.504, 82.216],
      [71.818, 81.555],
      [71.458, 81.564],
      [70.666, 81.487],
      [69.867, 81.336],
      [68.345, 80.903],
      [67.899, 80.724],
      [67.528, 80.51],
      [66.992, 79.999],
      [66.706, 79.414],
      [66.635, 78.797],
      [66.79, 78.252],
      [67.0, 77.716],
      [67.36, 76.12],
      [67.575, 75.713],
      [67.339, 75.669],
      [67.031, 75.675],
      [66.711, 75.735],
      [66.087, 75.975],
      [65.576, 76.305],
      [65.411, 76.495],
    ],
  },
  {
    id: 'pisiform',
    points: [
      [67.36, 76.12],
      [67.0, 77.716],
      [66.79, 78.252],
      [66.635, 78.797],
      [66.706, 79.414],
      [66.992, 79.999],
      [67.528, 80.51],
      [67.899, 80.724],
      [68.345, 80.903],
      [69.867, 81.336],
      [70.666, 81.487],
      [71.458, 81.564],
      [72.219, 81.545],
      [72.924, 81.405],
      [73.549, 81.123],
      [74.07, 80.675],
      [74.415, 80.09],
      [74.582, 79.436],
      [74.636, 78.142],
      [74.569, 77.24],
      [74.444, 76.837],
      [74.218, 76.409],
      [73.836, 75.776],
      [73.561, 75.493],
      [73.15, 75.266],
      [72.274, 75.031],
      [71.352, 74.934],
      [69.443, 74.93],
      [68.868, 74.981],
      [68.367, 75.12],
      [67.953, 75.331],
      [67.635, 75.6],
    ],
  },
];

const FOOT_HOTSPOTS = [
  {
    id: 'metatarsals',
    d: 'M53.61 24.56 52.61 25.17 51.91 26.17 51.91 26.94 54.21 29.4 55.52 31.63 56.52 35.44 56.52 38.13 55.32 41.21 52.01 44.98 51.91 46.37 53.21 48.21 62.54 50.6 65.45 51.1 66.85 51.06 66.55 51.71 67.65 53.52 68.36 53.79 70.16 53.94 72.17 54.4 80.59 57.25 81.9 57.25 82.2 58.06 88.01 62.29 90.12 63.21 92.13 63.29 94.53 62.4 94.73 60.67 96.74 59.6 95.74 58.13 96.64 55.75 93.63 51.44 93.53 48.63 96.04 38.79 98.65 33.6 98.24 32.33 96.74 31.52 92.03 30.37 88.72 30.4 87.91 30.87 87.01 33.6 87.81 37.52 87.71 39.67 85.51 47.1 83.7 50.6 80.39 44.75 79.59 41.02 80.19 35.29 81.7 32.17 83.6 29.67 83.6 28.9 82.2 28.4 80.69 27.13 78.89 26.9 76.28 26.17 72.67 26.25 70.76 26.98 70.66 27.98 72.47 31.52 73.37 34.4 73.67 42.17 73.17 44.1 72.27 45.48 70.76 46.56 68.15 47.79 67.55 45.87 64.54 43.37 63.84 41.21 63.04 30.87 64.54 27.44 64.34 25.44 63.54 24.9 59.33 24.1 56.72 24.06zM16.3 22.75 10.88 22.87 5.17 23.52 3.96 24.17 3.36 25.56 2.26 26.6 2.26 27.1 3.16 28.02 6.87 29.94 7.87 30.75 9.78 34.21 10.18 36.25 9.78 41.6 9.18 42.71 7.17 44.06 6.97 44.63 8.78 46.1 12.59 47.6 14.59 47.56 19.11 46.71 23.12 46.56 27.73 45.9 29.34 44.87 30.54 42.71 29.74 41.1 22.52 34.94 22.52 32.9 23.22 31.29 24.52 29.87 25.83 29.6 27.13 28.94 27.53 28.25 27.23 26.94 23.42 24.1 21.01 23.33zM38.37 23.1 35.26 23.9 34.55 24.67 32.75 25.4 31.95 26.17 32.35 27.06 34.05 27.6 35.36 29.94 36.56 35.52 36.76 39.98 35.86 42.13 32.35 44.98 31.64 46.37 33.55 48.83 34.95 49.1 40.37 49.33 45.89 50.52 48.19 50.17 50.4 48.29 51 47.06 50.7 45.9 49.9 45.06 45.29 42.21 44.28 29.52 46.29 27.79 46.29 25.67 45.49 24.63 43.98 24.06 40.07 23.17z',
  },
  {
    id: 'talus',
    d: 'M30.04 64.56 26.33 65.37 21.92 67.02 19.01 68.71 18.3 69.83 18.81 70.83 21.41 72.21 21.82 75.17 24.12 77.87 26.43 82.37 27.63 83.87 29.04 84.56 30.44 86.4 32.05 87.71 34.65 88.9 36.76 89.17 39.77 89.21 41.78 88.79 46.99 88.6 48.5 88.83 51.91 89.9 56.12 90.29 57.52 90.21 59.03 89.79 60.23 89.13 63.74 86.13 65.85 84.75 73.87 81.67 74.47 80.71 73.97 79.56 71.26 78.17 66.75 77.13 63.64 75.52 62.84 72.87 61.33 71.37 59.33 70.75 52.11 70.13 50.4 67.6 46.49 65.98 42.18 64.67 39.47 64.25 34.35 64.13z',
  },
  {
    id: 'calcaneus',
    d: 'M54.21 66.6 52.21 67.1 51.1 68.02 51.91 69.87 54.01 70.33 59.33 70.71 61.43 71.37 62.94 72.87 63.74 75.52 67.25 77.29 70.36 77.87 73.27 78.98 74.47 80.13 74.37 81.25 73.57 81.9 65.45 85.02 60.73 88.87 58.22 90.1 56.12 90.33 51.91 89.94 48.5 88.87 46.99 88.63 41.78 88.83 39.97 89.21 39.27 89.87 35.96 91.1 35.56 91.56 35.66 92.4 37.16 93.52 43.18 96.25 44.18 97.17 47.09 98.06 49.4 98.29 52.11 98.25 55.62 99.25 58.63 99.56 64.94 99.48 72.57 99.1 76.88 98.56 79.69 97.87 81.7 96.94 82.8 95.67 82.8 94.48 82 92.56 83.6 91.1 84.1 89.21 83.1 88.06 80.09 86.79 81.39 85.48 82.7 82.44 86.21 77.94 86.01 77.48 81.49 74.98 83.1 72.48 83.3 71.1 81.09 68.75 79.39 68.02 77.08 67.94 71.97 68.25 67.55 68.25 58.32 66.87z',
  },
  {
    id: 'foot-proximal-phalanges',
    d: 'M4.16 9.75 2.86 10.17 2.26 11.06 6.17 16.4 6.37 19.9 3.06 21.94 2.86 22.83 3.96 23.37 4.86 23.52 8.58 23.02 13.89 22.71 17.4 22.79 20.11 23.25 21.41 23.25 22.72 22.67 22.82 22.02 21.41 20.94 21.72 20.17 18.51 17.44 17.6 16.21 17.7 14.75 19.21 11.4 18.81 10.25 17.8 9.79 16.3 9.56 9.48 9.79 8.27 9.48 6.77 9.44zM33.55 10.02 32.35 10.37 32.15 11.13 33.25 13.13 35.96 16.25 36.06 17.4 34.95 19.63 33.05 21.52 33.05 23.17 33.45 23.56 34.65 23.87 37.96 23.1 39.47 23.06 44.28 23.98 45.89 23.48 47.79 22.13 47.79 21.67 44.28 19.44 42.98 17.94 42.68 15.63 44.58 13.1 44.58 12.63 43.78 11.9 44.18 10.98 42.38 10.33 39.97 10.4 36.86 9.98zM54.61 12.87 53.81 13.25 53.61 13.87 55.92 16.52 56.32 18.83 55.22 21.1 52.51 23.13 52.31 23.87 53.61 24.4 56.72 24.02 58.93 24.02 63.94 24.87 65.35 24.48 65.65 24.13 65.25 23.37 63.04 21.94 62.54 20.52 62.64 18.48 64.04 14.75 63.94 13.75 62.84 13.13 61.33 12.9 57.12 13.02zM70.86 14.25 69.86 14.83 69.76 15.56 72.47 19.63 73.07 22.4 72.37 23.44 70.76 24.48 70.46 25.37 70.86 25.75 72.07 26.17 76.28 26.13 78.89 26.87 80.79 27.06 81.8 26.6 82 25.71 79.49 23.6 79.69 17.6 79.29 15.83 78.79 15.4 76.98 14.83 75.18 14.71 72.37 14.21zM91.83 20.67 90.02 21.13 89.42 21.87 90.92 26.67 90.32 27.83 87.81 29.98 88.62 30.37 92.03 30.33 95.94 31.4 96.94 31.48 97.94 31.33 99.05 30.71 98.85 29.87 96.74 28.37 96.24 27.1 96.34 25.1 97.84 21.87 96.54 21.1 95.44 21.1 93.43 20.67z',
  },
  {
    id: 'cuboid',
    d: 'M69.06 53.94 67.85 54.33 65.15 56.94 61.43 59.21 57.32 61.37 54.71 62.17 55.02 63.83 54.51 66.29 55.32 66.6 61.33 67.21 64.14 67.79 67.55 68.21 71.97 68.21 77.58 67.9 80.49 67.29 82.7 66.37 82.8 65.75 80.99 64.29 80.99 63.33 83.6 62.87 85.11 62.33 85.81 61.71 85.81 60.94 81.39 57.56 72.17 54.44 70.16 53.98z',
  },
  {
    id: 'navicular',
    d: 'M54.61 62.13 53.11 61.33 49.5 59.98 42.08 58.25 35.86 57.6 32.95 57.6 29.84 57.87 24.12 59.02 19.21 60.33 15.6 61.52 11.99 63.02 10.68 64.1 10.68 64.87 11.48 65.48 11.79 67.98 14.59 69.06 16 69.25 16.9 69.17 18.91 68.48 23.32 66.37 26.33 65.33 30.04 64.52 34.35 64.1 38.57 64.13 40.77 64.37 44.28 65.21 48.19 66.56 49.6 66.63 53.01 65.71 54.51 65.06 54.91 63.83z',
  },
  {
    id: 'medial-cuneiform',
    d: 'M30.34 46.02 27.73 45.94 23.92 46.52 20.91 46.71 15.5 48.06 12.59 49.4 9.88 52.63 10.68 53.6 13.79 54.98 11.28 57.94 10.58 59.94 11.18 61.13 13.29 61.71 14.19 61.67 21.21 59.33 26.33 58.4 28.23 57.56 28.74 52.9 33.35 48.98 31.64 46.44z',
  },
  {
    id: 'foot-distal-phalanges',
    d: 'M8.88 0.48 6.57 0.44 5.07 0.87 4.76 1.6 5.27 2.06 4.36 3.02 4.76 4.71 4.06 5.25 1.65 5.87 0.55 6.52 1.35 8.44 2.36 9.4 3.36 9.75 6.77 9.4 10.18 9.48 14.79 8.94 17.1 8.17 18.61 6.9 18.61 6.29 18.1 5.87 15.2 5.21 14.19 4.6 13.89 3.71 14.49 2.25 13.99 1.75 11.48 0.9zM58.12 5.29 57.32 5.52 54.51 7.29 54.21 7.67 54.51 8.52 53.31 8.98 53.01 9.44 54.11 10.06 60.63 10.33 61.84 9.79 61.84 9.29 60.93 8.63 61.33 7.13 59.33 5.6zM37.46 1.29 36.26 1.48 34.65 2.1 34.15 2.6 34.55 3.25 33.25 3.94 33.05 4.44 34.45 5.06 37.96 4.87 38.97 5.37 40.77 5.56 41.88 5.37 42.78 4.83 42.58 4.29 41.07 3.25 41.37 2.6 39.67 1.56zM94.73 13.56 93.63 13.71 92.83 14.06 92.63 15.56 90.42 16.4 90.02 16.98 90.92 17.44 92.23 17.71 96.54 18.1 97.54 17.75 98.04 17.21 97.74 14.9 97.04 14.1 96.04 13.71zM74.07 7.71 72.67 8.1 71.26 8.87 71.06 9.48 71.66 9.94 70.86 11.02 71.87 11.48 76.48 12.17 77.78 11.63 77.18 10.06 78.08 9.56 78.18 9.17 77.58 8.63 75.68 7.83z',
  },
  {
    id: 'lateral-cuneiform',
    d: 'M52.51 48.29 50.3 48.9 49.2 49.79 48.6 50.75 48.8 51.71 47.19 54.94 43.78 58.02 45.39 58.67 49.5 59.63 53.61 61.56 55.32 61.87 57.62 61.17 58.63 60.6 59.53 59.52 63.54 57.83 65.05 56.94 66.45 55.48 67.45 53.4 66.65 51.83 65.85 51.44 53.51 48.33z',
  },
  {
    id: 'intermediate-cuneiform',
    d: 'M35.06 49.13 32.35 50.06 29.54 52.33 28.54 54.13 28.44 57.44 29.54 57.83 32.95 57.56 35.86 57.56 41.37 58.21 42.78 58.21 43.68 57.98 45.69 56.1 46.49 54.02 48.5 52.1 48.6 51.1 48.09 50.83 45.59 50.6 40.37 49.37z',
  },
  {
    id: 'foot-middle-phalanges',
    d: 'M37.96 4.9 34.85 5.13 33.55 5.83 33.15 6.33 33.45 7.9 31.04 9.79 31.85 10.17 35.46 9.9 40.97 10.37 42.08 10.25 42.98 9.79 43.18 8.98 42.18 8.06 42.98 7.33 42.68 6.63 40.77 5.71 38.97 5.4zM53.31 10.37 53.21 11.63 54.81 12.79 59.13 12.94 60.33 12.79 61.53 12.33 62.04 11.37 60.73 10.4 54.51 10.1zM71.16 11.63 70.36 11.98 70.36 12.63 69.56 13.1 69.86 13.94 70.66 14.21 72.37 14.17 75.78 14.75 76.98 14.75 77.98 14.1 77.88 13.33 76.98 12.48 73.27 11.67zM91.22 17.87 90.42 18.29 90.12 18.83 90.72 20.13 91.93 20.52 95.44 21.06 96.44 21.02 97.14 20.71 97.74 19.75 97.74 18.9 97.24 18.44 96.44 18.17 92.53 17.75z',
  },
];

const MUSCLE_ANT_HOTSPOTS = [
  {
    id: 'pectoralis-major',
    d: 'M41.09 17.49 36.6 18.81 33.37 20.26 30.61 22.13 29.59 23.36 29.23 24.24 30.26 24.48 31.11 24.99 32.35 26.99 33.09 27.42 34.44 28.99 35.53 29.62 40.21 30.88 41.98 31.11 44.46 31.17 44.74 31.03 46.09 31.09 48.18 30.86 48.78 30.52 49.06 29.43 48.92 26.74 49.34 26.36 49.49 25.5 49.06 24.62 49.49 23.54 49.49 21.3 48.64 20.54 48.64 19.97 48 19.5 43.04 17.85zM59.33 18.04 57.84 18.04 54.59 18.71 52.74 19.42 52.57 19.77 51.75 19.77 51.19 19.97 50.41 20.67 50.55 24.09 50.83 24.3 50.55 25.58 51.01 26.76 50.97 29.82 51.33 30.68 52.14 30.96 54.62 31.05 55.29 30.76 55.01 26.95 54.3 25.64 54.16 23.81 53.74 23.2 53.88 21.85 53.31 20.85 53.31 20.18 59.76 19.06 60.25 18.4zM70.31 20.18 70.24 20.44 74.38 24.79 75.27 25.23 76.97 25.3 77.25 25.03 77.11 22.62 76.82 22.3 76.36 22.13 75.44 22.58 74.59 22.54 73.92 21.93z',
  },
  {
    id: 'rectus-abdominis',
    d: 'M42.12 31.31 41.48 32.05 41.63 33.59 41.98 33.98 43.36 34.11 42.4 34.17 41.85 34.4 41.34 35.12 41.34 36.1 41.84 36.88 43.18 37.06 41.98 37.31 41.48 38.18 41.91 39.79 43.04 40.04 42.23 40.18 41.77 41 41.63 42.61 41.91 43.4 43.47 45.44 46.09 48.11 49.63 48.85 49.98 48.73 49.91 45.83 50.12 45.52 50.12 48.73 50.34 48.85 51.26 48.77 52.64 48.38 53.24 48.38 54.23 47.95 57.56 44.34 58.41 42.93 58.13 40.45 57.14 40.04 58.13 39.86 58.55 39.08 58.55 37.94 57.77 37.16 56.89 37.08 58.13 36.98 58.69 36.25 58.83 35.35 58.55 34.72 58.06 34.33 57.14 34.15 58.13 34 58.41 33.74 58.41 32.13 55.51 31.07 52.99 31.07 50.48 30.84 50.12 31.11 50.27 32.39 50.02 33.11 49.91 31.03 49.56 30.84z',
  },
  {
    id: 'rectus-femoris',
    d: 'M36.17 48.68 36.1 49.87 35.53 51.36 33.98 53.84 34.83 58.55 36.24 61.88 37.38 63.53 38.19 64.16 38.83 65.14 39.39 65.3 40.56 66.14 41.77 66.38 42.09 66.02 42.65 66 43.25 64.86 42.83 57.21 41.98 55.48 39.29 52.78zM63.9 48.79 63.44 49.05 62.59 50.74 57.91 55.72 57.21 57.37 56.92 58.7 57.06 63.29 56.78 64.84 57.38 66 57.95 66.02 58.27 66.38 59.44 66.16 61.49 64.9 61.53 64.59 63.37 62.59 64.93 59.61 66.06 54.97 66.06 53.68 64.36 50.89z',
  },
  {
    id: 'external-oblique',
    d: 'M35.53 29.66 35.57 30.05 34.9 30.39 36.24 31.11 35.89 31.31 34.33 31.37 35.89 32.13 34.9 32.28 33.65 32.25 33.95 32.5 34.4 32.8 34.93 33.29 34.65 33.35 33.27 32.82 32.84 32.84 34.4 36.94 32.6 39.83 32.28 41.04 32.63 41.67 36.74 44.02 39.29 44.69 40.92 44.77 41.84 44.02 40.78 42.89 40.99 42.34 40.7 42.14 40.99 41.83 40.85 37.41 41.27 35.43 40.99 35.06 40.99 33.39 40.42 32.94 40.99 32.29 40.63 32.05 40.7 31.51 39.89 30.7zM67.01 33.27 65.92 33.47 64.47 34.27 63.54 34.53 61.74 34.37 59.83 33.23 59.33 33.25 59.05 33.47 59.3 33.64 59.05 33.86 59.19 35.06 58.91 35.35 59.19 37.1 59.05 41.28 59.33 42.14 59.26 42.89 58.2 44.1 59.12 44.77 60.89 44.69 63.58 43.95 67.76 41.36 67.62 39.9 66.06 37.8 65.78 37.02 66.06 35.61 67.12 33.76z',
  },
  {
    id: 'forearm-flexors',
    d: 'M74.56 34.64 73.99 35.04 73.78 37.04 75.48 40.65 77.39 42.93 83.3 48.93 89.36 49.01 83.41 41.57 81.92 40.06 80.65 38.18 75.34 34.72zM25.55 34.63 25.12 34.61 22.82 35.92 21.62 36.96 19.53 38.1 17.97 40.37 10.75 49.05 16.87 48.85 22.65 43 24.84 40.34 26.36 36.78 26.08 35.02z',
  },
  {
    id: 'biceps-brachii',
    d: 'M65.35 18.99 65.14 19.14 67.83 22.03 69.39 24.38 70.66 29.19 71.94 31.39 73.57 32.8 75.3 33.76 78.31 36.8 80.61 38.1 79.09 35.74 78.38 30.62 78.81 30.52 77.25 27.58 75.76 25.85 74.06 24.56 70.2 20.44 69.67 19.34 68.61 19.22 68.4 19.46 70.7 22.95 66.84 19.18zM30.12 24.46 28.74 24.34 26.97 24.89 24.27 26.68 23.67 26.83 22.93 27.66 21.51 30.17 21.65 32.21 20.95 35.98 19.56 38.02 21.58 36.96 24.45 34.08 26.58 32.9 27.96 31.51 31.11 25.23 30.9 24.85z',
  },
  {
    id: 'sartorius',
    d: 'M64.82 43.71 62.06 44.95 62.41 45.36 58.91 49.34 58.16 49.44 56.53 51.32 56.36 52.46 52.96 56.43 51.97 58.66 51.19 58.9 50.83 61.78 51.58 61.69 54.05 58.74 58.27 55.41 62.55 50.74 63.4 49.05 63.93 48.71 65.35 43.87zM35.36 43.83 34.86 44.01 34.83 44.38 36.1 48.3 38.19 51.36 42.09 55.72 43.43 56.54 46.41 59.06 48.74 61.92 49.34 61.96 48.99 58.9 48.46 58.86 48.07 58.51 47.22 56.58 43.68 52.38 43.57 51.32 41.91 49.4 41.24 49.36 37.77 45.44 38.01 44.97z',
  },
  {
    id: 'brachioradialis',
    d: 'M21.51 30.58 17.62 33.86 14.85 37.16 13.58 39.9 12.73 43.14 9.83 48.75 10 49.05 10.64 49.01 13.93 45.2 20.45 36.96 21.48 33.31zM78.45 30.6 79.27 36.14 81.96 40.06 83.45 41.57 85.71 44.65 89.47 48.97 90.17 49.01 90.39 48.83 87.66 43.85 86.46 39.67 85.32 37.24 82.42 33.78 79.3 31.03z',
  },
  {
    id: 'tibialis-anterior',
    d: 'M59.22 72.2 58.94 72.32 58.09 74.19 56.99 78.13 57.28 83.41 57.1 87.04 57.31 87.16 58.59 87.04 60.92 82.9 62.2 79.03 62.34 76.27 61.63 72.56 61 72.32 60.11 72.81zM40.81 72.2 39.93 72.81 39.04 72.32 38.44 72.48 37.69 76.27 37.8 78.76 38.97 82.58 41.66 87.16 42.72 87.16 42.94 87.04 42.76 83.39 43.04 78.13 41.94 74.19 41.09 72.32z',
  },
  {
    id: 'vastus-medialis',
    d: 'M42.05 55.74 42.86 57.21 43.15 58.86 43.11 65.75 44.39 68.48 45.02 69.01 45.63 69.1 47.15 68.44 48.5 66.47 49.2 64.28 49.06 62.02 48.71 61.92 45.52 58.27zM57.84 55.74 54.09 58.74 50.97 62.2 50.83 63.65 51.54 66.24 53.03 68.51 54.41 69.1 55.01 69.01 55.65 68.48 56.92 65.73 56.89 58.7z',
  },
  {
    id: 'deltoid',
    d: 'M41.02 17.42 38.69 16.94 31.07 16.49 27.85 17.75 24.88 19.79 23.67 21.24 23 22.83 22.93 24.15 23.74 26.74 24.24 26.68 26.97 24.87 29.2 24.24 29.55 23.36 30.58 22.13 33.91 19.95 36.6 18.79zM60 17.53 59.93 18.16 60.85 18.42 65.07 17.83 69.21 17.79 71.19 18.87 74.42 22.44 75.44 22.56 76.26 22.14 75.27 20.48 73.39 18.44 70.1 16.65 66.77 16.32 65.67 16.55 63.33 16.65 61.28 17.06z',
  },
  {
    id: 'vastus-lateralis',
    d: 'M66.17 54.01 65.39 58.25 64.25 61.18 62.98 63.22 61.56 64.59 61.53 64.9 60.36 65.53 58.98 66.87 58.91 68.38 59.54 68.91 60.11 68.85 63.19 67.14 64.32 66.28 65.99 64.43 67.12 62.31 67.83 59.88 67.97 57.49 67.4 55.13 66.55 54.86zM33.87 54.17 33.52 54.82 32.77 54.97 32.21 57.02 32.21 59.49 33.34 63.02 34.61 65.06 36.28 66.67 40.07 68.93 40.63 68.99 41.06 68.75 40.95 66.65 39.36 65.3 38.79 65.14 36.21 61.88 34.79 58.55z',
  },
  {
    id: 'tensor-fasciae-latae',
    d: 'M33.41 42.57 32.63 42.81 30.93 51.76 30.79 54.54 31.5 54.86 32.49 54.64 32.88 54.9 33.48 54.82 35.5 51.36 36.07 49.87 36.21 48.42 34.79 44.04 35.32 43.75 34.61 43.12zM66.77 42.57 64.82 43.63 65.39 43.87 63.97 48.93 64.68 51.44 66.55 54.82 67.26 54.97 67.72 54.54 68.68 54.37 69.25 53.99 69.25 52.62 67.55 42.81z',
  },
  {
    id: 'fibularis-longus',
    d: 'M62.94 72.32 62.09 72.38 61.95 72.69 63.19 76.7 63.26 79.95 62.55 82.62 60.07 87.59 60.18 87.94 60.75 88.18 61.31 88.12 62.55 86.14 64.85 81.49 65.53 79.21 65.21 76.07 63.4 72.6zM37.09 72.32 36.63 72.6 34.83 76.05 34.51 79.23 35.18 81.51 38.47 87.9 38.72 88.12 39.29 88.18 39.85 87.94 39.96 87.61 37.48 82.62 36.77 79.97 36.81 76.87 38.08 72.69 37.94 72.38z',
  },
  {
    id: 'serratus-anterior',
    d: 'M66.98 23.54 66.41 23.6 65.21 26.11 63.08 27.97 63.19 28.37 64 28.54 61.95 29.39 62.06 29.7 62.35 30.4 62.91 30.48 64.22 30.72 63.37 31.35 63.55 32.75 64.5 32.65 65.15 32.25 64.9 32.65 64.85 33.4 65.35 33.75 65.92 33.47 66.31 33.42 66.94 33.25 67.58 33.35 69.1 31.9 69.53 30.58 69.53 29.31 68.68 27.4 68.54 26.17 67.69 24.19zM32.28 27.21 32.45 32.72 33.2 32.78 34.72 33.33 34.9 33.23 34.4 32.8 33.95 32.5 33.65 32.25 34.9 32.28 35.85 32.13 34.3 31.37 35.89 31.29 36.21 31.07 34.86 30.39 35.53 30.05 35.46 29.6 34.4 28.99 32.74 27.21z',
  },
  {
    id: 'sternocleidomastoid',
    d: 'M44.28 13.14 44.28 13.96 45.02 14.35 45.02 14.88 44.28 15.98 44.28 17.98 44.6 18.28 46.97 18.85 47.89 19.4 49.27 19.83 49.7 19.59 49.1 18.38 48 14.24 45.8 13.1zM56.14 12.73 55.58 12.78 52.82 14.18 51.82 18.04 51.19 19.24 51.43 19.63 52.18 19.57 53.28 18.91 56.46 18.08 56.5 16.1 55.79 14.47 55.93 14.1 56.53 13.9 56.57 12.96z',
  },
  {
    id: 'gracilis',
    d: 'M52.11 50.25 50.76 50.42 50.34 50.66 50.9 52.25 50.9 57.68 51.26 58.84 51.93 58.66 52.64 56.9 54.05 55.13 53.45 51.72 52.85 50.66zM47.93 50.25 47.18 50.74 46.72 51.56 45.98 55.05 47.26 56.58 48.11 58.51 48.46 58.84 48.92 58.84 49.27 56.74 49.13 52.8 49.7 50.74z',
  },
  {
    id: 'trapezius',
    d: 'M44.92 14.18 44.21 14.02 42.76 14.63 39.64 15.3 32.42 15.96 31.89 16.34 33.16 16.61 37.8 16.75 42.79 17.65 44.99 14.88zM55.9 14.18 55.93 15.12 56.53 16.16 58.06 17.77 62.87 16.67 66.06 16.49 66.87 16.16 65.99 15.92 59.79 15.2 57.81 14.67 56.5 13.98z',
  },
  {
    id: 'adductor-longus',
    d: 'M46.44 49.09 45.87 49.15 44.64 49.91 43.61 51.29 43.71 52.38 45.95 54.97 46.41 53.8 46.69 51.56 47.15 50.74 47.96 50.17 47.86 49.77zM53.74 49.17 52.18 49.77 52.07 50.17 52.89 50.66 53.49 51.72 54.13 54.95 56.32 52.46 56.5 51.29 55.54 49.99 54.3 49.22z',
  },
  {
    id: 'masseter',
    d: 'M42.44 8.51 42.01 8.74 41.98 10.31 42.51 11.76 44.07 13.14 45.7 13.08 46.16 12.35 46.55 9.68 46.12 9.45 44.1 9.27 43.01 8.57zM57.77 9.25 57.21 9.31 55.68 10.41 56.04 12.08 57.03 12.51 57.7 12.39 58.8 10.84 58.34 9.57z',
  },
  {
    id: 'iliopsoas',
    d: 'M61.99 45.08 60.07 45.63 56.71 47.97 56.82 48.3 58.27 49.38 58.91 49.32 62.38 45.36zM38.23 45.1 37.8 45.44 41.24 49.34 41.87 49.34 43.36 48.3 43.47 47.99 39.96 45.63z',
  },
  {
    id: 'temporalis',
    d: 'M43.71 3.21 42.62 3.35 41.8 4.23 41.73 6.52 41.95 7.85 43.2 7.85 43.55 6.9 45.1 6.19 45.1 4.54zM57.21 3.37 56.75 3.56 56.29 4.17 55.79 6.07 57.38 7.23 58.09 7.33 58.52 7.09 58.76 6.25 58.76 4.27 58.48 3.48z',
  },
  {
    id: 'triceps-brachii',
    d: 'M31.14 25.25 28.7 30.41 27.99 31.51 26.12 33.43 26.12 34.64 26.82 35.39 27.39 35.33 28.03 34.92 29.02 32.7 29.8 32 29.83 30.48 31.57 28.58 31.78 25.99z',
  },
];
const MUSCLE_POST_HOTSPOTS = [
  {
    id: 'triceps-brachii',
    d: 'M26.36 23.48 24.37 23.6 24.21 24.93 20.07 29.86 19.15 31.75 19.15 33.68 19.92 35.15 21.07 36.23 22.83 37.24 23.52 38.94 24.6 39.33 25.52 38.42 27.74 36.93 28.74 35.56 29.66 33.3 29.81 31.35 30.58 28.97 30.16 28.1 30.35 25.03 28.85 24.37 28.51 24.49 28.09 25.36 27.93 26.52 26.32 28.45 25.82 28.6 25.36 25.65 26.13 25.18 27.2 23.97zM69.8 26.36 69.92 31.87 70.53 34.69 71.3 36.08 72.6 37.47 74.48 38.48 75.36 39.36 76.51 39.02 76.9 37.32 78.36 36.54 79.97 35.08 80.58 33.84 80.58 31.71 79.12 29.05 76.82 28.66 74.21 27.93 73.75 28 73.64 28.66 72.6 27.48z',
  },
  {
    id: 'latissimus-dorsi',
    d: 'M69.61 28.33 67.24 28.97 64.93 29.2 61.79 29.12 57.73 28.6 53.01 33.68 52.43 33.95 52.59 34.84 53.55 35.4 53.51 35.77 54.12 36.22 54.74 37.47 55.46 37.88 56.42 39 56.27 39.25 57.19 40 57.5 41.03 58.42 41.41 58.65 41.88 59.26 42.15 63.02 41.41 64.36 40.12 67.62 38.48 69.08 37.08 69.69 35.85 70 34.07z',
  },
  {
    id: 'trapezius',
    d: 'M55.14 10.74 54.95 10.12 54.75 9.85 53.99 10.05 53.4 9.75 52.61 10.05 51.69 9.97 51.69 21.25 51.82 23.79 51.97 25.65 52.59 26.25 52.43 28.89 52.82 29.28 52.43 31.21 52.86 31.46 52.28 32.1 52.28 32.53 52.63 32.7 52.51 33.9 52.97 33.68 57.8 28.56 59.72 25.76 59.68 25.42 61.18 22.75 62.1 21.71 62.73 21.1 64.67 20.59 68.69 20.12 73.56 19.18 70.99 18.11 63.32 16.3 62.83 16.37 58.95 15.81 56.19 13.88 55.43 12.41 55.27 11.39z',
  },
  {
    id: 'biceps-femoris',
    d: 'M42.24 50.34 41.85 50.51 41.55 51.32 41.78 51.63 39.28 56.66 38.9 56.79 37.25 63.75 37.75 67.3 38.44 66.59 41.09 64.92 42.08 63.77 42.35 61.39 43.77 56.66 43.39 52.13 43.77 50.49zM59.64 50.34 58.11 50.49 58.53 52.04 58.11 56.44 59.53 61.39 59.8 63.77 60.64 64.79 63.32 66.49 64.09 67.32 64.44 66.49 64.63 63.75 62.98 56.79 62.6 56.66 60.1 51.63 60.33 51.32 60.03 50.51z',
  },
  {
    id: 'forearm-extensors',
    d: 'M21.72 36.58 20 36.97 18.62 37.51 16.39 40.45 14.63 43.47 13.91 44.82 12.61 46.6 11.84 47.72 11.07 48.65 9.92 49.73 10.61 50.12 12.53 49.23 13.3 48.3 14.44 48.58 14.4 49.26 14.93 49.64 15.74 48.89 15.93 49.39 16.39 49.39 19.84 45.43 21.53 43.04 22.14 41.64 22.14 39.75 21.22 38.38 22.8 37.55 22.6 37.05zM78.16 36.64 77.59 36.81 76.94 37.43 77.13 37.74 78.7 38.34 77.74 39.67 77.74 41.64 78.36 43.04 80.2 45.59 83.8 49.33 84.18 49.33 84.34 48.89 85.26 49.64 85.68 49.28 85.68 48.48 86.2 48.3 86.96 49.23 88.88 50.12 89.57 49.73 88.42 48.65 87.65 47.72 86.89 46.6 85.58 44.82 84.86 43.47 83.65 40.76 82.27 38.59 81.27 37.59z',
  },
  {
    id: 'gluteus-maximus',
    d: 'M40.28 41.99 40.28 42.44 41.62 43.77 43.12 46.4 42.66 46.92 44.11 48.91 44.57 50.3 45.76 50.92 45.92 51.9 46.95 51.92 47.6 52.13 48.29 51.98 50.86 50.55 53.59 51.98 54.31 52.15 54.97 51.92 55.92 51.94 56.12 50.92 57.27 50.34 57.73 49.01 58.61 48.04 59.3 46.78 58.8 46.22 60.26 43.77 61.64 42.44 61.64 41.99 59.22 42.38 57.15 43.56 50.86 49.97 44.84 43.63 42.47 42.3zM35.79 51.96 35.26 52.13 35.14 52.52 35.83 54.47 36.45 55.23 37.56 55.28 38.02 54.61 39.4 54.34 39.55 54.05 37.86 52.21zM66.09 51.96 63.98 52.25 62.33 54.05 62.48 54.34 63.82 54.57 64.32 55.28 65.43 55.23 66.05 54.47 66.74 52.5 66.62 52.13z',
  },
  {
    id: 'deltoid',
    d: 'M62.48 21.59 62.29 22.25 68.85 26.07 69.46 26.09 73.52 27.89 74.21 27.91 78.36 28.95 79.28 28.97 79.81 26.96 79.51 23.91 78.32 21.84 76.97 20.66 74.67 19.66 73.83 19.62 68.96 20.86 64.17 21.16z',
  },
  {
    id: 'infraspinatus',
    d: 'M27.2 21.45 24.62 21.45 24.62 22.05 26 22.1 27.36 22.24 29.31 22.85 36.29 26.52 38.06 28.04 40.7 29.09 41.24 29.05 42.08 28.43 43 26.38 43.69 26.3 43.92 24.91 43.46 24.55 43.54 24.22 42.93 23.95 41.81 24.02 38.02 22.92 33.07 22.32 30.08 21.63 28.82 21.47zM62.1 21.71 61.18 22.75 59.68 25.42 59.76 25.76 57.76 28.43 58.26 28.64 61.02 29.03 64.17 27.25 65.16 26.96 67.39 25.22 62.25 22.25z',
  },
  {
    id: 'gastrocnemius',
    d: 'M57.34 66.03 56.35 66.72 55.85 67.69 55 67.8 54.24 70.12 54.77 70.35 58.38 70.49 59.68 70.28 63.9 70.78 64.7 70.68 65.32 70.12 64.59 67.38 63.9 67.26 63.29 66.49 62.95 66.52 62.37 66.98 61.04 67.8 59.97 68.43 59.86 67.74 59.18 66.49 58.45 66.14zM44.57 66.03 43.65 66.08 42.7 66.49 42.02 67.74 41.92 68.43 40.85 67.8 39.52 66.98 38.94 66.52 38.59 66.51 38.06 67.22 37.29 67.38 36.56 70.14 37.17 70.68 37.86 70.78 39.67 70.41 40.66 70.62 42.12 70.3 45.26 70.49 47.11 70.35 47.64 70.12 46.91 67.86 46.03 67.67 45.42 66.61z',
  },
  {
    id: 'soleus',
    d: 'M62.06 70.57 60.22 70.59 59.14 71.51 59.18 71.05 58.72 70.97 56.65 72.25 55.43 73.48 54.85 74.76 54.85 76.38 55.39 79.28 55.96 79.45 56.19 80.03 56.61 79.92 61.14 80.03 63.09 76.13 63.48 76.01 64.44 72.61 64.28 71.2zM40.28 70.56 40.12 71.56 40 72.8 40.23 73.8 40.55 74.92 40.89 74.34 40.98 73.03 41.15 72.06 42.02 71.91 43.4 72.64 44.79 73.53 45.78 74.19 46.44 74.96 46.6 76.12 46.52 77.59 46.78 77.9 47.24 77.28 47.47 75.73 47.16 74.65 46.4 73.8 44.94 72.99 43.1 71.87 41.72 71.1 41.2 70.4z',
  },
  {
    id: 'semimembranosus',
    d: 'M56.35 50.94 56.15 50.99 56 51.86 55.89 51.92 55 51.94 54.85 52.02 54.97 52.17 54.7 53.6 54.81 56.69 55.5 60.79 55.92 62.53 55.89 64.19 55.27 65.97 55.27 66.91 55.58 67.73 55.73 67.71 56.58 62.82 56.58 59.63 56.12 57.18zM45.57 50.92 45.88 56.71 45.34 62.49 46.11 65.85 46.15 67.42 46.3 67.46 46.57 67.01 46.61 66.18 45.99 64.15 45.95 62.39 46.41 60.65 47.03 56.95 47.18 53.8 46.95 52.27 47.07 52 45.92 51.85 45.76 51.05zM59.3 61.31 59.07 61.37 57.53 63.09 56.84 65.39 57.38 65.6 59.8 64.4 59.8 62.86zM42.7 61.31 42.12 64.35 44.46 65.58 44.65 65.58 45.03 65.37 44.54 63.36 42.96 61.47z',
  },
  {
    id: 'semitendinosus',
    d: 'M57.92 50.28 56.5 50.76 56.12 57.08 56.58 59.71 56.58 62.7 55.81 67.59 56.31 66.72 57.38 65.99 57.46 65.66 56.81 65.43 57.46 63.09 59.26 61.02 58.07 56.44 58.49 52.04zM43.96 50.28 43.42 52.13 43.81 56.66 42.62 61.02 44.38 63.01 45.07 65.41 44.42 65.74 45.46 66.61 46.07 67.59 45.3 62.41 45.8 56.52 45.42 50.74 44.57 50.34z',
  },
  {
    id: 'fibularis-longus',
    d: 'M39.67 70.43 38.63 70.53 37.79 70.91 37.14 72.46 36.94 75.09 38.02 79.14 40.43 83.76 41.28 84.05 42.24 84.07 42.7 83.74 41.05 80.84 40.72 79.5 40.5 79 40.41 78.2 40.45 77.2 40.62 76.2 40.75 75.2 40.55 74.92 40.23 73.8 40 72.8 40.12 71.56 40.28 70.56zM63.67 76.09 63.13 76.13 59.26 84.32 59.57 86.16 59.79 86.55 60.06 87.09 60.46 87.73 61.12 87.64 61.35 86.86 61.25 86.23 61.02 83.78 63.86 78.18zM41.03 85.09 41.76 85.2 42.68 86.13 42.82 86.48 42.38 87.17 41.9 87.73 41.35 87.68 41.35 86.4z',
  },
  {
    id: 'calcaneal-tendon',
    d: 'M56.61 79.94 55.92 80.25 56.04 84.11 54.85 86.99 55.2 88.11 55.85 88.3 59.99 88.28 60.53 88.11 60.46 87.73 60.06 87.09 59.79 86.55 59.41 85.93 59.22 84.32 61.37 80.13zM40.39 83.82 40.16 84.23 41.03 85.09 41.76 85.2 42.68 86.13 42.82 86.48 42.38 87.17 41.9 87.73 41.32 87.8 41.55 88.28 42.04 88.44 46.34 88.32 46.84 87.55 45.88 86.35 45.95 84.01 45.46 83.86 42.77 83.78 42.24 84.09z',
  },
  {
    id: 'gluteus-medius',
    d: 'M67.04 42.3 63.59 41.88 61.71 42.03 61.68 42.44 60.3 43.77 58.84 46.22 59.3 46.73 60.45 46.36 61.48 45.41 66.16 44.18 66.55 44.18 67.89 44.85 68.96 44.64 69 44.02zM34.95 42.28 32.84 44.1 32.92 44.64 33.99 44.85 35.41 44.16 40.43 45.41 41.62 46.42 42.62 46.73 43.08 46.4 41.58 43.77 40.24 42.44 40.2 42.03 38.29 41.88z',
  },
  {
    id: 'sternocleidomastoid',
    d: 'M55.06 9.62 54.93 10.71 56.84 14.09 58.49 15.58 60.33 16.03 60.91 15.77 60.91 14.31 60.1 10.67 59.95 9.9 59.05 9.74 58.13 9.35 57.06 9.31 56.13 9.47zM43.88 9.53 43.23 9.69 42.81 10.6 42.5 13.17 42.81 16.93 43.42 17.24 44.46 16.82 46.64 14.23 45.88 13.13 44.5 9.8z',
  },
  {
    id: 'teres-major',
    d: 'M30.27 25.74 30.39 28.22 35.95 29.55 39.86 30.13 39.78 29.61 40.32 29.51 40.55 28.97 38.02 28.04 36.1 26.44 31.12 25.72zM69.73 26.25 68.88 26.11 66.2 27.04 64.17 27.27 61.14 28.99 63.17 29.18 66.01 29.11 69.57 28.33zM25.94 25.26 25.4 25.65 25.44 26.28 25.82 26.57 27.32 26.96 28.09 26.19 28.09 25.47z',
  },
  {
    id: 'adductor-magnus',
    d: 'M36.64 51.17 35.87 51.38 35.87 51.9 36.6 52.13 37.4 52.06 37.9 52.21 39.59 54.05 39.4 54.36 38.06 54.61 37.67 55.26 38.44 56.68 39.01 56.73 41.74 51.61 41.09 51.25zM65.24 51.17 60.79 51.25 60.14 51.63 62.63 56.66 63.44 56.68 64.21 55.25 63.78 54.57 62.48 54.36 62.29 54.05 63.94 52.25 66.01 51.92 66.01 51.38z',
  },
];

// organ tap areas
const HEART_HS = [
  {
    id: 'left-ventricle',
    d: 'M73.98 51.12 73.52 51.79 71.52 52.57 70.15 53.75 69.19 55.76 68.69 58.59 67.02 56.51 65.31 55.17 63.81 54.66 60.81 54.78 60.77 55.13 61.4 55.68 61.31 55.99 61.98 56.7 62.35 56.74 62.23 56.98 62.56 57.02 62.4 57.41 62.73 57.45 62.52 57.68 62.69 58.27 63.06 58.43 62.81 58.63 63.06 58.94 62.77 59.61 60.52 62.28 59.27 63.31 58.52 63.62 58.23 63.42 57.31 63.38 56.81 63.58 56.56 63.38 56.6 63.11 56.31 63.07 56.1 63.54 59.15 66.61 62.65 68.97 65.73 71.99 67.4 74.04 68.98 76.36 72.15 82.17 74.15 84.53 73.44 86.22 73.06 88.07 73.4 88.38 73.48 90.31 73.94 91.92 74.56 93.18 75.35 94.2 78.94 93.53 81.6 92.59 83.19 91.69 84.81 90.04 85.98 87.83 86.73 85.24 87.23 81.43 87.31 77.77 86.98 72.03 86.23 67.24 84.56 62.05 82.06 56.15 81.02 54.5 78.19 51.24 76.06 51.36z',
  },
  {
    id: 'right-ventricle',
    d: 'M30.02 80.44 31.77 81.9 35.27 84.26 35.77 85 39.02 86.89 44.27 89.37 50.9 91.65 56.85 93.22 61.27 94.08 64.31 94.48 69.15 94.63 72.73 94.48 75.19 94.16 74.52 93.18 73.69 91.33 73.35 89.72 73.35 88.38 72.85 88.15 70.19 88.78 69.65 88.19 69.98 87.68 70.06 86.97 69.52 85.63 67.94 83.67 63.52 79.07 61.69 76.59 60.23 73.96 58.23 68.57 57.35 66.69 55.85 64.76 53.77 62.52 53.35 62.64 53.27 62.91 53.52 63.15 53.19 63.19 53.48 63.46 53.1 63.54 53.02 63.86 53.19 64.01 52.77 64.09 52.4 64.52 52.44 64.84 51.85 65.19 50.77 65.43 48.4 65.59 46.15 65.43 45.06 64.96 44.31 64.29 44.27 64.01 44.06 63.97 42.23 65.51 41.6 66.61 41.35 67.63 41.35 68.53 41.69 70.15 43.19 73.45 39.35 73.37 37.81 73.6 36.69 74.04 35.31 75.1 34.44 77.02 33.56 77.54 32.77 77.42z',
  },
  {
    id: 'aorta',
    d: 'M62.23 8.67 61.1 8.35 60.27 8.35 59.56 8.86 56.65 14.64 55.81 15.9 55.35 16.25 54.98 15.11 55.06 13.78 55.73 10.87 56.4 8.94 56.23 8.2 55.77 7.72 55.02 7.33 53.6 7.02 51.56 7.1 50.06 7.68 49.65 8.04 49.44 8.51 49.69 13.7 49.35 16.1 48.77 17.2 47.98 16.88 46.77 15.47 43.6 9.53 43.27 9.18 42.06 8.98 40.77 9.3 39.23 10.2 38.19 11.46 38.1 12.4 39.65 14.33 40.52 15.94 41.02 17.28 41.19 18.53 40.77 20.11 37.77 25.33 36.94 27.54 37.23 28.2 36.6 30.64 36.35 32.37 36.35 34.1 36.19 34.34 36.69 40.07 37.52 42.87 38.9 45.62 40.44 47.9 43.56 51.67 43.73 51.43 44.23 47.94 45.65 42.39 46.23 39.33 46.27 37.48 45.9 35.44 46.15 32.37 46.81 30.25 47.81 28.56 49.31 27.14 51.81 26.47 53.73 26.47 55.65 26.99 57.35 26.95 59.65 26.63 65.1 25.41 65.27 25.14 64.23 22.19 62.19 19.16 61.81 18.3 61.98 17 62.56 15.55 63.27 14.37 65.15 12.28 65.27 11.54 64.44 10.16 63.4 9.3zM53.15 47.23 52.69 51.2 52.69 54.42 53.02 57.92 53.6 61.18 53.52 61.54 55.06 62.83 55.56 62.76 55.6 62.44 55.06 61.69 55.94 61.42 56.4 60.71 56.4 60 55.85 58.98 55.98 58.9 57.69 59.93 58.73 61.03 59.1 62.24 58.81 62.91 58.31 63.35 58.4 63.54 58.69 63.54 59.52 63.11 60.48 62.28 62.56 59.85 63.02 58.82 62.81 58.75 62.15 59.61 61.06 59.85 60.23 59.49 59.44 58.79 58.73 57.72 58.23 56.39 59.23 56.98 60.35 57.06 61.02 56.58 61.31 55.6 60.73 55.13 60.77 54.66 60.44 54.3 59.65 53.83zM66.85 31.66 66.4 31.31 63.56 31.86 61.85 32.41 59.02 33.86 58.06 34.69 57.85 35.36 58.35 35.59 66.81 34.93 67.15 34.57z',
  },
  {
    id: 'right-atrium',
    d: 'M36.65 40.07 36.02 41.18 34.65 42.35 32.9 43.18 30.73 43.65 28.94 43.65 27.02 43.14 25.81 42.24 25.31 41.21 25.15 42.47 24.73 42.9 24.6 43.46 24.85 44.4 24.27 47.31 22.94 51.43 22.35 52.02 20.52 58.94 20.19 61.65 20.35 65.15 21.1 68.38 22.19 71.17 23.56 73.92 24.73 75.77 25.23 75.85 27.23 78.09 29.9 80.44 32.65 77.5 32.56 76.2 33.27 74.78 34.44 73.53 35.56 72.74 37.02 72.23 38.6 72.15 40.73 72.62 42.35 73.37 42.81 73.17 42.77 72.86 41.27 71.36 40.48 69.99 39.98 68.3 39.9 66.65 40.52 65.19 41.65 63.93 43.73 63.07 43.44 61.3 43.06 61.03 43.15 56.54 43.65 51.83 41.06 48.76 38.85 45.62 37.48 42.87zM35.94 56.43 36.9 57.45 37.19 58.2 37.23 59.22 36.85 60.63 35.81 62.17 34.1 63.54 32.35 64.25 30.31 64.33 28.98 63.78 28.02 62.68 27.73 61.26 28.19 59.53 29.06 58.24 30.6 56.9 32.56 56.03 34.48 55.92z',
  },
  {
    id: 'pulmonary-veins',
    d: 'M87.56 47.94 87.81 46.91 87.81 44.99 87.56 43.97 86.9 42.79 86.27 42.2 85.56 41.92 82.52 41.92 83.23 41.53 84.1 40.59 84.65 39.33 84.81 38.15 84.73 36.81 84.4 35.75 83.85 34.85 83.23 34.26 82.65 33.98 78.94 33.9 73.4 34.06 67.65 34.53 66.6 35 58.35 35.63 57.69 35.4 57.1 35.75 56.27 37.17 59.52 36.46 62.94 36.46 65.56 37.01 68.02 38.19 70.23 39.92 72.44 42.28 73.48 43.89 76.06 49.08 77.23 50.61 77.85 50.77 80.98 50.22 85.44 50.06 86.65 49.39zM13.35 43.93 12.35 45.58 12.02 47.03 12.02 48.17 12.52 50.02 13.56 51.36 14.1 51.71 22.35 51.95 22.81 51.63 24.31 46.99 24.81 44.04 24.56 43.73 13.98 43.42zM15.69 34.93 15.23 35.51 14.69 36.73 14.52 38.97 15.02 40.78 15.69 41.84 16.69 42.71 24.69 42.87 25.02 42.63 25.31 41.14 25.44 34.89 25.19 34.61 16.56 34.18z',
  },
  {
    id: 'superior-vena-cava',
    d: 'M28.48 11.26 27.27 11.5 25.81 12.09 24.27 13.31 24.98 26.59 25.35 27.02 25.48 33.47 25.15 33.86 25.15 34.49 25.48 34.89 25.35 40.9 25.44 40.56 25.82 39.68 26.56 38.84 27.59 38.1 28.86 37.51 30.28 37.11 31.74 36.92 33.16 36.96 34.43 37.22 35.46 37.69 36.2 38.34 36.65 39.29 35.52 28.16 35.81 27.65 34.9 14.09 33.56 12.6 32.1 11.73 30.31 11.26z',
  },
  {
    id: 'pulmonary-trunk',
    d: 'M53.27 26.75 50.9 26.75 49.4 27.14 47.85 28.56 46.98 29.97 46.44 31.35 46.1 32.84 45.94 35.44 46.31 37.48 46.27 39.33 43.94 49.67 43.19 56.54 43.1 61.03 43.35 61.18 43.6 60.91 44.15 61.18 45.19 61.03 45.69 60.51 45.98 59.81 45.98 59.3 46.15 59.3 46.85 61.42 46.77 62.91 46.4 63.62 45.98 63.97 44.9 64.17 44.4 63.93 44.31 64.21 45.19 65 46.52 65.47 48.4 65.55 50.77 65.39 51.85 65.15 52.4 64.84 52.31 64.6 51.52 64.8 50.81 64.52 50.4 64.13 50.06 63.42 50.06 61.65 50.73 59.89 51.15 61.07 51.69 61.62 52.77 61.77 53.56 61.22 52.98 57.92 52.65 54.42 52.81 49.15 53.23 46.32 54.06 42.67 54.9 40.11 56.23 37.05z',
  },
  {
    id: 'left-atrium',
    d: 'M56.27 37.28 55.52 38.7 54.35 41.8 53.52 45.03 53.19 47.15 59.94 54.07 60.23 54.11 60.56 53.48 61.77 53.05 62.9 53.05 64.6 53.52 65.69 54.07 66.48 54.74 67.15 55.64 68.06 57.72 68.52 57.92 68.73 57.72 68.6 55.52 68.9 53.68 69.52 52.54 71.02 51.12 72.19 50.53 73.35 50.37 73.81 50.65 74.1 51.12 76.06 51.32 77.9 51.32 78.1 51.16 77.77 50.81 77.23 50.65 76.35 49.63 73.44 43.89 72.4 42.28 70.23 39.96 68.02 38.23 65.56 37.05 64.02 36.65 61.98 36.42 58.94 36.58zM61.52 41.21 62.48 40.55 63.85 40.39 65.52 40.78 67.31 41.69 68.94 43.06 69.94 44.52 70.23 45.81 69.85 46.8 68.85 47.43 67.31 47.5 65.81 47.11 64.02 46.17 62.48 44.83 61.6 43.61 61.23 42.51 61.23 41.88z',
  },
  {
    id: 'pulmonary-veins',
    also: 'left-atrium',
    d: 'M61.56 41.21 61.27 41.88 61.27 42.51 61.65 43.61 62.52 44.83 64.02 46.13 65.81 47.07 67.31 47.46 68.85 47.39 69.81 46.8 70.19 45.81 69.9 44.52 68.9 43.06 67.31 41.73 65.52 40.82 63.85 40.43 62.48 40.59z',
  },
  {
    id: 'pulmonary-arteries',
    d: 'M80.65 26.75 80.19 26 79.02 25.1 69.73 24.9 65.35 25.1 65.1 25.45 58.15 26.91 55.65 27.02 54.52 26.71 53.48 26.75 53.4 27.18 56.31 37.01 57.06 35.75 57.81 35.28 58.02 34.69 59.02 33.82 61.19 32.65 63.56 31.82 66.4 31.27 66.81 31.54 71.23 31.19 79.23 31.27 80.19 30.6 80.81 29.42 80.94 28.01zM16.15 26.47 15.27 28.16 15.1 29.89 15.52 31.51 16.44 32.57 17.31 33 24.94 33.79 25.4 33.55 25.31 27.02 25.02 26.71 17.52 25.77 16.94 25.85zM36.56 27.69 35.9 27.69 35.56 28.05 36.23 34.22 36.4 31.66 36.98 28.99 36.98 27.85z',
  },
  {
    id: 'inferior-vena-cava',
    d: 'M25.02 75.85 24.77 76.4 24.19 82.21 23.65 92.24 24.65 93.93 26.52 95.46 28.65 96.13 30.15 96.13 31.27 95.89 33.15 94.91 34.77 93.18 35.65 84.93 35.27 84.3 31.77 81.94 28.94 79.7 26.56 77.46 25.27 75.92z',
  },
  {
    id: 'inferior-vena-cava',
    also: 'right-atrium',
    d: 'M35.94 56.47 34.48 55.96 32.56 56.07 30.85 56.78 29.1 58.24 28.23 59.53 27.77 61.26 28.06 62.68 28.98 63.74 30.31 64.29 32.35 64.21 34.1 63.5 35.77 62.17 36.81 60.63 37.19 59.22 36.98 57.72 36.65 57.13z',
  },
  {
    id: 'superior-vena-cava',
    also: 'right-atrium',
    d: 'M36.58 39.12 36.58 39.97 36.2 40.85 35.46 41.69 34.43 42.43 33.16 43.02 31.74 43.43 30.28 43.62 28.86 43.58 27.59 43.31 26.56 42.84 25.82 42.19 25.44 41.41 25.44 40.56 25.82 39.68 26.56 38.84 27.59 38.1 28.86 37.51 30.28 37.11 31.74 36.92 33.16 36.96 34.43 37.22 35.46 37.69 36.2 38.34z',
  },
  {
    id: 'apex',
    also: 'left-ventricle',
    d: 'M87.15 81.47 85.35 80.76 79.6 80.76 78.23 81.39 77.4 83.71 76.48 84.93 75.69 85.08 74.65 84.53 74.1 84.73 73.44 86.22 73.06 88.07 73.4 88.38 73.48 90.31 73.94 91.92 75.31 94.2 78.31 93.69 81.06 92.83 83.19 91.69 84.35 90.62 85.56 88.78 86.4 86.62 86.98 83.86z',
  },
];
const BRAINLAT_HS = [
  {
    id: 'frontal-lobe',
    d: 'M56.89 5.25 51.25 4.92 48.96 4.47 46.67 4.47 44.99 4.75 42.45 5.69 39.3 5.86 35.99 6.69 34.35 7.53 32.63 8.75 30.63 9.31 27.97 10.69 24.94 11.47 22.73 12.58 21.09 13.81 19.86 15.08 17.53 16.25 14.87 18.08 12.54 20.14 10.99 21.86 9.76 23.53 8.94 24.92 8.24 26.42 7.59 28.42 5.83 29.75 4.68 31.42 4.19 32.86 3.99 35.03 2.68 37.19 1.74 39.53 0.68 44.92 0.63 47.31 1.04 49.81 0.8 50.97 0.96 52.47 0.72 54.14 0.84 56.42 1.33 57.97 2.15 59.47 2.56 63.03 3.38 66.69 4.19 68.97 5.18 70.81 6.24 72.08 7.67 73.08 8.53 74.53 9.39 75.36 10.9 76.25 12.25 76.69 14.22 77.03 17.41 77.08 20.81 76.75 24.61 76.03 24.94 75.19 24.98 72.47 25.27 70.64 25.63 69.25 26.13 67.97 26.94 66.42 27.64 65.42 28.29 64.81 29.03 63.58 29.73 61.75 30.79 58.08 31.49 56.58 33.08 54.69 34.55 53.47 36.07 52.53 37.83 51.69 41.43 50.53 42.9 48.86 44.41 47.58 42.21 43.53 42.16 42.69 42.49 41.81 43.88 39.81 44.54 38.25 44.99 35.92 45.07 33.69 46.3 29.81 47.44 24.97 47.89 23.81 49.04 21.81 49.45 20.75 49.45 19.58 48.67 17.81 48.3 16.36 48.26 15.25 48.42 14.42 48.71 13.75 49.24 13.03 50.59 12.03 52.76 11.25 55.14 10.86z',
  },
  {
    id: 'temporal-lobe',
    d: 'M83.49 48.36 83.37 48.19 55.87 42.31 53.91 42.47 52.52 42.97 51.13 43.86 50.14 44.75 48.51 46.69 46.75 46.75 44.95 47.36 43.19 48.64 41.43 50.58 38.69 51.42 36.07 52.58 33.69 54.19 32.02 55.92 31.04 57.53 29.77 61.75 29.07 63.58 28.42 64.69 27.64 65.47 26.98 66.42 26.17 67.97 25.68 69.25 25.14 71.47 24.98 72.97 24.98 75.19 24.77 76.14 26.82 79.53 27.15 80.53 27.93 82.08 29.56 84.14 31.89 85.97 33.29 87.42 34.47 88.25 35.82 88.81 37.54 88.92 38.89 88.64 40.69 87.75 43.27 87.53 45.64 86.64 47.61 85.03 48.55 83.64 49.28 81.92 50.88 81.42 51.41 80.75 56.16 78.03 57.79 76.53 58.86 77.03 60.29 77.08 63.44 76.47 65.28 76.42 67.33 76.03 70.19 74.81 71.22 74.08 73.67 72.86 75.88 71.31 79.03 72.36 81.32 72.47 81.32 72.36 78.91 72.19 76.49 71.36 75.76 70.97 75.23 69.86 76.74 68.58 77.88 67.08 78.25 66.36 79.48 65.47 80.26 63.64 81.77 58.86 82.43 57.92 83.82 56.53 84.47 55.53 84.55 54.92 83.74 51.53z',
  },
  {
    id: 'parietal-lobe',
    d: 'M48.75 13.75 48.34 14.92 48.34 16.36 48.71 17.81 49.49 19.58 49.49 20.75 49.08 21.81 47.93 23.81 47.48 24.97 46.34 29.81 45.11 33.69 45.03 35.92 44.58 38.25 43.92 39.81 42.53 41.81 42.21 42.69 42.25 43.53 44.54 47.58 45.44 47.08 46.5 46.75 48.51 46.64 50.14 44.69 52.11 43.14 53.91 42.42 55.87 42.25 83.41 48.14 83.65 45.31 84.02 44.08 85.62 41.64 87.87 38.58 91.31 34.36 91.71 34.31 91.84 34.14 91.02 31.81 90.08 29.97 88.85 28.19 87.87 27.08 87.54 25.36 87.01 24.03 86.15 22.64 85.37 21.75 84.39 20.86 82.39 19.53 80.54 16.97 79.11 15.31 75.96 12.42 71.17 9.08 69.66 8.69 68.6 8.81 67.49 7.58 66.14 6.64 65.24 6.25 63.77 5.92 61.68 5.92 59.76 6.25 58.49 5.53 57.02 5.31 56.69 5.81 55.3 10.69 55.14 10.92 53.25 11.19 51.33 11.75 49.65 12.69z',
  },
  {
    id: 'cerebellum',
    d: 'M90.16 73.58 89.91 71.64 89.71 71.31 86.64 71.47 84.43 71.25 83.29 72.03 81.4 72.53 79.03 72.42 75.88 71.36 73.67 72.92 71.22 74.14 70.19 74.86 67.33 76.08 65.28 76.47 63.44 76.53 60.29 77.14 58.86 77.08 57.79 76.58 56.16 78.08 54.56 79.03 54.52 79.64 54.64 80.31 55.26 81.64 55.38 83.42 55.83 85.42 56.36 86.53 57.06 87.31 57.79 87.69 58.65 87.81 61.56 90.14 63.6 91.47 65.24 92.31 66.06 93.08 68.27 93.92 69.99 94.25 72.12 94.31 73.3 94.14 74.82 93.69 76.21 93.03 81.98 88.92 82.92 88.08 83.78 86.69 85.99 84.97 88.15 82.64 89.3 81.03 90.04 78.86 90.28 76.47z',
  },
  {
    id: 'occipital-lobe',
    d: 'M91.92 34.19 91.31 34.42 88.93 37.31 85.66 41.64 83.9 44.36 83.53 46.86 83.57 49.86 84.06 52.97 84.59 54.92 84.55 55.42 83.82 56.58 82.43 57.97 81.81 58.86 80.3 63.64 79.52 65.47 78.25 66.42 77.93 67.08 76.74 68.64 75.27 69.86 75.76 70.92 78.91 72.14 81.36 72.36 82.71 72.19 83.69 71.75 84.43 71.19 86.64 71.42 89.46 71.25 89.91 71.42 90.41 71.36 92.57 70.64 93.84 69.92 95.93 68.25 96.79 66.75 97.81 64.03 99.24 58.58 99.37 57.08 99.32 55.31 99.12 53.58 99.28 52.31 99.24 50.81 98.67 48.92 97.03 46.25 96.34 43.31 95.68 41.58 95.03 40.36 94.29 39.36 94.13 37.92 93.64 36.42 93.19 35.58z',
  },
  {
    id: 'medulla',
    d: 'M54.48 87.58 56.28 88.97 57.84 90.64 59.8 93.42 63.03 98.97 63.28 99.19 66.06 97.31 67.08 96.36 67.53 95.69 67.37 95.14 66.31 93.42 65.32 92.42 63.6 91.53 61.56 90.19 58.65 87.86 57.47 87.58 54.73 87.36z',
  },
  {
    id: 'pons',
    d: 'M51.17 81.03 51.08 81.58 51.94 84.25 52.8 85.92 53.58 86.92 54.32 87.58 54.64 87.31 57.18 87.53 56.32 86.53 55.79 85.42 55.34 83.42 55.22 81.64 54.6 80.31 54.4 79.08z',
  },
  {
    id: 'precentral-gyrus',
    also: 'frontal-lobe',
    d: 'M55.91 5.36 51.25 5.14 49.41 4.75 47.52 4.64 44.99 4.97 42.29 5.97 41.8 9.92 39.3 14.36 36.4 19.14 35.95 22.42 36.93 25.86 34.72 29.14 33.78 33.03 36.56 42.58 36.44 45.31 34.51 50.75 33.49 52.92 33.49 53.19 33.69 53.25 34.31 52.92 35 52.31 38.2 50.53 41.39 49.31 43.88 46.53 42.78 44.53 42 44.64 41.59 44.25 41.47 43.92 41.47 43.14 41.84 41.47 43.15 39.64 44.01 37.69 44.7 32.08 45.81 28.86 46.67 24.58 47.52 22.25 48.71 20.92 48.51 20.08 47.48 17.53 47.44 16.97 47.73 14.36 48.75 12.36 49.28 11.75 51.9 10.36 54.73 9.64 55.42 7.69 55.95 5.64z',
  },
  {
    id: 'postcentral-gyrus',
    also: 'parietal-lobe',
    d: 'M60.41 6.42 59.76 6.47 58.49 5.75 57.63 5.64 56.49 9.64 55.79 11.36 55.46 11.58 52.15 12.47 50.02 13.64 49.28 14.86 49.04 17.08 50.39 20.69 50.43 21.47 50.06 22.14 48.79 23.47 48.18 25.19 47.24 29.69 46.22 32.58 45.52 38.19 44.25 41.14 43.11 42.81 42.78 44.47 43.96 46.53 45.72 45.75 48.06 45.47 49.65 43.75 50.55 41.69 50.68 41.14 50.31 38.47 51.21 35.97 51.33 29.03 52.97 25.08 56.04 22.69 58.65 19.47 59.55 16.97 61.19 13.86z',
  },
  {
    id: 'lateral-sulcus',
    d: 'M56.85 41.36 56.2 40.86 52.93 41.25 50.31 43.03 49.28 44.31 47.97 45.58 45.72 45.81 43.84 46.64 41.55 49.25 38.2 50.58 35.37 52.14 33.65 53.31 31.28 55.47 29.85 58.14 28.95 61.97 25.31 67.75 24.28 71.25 24.04 75.25 24.2 76.36 24.86 76.86 25.14 76.81 25.59 76.36 25.8 75.36 25.96 71.92 26.86 68.86 30.5 63.08 31.32 59.42 32.71 56.92 35.82 54.25 38.93 52.53 42.16 51.31 44.5 48.64 46.13 47.92 48.06 47.75 48.75 47.53 51.41 44.86 53.54 43.47 55.5 43.25 56.2 45.42 56.65 45.86 57.14 45.86 57.59 45.42 57.75 44.69z',
  },
  {
    id: 'central-sulcus',
    d: 'M57.3 4.53 56.77 4.31 56.12 4.81 55.46 7.69 54.73 9.69 51.9 10.42 49.28 11.81 48.79 12.36 47.97 13.81 47.73 14.64 47.52 17.53 48.55 20.08 48.75 20.92 47.57 22.25 46.71 24.58 45.85 28.86 44.74 32.08 44.05 37.69 43.19 39.64 41.88 41.47 41.67 42.03 41.51 43.92 41.76 44.42 42.41 44.58 42.78 44.25 43.11 42.69 44.21 41.14 45.32 38.69 45.52 37.92 46.17 32.58 47.2 29.69 47.97 25.69 48.75 23.47 50.06 22.08 50.39 21.47 50.35 20.69 49 17.08 49.24 14.86 50.1 13.53 52.27 12.36 55.46 11.53 55.79 11.31 56.16 10.53 57.67 5.47 57.51 4.81z',
  },
];
const BRAINSAG_HS = [
  {
    id: 'cingulate-gyrus',
    d: 'M71.17 37.3 70.59 35.84 70.01 34.82 68.27 33.8 67.69 33.8 66.18 34.38 65.72 34.67 65.02 35.55 64.68 35.55 64.33 35.11 64.21 34.23 62.24 29.42 59.45 26.06 58.76 25.62 58.53 25.62 56.9 24.6 52.61 24.89 50.64 24.16 48.2 24.01 46.35 25.62 42.98 25.91 42.29 26.35 41.47 27.23 40.66 29.12 38.57 31.02 35.09 32.48 34.4 32.92 31.38 32.77 29.18 30.88 23.72 30.88 21.29 32.19 19.55 34.23 19.08 34.53 15.95 35.4 13.52 37.15 13.05 38.03 12.82 40.36 11.89 43.72 11.43 47.66 12.12 50.44 13.52 53.21 13.75 53.94 16.88 58.18 17.34 58.47 18.5 58.61 19.78 59.05 20.36 59.05 21.64 59.49 23.14 59.49 23.26 59.34 24.88 59.34 25 59.2 26.62 59.2 26.74 59.05 28.36 59.05 28.83 58.91 29.18 58.47 29.18 55.55 28.94 55.26 28.13 55.26 28.02 55.4 24.65 55.26 22.91 54.38 21.75 53.07 21.06 51.9 20.48 50.15 20.48 48.39 21.06 46.93 22.68 45.04 25.93 42.41 29.41 40.22 29.64 40.22 31.38 39.2 32.31 38.91 32.66 38.61 35.67 37.45 37.53 37.01 38.11 36.72 39.15 36.57 39.27 36.42 39.85 36.42 39.97 36.28 42.52 35.99 42.63 35.84 45.88 35.84 46 35.99 46.93 35.99 47.04 36.13 48.32 36.28 50.17 36.86 53.89 38.61 57.37 40.95 60.27 43.43 61.54 44.74 62.12 45.04 64.1 47.52 65.14 49.85 65.49 51.61 65.49 53.21 65.26 53.94 65.26 54.96 65.37 55.26 65.72 55.4 66.88 54.82 68.85 52.04 69.78 49.56 70.01 45.77 70.71 42.26 70.94 41.68 71.06 40.66 71.29 40.07z',
  },
  {
    id: 'corpus-callosum',
    d: 'M20.59 48.39 20.59 50.15 21.17 51.9 22.45 53.8 23.84 54.82 24.65 55.11 25.46 55.11 25.58 55.26 28.94 55.11 29.41 55.4 32.66 55.4 32.77 55.55 33.7 55.69 34.28 56.13 34.74 56.13 34.98 55.55 34.51 54.82 32.42 53.8 30.22 53.21 29.41 52.77 28.6 51.9 28.13 50.44 28.13 49.27 28.36 48.1 28.83 47.08 29.64 46.06 30.22 45.62 33.12 44.16 36.72 42.7 38.57 42.12 40.31 41.82 40.43 41.68 41.24 41.68 41.36 41.53 42.98 41.53 43.1 41.39 46.23 41.53 46.35 41.68 47.62 41.82 48.78 42.41 49.71 42.55 50.17 42.85 51.1 43.87 52.26 44.74 53.89 46.35 56.67 49.71 57.71 51.17 57.95 51.75 59.22 53.36 60.5 54.53 62.12 55.4 63.52 55.4 64.56 54.82 65.14 54.09 65.37 53.21 65.37 51.61 65.26 51.46 65.14 50.29 64.33 48.1 62.12 45.18 61.54 44.89 60.27 43.58 57.37 41.09 53.89 38.76 50.17 37.01 48.32 36.42 47.74 36.42 46.93 36.13 46 36.13 45.88 35.99 42.63 35.99 42.52 36.13 41.59 36.13 41.47 36.28 39.27 36.57 39.15 36.72 38.69 36.72 35.67 37.59 31.38 39.34 29.64 40.36 29.41 40.36 25.93 42.55 24.19 43.87 22.22 45.62 21.17 46.93z',
  },
  {
    id: 'pons',
    d: 'M62.82 66.35 62.59 66.2 62.01 66.64 59.34 67.08 57.95 67.66 57.37 68.1 56.79 68.1 55.86 67.66 53.54 67.66 52.15 68.1 51.57 68.54 51.22 68.54 50.41 69.42 49.71 71.02 49.48 72.04 49.48 73.94 49.59 74.09 49.59 74.96 50.41 78.32 51.22 80.22 52.15 81.68 53.19 82.85 55.05 84.16 56.09 84.6 57.13 84.74 57.25 84.89 58.29 84.89 58.99 84.6 59.92 85.04 61.08 84.45 62.47 82.55 65.49 81.53 66.88 80.51 67.69 79.49 67.58 78.18 67.23 77.3 67 75.69 65.6 71.02 64.68 68.83z',
  },
  {
    id: 'thalamus',
    d: 'M41.71 49.12 41.47 50.29 41.47 51.46 41.59 52.04 42.17 53.36 42.98 54.38 43.79 54.96 46.81 56.13 48.67 56.42 48.78 56.57 51.22 56.72 51.33 56.86 54.93 56.86 55.05 56.72 56.21 56.57 57.37 55.99 58.18 55.11 58.53 54.09 58.41 52.92 57.6 51.17 55.39 48.39 54.81 48.25 54.47 47.81 52.84 47.08 52.26 46.64 51.91 46.64 51.45 46.35 49.59 45.77 48.32 45.62 48.2 45.47 46.23 45.47 43.91 46.2 42.75 47.08 42.29 47.66z',
  },
  {
    id: 'medulla',
    d: 'M67.58 79.78 66.88 80.66 65.49 81.68 62.47 82.7 61.08 84.6 60.27 84.89 59.92 85.33 60.38 87.66 61.77 90.58 67 97.15 67.46 97.01 68.39 96.13 68.97 95.99 69.9 95.26 71.87 94.38 72.33 93.94 72.1 93.07 71.75 92.63 71.64 92.19 70.36 89.85 68.5 85.33 68.27 84.16 68.27 83.43 68.16 83.28 67.92 80.51z',
  },
  {
    id: 'hypothalamus',
    d: 'M43.1 55.11 42.63 55.4 41.94 56.28 41.13 56.86 39.97 58.32 39.62 59.2 39.15 60.95 39.04 62.85 38.92 62.99 38.92 64.16 39.04 64.31 38.92 67.52 39.15 67.96 39.62 67.96 39.97 67.66 40.66 67.52 42.29 68.69 42.75 68.39 43.56 67.37 44.14 67.08 44.72 67.08 45.65 68.54 46.23 68.69 46.69 68.39 47.39 67.37 47.39 66.35 47.04 65.47 47.04 64.74 47.97 62.7 47.97 62.12 48.2 61.53 48.2 60.8 48.55 59.93 48.9 57.01 48.55 56.57 46.35 56.13 45.53 55.69 45.07 55.69 44.03 55.11z',
  },
  {
    id: 'midbrain',
    d: 'M62.24 65.91 61.19 64.74 61.08 64.16 59.11 61.68 58.18 60.07 57.13 58.76 56.44 58.32 55.51 58.18 55.39 58.03 55.05 58.03 54.7 58.47 54.81 59.34 55.16 60.07 55.05 60.36 54 59.93 52.61 59.78 52.49 59.64 50.06 59.64 48.67 60.22 48.32 60.8 48.32 61.53 48.09 62.12 47.97 63.14 47.16 64.74 47.16 65.47 47.51 66.35 47.51 66.93 47.74 67.08 48.55 65.77 49.13 65.62 51.33 68.39 52.49 67.81 53.42 67.66 53.54 67.52 55.86 67.52 56.79 67.96 57.37 67.96 57.95 67.52 59.34 66.93 62.01 66.5 62.24 66.2z',
  },
  {
    id: 'fornix',
    d: 'M54.93 47.81 52.96 45.62 49.48 42.7 48.78 42.55 48.43 42.26 46.11 42.26 46 42.41 43.68 42.7 41.36 43.87 39.39 45.91 38.81 47.52 38.46 48.1 38.11 50.73 37.99 50.88 37.99 53.21 38.11 53.36 38.23 54.67 38.46 55.26 39.39 56.42 40.2 56.86 41.01 56.86 42.17 55.84 42.4 55.26 42.29 53.8 41.82 52.92 41.36 51.46 41.36 50.29 41.59 49.12 41.94 48.1 42.75 46.93 43.91 46.06 44.95 45.62 46.11 45.47 46.23 45.33 49.01 45.47 52.26 46.5 52.84 46.93 54 47.37 54.93 48.1z',
  },
  {
    id: 'pituitary-gland',
    d: 'M41.36 68.83 39.85 68.83 39.5 69.27 39.62 70.88 39.04 71.9 39.04 72.77 39.73 73.8 40.31 74.09 40.78 73.94 41.47 73.07 42.05 73.07 42.52 72.77 43.1 71.9 42.98 71.17 41.94 70 41.82 69.42z',
  },
  {
    id: 'corpora-quadrigemina',
    also: 'midbrain',
    d: 'M54.7 58.47 54.7 58.91 55.05 59.93 56.44 61.39 57.02 61.68 60.15 64.31 60.73 64.6 61.08 64.31 57.13 58.76 56.44 58.32 55.51 58.18 55.39 58.03 55.05 58.03z',
  },
  {
    id: 'pineal-gland',
    d: 'M56.9 56.57 56.79 57.3 57.02 57.74 57.48 57.88 58.76 58.76 59.69 58.76 60.15 58.47 60.5 58.03 60.85 57.15 60.85 56.13 60.73 55.84 59.45 55.11 58.53 55.26z',
  },
];
const RESP_HS = [
  {
    id: 'diaphragm',
    d: 'M23.28 79.21 22.98 81.27 23.07 82.92 24.63 88.84 26.8 94.39 27.67 95.33 28.46 95.7 29.24 95.87 30.76 95.7 31.76 95.21 32.5 94.55 37.63 87.44 40.15 84.52 42.11 85.01 43.76 86 45.67 88.06 46.15 89.66 46.67 89.78 46.89 89.45 46.89 88.38 45.98 83.57 45.89 81.93 46.37 80.9 46.98 80.32 47.5 80.12 48.54 80.65 49.89 80.65 50.28 81.35 50.89 85.42 51.67 95.7 52.02 96.69 52.33 96.73 52.59 96.48 53.11 91.22 54.15 88.26 55.98 85.09 56.93 84.35 58.02 84.27 58.76 84.56 60.28 86.53 65.24 95.66 66.02 96.53 66.46 97.88 66.8 98.17 67.28 97.96 67.8 97.18 69.28 93.94 70.93 88.18 71.8 82.13 71.72 78.76 71.54 78.52 71.2 78.56 70.46 78.23 68.37 78.27 67.28 78.06 63.63 76.5 61.33 76.05 58.37 76.42 52.89 78.06 49.63 77.82 47.2 77.24 45.8 76.25 45.37 76.3 44.33 74.98 43.54 74.61 41.67 74.77 40.2 75.76 39.11 76.05 35.2 76.67 31.72 76.83 27.93 77.49 24.24 78.56z',
  },
  {
    id: 'left-upper-lobe',
    d: 'M52.11 40.6 51.11 41.06 50.11 41.92 49.59 42.58 48.98 43.94 48.59 47.55 48.63 50.93 48.8 51.75 49.41 53.35 51.85 55.04 54.24 55.82 54.54 55.69 54.63 55.41 55.2 56.35 55.33 57.3 56.24 58.49 56.63 59.4 56.2 60.42 55.8 60.63 54.72 58.86 53.54 58 52.89 58.08 48.98 56.6 48.54 56.81 48.72 58.49 49.46 60.55 50.63 61.37 50.59 61.74 50.89 62.4 51.5 62.97 51.5 63.3 52.2 64.33 52.85 64.7 52.85 65.19 53.15 65.73 55.72 67.99 56.33 68.07 56.5 68.52 58.15 69.55 59.59 70.91 59.85 72.02 59.33 72.96 59.37 73.79 59.98 74.4 62.28 75.47 62.93 75.56 63.72 74.9 64.41 73.46 64.93 73.09 65.07 72.55 65.54 72.06 67.98 67.87 68.85 65.97 68.85 65.19 69.63 63.43 70.02 60.96 70.59 60.09 70.67 59.19 69.63 56.97 68.67 54.34 66.67 50.47 63.02 46.24 61.33 44.68 58.2 42.37 55.93 41.22 54.28 40.65z',
  },
  {
    id: 'right-upper-lobe',
    d: 'M43.07 41.22 42.37 40.81 41.54 40.65 40.02 40.65 38.98 40.97 36.37 42.45 31.76 45.79 30.72 47.31 29.07 48.95 27.24 51.95 26.63 53.68 24.8 57.46 24.33 60.22 25.07 60.42 25.8 60.88 27.85 61.25 29.67 61.9 34.02 62.69 36.41 62.73 37.59 62.52 38.63 62.69 42.15 62.73 43.02 62.48 42.93 62.23 42.37 62.07 41.76 61 41.76 59.56 42.41 57.75 42.24 57.42 41.67 57.05 44.8 53.6 45.24 50.6 45.24 48.42 44.98 46.48 43.93 42.7zM46.15 56.52 45.76 56.6 44.76 58.16 44.2 58.61 43.41 61.41 43.46 62.15 43.72 62.4 45.2 62.07 45.89 61.78 46.07 61.53 46.28 60.59 46.02 58.08 46.24 56.89z',
  },
  {
    id: 'right-middle-lobe',
    d: 'M24.89 60.55 25.59 64.45 26.28 65.93 26.54 67.37 28.2 70.66 30.33 74.16 30.98 74.77 31.59 76.05 32.15 76.71 35.2 76.62 40.11 75.76 41.37 74.86 42.76 74.24 43.98 73.13 44.33 72.47 44.59 70.74 44.46 69.84 44.93 69.18 45.02 67.95 45.72 67.54 45.93 67.04 45.89 66.14 46.33 63.55 46.33 62.56 45.98 61.78 43.89 62.44 43.15 62.23 42.89 62.64 42.15 62.77 38.63 62.73 37.59 62.56 36.41 62.77 34.02 62.73 30.5 62.15 27.85 61.29 26.2 61.04 25.07 60.46z',
  },
  {
    id: 'left-lower-lobe',
    d: 'M70.85 60.3 70.54 60.18 70.2 60.59 69.76 63.14 68.89 65.19 68.89 65.97 67.5 68.89 67.07 69.39 65.59 72.06 65.11 72.55 64.98 73.09 64.46 73.46 63.76 74.9 62.93 75.6 62.28 75.51 60.11 74.53 59.33 73.79 59.28 72.96 59.8 72.02 59.72 71.28 59.46 70.79 57.93 69.43 56.5 68.56 56.33 68.11 55.89 68.11 53.11 65.73 52.8 65.19 52.8 64.7 52.15 64.33 51.46 63.3 51.46 62.97 50.85 62.4 50.54 61.74 50.59 61.37 49.93 60.83 49.46 60.75 49.07 63.8 48.89 70.58 49.24 73.21 49.93 75.51 50.41 76.54 51.63 77.86 52.89 78.02 58.37 76.38 61.33 76.01 63.63 76.46 67.28 78.02 68.37 78.23 70.46 78.19 71.2 78.52 71.5 78.47 71.89 77.65 71.85 74.16 72.07 71.61 71.89 65.15 71.46 61.99z',
  },
  {
    id: 'right-lower-lobe',
    d: 'M24.24 60.3 24.02 60.63 23.67 61.82 23.33 65.77 22.76 69.31 22.89 70.62 22.72 72.02 22.76 75.68 23.11 78.72 23.33 79.09 24.24 78.52 27.24 77.61 32.07 76.75 30.93 74.77 30.28 74.16 28.15 70.66 26.5 67.37 26.24 65.93 25.54 64.45 24.85 60.51zM45.63 67.66 45.07 67.95 44.98 69.18 44.5 69.84 44.63 70.74 44.28 72.72 43.11 74.03 42.2 74.57 43.54 74.57 44.2 74.86 44.8 75.39 45.37 76.25 45.72 76.13 46.02 71.16 45.98 69.1 45.8 67.87z',
  },
  {
    id: 'bronchioles',
    d: 'M79.41 18.65 79.11 18.61 76.59 19.59 73.85 19.63 73.02 21.81 71.72 23.13 70.24 23.83 68.5 24.36 68.59 25.97 69.02 27.61 70.15 29.3 71.07 29.26 73.41 26.75 75.63 25.02 76.85 24.57 78.33 24.28 80.11 24.73 80.54 24.57 79.85 21.61 79.59 18.85z',
  },
  {
    id: 'trachea',
    d: 'M46.15 37.85 45.5 38.22 42.76 38.67 42.54 38.88 43.11 41.18 44.15 43.19 45.07 46.69 45.28 48.42 45.28 50.6 44.93 53.35 47.2 55.24 49.07 52.69 48.59 50.93 48.54 47.88 47.67 42.87 46.37 37.93z',
  },
  {
    id: 'larynx',
    d: 'M45.72 27.78 45.28 27.94 42.33 31.44 41.8 32.34 40.2 33.66 40.54 35.01 41.67 37.07 41.85 38.51 42.28 38.88 42.76 38.63 45.5 38.18 46.46 37.6 46.28 33.33 45.63 32.42 45.41 31.64 45.59 30.08 46.28 28.76 45.98 27.98z',
  },
  {
    id: 'left-main-bronchus',
    d: 'M49.07 52.9 47.2 55.28 47.2 55.57 48.46 56.72 48.98 56.56 52.89 58.04 53.37 57.96 54.63 56.23 54.72 55.74 54.24 55.86 51.85 55.08 49.59 53.56z',
  },
  {
    id: 'right-main-bronchus',
    d: 'M45.02 53.47 41.72 57.05 42.15 57.3 42.54 57.83 44.2 58.41 44.72 58.16 45.72 56.6 46.33 56.48 47.11 55.53 47.07 55.28z',
  },
];
const KIDNEY_HS = [
  {
    id: 'renal-cortex',
    d: 'M40.66 4.16 36.52 4.56 32.77 5.37 29.57 6.45 25.74 8.28 22.7 10.24 19.73 12.67 17.46 14.97 14.96 18.07 13.48 20.3 11.13 24.63 9.34 29.02 8.24 32.53 7.07 37.87 6.6 41.18 6.21 46.66 6.21 50.44 6.45 54.56 7.07 59.43 7.93 63.55 9.1 67.6 10.35 70.91 12.15 74.7 14.57 78.68 17.46 82.33 19.73 84.63 23.09 87.33 26.13 89.22 29.26 90.71 33.55 92.13 36.52 92.74 40.66 93.14 44.1 93.14 49.49 92.53 51.91 91.99 55.9 90.71 58.79 89.43 61.68 87.74 63.55 86.39 66.6 83.55 68.16 81.66 69.96 78.75 71.52 74.63 71.99 71.93 72.07 69.22 71.68 66.52 71.13 64.56 69.49 61.18 68.01 59.09 66.45 57.33 66.37 56.93 64.73 56.52 63.16 56.52 61.76 56.86 60.43 57.6 58.95 59.16 57.62 61.32 57.7 61.93 58.63 62.94 59.1 63.82 58.95 63.89 57.3 62.8 56.84 62.8 56.52 63.07 56.52 63.55 58.95 65.78 62.46 67.94 64.02 69.29 64.88 70.57 64.88 72.47 64.49 74.36 63.55 76.66 62.3 78.75 60.2 80.78 59.41 80.91 58.79 80.44 57.3 76.86 56.76 75.03 55.35 67.6 54.73 66.25 54.34 66.05 53.63 66.66 53.4 67.2 52.93 67.26 51.68 68.28 53.32 73.75 53.24 74.22 52.77 74.56 52.3 74.49 51.76 73.68 51.21 74.09 50.74 74.09 50.35 73.82 48.87 69.36 46.99 69.63 46.6 70.57 46.37 70.51 46.29 70.03 45.9 69.7 45.04 69.7 44.8 69.9 45.12 71.99 45.74 73.48 48.87 78.75 50.12 81.32 51.21 84.49 51.21 85.17 50.98 85.64 49.96 86.39 47.07 86.99 44.73 87.2 39.18 87.2 37.3 86.99 34.65 86.18 33.87 85.51 33.63 84.63 34.73 81.93 36.29 79.16 40.59 72.8 41.05 71.79 41.68 69.22 41.13 68.82 40.59 68.89 39.73 70.37 39.57 70.24 39.65 68.14 38.87 67.47 38.24 67.2 36.37 71.59 35.98 71.86 35.59 71.86 35.12 71.52 35.2 70.64 34.8 70.78 34.34 70.64 33.95 70.03 36.05 64.63 35.98 64.22 34.8 62.47 34.1 63.48 33.71 64.7 31.91 74.76 31.05 78.28 29.8 82.2 29.18 82.94 28.71 83.07 27.77 82.94 26.6 82.33 24.1 80.24 22.3 78.34 20.98 76.59 18.01 72.13 16.99 69.49 16.99 68.48 17.85 67.33 20.2 65.91 23.55 64.36 29.88 61.93 30.82 61.39 33.55 59.22 33.55 58.68 33.09 58.41 31.84 58.89 30.66 59.63 30.59 59.43 31.21 58.48 28.4 60.24 27.93 60.17 27.54 59.76 27.62 59.36 28.24 58.82 27.54 58.48 27.46 57.87 32.54 54.43 32.62 53.95 32.23 53.75 30.12 54.83 20.9 62.8 17.23 65.3 16.76 65.51 16.05 65.51 15.2 64.83 14.73 63.75 13.48 58.01 12.85 51.93 13.16 50.91 13.79 50.37 15.04 50.1 20.43 50.24 27.23 51.25 29.49 51.25 32.07 50.91 32.3 50.71 32.3 50.3 31.99 49.9 25.82 49.9 25.27 49.49 25.27 49.09 25.59 48.75 26.37 48.55 26.13 47.94 26.68 47.4 31.99 47.4 32.23 47.2 32.3 46.59 32.07 46.39 29.49 46.05 27.46 46.05 19.65 47.13 15.04 47.2 14.1 47.06 13.16 46.39 12.85 45.3 13.48 39.29 14.8 33.28 15.35 32.26 16.05 31.79 16.76 31.79 17.38 32.06 20.27 34.02 22.7 35.91 29.65 42.13 32.23 43.55 32.62 43.34 32.46 42.74 26.76 38.95 26.68 38.55 27.23 38.07 27.62 38.07 28.32 38.48 28.24 38.07 28.87 37.53 29.41 37.6 31.21 38.75 30.59 37.87 30.66 37.74 33.09 38.89 33.48 38.75 33.63 38.28 30.82 35.91 29.88 35.37 21.68 32.13 17.77 29.9 16.99 28.82 16.99 27.74 18.01 25.17 21.68 19.76 24.1 17.06 27.07 14.7 28.4 14.22 29.26 14.43 29.88 15.3 31.45 20.51 33.71 32.6 34.1 33.82 34.65 34.76 34.96 34.83 35.98 33.07 36.05 32.33 33.71 26.66 33.79 26.11 34.18 25.84 34.57 25.84 35.12 26.25 35.27 26.66 35.98 26.11 36.68 26.45 38.01 29.76 38.32 30.1 39.41 29.43 39.73 29.02 39.57 27.06 39.73 26.93 40.66 28.48 40.98 28.55 41.68 28.14 41.05 25.51 40.59 24.49 36.76 18.89 34.73 15.37 33.71 13.01 33.79 11.93 34.65 11.11 37.62 10.24 44.73 10.1 47.07 10.3 49.57 10.78 50.35 11.11 50.98 11.66 51.21 12.2 50.9 13.89 49.57 17.2 45.43 24.49 44.8 27.13 45.04 27.6 46.13 27.53 46.37 26.86 46.6 26.79 46.76 27.4 47.07 27.74 48.87 27.94 50.51 22.87 50.82 22.53 51.45 22.47 51.91 22.87 51.84 23.68 52.46 23.48 53.09 23.95 51.68 28.75 51.76 29.16 52.93 30.03 53.4 30.1 53.63 30.64 54.26 31.25 54.49 31.25 55.43 29.43 56.52 23.28 57.15 20.91 58.79 16.86 59.41 16.39 59.96 16.39 60.35 16.59 62.15 18.34 63.24 20.03 64.1 21.86 64.73 23.95 64.96 25.64 64.8 26.93 64.02 28.01 62.46 29.36 59.02 31.45 56.52 33.75 56.52 34.22 57.15 34.56 59.02 33.34 59.18 33.41 58.79 34.16 57.7 35.37 57.62 35.98 59.26 38.55 60.82 39.97 61.99 40.51 65.59 40.44 66.37 40.24 69.34 36.39 70.74 33.75 71.84 30.1 72.07 26.45 71.52 22.67 70.74 20.24 69.65 17.94 68.16 15.64 66.68 13.82 62.85 10.37 60.51 8.82 57.77 7.4 55.35 6.39 51.91 5.3 46.6 4.36z',
  },
  {
    id: 'renal-pyramid',
    d: 'M34.96 58.75 33.87 58.89 30.82 61.45 29.88 61.99 23.55 64.43 20.2 65.98 17.85 67.4 17.07 68.48 17.07 69.49 18.09 72.13 21.76 77.53 24.18 80.24 26.6 82.26 28.01 82.94 29.02 82.94 29.49 82.6 30.98 78.28 32.07 73.61 33.63 64.7 34.02 63.48 34.57 62.53 35.04 62.26 35.82 60.57 35.82 59.36zM28.01 14.36 26.6 15.03 24.18 17.06 21.76 19.76 18.09 25.17 17.07 27.74 17.07 28.82 17.77 29.83 20.2 31.32 23.71 32.94 29.88 35.3 30.82 35.84 33.87 38.41 34.96 38.55 35.82 37.94 35.82 36.72 35.12 35.17 34.57 34.76 34.02 33.82 33.63 32.6 31.84 22.53 31.05 19.29 29.49 14.7 28.71 14.29zM35.43 10.84 34.41 11.32 33.79 12.13 33.79 13.01 34.34 14.36 36.45 18.28 40.66 24.49 41.21 25.78 41.76 27.8 41.68 28.48 41.91 28.95 42.7 29.63 43.79 29.63 44.34 29.22 44.88 27.94 44.73 27.13 45.35 24.49 48.63 18.82 50.04 15.98 51.13 12.87 51.05 11.93 50.35 11.18 49.57 10.84 47.07 10.37 44.73 10.17 38.24 10.24zM43.71 67.67 42.7 67.67 41.99 68.21 41.68 68.82 41.76 69.49 41.21 71.52 40.66 72.8 36.37 79.16 34.34 82.94 33.79 84.29 33.79 85.24 34.41 85.98 35.43 86.45 38.24 87.06 44.73 87.13 47.07 86.93 49.57 86.45 50.35 86.11 51.05 85.37 51.05 84.16 50.04 81.32 48.79 78.75 45.66 73.48 45.04 71.99 44.73 70.17 44.88 69.7 44.73 68.82 44.26 68.01zM15.43 32.26 14.8 33.55 13.48 39.9 12.93 45.3 13.09 46.11 13.79 46.86 15.04 47.13 18.63 47.13 27.46 45.98 29.49 45.98 32.07 46.32 32.46 46.52 33.4 46.52 34.26 46.11 34.49 45.71 34.49 45.03 33.79 44.22 32.93 43.68 32.23 43.61 30.66 42.87 29.65 42.2 24.1 37.2 20.27 34.09 16.76 31.86 16.05 31.86zM15.51 65.1 16.05 65.44 16.76 65.44 17.23 65.24 20.9 62.74 30.12 54.76 32.23 53.68 32.93 53.61 33.79 53.07 34.49 52.26 34.49 51.59 34.26 51.18 33.63 50.84 32.46 50.78 31.76 51.05 29.49 51.32 27.23 51.32 21.52 50.44 18.63 50.17 15.04 50.17 13.79 50.44 13.24 50.91 12.93 51.93 13.48 57.4 14.8 63.75zM59.96 16.45 59.41 16.45 58.87 16.86 57.38 20.44 56.6 23.28 55.51 29.43 54.8 31.05 54.26 31.52 53.95 32.33 53.87 33.75 54.34 34.29 54.8 34.49 55.66 34.43 56.21 34.16 56.52 33.61 59.02 31.39 62.46 29.29 64.18 27.74 64.88 26.45 64.65 23.95 63.71 21.11 62.07 18.34 60.82 17.06zM54.88 62.8 54.34 63.01 53.87 63.55 53.95 64.97 54.26 65.78 54.8 66.25 55.43 67.6 56.6 74.02 57.38 76.86 58.87 80.44 59.41 80.84 59.88 80.84 60.43 80.57 62.07 78.95 63.48 76.66 64.41 74.36 64.8 72.47 64.88 70.84 64.18 69.56 62.46 68.01 58.95 65.84 56.52 63.68 56.21 63.14z',
  },
  {
    id: 'renal-column',
    also: 'renal-cortex',
    d: 'M51.29 12.74 49.57 17.2 45.43 24.49 45.12 25.3 44.8 27.4 45.04 27.6 45.98 27.6 46.37 26.86 46.6 26.79 46.76 27.4 47.07 27.74 48.87 27.94 50.51 22.87 50.82 22.53 51.45 22.47 51.91 22.87 51.84 23.68 52.46 23.48 53.09 23.95 51.68 28.75 51.76 29.16 52.93 30.03 53.4 30.1 53.63 30.64 54.26 31.25 54.49 31.25 55.35 29.7 56.76 22.26 58.71 16.79 55.98 14.76 54.41 13.95zM54.49 66.05 54.18 66.11 53.63 66.66 53.4 67.2 52.93 67.26 51.68 68.28 53.32 73.75 53.24 74.22 52.77 74.56 52.3 74.49 51.76 73.68 51.21 74.09 50.74 74.09 50.35 73.82 48.87 69.36 46.99 69.63 46.6 70.57 46.37 70.51 46.29 70.03 45.9 69.7 45.04 69.7 44.8 69.9 45.12 71.99 45.43 72.8 49.26 79.49 51.29 84.56 52.54 84.16 55.98 82.53 58.71 80.51 56.76 75.03 55.35 67.6zM33.55 12.74 29.73 14.49 29.57 14.76 30.35 16.66 31.45 20.51 33.71 32.6 34.1 33.82 34.65 34.76 34.96 34.83 35.98 33.07 36.05 32.33 33.71 26.66 33.79 26.11 34.18 25.84 34.57 25.84 35.12 26.25 35.27 26.66 35.98 26.11 36.68 26.45 38.01 29.76 38.32 30.1 39.41 29.43 39.73 29.02 39.57 27.06 39.73 26.93 40.66 28.48 40.98 28.55 41.68 28.14 41.05 25.51 40.59 24.49 36.37 18.28 34.73 15.37zM34.88 62.47 34.65 62.53 34.1 63.48 33.71 64.7 31.45 76.79 30.43 80.37 29.57 82.53 29.73 82.8 33.55 84.56 34.73 81.93 36.29 79.16 40.59 72.8 41.05 71.79 41.68 69.49 41.45 68.95 41.13 68.82 40.59 68.89 39.73 70.37 39.57 70.24 39.65 68.14 38.87 67.47 38.24 67.2 36.37 71.59 35.98 71.86 35.59 71.86 35.12 71.52 35.2 70.64 34.65 70.78 33.95 70.17 36.05 64.9 35.98 64.22zM32.3 46.59 32.07 46.39 29.49 46.05 27.46 46.05 19.65 47.13 14.34 47.13 14.26 50.1 20.43 50.24 27.23 51.25 29.49 51.25 31.76 50.98 32.3 50.71 32.3 50.3 31.99 49.9 25.82 49.9 25.27 49.49 25.27 49.09 25.59 48.75 26.37 48.55 26.13 47.94 26.68 47.4 31.99 47.4 32.23 47.2zM17.54 29.9 16.84 31.79 21.52 34.97 29.65 42.13 30.66 42.8 32.46 43.55 32.62 43.34 32.46 42.74 26.76 38.95 26.68 38.55 27.23 38.07 27.62 38.07 28.32 38.48 28.24 38.07 28.87 37.53 29.41 37.6 31.21 38.75 30.59 37.87 30.66 37.74 33.09 38.89 33.48 38.75 33.55 38.14 30.82 35.91 29.88 35.37 21.68 32.13 17.85 29.9zM32.46 53.75 30.12 54.83 22.7 61.39 19.8 63.61 16.84 65.51 17.54 67.4 17.7 67.47 21.52 65.24 29.88 61.93 30.82 61.39 33.55 59.22 33.55 58.68 33.09 58.41 31.84 58.89 30.66 59.63 30.59 59.43 31.21 58.48 28.4 60.24 27.93 60.17 27.54 59.76 27.62 59.36 28.24 58.82 27.54 58.48 27.46 57.87 32.07 54.83 32.62 54.22z',
  },
  {
    id: 'renal-capsule',
    d: 'M39.65 2.4 35.98 2.8 32.7 3.48 28.4 4.9 24.57 6.72 20.9 9.09 17.77 11.72 15.35 14.22 13.09 17.06 11.21 19.9 9.34 23.34 7.38 27.94 5.98 32.4 5.04 36.52 4.34 41.25 4.02 45.3 4.02 51.99 4.49 57.4 5.2 61.59 5.98 64.9 7.38 69.36 9.34 73.95 11.21 77.4 13.95 81.39 16.13 83.95 20.12 87.6 22.54 89.36 25.98 91.32 29.26 92.74 32.93 93.89 36.91 94.63 39.65 94.9 44.73 94.9 48.71 94.49 53.16 93.55 56.99 92.26 60.12 90.84 63.48 88.82 66.91 86.05 69.18 83.61 70.51 81.79 72.23 78.68 73.24 75.91 73.87 72.47 73.87 68.82 73.32 65.98 72.23 63.07 70.59 60.3 68.4 57.6 66.45 55.57 65.98 55.51 65.66 55.71 65.74 56.39 66.52 56.99 66.52 57.33 68.95 60.24 70.9 63.75 71.91 67.33 72.15 70.98 71.6 74.63 70.59 77.6 68.95 80.64 67.38 82.74 65.2 85.03 61.68 87.8 58.79 89.49 55.2 91.05 51.91 92.06 47.3 92.94 44.1 93.21 39.49 93.14 36.52 92.8 33.55 92.2 30.51 91.25 27.3 89.9 24.73 88.48 21.21 85.98 18.87 83.89 16.45 81.25 14.49 78.68 12.07 74.7 10.27 70.91 9.02 67.6 7.15 60.3 6.52 56.11 6.21 52.4 6.13 46.66 6.37 42.74 6.99 37.87 7.62 34.76 8.63 30.91 9.88 27.33 11.76 23.21 13.4 20.3 14.88 18.07 17.38 14.97 19.65 12.67 22.15 10.57 25.04 8.61 27.7 7.2 30.27 6.11 33.87 5.03 37.46 4.36 40.66 4.09 45.12 4.16 50.12 4.83 53.79 5.78 57.77 7.33 60.51 8.75 63.55 10.84 66.76 13.82 69.34 17.26 70.51 19.49 71.21 21.32 72.07 25.3 72.07 29.09 71.29 32.53 70.59 34.29 69.41 36.39 66.52 40.1 67.07 40.37 68.16 39.83 70.82 36.66 72.38 33.89 73.48 30.71 73.95 26.86 73.79 24.09 73.01 20.64 71.84 17.8 70.51 15.51 68.24 12.6 65.2 9.76 62.7 7.94 59.18 5.98 55.74 4.56 52.15 3.48 48.24 2.74 44.57 2.4z',
  },
  {
    id: 'renal-vein',
    d: 'M35.43 26.59 35.43 26.99 38.63 34.97 39.49 36.18 41.13 37.6 43.24 38.89 46.76 40.44 47.54 41.05 51.29 42.33 52.07 42.26 61.05 44.9 61.29 45.1 61.45 46.05 62.15 46.86 64.88 48.48 67.85 49.76 71.68 50.64 76.99 50.98 83.79 50.3 95.9 48.61 99.96 48.28 99.96 43.89 94.26 44.36 80.43 46.25 76.45 46.59 73.63 46.59 71.52 46.32 69.96 45.91 68.09 45.17 65.82 43.89 64.26 43.34 62.85 43.34 61.99 43.75 60.27 42.94 56.99 41.05 54.49 39.29 52.93 37.94 51.52 36.25 51.52 35.78 50.82 34.36 50.66 32.87 51.76 29.36 51.6 28.75 53.01 24.36 52.93 23.82 52.46 23.55 52.07 23.61 51.68 24.02 49.1 32.6 49.18 34.36 50.2 36.66 51.76 38.55 53.87 40.37 56.52 42.26 56.21 42.33 51.05 40.78 45.74 38.75 45.35 38.28 42.85 36.99 41.13 35.71 40.12 34.43 38.55 30.44 37.93 29.76 36.6 26.45 35.98 26.18zM28.32 38.07 28.4 38.41 34.8 42.67 36.29 43.61 38.16 44.43 41.29 45.17 44.73 45.51 45.12 45.78 51.6 45.78 51.52 45.98 47.93 46.45 46.13 46.39 45.74 46.52 45.98 46.72 47.77 46.93 49.49 46.79 55.2 47.4 56.13 47.33 53.63 44.49 46.05 44.49 45.66 44.22 42.38 43.95 39.88 43.48 37.62 42.67 34.88 40.91 33.01 40.17 29.41 37.67 28.87 37.6zM42.38 58.14 40.43 58.07 38.48 59.83 36.37 63.41 36.05 64.22 36.13 64.9 34.02 70.03 34.34 70.57 34.8 70.71 35.43 70.17 38.32 62.94 39.1 61.45 40.51 59.9 42.46 58.28zM49.88 60.91 47.85 62.47 47.54 63.28 47.46 64.7 48.48 68.61 49.18 69.76 50.35 73.68 50.74 74.02 51.21 74.02 51.6 73.68 51.6 73.14 49.26 65.57 49.02 64.29 49.26 62.8zM53.79 51.11 52.15 50.84 51.45 50.91 47.38 53.41 46.6 53.55 43.48 55.64 43.32 55.98 44.88 56.32 45.35 56.18 46.91 55.1 48.09 54.7 53.55 51.45zM26.21 47.94 26.37 48.41 26.76 48.61 37.46 48.61 40.98 48.34 40.98 48.21 36.52 47.47 36.05 47.53 35.12 48.14 33.95 48.41 31.45 48.14 29.8 47.47 26.68 47.47zM34.49 53.21 34.26 53.14 33.01 53.95 32.07 54.9 27.93 57.53 27.46 58.01 27.62 58.48 27.93 58.68 28.55 58.61 34.57 54.76 32.85 55.3 32.46 55.24 33.87 54.16zM41.91 51.11 37.15 51.86 36.84 52.74 36.21 53.61 38.87 52.33 41.91 51.25zM56.21 51.25 55.43 51.25 53.24 53.82z',
  },
  {
    id: 'minor-calyx',
    d: 'M31.6 58.28 30.66 59.56 31.84 58.82 33.09 58.34 33.87 58.68 34.96 58.68 35.82 59.22 36.13 59.76 36.13 61.39 35.59 63.14 35.9 63.61 36.29 63.41 38.24 60.24 38.63 59.36 38.55 58.55 38.79 58.34 39.65 58.34 40.82 57.94 43.48 58.21 44.02 58.82 46.91 59.29 47.07 59.56 45.82 60.44 43.16 62.8 42.3 63.89 41.68 65.24 40.51 65.98 39.49 67.47 39.8 68.34 39.73 70.3 40.59 68.82 41.45 68.55 42.23 67.8 43.48 67.53 44.18 67.8 44.88 68.41 45.43 69.29 46.29 69.9 46.45 70.51 46.6 70.51 46.68 69.9 47.23 69.22 47.07 67.8 46.45 66.52 45.35 65.51 45.35 65.3 47.38 63.21 48.01 62.2 50.35 60.51 49.41 59.7 49.1 59.09 49.1 58.21 49.73 57.26 49.49 56.72 46.91 56.18 45.74 56.45 43.4 56.11 42.93 55.57 38.32 55.37 36.76 55.64 35.43 56.32 34.34 56.59 32.7 57.4zM32.46 42.06 33.48 42.74 34.49 43.75 34.57 44.02 34.34 44.49 34.65 45.17 34.57 45.71 33.87 46.52 32.62 46.93 32.07 47.53 30.27 47.67 32.07 48.21 33.95 48.34 35.12 48.07 36.05 47.47 36.52 47.4 43.63 48.61 43.4 48.82 40.04 49.22 36.52 49.9 36.05 49.83 34.88 49.16 33.87 48.95 32.07 49.09 30.27 49.63 30.27 49.76 32.07 49.76 32.7 50.37 33.87 50.78 34.57 51.59 34.65 52.13 34.34 52.8 34.57 53.41 33.95 54.16 32.54 55.24 33.79 54.97 35.59 54.16 36.45 53.28 36.91 51.99 37.15 51.79 44.65 50.71 44.9 50.85 44.9 46.15 40.04 45.91 37.3 45.44 36.91 45.17 36.45 44.02 35.74 43.28 34.02 42.4zM39.73 26.99 39.8 29.02 39.49 29.63 39.57 30.03 40.35 31.18 41.68 32.06 42.3 33.41 43.48 34.83 47.07 37.74 46.99 38.01 46.05 38.14 45.9 38.55 46.45 38.82 49.18 39.29 49.18 38.01 50.12 36.93 45.35 31.99 45.35 31.79 46.45 30.78 47.15 29.22 47.23 28.07 46.68 27.4 46.6 26.86 46.45 26.86 46.21 27.53 45.43 28.01 44.57 29.22 43.48 29.76 42.85 29.76 42.23 29.49 41.45 28.75 40.66 28.55 40.35 28.28zM30.66 37.8 31.6 39.02 32.77 39.97 34.18 40.64 35.51 40.98 36.6 41.59 37.62 41.86 41.84 41.86 44.96 41.45 46.99 40.98 46.76 40.51 43.24 39.16 41.13 38.89 38.71 38.89 38.55 38.68 38.71 37.67 36.05 33.68 35.74 33.82 35.59 34.49 36.13 35.98 36.13 37.53 35.51 38.34 34.73 38.68 33.71 38.68 33.09 38.95zM53.87 59.49 53.32 59.49 52.46 60.24 51.29 60.57 51.29 61.32 51.52 61.93 51.13 62.67 51.05 64.09 51.6 65.64 52.7 67.13 53.48 67.06 53.63 66.39 53.55 64.02 53.87 63.34 54.34 62.94 54.88 62.74 56.13 62.87 57.3 62.74 59.02 63.82 58.55 62.94 57.62 61.93 57.46 61.25 57.15 60.91 55.98 60.37 54.65 60.3zM52.77 30.17 52.15 30.78 51.45 31.99 51.05 33.21 51.05 33.82 51.6 35.37 51.76 36.52 53.09 37.4 53.87 37.53 54.65 36.99 55.9 36.93 57.15 36.39 57.46 36.05 57.62 35.37 58.71 34.16 59.1 33.41 57.15 34.63 56.45 34.43 55.12 34.63 54.34 34.36 53.87 33.95 53.55 33.28 53.63 30.91 53.48 30.24z',
  },
  {
    id: 'renal-artery',
    d: 'M99.96 39.63 99.96 36.18 95.27 36.45 89.41 37.06 67.77 40.1 67.07 40.44 66.29 40.3 65.59 40.51 62.62 40.51 61.68 40.71 57.46 39.22 53.95 37.6 53.4 37.6 52.23 36.93 53.01 37.94 56.68 40.78 59.65 42.53 61.99 43.68 63.24 43.21 64.26 43.28 65.59 43.75 68.32 43.61 88.87 40.64 94.26 40.03zM44.73 50.84 42.62 51.05 37.38 53.07 28.16 58.95 27.62 59.49 27.7 59.9 28.09 60.17 28.71 60.03 33.16 57.06 34.8 56.39 38.55 54.02 44.65 51.05zM43.48 58.28 42.62 58.21 40.59 59.9 39.18 61.45 38.4 62.94 35.12 71.18 35.43 71.72 35.98 71.79 36.29 71.59 37.93 67.47 38.48 66.99 40.12 62.8 41.29 61.05 43.55 58.61zM34.02 25.98 33.79 26.25 33.79 26.66 36.13 32.33 36.05 33.01 36.37 33.82 38.32 36.93 39.96 38.07 41.76 38.89 43.71 39.22 40.51 37.2 38.87 35.51 35.04 26.25 34.57 25.91zM50.43 60.51 50.04 60.91 49.34 62.8 49.1 64.09 49.18 64.9 52.07 74.22 52.77 74.49 53.16 74.22 53.24 73.75 51.6 68.61 51.68 67.8 50.66 64.56 50.66 63.07 51.21 60.71 50.98 60.51zM51.45 22.53 50.98 22.53 50.59 22.87 49.18 27.6 48.63 28.28 47.54 31.99 47.54 33.48 47.77 34.36 48.4 35.24 50.2 36.93 49.1 34.36 49.02 32.6 51.84 23.28 51.84 22.87zM43.55 48.61 41.37 48.34 37.46 48.68 25.98 48.68 25.43 48.95 25.35 49.49 25.82 49.83 29.8 49.83 31.45 49.16 33.87 48.89 34.88 49.09 36.05 49.76 36.52 49.83zM26.84 38.41 26.76 38.82 27.23 39.29 32.15 42.4 32.85 43.21 34.1 44.02 34.49 44.02 34.02 43.28 32.38 42.06 32.93 41.99 34.18 42.33 27.77 38.21 27.23 38.14zM36.37 43.75 36.99 45.17 37.85 45.51 40.9 45.91 43.95 45.91 44.88 45.71 44.73 45.57 42.23 45.37 39.88 44.97 38.16 44.49zM46.45 38.89 47.46 39.43 51.68 40.91 55.12 41.39 53.4 40.1zM53.48 44.43 53.16 43.89 52.46 43.28 45.9 44.22 46.05 44.43 47.85 44.49zM51.37 50.84 50.43 50.78 49.96 50.91 47.07 53.34 47.38 53.34zM55.2 51.18 54.73 51.11 54.18 51.45 52.46 54.36 52.77 54.22 55.12 51.52zM51.52 45.78 48.87 45.84 47.38 46.32 51.52 45.91zM47.38 55.03 45.98 55.78 45.35 56.39 46.13 56.25z',
  },
  {
    id: 'ureter',
    d: 'M75.43 58.14 75.27 58.28 75.82 62.2 75.9 68.28 75.51 75.17 74.57 85.91 74.41 99.97 78.71 99.97 78.87 86.18 80.35 67.2 80.2 58.95 79.96 58.14z',
  },
  {
    id: 'renal-pelvis',
    d: 'M56.05 44.49 56.91 47.13 57.15 48.68 56.99 51.39 56.05 54.09 56.13 54.29 58.79 54.16 59.34 54.36 67.93 54.22 70 54.41 70 50.35 67.85 49.83 64.88 48.55 62.15 46.93 61.37 46.05 61.05 44.97 57.62 43.95 56.99 43.95z',
  },
  {
    id: 'major-calyx',
    d: 'M52.07 42.33 51.68 42.33 51.68 42.6 52.93 43.55 56.37 47.33 56.29 47.47 48.16 46.86 44.9 46.45 44.9 50.85 48.16 50.64 49.26 50.78 51.45 50.71 53.55 50.91 54.18 51.25 54.73 51.05 56.29 51.25 52.7 54.43 52.23 54.49 49.88 56.79 49.8 57.26 49.18 58.21 49.18 59.09 49.49 59.7 50.66 60.44 51.99 60.37 53.32 59.43 53.71 59.36 55.35 57.67 59.1 54.49 59.02 54.22 56.13 54.36 55.98 54.22 56.76 52.06 57.07 50.24 56.91 47.53 55.98 44.49 56.91 43.82zM49.49 37.6 49.18 38.21 49.34 39.36 53.24 39.97 50.43 37.13 50.04 37.13zM53.24 41.25 53.24 41.39 56.45 42.26 55.51 41.59z',
  },
  {
    id: 'renal-hilum',
    also: 'renal-artery',
    d: 'M68.71 40.24 68.55 40.1 67.77 40.1 67.07 40.44 66.13 40.37 64.96 41.45 63.87 43.14 65.04 43.61 65.98 43.75 67.54 42.06 68.48 41.32 68.71 40.91z',
  },
  {
    id: 'renal-hilum',
    also: 'renal-vein',
    d: 'M63.79 43.28 62.93 44.83 62.46 46.99 64.26 48.14 64.57 48.14 64.96 45.91 65.82 43.95z',
  },
  {
    id: 'renal-hilum',
    also: 'renal-pelvis',
    d: 'M62.46 47.26 62.3 47.74 62.38 50.3 63.32 53.48 63.87 54.22 66.21 54.22 66.29 53.95 65.43 52.6 64.96 51.45 64.65 48.48 62.85 47.33z',
  },
  {
    id: 'renal-hilum',
    d: 'M63.95 54.36 64.96 55.91 66.76 57.53 67.23 57.74 68.01 57.74 68.55 57.4 68.71 56.45 68.48 56.05 66.6 54.29zM66.45 40.1 67.07 40.37 68.4 39.9 68.01 39.63 67.23 39.63z',
  },
  {
    id: 'renal-pelvis',
    also: 'ureter',
    d: 'M70 50.35 71.21 50.64 76.21 51.05 77.7 52.4 78.87 54.09 79.65 55.91 80.04 57.94 79.88 58.07 75.35 58.07 74.41 56.39 73.48 55.51 72.15 54.83 70.82 54.49 70 54.41z',
  },
];
const NEURON_HS = [
  {
    id: 'dendrites',
    d: 'M55.36 58.3 55.07 58.3 54.73 58.63 54 61.03 52.55 63.77 52.4 63.83 52.01 62.9 52.21 62.17 52.16 61.63 51.97 61.43 51.67 61.43 51.33 61.77 51.24 62.63 51.77 64.03 51.82 64.63 51.48 65.43 50.56 66.7 49.3 68.9 48.86 69.1 48.62 68.97 48.86 67.7 48.71 67.3 48.42 67.23 48.13 67.63 47.84 68.7 47.6 68.5 47.6 68.03 47.4 67.9 43.71 69.5 41 72.37 39.1 75.83 38.28 75.9 38.71 76.97 38.81 78.03 38.23 79.03 38.18 79.5 38.37 79.57 38.76 79.23 39.39 79.43 39.83 80.03 39.98 80.5 39.93 80.83 40.07 80.97 40.27 80.63 40.22 79.97 39.88 78.9 39.88 78.63 40.07 78.57 42.94 82.3 43.47 83.3 43.67 83.9 43.62 84.43 43.33 84.77 42.74 84.83 42.45 85.17 42.4 85.83 42.65 86.7 42.94 87.1 43.42 87.23 44.39 85.57 44.68 85.9 45.22 88.3 45.32 89.63 45.02 91.63 44.59 92.77 43.52 92.57 42.4 92.03 42.06 91.57 41.43 91.37 39.98 91.37 39.78 91.77 39.88 92.17 40.95 92.5 41.09 92.1 41.38 91.83 41.72 91.9 42.65 92.7 43.86 93.43 44.39 94.17 44.73 95.3 44.73 96.63 44.25 99.57 44.3 99.97 44.68 99.97 45.51 95.7 45.85 93.17 46 89.1 46.29 87.7 46.63 87.03 47.01 87.1 47.74 87.83 49.44 90.3 49.98 91.5 50.02 92.5 49.83 93.5 48.52 97.1 48.52 97.83 48.67 98.1 49 98.17 49.39 97.7 49.49 96.63 50.02 94.63 50.32 94.1 50.51 94.1 50.85 94.57 51.04 95.23 51.72 99.9 52.55 99.9 51.77 96.1 50.7 91.83 50.66 90.63 50.85 90.37 51.04 90.37 51.87 91.3 53.71 93.97 55.27 96.57 56.58 99.17 57.06 99.77 58.08 99.9 58.33 99.7 58.33 99.5 57.01 97.77 56.19 96.3 55.27 94.3 55.41 94.03 56.97 95.3 60.46 99.57 61.09 99.9 62.11 99.9 62.21 99.77 62.11 99.43 60.36 97.37 60.75 96.77 60.75 96.37 60.46 95.9 59.15 95.97 57.84 95.1 53.18 89.77 50.66 87.43 50.17 86.7 49.98 85.9 50.32 85.3 51.24 84.7 53.86 83.43 56.53 82.57 57.55 82.7 59 83.5 59.83 83.77 61 83.77 62.45 83.37 62.55 83.23 62.45 82.97 61 83.23 59.59 83.03 58.57 82.5 58.18 82.03 58.13 81.77 58.47 81.3 59.1 80.9 63.42 78.97 63.52 78.43 63.33 77.77 57.6 80.7 57.11 80.57 57.11 79.5 56.92 79.17 56.24 79.1 55.9 79.63 56.04 80.57 55.9 81.17 54.64 82.23 52.6 83.17 49.3 84.3 47.5 84.63 46.58 84.37 45.75 83.77 44.34 81.97 41.72 77.57 41.04 75.9 40.85 75.03 40.8 74.03 41.04 72.97 41.58 72.03 42.35 71.43 42.69 71.37 43.37 71.77 43.62 72.1 43.91 73.03 44.2 73.37 44.78 73.43 45.22 73.23 45.51 72.43 45.41 71.63 45.12 71.1 44.39 70.37 44.3 69.97 44.54 69.57 44.93 69.37 45.56 69.37 46.19 69.7 46.92 70.63 47.31 71.43 47.69 72.7 47.89 74.03 47.79 75.43 46.97 78.43 46.87 79.5 46.97 79.63 47.26 79.5 47.74 78.63 48.23 75.43 48.42 75.17 49.05 76.7 50.61 81.43 50.95 82.17 51.43 82.63 51.53 82.5 51.43 81.7 50.56 79.63 48.96 75.1 48.52 72.77 48.52 71.97 48.67 71.37 49.39 70.63 50.07 70.37 50.66 70.43 51.09 70.9 50.95 71.57 51 72.57 51.19 72.77 51.53 72.7 51.72 72.3 51.72 71.77 51.87 71.7 52.74 73.97 53.71 75.5 54.39 75.83 55.12 75.77 56.38 75.97 56.82 75.57 56.72 74.43 56.43 74.1 56 74.1 54.73 74.63 54.05 74.23 53.42 73.17 52.31 70.3 52.35 70.17 52.84 69.9 56.87 68.9 57.6 68.97 59 70.17 59.39 70.03 59.34 69.77 58.28 68.43 57.69 67.97 56.82 67.77 56.53 67.57 56.24 67.03 56 65.5 56.24 65.1 57.01 64.7 57.26 64.37 57.31 63.57 57.16 63.37 56.43 63.57 55.61 64.77 55.46 65.23 55.56 67.57 55.41 68.03 55.07 68.43 54.34 68.83 52.99 69.17 51.77 69.1 51.29 68.57 51.67 67.3 53.86 63.7 54.98 62.7 56.38 62.43 56.92 62.03 57.01 60.9 56.87 60.7 56.29 60.83 54.68 61.9 54.54 61.77 55.02 60.43 55.7 59.23 55.7 58.77zM0.02 12.7 0.07 13.23 1.09 13.77 3.03 15.9 3.42 16.57 3.37 16.97 3.08 17.5 1.09 19.7 1.04 20.23 1.14 20.37 1.67 20.3 4.05 17.57 5.22 16.63 5.85 16.37 7.5 16.43 8.86 16.83 11.43 18.23 12.74 19.37 12.74 19.63 12.31 20.03 8.33 22.03 8.08 22.43 8.08 23.1 8.33 23.43 8.71 23.43 9.2 23.1 10.32 21.77 11 21.3 12.65 20.57 14.34 20.23 17.84 20.23 21.09 19.5 22.11 19.63 22.65 19.97 23.18 20.83 23.91 23.17 24.93 25.7 25.51 27.77 25.9 30.1 25.9 31.23 25.51 32.63 25.17 33.17 25.22 33.5 29.59 34.23 32.65 31.77 31.72 30.1 28.96 26.57 27.31 23.5 26.38 21.5 25.7 21.57 25.22 21.23 24.83 20.7 24.59 19.9 24.78 18.9 25.56 17.9 25.61 15.83 26.04 12.63 26.43 10.9 26.97 9.37 27.4 8.57 28.62 7.03 28.91 6.83 29.49 6.83 29.68 6.57 29.3 5.97 29.15 5.17 28.76 4.9 28.71 3.97 28.52 3.5 29.44 0.03 28.62 0.1 27.99 2.3 27.79 2.1 26.97 0.1 26.38 0.03 26.43 0.37 27.5 2.63 27.65 3.17 27.65 3.9 27.06 5.23 26.97 5.9 25.32 9.77 25.07 9.37 24.68 7.97 24.68 7.57 24.93 7.1 24.88 6.57 24.54 6.57 24.2 7.23 23.37 5.03 23.18 4.83 22.74 4.97 22.74 5.83 23.52 7.03 24.3 8.63 25.02 11.17 24.98 12.97 24.54 15.17 24 16.5 23.47 17.23 22.84 17.7 22.01 17.83 21.24 17.5 20.8 16.97 20.41 15.63 20.17 15.37 19.68 15.37 19.34 15.57 19.3 16.23 19.54 16.83 19.54 17.17 19.3 17.57 18.42 18.03 17.11 18.3 15.17 18.23 14 17.9 12.74 17.23 11.87 16.43 11.33 15.63 10.9 14.5 10.7 13.43 10.75 12.03 11 10.83 11.63 9.1 12.45 7.7 13.03 7.23 13.08 6.7 12.84 6.57 11.92 7.23 11.67 7.23 11.58 7.03 11.53 4.83 11.33 4.43 11.09 4.5 10.85 5.23 10.9 8.37 10.8 8.9 10.27 10.37 10.02 10.7 9.68 10.5 8.71 8.63 8.42 7.5 8.71 2.97 8.71 0.43 8.62 0.03 7.94 0.03 7.99 2.17 8.18 3.43 7.94 3.9 7.74 5.83 7.45 6.5 6.67 5.97 5.41 4.57 5.02 4.57 4.64 4.3 4.54 4.7 4.88 5.3 7.26 7.57 7.99 8.63 9.39 11.23 9.78 12.43 9.78 13.23 9.49 15.3 9.34 15.5 8.91 15.5 6.58 14.83 5.75 14.9 4.88 15.23 4.3 15.23 3.86 15.03 3.23 14.37 2.79 13.5 2.5 12.5 2.31 10.9 2.11 11.03 2.16 12.77 2.06 13.03 1.92 13.1 1.19 12.7zM33.47 82.23 32.84 82.1 32.31 82.3 30.41 84.1 29 84.9 26.38 85.57 25.02 85.37 23.33 84.3 22.69 83.7 22.69 82.5 22.99 80.77 23.76 78.7 22.31 78.57 21.82 78.17 21.19 77.17 20.51 79.17 20.02 80.17 19.39 81.03 18.71 81.5 18.86 82.57 18.42 83.43 18.52 83.7 18.96 83.63 19.68 82.37 19.83 82.63 19.05 85.83 17.94 88.5 16.77 90.3 14.88 92.23 12.11 95.97 10.8 97.23 10.36 97.97 10.36 98.77 10.66 98.9 11.04 98.63 13.28 95.77 15.61 93.23 17.6 90.7 18.81 89.5 19 89.5 19.3 90.17 19.3 91.5 19.1 93.23 18.76 94.57 17.5 96.3 17.45 96.97 17.69 97.5 18.52 97.57 19.3 96.97 19.54 97.23 20.12 99.23 20.66 99.97 23.47 99.97 23.47 99.57 22.01 97.23 21.58 95.83 21.38 94.03 21.53 93.5 21.87 93.23 23.18 94.23 24.15 95.5 24.88 96.83 25.32 98.1 25.51 98.23 26.04 98.17 26.33 97.5 26.24 96.3 24.44 94.37 22.21 91.37 21.72 90.5 21.43 89.7 21.29 88.7 21.33 86.43 21.72 86.03 22.21 86.17 26.09 88.57 26.92 89.57 27.31 91.57 27.45 91.57 27.79 91.03 28.33 90.77 28.28 90.43 28.47 90.23 30.9 91.77 33.37 92.63 33.71 91.77 33.71 91.37 33.57 91.17 30.22 89.43 29 88.37 27.6 87.63 27.06 87.03 30.22 85.77 32.26 84.03 33.03 84.03 33.13 83.77 32.99 83.17 33.08 82.83 33.47 82.43zM44.54 23.17 44.68 24.23 45.17 26.1 46.43 29.17 47.4 30.77 48.33 31.97 50.22 33.77 52.55 35.1 54.98 35.7 57.69 35.57 59.05 35.17 60.12 34.57 60.12 34.37 58.18 31.37 57.01 30.17 55.27 28.77 51.53 26.5 46.82 24.37 44.83 23.03zM12.31 65.43 12.16 65.37 10.75 67.17 9.1 68.9 7.55 70.23 6.09 71.23 3.23 72.63 0.02 73.37 0.02 75.9 1.19 76.1 1.82 76.5 1.38 77.83 0.02 79.9 0.02 80.97 0.22 80.97 1.48 79.97 1.82 78.97 2.26 78.37 2.69 78.1 3.52 78.23 4.44 76.9 5.95 75.23 7.16 74.23 7.65 73.97 8.23 73.9 8.71 74.43 8.91 75.63 8.57 79.03 7.74 82.63 7.84 83.03 8.33 82.83 8.52 82.43 9.49 77.03 10.27 74.37 11.04 72.77 11.87 71.63 12.94 70.7 12.74 69.03 12.65 68.9 11.87 69.03 11.63 68.63 11.63 67.77 12.4 66.5zM0.02 42.5 0.02 44.43 0.46 44.37 1.77 45.37 3.71 46.3 6.63 47.03 7.26 47.5 8.08 48.43 8.86 49.77 8.86 50.03 8.42 50.57 5.02 53.63 3.47 53.63 2.16 54.5 1.38 54.77 0.02 54.5 0.02 57.5 0.27 57.63 1.19 57.5 3.76 55.7 5.02 55.03 7.89 53.83 11.09 52.83 12.26 52.77 12.89 52.97 13.71 53.63 14.44 54.7 14.59 54.63 14.59 48.9 14.73 48.7 16.19 48.7 16.29 48.57 16.24 47.1 14.59 47.97 13.52 48.3 12.4 48.43 11.14 48.3 9.98 47.83 9.25 47.3 8.08 45.57 6.72 44.83 5.32 45.37 4.25 45.37 3.37 45.1 1.72 44.1 0.27 42.57zM33.76 92.57 33.91 92.9 36.43 94.03 38.81 95.7 39.25 95.37 39.25 95.17 38.96 94.77 36.33 92.7 34.34 91.7 34 91.9zM7.55 85.7 7.16 85.7 6.97 85.97 6.14 89.3 6.14 90.43 6.33 90.7 6.77 90.63 7.06 90.17 7.31 87.5 7.65 86.1zM1.19 1.63 1.04 1.83 1.04 2.37 1.53 3.17 1.53 3.9 2.31 5.43 2.6 6.43 2.5 8.9 2.35 9.23 2.35 9.5 2.55 9.63 3.18 7.3 3.23 6.43 3.03 5.7 1.97 3.83 1.53 2.57 1.43 1.77zM39.25 95.83 39.3 96.17 41 98.57 41.53 98.7 41.72 98.5 41.82 97.63 41.43 96.97 39.64 95.57z',
  },
  {
    id: 'soma',
    d: 'M55.32 44.5 55.22 44.37 52.79 44.23 51.09 43.9 49.44 43.23 48.13 42.37 46.29 40.63 44.93 38.83 44.05 37.23 43.13 34.83 42.4 34.03 41.38 33.97 39.59 34.63 39.59 34.9 40.46 36.3 40.36 36.97 39.93 37.57 39.34 37.97 38.76 38.17 37.94 38.17 37.31 37.83 36.97 37.37 36.82 36.83 36.92 35.9 36.72 35.43 35.9 34.63 34.49 33.7 32.79 31.83 31.92 32.3 29.59 34.3 25.32 33.63 24.98 33.43 23.62 34.77 19.98 37.17 19.05 38.17 18.86 38.77 18.91 41.1 18.81 42.3 18.23 44.43 17.31 45.97 16.29 46.97 16.33 48.57 16.19 48.77 14.73 48.77 14.64 48.9 14.64 54.63 14.54 54.97 15.12 56.7 15.22 57.57 15.12 58.97 14.68 60.7 14.15 62.03 12.31 65.17 12.45 66.5 11.72 67.63 11.67 68.63 11.87 68.97 12.65 68.83 12.79 69.03 13.03 70.57 14.98 69.83 16.48 69.63 19.25 70.03 19.44 70.37 20.41 71.1 21.24 72.3 21.58 73.5 21.63 74.57 21.19 76.97 21.82 78.1 22.6 78.63 23.91 78.57 25.02 77.63 27.69 76.77 29.05 76.1 30.32 75.23 32.21 74.57 33.57 74.43 36.04 74.7 37.26 75.1 38.13 75.9 39.1 75.77 40.85 72.5 43.47 69.63 47.6 67.7 48.18 63.7 48.18 60.83 48.57 57.5 49.05 55.7 49.98 53.63 51.48 51.7 53.23 50.43 55.32 49.5z',
  },
  {
    id: 'schwann-cell',
    d: 'M78.71 63.23 79.83 62.77 81.04 62.63 83.52 63.43 84.83 64.83 85.56 66.43 85.9 67.9 86.24 68.43 86.43 68.5 86.67 68.3 86.92 67.77 86.82 66.23 86.09 64.17 85.22 62.97 83.57 61.5 82.26 61.03 81.33 61.17 80.32 61.57 80.17 61.9 79.78 62.1z',
  },
  {
    id: 'myelin-sheath',
    also: 'schwann-cell',
    d: 'M55.7 44.23 55.85 44.57 58.03 44.83 58.57 45.43 58.86 46.5 58.81 47.5 58.52 48.3 58.18 48.77 57.69 49.03 55.9 49.37 56.09 50.03 56.58 50.63 57.65 51.17 63.08 50.77 65.9 51.17 66.33 51.1 66.48 51.23 68.23 51.23 69.39 50.9 69.83 50.5 69.78 49.5 70.46 47.77 70.56 47.17 70.51 45.5 70.8 45.03 71.09 44.9 72.26 45.17 72.6 45.7 72.84 46.5 72.89 47.77 72.69 49.17 72.06 50.5 71.38 50.97 71.38 51.17 71.67 51.5 72.31 51.83 73.52 51.9 75.17 51.63 77.26 50.97 79.39 50.57 81.14 49.9 83.03 49.57 83.71 49.17 83.71 48.9 83.47 48.43 83.52 46.23 83.23 45.17 83.37 44.1 82.89 43.7 82.11 43.43 80.7 43.43 77.6 44.3 76.04 44.5 73.76 43.97 72.26 43.9 71.53 44.17 70.9 44.63 69.98 43.43 68.47 42.7 67.11 42.63 65.22 42.9 60.22 42.17 58.23 42.1 56.63 42.57 56.24 43.03zM85.41 66.23 84.64 64.63 83.62 63.57 82.79 63.23 80.7 62.7 79.83 62.83 78.37 63.57 77.99 63.57 77.16 64.37 68.67 74.77 68.33 76.83 68.81 78.97 68.96 79.03 79.98 65.7 80.41 65.43 81.19 65.37 82.35 65.83 83.28 66.7 84 68.37 84.25 69.57 75.22 80.3 73.23 82.97 73.33 83.23 74.15 83.63 75.27 83.23 78.86 78.3 85.61 70.43 85.8 69.9 85.9 68.03zM95.27 23.63 95.02 23.57 94.83 23.83 94.44 23.9 93.71 24.5 93.81 25.1 94.34 26.17 94.54 27.23 94.54 30.23 94.1 32.63 93.57 33.5 93.18 34.77 92.69 35.77 91.87 37.1 90.56 38.63 90.02 38.63 89.54 38.9 88.33 40.7 87.01 41.7 84.98 42.63 84 43.57 84 43.9 85.17 44.03 85.56 44.37 86.04 45.17 86.33 46.03 86.33 47.3 86.19 47.7 85.75 48.23 85.07 48.63 85.07 48.83 85.8 48.83 86.58 48.37 91.38 44.57 92.4 43.37 92.74 42.63 92.74 42.3 92.21 41.83 91.97 40.83 90.9 39.37 90.95 38.83 91.29 38.37 91.67 38.17 92.45 38.23 92.99 38.63 93.37 39.17 93.67 39.9 93.67 40.83 93.37 41.63 93.47 41.97 94.25 41.23 95.8 38.03 96.63 35.63 96.63 34.5 97.11 33.7 97.11 32.03 96.92 28.77 96.63 27.97 96.72 27.7 96.67 27.1 95.8 24.43zM87.31 58.17 86.43 58.5 84.54 60.9 84.68 61.3 84.59 61.9 86.14 64.17 86.82 65.9 89.78 62.43 89.73 62.1 88.08 59.5 87.94 58.9zM92.21 20.23 91.92 21.03 91.92 21.37 93.23 23.97 93.52 24.1 93.71 23.43 94.1 23.03 94.54 22.97 94.98 23.17 94.88 22.7 93.71 21.1 92.6 20.1z',
  },
  {
    id: 'schwann-cell',
    also: 'myelin-sheath',
    d: 'M87.21 58.03 85.9 56.7 84.93 56.1 82.01 59.57 80.9 60.3 79.83 61.3 79.1 62.37 78.28 63.17 78.23 63.43 78.57 63.37 79.78 62.03 80.17 61.83 80.32 61.5 82.01 60.97 82.65 61.03 83.57 61.43 84.93 62.57 84.54 61.9 84.64 61.5 84.54 60.77 86.43 58.43 87.11 58.23zM88.13 59.1 87.99 59.17 89.78 62.1 89.83 62.43 88.81 63.5 86.87 65.97 86.97 67.77 86.82 68.17 86.43 68.57 85.95 68.23 85.85 69.9 85.66 70.37 85.75 70.63 85.95 70.57 88.18 67.43 89.59 65.77 90.7 63.97 90.56 63.23 89.88 61.83z',
  },
  {
    id: 'axon',
    d: 'M83.13 66.57 82.16 65.77 81.19 65.43 80.41 65.5 79.98 65.77 69.25 78.83 68.67 79.17 65.8 82.57 65.36 83.37 65.32 83.77 66.63 86.63 68.37 88.97 68.67 88.97 69.93 87.17 73.13 83.3 73.23 82.83 75.22 80.23 84.2 69.57 83.96 68.37zM55.46 44.37 55.36 44.5 55.36 49.43 55.46 49.57 56.19 49.17 57.69 48.97 58.18 48.7 58.57 48.1 58.81 47.23 58.76 46.17 58.52 45.43 58.03 44.9 55.85 44.63z',
  },
  {
    id: 'axon',
    also: 'myelin-sheath schwann-cell',
    d: 'M58.08 44.77 58.57 45.43 58.86 46.5 58.76 47.7 58.13 48.9 61.33 48.97 69.68 50.03 69.78 49.5 70.32 48.3 70.56 47.17 70.56 46.17 70.41 45.57zM83.47 45.9 83.18 45.1 81.14 45.7 78.62 46.1 75.56 46.17 72.74 45.9 72.89 47.1 72.84 48.37 72.35 50.1 74.98 50.17 77.55 49.97 80.75 49.43 82.79 48.83 83.47 48.43 83.57 47.5zM87.31 58.17 86.43 58.5 84.54 60.9 84.68 61.3 84.59 61.9 86.14 64.17 86.82 65.9 89.78 62.43 89.73 62.1 88.08 59.5 87.94 58.9zM91.77 40.5 91 39.77 89.93 40.97 88.42 42.23 86.53 43.57 85.46 44.1 85.41 44.23 85.85 44.77 86.29 45.83 86.33 46.9 86.48 47.03 89 45.23 92.11 42.3 92.26 41.9zM94.88 33.1 94.68 33.17 94.2 34.7 93.47 36.23 92.31 38.1 92.99 38.63 93.37 39.17 93.71 40.17 94 39.37 94.73 38.63 95.36 37.37 96.29 34.23 95.66 33.57zM95.17 28.23 95.07 30.7 95.27 31.17 94.88 32.3 95.46 32.3 95.9 32.5 96.38 33.03 96.48 32.97 96.53 30.37 96.33 28.3 96.04 28.17zM94.34 23.97 94.15 24.43 94.68 25.77 95.02 27.5 95.12 27.57 95.66 27.17 96.04 27.23 95.7 25.7 94.88 23.83zM92.06 20.63 91.92 21.23 92.11 21.23 92.45 21.57 93.67 23.37 94.3 22.97 93.33 21.57 92.45 20.77z',
  },
  {
    id: 'axon-terminal',
    d: 'M57.06 3.97 56.67 4.7 56.19 6.9 55.12 8.37 53.52 9.97 50.32 12.7 48.52 14.7 47.65 16.37 47.4 17.17 47.31 18.1 47.4 19.43 47.94 21.1 48.76 22.17 49.44 22.57 50.61 22.9 51.14 23.3 52.35 23.3 54.15 23.77 56.43 25.57 59.39 28.9 60.56 29.3 61.43 29.23 62.31 28.77 63.57 27.3 64 26.43 64.44 24.1 64.44 23.03 64.2 20.9 63.33 16.63 63.13 10.17 63.52 7.77 62.45 6.5 60.61 5.1 59.25 4.43zM90.27 12.83 89.78 12.83 89.49 13.3 89.59 14.9 88.62 13.7 88.42 13.03 88.03 13.1 87.94 13.63 88.71 14.7 88.42 15.37 87.26 13.83 86.58 12.5 86.19 12.43 85.9 12.83 85.95 13.37 86.77 13.97 87.69 15.3 87.6 15.57 87.26 15.57 87.21 15.97 88.08 15.97 88.57 16.37 89.49 17.7 89.59 18.17 89.39 18.43 88.91 18.5 87.6 17.97 86.63 16.5 86.43 16.63 86.48 17.03 86.29 17.1 85.41 16.03 84.64 14.17 84.15 14.23 83.96 14.5 83.96 14.77 84.83 16.1 85.07 16.7 83.47 16.63 83.23 16.77 83.08 17.1 83.08 17.5 83.28 17.77 85.02 17.43 86.04 17.83 86.82 18.57 86.82 18.83 86.48 19.23 85.46 19.9 84.78 20.1 84.68 20.7 84.88 20.97 85.27 20.9 85.61 20.37 86.82 19.5 87.16 19.63 87.5 19.43 87.6 19.7 87.35 21.23 87.65 21.37 87.89 21.1 87.99 19.83 88.28 19.37 88.76 19.3 89.25 19.77 89.3 20.23 88.96 20.7 87.94 21.23 88.03 21.57 88.91 21.5 88.96 21.7 88.67 21.9 86.82 24.5 86.77 24.83 87.16 25.57 87.65 25.43 87.89 25.17 89.39 22.57 89.49 22.17 89.34 21.77 89.98 20.77 90.75 20.57 91.77 21.17 92.11 20.43 91.97 19.9 92.26 19.57 92.21 19.17 91.77 19.03 91.19 19.23 91.14 19.03 91.43 18.77 91.43 18.43 91.33 18.3 90.8 18.3 90.56 17.97 90.17 15.83 90.61 15.1 90.75 14.23 90.51 13.9 90.56 13.37zM38.28 33.5 37.6 33.77 37.01 34.37 36.87 35.37 36.97 35.9 36.87 36.83 37.01 37.37 37.6 37.97 38.76 38.1 39.59 37.77 40.12 37.3 40.41 36.7 40.41 36.3 38.81 33.57zM26.19 17.43 25.8 17.57 24.83 18.9 24.64 19.5 24.68 20.17 24.88 20.7 25.22 21.17 25.7 21.5 26.58 21.43 26.72 21.23 26.82 20.5 27.35 18.9 27.31 18.43 26.87 17.83zM39.1 79.3 38.76 79.3 38.13 79.7 37.74 80.83 37.65 81.43 37.74 82.03 38.52 82.77 38.91 82.57 39.93 81.23 39.93 80.5 39.78 80.03zM3.52 78.3 2.69 78.17 2.11 78.57 1.48 80.1 1.53 80.5 2.16 81.17 2.69 81.17 3.62 79.57 3.67 78.5zM17.06 81.37 16.82 82.1 16.92 83.17 17.79 83.57 18.28 83.57 18.67 83.03 18.81 82.57 18.62 81.3 18.28 81.03 17.69 81.03zM41.38 91.9 41.14 92.1 40.95 92.63 40.95 93.23 40.75 93.9 41.19 94.57 41.67 94.63 42.26 94.3 42.65 93.83 42.74 93.1 42.65 92.77 42.26 92.37zM28.42 90.77 27.79 91.1 27.31 91.77 27.31 92.03 27.69 92.83 28.28 93.5 28.57 93.57 29.05 93.1 28.96 92.63 29 91.3 28.71 90.83zM17.06 74.7 16.87 74.57 16.33 74.63 15.46 75.5 15.41 76.03 15.85 76.83 16.38 76.77 17.16 76.03 17.26 75.17zM95.7 19.03 95.22 19.83 95.22 20.7 95.8 20.9 95.95 21.1 95.95 21.57 96.38 21.83 96.67 21.5 96.58 19.97 96.19 19.7 96.09 19.17zM33.62 82.3 33.08 82.97 33.13 84.1 33.47 84.63 33.96 84.63 34.1 84.43 34.1 83.7 34.3 82.83 34.05 82.43zM30.36 4.23 29.39 4.63 29.2 4.9 29.25 5.7 29.73 6.37 30.02 6.3 30.75 4.9 30.66 4.5zM94.88 18.43 94.49 18.3 93.86 19.3 93.86 20.03 93.96 20.17 94.44 20.23 94.83 19.7 95.02 18.9zM32.45 26.77 32.26 27.17 32.21 28.03 32.4 28.43 32.84 28.43 33.08 28.03 33.18 27.1 32.89 26.77zM94.83 15.83 94.83 16.7 94.93 16.83 95.95 16.9 96.04 16.77 96.04 16.17 95.9 15.97 95.12 15.7zM38.13 10.57 37.69 11.03 37.65 11.37 37.99 11.9 38.47 12.03 38.71 11.7 38.71 11.23 38.47 10.63zM4.98 2.9 4.73 3.37 4.73 4.1 4.93 4.43 5.22 4.5 5.41 4.1 5.46 3.17 5.32 2.9zM2.01 7.57 1.77 7.83 2.01 8.97 2.26 9.17 2.45 8.9 2.45 8.03 2.21 7.57zM0.56 2.37 0.46 2.83 1.38 3.7 1.48 3.17 1 2.43zM7.69 2.37 7.5 2.63 7.5 2.97 7.89 3.7 8.13 3.43 7.99 2.5z',
  },
  {
    id: 'axon-hillock',
    also: 'soma',
    d: 'M55.22 44.37 52.79 44.23 51.09 43.9 49.44 43.23 47.94 42.17 47.79 42.23 47.69 42.57 47.45 58.77 47.94 59.03 48.37 58.9 48.57 57.5 49.25 55.17 49.98 53.63 50.75 52.5 51.77 51.43 52.89 50.63 55.32 49.5 55.32 44.5z',
  },
  {
    id: 'node-of-ranvier',
    also: 'axon',
    d: 'M71.09 44.97 70.8 45.1 70.56 45.5 70.56 47.5 70.36 48.3 69.83 49.5 69.83 50.23 69.93 50.43 70.17 50.3 70.75 50.37 71.19 50.97 71.92 50.63 72.45 49.7 72.74 48.7 72.84 47.1 72.69 46.1 72.26 45.23zM83.76 43.9 83.28 44.63 83.62 46.9 83.52 48.43 83.81 48.97 84.2 48.5 84.88 48.83 86.14 47.7 86.29 47.3 86.29 46.03 85.8 44.77 85.27 44.17zM91.29 38.43 90.95 38.97 91 39.5 92.01 40.83 92.21 41.7 92.45 42.1 92.69 42.23 93.23 42.1 93.62 40.83 93.62 39.9 93.33 39.17 92.45 38.3 91.67 38.23zM94.73 32.57 94.73 32.97 95.51 33.37 96.14 34.03 96.48 33.9 96.43 33.17 96 32.63 95.46 32.37 95.02 32.37zM95.07 23.37 94.54 23.03 94.1 23.1 93.76 23.43 93.62 24.23 94.05 24.23 94.44 23.83 94.83 23.77zM95.02 27.83 95.17 28.17 96.19 28.17 96.48 27.9 96.29 27.5 95.85 27.23 95.27 27.43z',
  },
  {
    id: 'nucleus',
    also: 'soma',
    d: 'M24.49 50.03 23.67 52.23 23.52 55.5 24.39 58.7 25.56 60.5 30.8 59.9 32.74 59.1 33.08 56.57 32.94 54.43 34.15 53.5 34.05 50.77 32.89 50.5 31.43 48.77 29.49 47.83 27.84 47.83 26.04 48.5z',
  },
  {
    id: 'schwann-cell',
    also: 'myelin-sheath nucleus',
    d: 'M65.02 44.1 65.12 44.43 65.95 44.77 66.72 44.63 67.11 44.23 66.92 43.83 66.33 43.57 65.36 43.7zM82.4 60.97 82.4 61.1 83.52 61.5 84.3 62.1 84.49 62.03 84.64 61.5 84.54 60.97 84.05 60.57zM79.59 44.97 79.73 45.3 80.02 45.43 80.75 45.43 81.19 45.03 80.95 44.7 80.46 44.57 79.98 44.63zM90.17 40.37 89.83 40.23 89 40.77 88.86 41.17 89 41.37 89.3 41.37 89.93 40.9zM94.49 39.03 94.05 39.37 93.81 40.3 94.1 40.23 94.39 39.83 94.54 39.43zM95.12 30.9 94.73 31.23 94.59 31.63 94.68 32.1 95.02 31.7 95.22 31.17z',
  },
  {
    id: 'schwann-cell',
    also: 'nucleus',
    d: 'M80.95 62.37 81.04 62.57 81.97 62.7 83.57 63.3 83.71 63.17 83.28 62.3 82.6 61.9 81.38 61.9z',
  },
];
const EYE_HS = [
  {
    id: 'vitreous-body',
    d: 'M26.86 40.43 25.82 42.39 24.82 44.93 23.94 47.98 23.54 50.25 23.54 54.06 23.86 56.11 24.66 59.19 26.22 63.23 27.22 65.04 28.26 66.47 30.82 69.47 33.46 71.78 34.42 72.4 36.74 72.71 37.54 73.09 38.26 74.09 37.5 75.37 37.54 75.6 38.62 74.25 39.02 74.4 40.06 74.33 40.86 74.71 42.06 75.94 43.22 76.56 47.22 77.25 49.98 77.33 51.22 77.14 51.66 76.56 52.58 76.17 53.62 76.17 54.74 76.71 59.34 75.87 61.18 75.33 63.78 74.13 65.38 73.09 67.98 71.01 70.78 68.12 72.78 65.35 73.7 63.73 74.7 61.31 75.5 57.88 75.82 54.83 75.82 50.52 75.34 46.86 74.54 43.89 74.1 42.93 73.86 43.2 72.42 41.31 72.66 42.55 72.26 42.78 71.58 42.24 71.14 41.62 71.1 42.47 70.9 42.62 70.62 42.55 69.54 41.24 69.5 41.81 69.22 42.2 68.42 42.16 67.42 41.35 66.98 40.7 66.78 41.58 66.3 41.97 65.94 41.97 65.1 41.39 64.66 40.7 64.42 41.31 63.74 41.78 62.74 41.51 61.86 40.54 61.38 41.31 60.62 41.47 59.82 41.04 59.06 40 58.74 40.81 58.38 41.16 57.82 41.28 56.9 40.66 56.54 40 55.98 40.89 55.54 41.08 55.02 41.01 54.42 40.54 54.02 39.77 53.58 40.5 53.14 40.81 52.54 40.7 52.1 40.23 51.26 40.31 50.78 40.62 50.3 40.62 49.98 40.43 48.9 40.43 48.18 40.62 47.7 40.31 46.74 40.16 46.22 40.47 45.74 40.47 44.74 39.62 44.02 40.35 43.42 40.5 42.74 40.04 42.42 39.12 42.06 39.73 41.34 40.31 40.58 40.2 40.22 39.73 40.1 39.19 39.3 40.16 38.78 40.23 38.38 39.89 38.14 39 37.78 39.58 36.94 40.2 36.34 39.89 36.22 39.19 35.42 40.04 34.86 40.16 34.42 39.73 34.38 39.16 33.62 39.93 32.98 40.12 32.62 39.89 32.46 39.12 31.66 39.97 31.26 40.16 30.78 39.89 30.78 39.19 30.02 39.85 29.38 40.12 28.82 39.97 28.78 39.5 27.94 40.12 27.62 39.97 27.58 39.7z',
  },
  {
    id: 'sclera',
    d: 'M63.58 29.03 63.14 29.3 63.1 31.03 65.18 32.26 67.94 34.34 71.06 37.23 72.74 39.04 73.86 40.5 75.34 43.2 76.9 47.05 77.78 51.21 77.94 53.56 77.86 55.49 77.06 60.15 76.18 62.92 75.26 65.04 72.9 68.93 71.54 70.59 69.62 72.52 67.82 73.98 65.62 75.44 62.42 77.06 59.74 78.06 56.5 78.91 53.74 79.37 50.06 79.68 46.82 79.6 44.78 79.37 42.18 78.83 39.1 77.87 38.42 79.8 38.66 80.45 39.18 80.57 39.7 80.37 42.62 81.18 45.86 81.72 49.34 81.95 54.26 81.72 57.18 81.26 60.02 80.57 62.62 79.68 64.82 78.56 67.5 76.87 69.54 75.29 71.74 73.25 74.7 69.74 76.3 67.28 77.5 65 79.18 60.57 79.58 56.3 79.18 50.06 77.7 44.01 75.94 40.27 73.86 37.73 68.34 32.57 65.26 30.1zM36.14 28.87 34.5 29.72 32.7 31.11 25.54 37.46 24.94 39.35 22.14 43.86 20.78 46.44 20.18 48.44 19.86 50.52 19.78 55.3 20.02 57.99 20.82 61.85 22.02 65.16 23.82 68.39 26.3 71.67 30.46 75.75 32.66 77.33 33.3 77.21 34.54 75.56 31.42 73.29 28.46 70.44 25.98 67.2 23.74 63.04 22.62 60.03 21.9 57.03 21.54 54.03 21.58 51.25 21.98 48.83 22.7 46.36 23.7 43.97 25.02 41.58 27.18 38.66 29.86 35.88 33.9 32.8 36.18 31.41 36.14 30.26 36.34 29.14z',
  },
  {
    id: 'ciliary-body',
    d: 'M54.06 39.77 54.46 40.54 55.26 41.04 55.98 40.85 56.54 39.97 57.34 41.04 58.22 41.2 58.7 40.81 59.06 39.97 59.82 41.01 60.62 41.43 61.38 41.28 61.86 40.5 62.74 41.47 63.74 41.74 64.38 41.31 64.66 40.66 65.14 41.39 65.94 41.93 66.3 41.93 66.74 41.58 66.98 40.66 67.46 41.35 68.42 42.12 69.22 42.16 69.46 41.81 69.54 41.2 70.62 42.51 71.06 42.47 71.02 41.62 71.14 41.58 72.26 42.74 72.62 42.55 72.42 41.28 73.86 43.16 74.02 43.05 73.62 42.05 74.14 42.7 74.3 42.66 73.9 41.62 73.82 40.5 71.62 37.85 67.38 33.92 65.18 32.3 63.14 31.11 62.9 31.45 63.06 31.99 62.86 32.38 62.34 32.84 61.66 32.92 61.1 33.34 61.54 34.03 61.38 34.38 61.38 35.3 59.86 35.3 59.46 35.54 58.3 37.08 57.3 38 55.9 38.93zM44.58 39.62 41.86 38.04 40.66 36.77 40.1 35.73 39.62 35.34 37.46 35.3 37.38 35.15 38.34 33.99 38.46 33.19 35.94 32.18 36.38 31.91 36.02 31.45 31.14 34.88 28.98 36.77 27.86 38 27.14 39.5 26.98 40.23 27.58 39.66 27.66 39.97 27.94 40.08 28.7 39.46 28.94 40.04 29.54 40.04 30.78 39.16 30.82 39.89 31.26 40.12 31.66 39.93 32.46 39.08 32.54 39.66 32.98 40.08 33.62 39.89 34.38 39.12 34.46 39.73 34.86 40.12 35.42 40 36.22 39.16 36.38 39.89 36.94 40.16 37.74 39.58 38.1 38.96 38.42 39.89 38.78 40.2 39.3 40.12 40.02 39.16 40.42 40 40.94 40.31 41.58 40.16 42.38 39.08 42.78 40.04 43.26 40.43 44.02 40.31zM53.86 39.81 52.18 40.27 52.54 40.66 53.14 40.77 53.66 40.35zM45.14 39.85 45.74 40.43 46.22 40.43 46.5 40.23z',
  },
  {
    id: 'optic-nerve',
    d: 'M37.06 72.82 33.38 77.18 32.66 77.45 30.26 80.41 27.86 83.96 25.18 88.73 25.22 89.12 25.58 89.43 31.78 92.62 32.14 92.66 32.5 92.39 35.78 86.46 38.46 80.57 38.38 79.8 38.94 78.33 39.14 76.95 39.42 76.71 40.14 76.64 40.7 74.67 40.06 74.36 39.02 74.44 38.62 74.29 37.78 75.52 37.54 75.64 37.46 75.37 38.22 74.09 37.5 73.09z',
  },
  {
    id: 'lens',
    d: 'M60.1 34.46 59.82 33.69 59.14 33.03 55.42 32.07 53.66 31.84 53.62 32.15 45.9 32.15 45.74 31.91 40.9 32.92 39.74 33.92 39.42 34.88 41.14 37.31 42.42 38.42 43.54 39.08 44.86 39.66 46.9 40.2 50.1 40.39 53.42 39.89 56.3 38.66 58.26 37.08 59.22 35.69 59.86 35.23z',
  },
  {
    id: 'retina',
    d: 'M74.06 42.66 75.14 45.74 75.78 49.56 75.9 53.72 75.54 57.88 74.74 61.31 73.74 63.73 71.78 66.89 69.54 69.55 66.9 71.98 63.78 74.17 61.9 75.1 59.66 75.83 54.74 76.75 53.74 76.25 53.02 76.14 51.86 76.48 51.22 77.18 49.98 77.37 48.18 77.37 43.22 76.6 42.06 75.98 40.78 74.75 40.22 76.79 43.06 78.18 46.34 78.72 50.42 78.79 55.78 78.1 60.02 76.98 63.42 75.52 67.66 72.94 70.38 70.63 73.18 66.89 74.9 63.85 76.06 60.81 76.7 57.65 76.94 52.52 76.54 48.83 75.58 45.51 74.7 43.59zM26.98 39.81 25.42 42.2 24.58 43.93 23.62 46.48 22.9 49.17 22.58 51.25 22.5 53.76 22.74 56.34 23.22 58.76 24.02 61.34 25.18 64.04 27.62 67.85 29.46 69.93 31.78 72.17 32.78 72.94 34.74 73.9 35.54 74.48 36.86 72.82 34.42 72.44 33.46 71.82 30.78 69.47 29.06 67.51 27.18 65.04 26.18 63.23 25.18 60.84 24.14 57.49 23.42 53.18 23.58 49.63 24.78 44.93 25.78 42.39 26.94 40.23z',
  },
  {
    id: 'choroid',
    d: 'M73.98 40.97 73.94 41.62 74.34 42.58 74.3 42.85 75.86 46.13 76.66 49.29 76.98 52.52 76.74 57.65 76.1 60.81 74.94 63.85 73.22 66.89 70.42 70.63 67.66 72.98 63.42 75.56 60.02 77.02 56.5 77.99 53.58 78.52 50.42 78.83 46.34 78.76 43.06 78.22 40.06 76.75 39.42 76.75 39.18 76.95 39.1 77.79 42.82 78.95 46.82 79.56 51.42 79.56 56.5 78.87 60.86 77.64 64.66 75.94 67.82 73.94 70.78 71.36 72.26 69.7 73.82 67.55 75.58 64.27 77.02 60.15 77.82 55.49 77.82 51.98 77.18 48.17 75.98 44.66zM27.7 38.15 25.78 40.5 24.38 42.74 23.26 45.05 22.34 47.59 21.78 50.06 21.54 52.75 21.94 57.03 22.66 60.03 23.46 62.27 24.62 64.81 26.02 67.2 27.62 69.4 29.22 71.21 32.18 73.86 34.62 75.52 35.46 74.83 35.38 74.4 32.78 72.98 31.3 71.78 28.22 68.62 26.14 65.81 24.3 62.19 23.42 59.65 22.86 57.3 22.54 54.99 22.46 52.45 23.02 48.48 23.58 46.48 24.66 43.66 25.54 41.93 27.02 39.73z',
  },
  {
    id: 'anterior-chamber',
    d: 'M62.54 31.34 59.14 27.83 56.94 26.37 55.3 25.6 53.42 24.98 51.26 24.6 49.5 24.52 46.22 24.9 44.78 25.37 43.18 26.14 40.66 27.91 36.38 31.57 39.86 30.1 41.94 29.49 44.78 28.95 47.42 28.72 52.3 28.79 56.18 29.26 59.5 30.1z',
  },
  {
    id: 'iris',
    d: 'M35.94 32.15 37.9 32.99 38.22 32.95 38.54 33.22 45.86 31.88 46.5 31.03 47.58 30.72 49.94 30.57 51.86 30.72 53.06 31.03 53.7 31.8 56.78 32.3 59.14 32.99 61.1 33.26 61.66 32.88 62.18 32.88 62.94 32.18 63.02 31.72 60.18 30.37 56.18 29.3 52.3 28.83 47.42 28.76 44.78 28.99 41.1 29.76 38.42 30.72 36.46 31.68 36.3 32.03z',
  },
  {
    id: 'cornea',
    d: 'M36.18 28.79 36.38 29.14 36.18 30.26 36.18 31.26 36.34 31.49 40.66 27.87 43.54 25.91 46.22 24.87 48.06 24.56 49.86 24.48 53.42 24.94 55.3 25.56 56.94 26.33 59.14 27.79 62.74 31.49 63.1 30.91 63.1 29.3 63.42 28.99 63.06 28.49 60.54 26.64 56.94 24.36 53.86 23.13 51.06 22.67 47.22 22.82 44.3 23.63 41.62 24.94 38.38 27.1z',
  },
  {
    id: 'pupil',
    d: 'M45.86 32.03 53.66 32.03 53.06 31.07 51.86 30.76 49.94 30.6 47.58 30.76 46.5 31.07z',
  },
  {
    id: 'fovea',
    also: 'retina',
    d: 'M54.54 76.79 53.74 76.25 53.02 76.14 51.66 76.6 51.34 77.14 51.66 78.6 53 78.44 54.3 78.27z',
  },
];
const EAR_HS = [
  {
    id: 'auricle',
    d: 'M9.94 3.05 8.67 3.5 7.71 4.15 6.98 4.89 5.13 7.47 3.87 9.76 2.52 12.79 1.67 15.47 1.29 17.7 0.9 23.21 0.83 30.51 1.44 37.46 2.21 43.12 3.13 48.58 3.17 50.42 2.6 54.59 2.6 57.67 2.9 60.7 3.44 63.78 4.52 68.5 5.6 72.32 6.9 88.41 7.37 91.14 7.79 92.68 8.56 94.61 9.1 95.51 9.87 96.5 11.06 97.54 13.29 98.63 14.56 98.93 16.29 98.93 18.25 98.39 19.75 97.29 20.71 95.8 21.1 93.92 21.13 92.48 20.79 89.6 20.6 89.3 20.33 89.35 19.79 90.14 18.87 92.78 18.44 93.42 17.87 93.52 16.98 92.48 15.79 89.9 15.71 89 14.87 85.72 14.52 82.45 14.56 78.33 14.94 76.94 17.83 75.89 18.17 75.45 18.6 72.91 18.4 70.83 18.56 69.69 18.87 68.55 18.6 68.4 18.52 68.15 19.06 65.96 19.17 64.52 19.9 62.04 20.48 58.12 18.87 54.34 18.13 53.5 17.67 52.51 17.4 51.17 17.37 48.83 17.75 48.63 19.13 48.58 19.94 48.29 20.67 47.34 21.02 46.35 21.1 45.66 20.98 44.81 20.56 43.52 19.1 40.89 15.52 40.09 15.33 39.8 14.79 37.31 15.48 35.72 15.98 34.14 16.48 33.14 16.56 32.25 16.29 30.81 15.44 29.02 15.1 27.73 14.71 27.14 13.94 26.49 13.94 25.55 14.37 25 14.25 24.21 14.56 23.56 15.29 22.72 16.52 22.07 17.71 21.97 19.48 22.96 19.79 24.11 20.56 25.35 20.83 25.3 20.94 25.05 20.87 23.41 20.52 22.67 19.13 17.7 16.79 10.8 14.98 6.78 14.21 5.54 12.98 4.1 11.33 3.25z',
  },
  {
    id: 'external-acoustic-meatus',
    d: 'M57.67 67.55 55.94 66.16 54.37 64.32 53.33 62.69 52.44 60.65 51.9 58.32 51.83 56.58 52.13 54.69 52.67 53.6 52.56 53.3 45.37 52.11 41.79 52.81 33.25 54 25.71 54.1 19.1 53.95 18.87 54.2 20.52 58.02 19.98 61.84 19.4 64.18 19.21 64.52 19.1 65.96 18.56 68.15 18.6 68.35 18.87 68.5 19.48 67.8 24.29 68.35 28.33 68.35 31.1 67.95 32.71 67.06 35.29 66.16 42.52 64.28 44.4 64.32 47.67 64.77 57.4 67.75 57.6 67.75z',
  },
  {
    id: 'cochlea',
    d: 'M73.98 47.74 73.63 48.19 73.02 48.49 70.63 50.72 69.87 52.95 70.06 55.98 67.17 57.62 66.94 61.05 67.4 61.59 68.87 64.57 70.67 66.06 71.83 66.56 73.71 67.06 75.6 67.15 76.87 66.96 78.4 66.36 79.44 65.71 80.71 64.52 81.75 63.03 82.4 61.54 82.25 61.1 82.75 58.81 82.67 56.18 82.1 53.95 81.37 52.31 80.67 51.22 80.63 50.72 79.37 49.28 76.79 47.99 75.25 47.69z',
  },
  {
    id: 'semicircular-canals',
    d: 'M71.67 29.22 71.17 28.92 70.25 29.22 69.75 29.67 69.1 30.61 68.17 32.89 67.37 37.07 66.25 36.72 64.48 36.62 62.4 37.12 60.37 38.46 58.87 40.44 58.13 42.43 57.9 43.82 57.9 44.71 58.17 46 58.44 48.68 58.94 49.78 59.87 50.92 60.44 51.37 62.75 51.37 63.33 50.82 63.1 50.42 64.87 47.74 65.17 47.84 65.9 48.63 66.67 49.13 67.75 49.38 69.02 48.98 69.87 48.14 70.06 47.29 69.67 46.75 69.75 46.6 71.29 46.6 71.75 47.14 71.98 47.1 71.63 46.55 71.71 46.25 72.17 45.71 73.25 41.73 73.48 39.95 73.56 37.36 73.4 34.68 73.02 32.15 72.48 30.41zM67.33 40.14 67.48 42.38 67.4 42.78 65.6 42.48 62.79 42.58 61.13 43.17 60.06 44.17 59.94 44.07 60.17 42.87 60.71 41.68 61.29 40.99 62.21 40.29 63.52 39.8 64.83 39.65 67.17 39.95z',
  },
  {
    id: 'vestibulocochlear-nerve',
    d: 'M71.67 46.55 72.4 47.59 72.94 47.79 72.79 48.04 72.9 48.44 73.63 48.14 73.83 47.74 75.25 47.64 77.37 48.14 78.56 48.93 79.44 49.28 82.02 49.38 82.71 49.88 83.13 49.88 83.67 49.48 84.56 49.43 86.17 49.48 88.29 49.88 88.25 50.02 80.71 50.87 80.71 51.22 81.4 52.31 82.13 53.95 82.71 56.18 82.79 58.81 82.29 61.1 82.44 61.35 83.79 60.05 86.02 57.27 87.21 56.33 89.21 55.44 97.25 52.9 97.52 52.36 98.67 51.96 98.9 51.71 98.87 51.37 97.1 49.23 96.94 48.04 96.63 47.64 94.9 47.84 90.6 47.74 84.06 46.95 83.06 46.3 81.87 46.55 72.17 45.85 71.75 46.25z',
  },
  {
    id: 'eustachian-tube',
    d: 'M66.98 61.4 63.71 68.59 63.63 69.24 63.83 69.39 66.06 69.39 68.71 70.53 72.06 74.75 81.25 89.7 81.6 89.7 85.1 86.57 85.29 86.22 85.1 85.33 70.48 65.96 68.83 64.57 67.37 61.59 67.13 61.35z',
  },
  {
    id: 'tympanic-membrane',
    d: 'M52.71 53.2 52.71 53.6 52.17 54.69 51.94 55.73 51.9 57.87 52.48 60.65 53.37 62.69 54.87 64.92 56.1 66.26 57.6 67.35 57.75 67.85 59.21 68.3 59.6 68.3 60.67 67.85 61.33 67.06 61.71 66.06 61.9 64.82 61.9 63.78 61.75 62.19 61.13 59.81 60.17 57.57 59.13 55.88 58.02 54.44 56.63 53.15 55.71 52.71 55.63 53.05 56.63 54.94 58.94 58.42 58.83 59.16 58.56 59.51 58.33 59.56 56.44 57.42 53.17 53.25z',
  },
  {
    id: 'malleus',
    d: 'M52.25 43.12 51.56 43.92 51.33 44.71 51.29 45.51 51.6 46.95 52.17 47.99 52.44 48.88 52.6 50.02 52.67 52.86 52.75 53.05 53.17 53.2 57.94 59.16 58.48 59.51 58.87 59.01 58.87 58.32 57.06 55.73 55.56 52.95 55.67 52.51 55.48 51.91 55.63 50.57 55.44 49.98 55.44 49.43 55.98 48.04 55.98 46.95 55.79 46.2 55.37 45.36 54.67 44.46 54.63 43.52 54.52 43.37 53.44 42.92z',
  },
  {
    id: 'incus',
    d: 'M54.75 43.37 54.63 44.27 55.52 45.56 56.02 46.95 56.02 48.04 55.48 49.43 55.48 49.98 55.75 50.72 56.4 51.07 56.37 52.26 56.52 52.66 57.83 53.75 58.63 54.84 60.6 56.48 60.9 56.63 61.83 56.63 62.48 56.23 62.71 55.78 62.67 54.99 61.87 53.95 61.17 53.9 60.56 53.35 59.44 51.27 58.44 49.93 58.33 49.63 58.37 48.49 58.13 46 57.75 44.36 57.17 43.52 56.4 43.07 55.48 43.07z',
  },
  {
    id: 'vestibule',
    d: 'M71.29 46.65 69.75 46.65 70.1 47.29 69.9 48.14 69.02 49.03 67.75 49.43 66.67 49.18 65.9 48.68 65.17 47.89 64.87 47.79 63.1 50.52 63.48 50.72 64.52 50.17 65.1 50.12 67.13 51.46 67.75 52.06 67.9 53.4 66.63 54.15 66.44 54.49 67.21 57.57 70.02 55.98 69.83 52.95 70.6 50.72 72.9 48.58 72.56 47.74 72.1 47.29 71.75 47.19z',
  },
  {
    id: 'stapes',
    d: 'M67.75 52.16 67.13 51.51 65.1 50.17 64.52 50.22 63.37 50.82 62.79 51.46 62.17 54.29 62.33 54.64 62.75 54.99 65.02 55.49 66.33 54.59 66.63 54.1 67.83 53.45 67.9 53.3z',
  },
];

// Where each picture comes from. CC BY and CC BY-SA ask for this next to the picture; CC BY-SA also covers our changed copy.
const PICTURE_LICENSES = {
  pd: ['Public domain'],
  cc0: ['CC0', 'https://creativecommons.org/publicdomain/zero/1.0/'],
  by25: ['CC BY 2.5', 'https://creativecommons.org/licenses/by/2.5/'],
  by4: ['CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'],
  bysa3: ['CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0/'],
};
const VIEWS = {
  skeleton: {
    label: 'Full skeleton',
    type: 'image',
    img: 'assets/skeleton.svg',
    ratio: 0.518,
    hotspots: SKELETON_HOTSPOTS,
    note: 'Front view. The right side of the body is on the left of the picture. The person’s right palm is turned back, so the two bones of that forearm cross. The outer ankle bump is drawn slightly too high: in life it reaches lower than the inner one.',
    credit: {
      by: 'Mariana Ruiz Villarreal (LadyofHats)',
      files: ['Human skeleton front en.svg'],
      license: 'pd',
      changes: 'labels removed',
    },
  },
  heart: {
    label: 'Heart',
    type: 'image',
    img: 'assets/heart.svg',
    ratio: 0.943,
    hotspots: HEART_HS,
    note: 'Cut open, front view. The right side of the heart is on the left of the picture. Blue parts carry oxygen-poor blood, red parts oxygen-rich blood. The two red vessels on the left of the picture pass behind the blue parts next to them to reach the other side of the heart. The coronary arteries are not drawn. In life the wall of the left ventricle is about three times as thick as the wall of the right.',
    credit: {
      by: 'Wapcaplet, edited by Stanisław Skowron',
      files: ['Heart numlabels.svg'],
      license: 'bysa3',
      changes: 'cropped, numbers and pointer lines removed, recolored',
    },
  },
  'brain-lateral': {
    label: 'Brain — lateral',
    type: 'image',
    img: 'assets/brain-lateral.svg',
    ratio: 1.358,
    hotspots: BRAINLAT_HS,
    note: 'Left side of the brain. The front is on the left of the picture. The dashed lines mark borders between parts; the two in the colored area usually follow no groove in life.',
    credit: {
      by: 'Mysid, after Gray’s Anatomy plate 728, with pointer lines by Was a bee',
      files: ['Brain diagram without text.svg'],
      license: 'pd',
      changes: 'cropped, pointer lines removed, one dashed border added',
    },
  },
  'brain-sagittal': {
    label: 'Brain — sagittal',
    type: 'image',
    img: 'assets/brain-sagittal.png',
    ratio: 1.258,
    hotspots: BRAINSAG_HS,
    note: 'Cut down the middle. The front is on the left of the picture. The striped pink part is drawn from the outside, not as a cut surface. The cerebellum is left out: the folds behind the brainstem are the underside of the cerebrum.',
    credit: {
      by: 'OpenStax',
      files: ['1311 Brain Stem.jpg', '1310 Diencephalon.jpg'],
      license: 'by4',
      changes: 'the two combined and cropped, labels removed, two small areas recolored',
    },
  },
  respiratory: {
    label: 'Lungs & airways',
    type: 'image',
    img: 'assets/respiratory.svg',
    ratio: 0.946,
    hotspots: RESP_HS,
    note: 'Front view, with the head turned to the side and the nose and throat cut down the middle. The right lung is on the left of the picture. The green, yellow and blue branches in the lungs are medium-sized airways; the branches of the lobes at the back show through the lobes in front of them. The box is a close-up; the red and blue branches in it are blood vessels.',
    credit: {
      by: 'Mariana Ruiz Villarreal (LadyofHats) and Jmarchn',
      files: ['Respiratory system complete en.svg'],
      license: 'pd',
      changes: 'cropped, labels removed',
    },
  },
  kidney: {
    label: 'Kidney',
    type: 'image',
    img: 'assets/kidney.svg',
    ratio: 0.865,
    hotspots: KIDNEY_HS,
    note: 'Right kidney cut open, front view. Together the pyramids make up the medulla. The dashed line marks the opening on the inner side.',
  },
  neuron: {
    label: 'Neuron',
    type: 'image',
    img: 'assets/neuron.svg',
    ratio: 1.373,
    hotspots: NEURON_HS,
    note: 'The two large circles are close-ups. The orange and peach branches belong to other nerve cells. The long blue segments are drawn see-through, so you can see what runs inside them.',
    credit: {
      by: 'Mariana Ruiz Villarreal (LadyofHats)',
      files: ['Complete neuron cell diagram en.svg'],
      license: 'pd',
      changes: 'labels removed',
    },
  },
  eye: {
    label: 'Eye',
    type: 'image',
    img: 'assets/eye.svg',
    ratio: 0.963,
    hotspots: EYE_HS,
    note: 'Right eye cut across and seen from above. The front of the eye is at the top and the nose is on the left of the picture. The gel that fills the eye is clear in life: it looks orange here, with blood vessels, because the wall of the eye shows through it.',
    credit: {
      by: 'Rhcastilhos and Jmarchn',
      files: ['Schematic diagram of the human eye en.svg'],
      license: 'bysa3',
      changes: 'labels removed',
    },
  },
  ear: {
    label: 'Ear',
    type: 'image',
    img: 'assets/ear.svg',
    ratio: 1.291,
    hotspots: EAR_HS,
    note: 'Right ear cut open, front view.',
    credit: {
      by: 'Lars Chittka and Axel Brockmann (PLoS Biology 3(4): e137), redrawn by Inductiveload, edited by M.Komorniczak, Jmarchn and Mikael Häggström',
      files: ['Anatomy of the Human Ear blank.svg'],
      license: 'by25',
      changes: 'cropped',
    },
  },
  'muscles-anterior': {
    label: 'Muscles — front',
    type: 'image',
    img: 'assets/muscles-anterior.png',
    ratio: 0.554,
    hotspots: MUSCLE_ANT_HOTSPOTS,
    note: 'Front view. On the chest and shoulder, the right side of the body (left in the picture) shows the surface muscles; on the other side the large chest and shoulder muscles are cut away to show the layer underneath. On the face it is the other way round. The forearms, belly and legs show surface muscles on both sides. On the right of the picture, the strip at the inner edge of the upper arm is a deeper muscle, the brachialis.',
    credit: {
      by: 'OpenStax',
      files: ['1105 Anterior and Posterior Views of Muscles.jpg'],
      license: 'by4',
      changes: 'cropped, labels removed, the strips they covered redrawn',
    },
  },
  'muscles-posterior': {
    label: 'Muscles — back',
    type: 'image',
    img: 'assets/muscles-posterior.png',
    ratio: 0.504,
    hotspots: MUSCLE_POST_HOTSPOTS,
    note: 'Back view. On the back and shoulders, the right side of the body (right in the picture too) shows the surface muscles and the left side the layer underneath. The arms show surface muscles on both sides. The large muscles of the buttock and calf are cut, so only their ends are left; on the left calf the muscle underneath is cut away too. The outer thigh is drawn as bare bone: in life vastus lateralis covers it.',
    credit: {
      by: 'OpenStax',
      files: ['1105 Anterior and Posterior Views of Muscles.jpg'],
      license: 'by4',
      changes: 'cropped, labels removed, the strips they covered redrawn',
    },
  },
  skull: {
    label: 'Skull',
    type: 'image',
    img: 'assets/skull.svg',
    ratio: 0.717,
    hotspots: SKULL_HOTSPOTS,
    note: 'Front view. Not in this set: the occipital bone, the palatine bones, the vomer and the inferior nasal conchae. The wall inside the nose has no tap area.',
    credit: {
      by: 'Mariana Ruiz Villarreal (LadyofHats)',
      files: ['Human skull front bones.svg'],
      license: 'pd',
      changes: 'cropped, labels removed',
    },
  },
  spine: {
    label: 'Spine',
    type: 'image',
    img: 'assets/spine.svg',
    ratio: 0.201,
    hotspots: SPINE_HOTSPOTS,
    note: 'Side view. The front of the body is on the left. The atlas (C1) is simplified: in life it is a ring with no body and no spinous process, and the dens of the axis (C2), not drawn here, points up into it. About a quarter of the way down, two vertebrae are drawn with one shared spinous process; in life each has its own. The dashed line is a border between two parts that share one color.',
    credit: {
      by: 'mikeingram1, recolored by MJL',
      files: ['SagittalSpineVector-recolored.svg'],
      license: 'cc0',
      changes: 'one vertebra recolored, a disc that does not exist removed, one dashed border added',
    },
  },
  thorax: {
    label: 'Thorax',
    type: 'image',
    img: 'assets/thorax.svg',
    ratio: 1.013,
    hotspots: THORAX_HOTSPOTS,
    note: 'Front view. Only the front part of each rib is drawn, with bone and cartilage as one piece. The dashed lines are the borders between the three parts of the sternum. The floating ribs (11 and 12) are not shown.',
    credit: {
      by: 'Mikael Häggström, M.D.',
      files: ['Rib cage anterior.svg'],
      license: 'pd',
      changes: 'cropped, dashed borders added, front end of the sixth rib lengthened, see-through fills made solid',
    },
  },
  hand: {
    label: 'Hand & wrist',
    type: 'image',
    img: 'assets/hand.svg',
    ratio: 0.586,
    hotspots: HAND_HOTSPOTS,
    note: 'Left hand, palm side.',
    credit: {
      by: 'Mariana Ruiz Villarreal (LadyofHats), edited by Nyks, Bibi Saint-Pol and was_a_bee',
      files: ['Scheme human hand bones - no text.svg'],
      license: 'pd',
      changes: 'cropped, pointer lines removed',
    },
  },
  foot: {
    label: 'Foot & ankle',
    type: 'image',
    img: 'assets/foot.svg',
    ratio: 0.384,
    hotspots: FOOT_HOTSPOTS,
    note: 'Right foot, seen from above.',
    credit: {
      by: 'VonTasha, mario modesto, Uwe Gille and HLHJ',
      files: ['Ospied-en.svg'],
      license: 'bysa3',
      changes: 'cropped, labels removed',
    },
  },
};
const REGION_ORDER = ['skeleton', 'skull', 'spine', 'thorax', 'hand', 'foot'];
const SYSTEMS = {
  skeletal: { label: 'Skeletal', sub: 'All 206 bones', regions: REGION_ORDER },
  muscular: { label: 'Muscular', sub: 'Superficial muscles', regions: ['muscles-anterior', 'muscles-posterior'] },
  organs: {
    label: 'Organs',
    sub: 'Brain & more',
    regions: ['brain-lateral', 'brain-sagittal', 'neuron', 'heart', 'respiratory', 'kidney', 'eye', 'ear'],
  },
};

// which bone ids are quiz targets in each view (order independent)
const VIEW_BONES = {
  skeleton: [
    'skull',
    'mandible',
    'clavicle',
    'scapula',
    'sternum',
    'ribs',
    'vertebral-column',
    'humerus',
    'radius',
    'ulna',
    'hip-bone',
    'femur',
    'patella',
    'tibia',
    'fibula',
    'hand',
    'foot',
  ],
  skull: [
    'frontal',
    'parietal',
    'temporal',
    'sphenoid',
    'ethmoid',
    'nasal',
    'lacrimal',
    'zygomatic',
    'maxilla',
    'mandible',
  ],
  spine: ['atlas', 'axis', 'cervical-vertebrae', 'thoracic-vertebrae', 'lumbar-vertebrae', 'sacrum', 'coccyx'],
  thorax: ['manubrium', 'sternum-body', 'xiphoid-process', 'true-ribs', 'false-ribs'],
  hand: [
    'scaphoid',
    'lunate',
    'triquetrum',
    'pisiform',
    'trapezium',
    'trapezoid',
    'capitate',
    'hamate',
    'metacarpals',
    'hand-proximal-phalanges',
    'hand-middle-phalanges',
    'hand-distal-phalanges',
  ],
  foot: [
    'calcaneus',
    'talus',
    'navicular',
    'cuboid',
    'medial-cuneiform',
    'intermediate-cuneiform',
    'lateral-cuneiform',
    'metatarsals',
    'foot-proximal-phalanges',
    'foot-middle-phalanges',
    'foot-distal-phalanges',
  ],
  'muscles-anterior': [
    'temporalis',
    'masseter',
    'sternocleidomastoid',
    'trapezius',
    'deltoid',
    'pectoralis-major',
    'serratus-anterior',
    'biceps-brachii',
    'triceps-brachii',
    'brachioradialis',
    'forearm-flexors',
    'rectus-abdominis',
    'external-oblique',
    'iliopsoas',
    'tensor-fasciae-latae',
    'sartorius',
    'rectus-femoris',
    'vastus-lateralis',
    'vastus-medialis',
    'adductor-longus',
    'gracilis',
    'tibialis-anterior',
    'fibularis-longus',
  ],
  'muscles-posterior': [
    'sternocleidomastoid',
    'trapezius',
    'deltoid',
    'infraspinatus',
    'teres-major',
    'latissimus-dorsi',
    'triceps-brachii',
    'forearm-extensors',
    'gluteus-medius',
    'gluteus-maximus',
    'biceps-femoris',
    'semitendinosus',
    'semimembranosus',
    'adductor-magnus',
    'gastrocnemius',
    'soleus',
    'calcaneal-tendon',
    'fibularis-longus',
  ],
  heart: [
    'right-atrium',
    'right-ventricle',
    'left-atrium',
    'left-ventricle',
    'aorta',
    'pulmonary-trunk',
    'superior-vena-cava',
    'inferior-vena-cava',
    'pulmonary-arteries',
    'pulmonary-veins',
    'apex',
  ],
  'brain-lateral': [
    'frontal-lobe',
    'parietal-lobe',
    'temporal-lobe',
    'occipital-lobe',
    'cerebellum',
    'pons',
    'medulla',
    'precentral-gyrus',
    'postcentral-gyrus',
    'central-sulcus',
    'lateral-sulcus',
  ],
  'brain-sagittal': [
    'corpus-callosum',
    'thalamus',
    'hypothalamus',
    'pituitary-gland',
    'midbrain',
    'pons',
    'medulla',
    'fornix',
    'pineal-gland',
    'cingulate-gyrus',
    'corpora-quadrigemina',
  ],
  respiratory: [
    'larynx',
    'trachea',
    'right-main-bronchus',
    'left-main-bronchus',
    'right-upper-lobe',
    'right-middle-lobe',
    'right-lower-lobe',
    'left-upper-lobe',
    'left-lower-lobe',
    'bronchioles',
    'diaphragm',
  ],
  kidney: [
    'renal-cortex',
    'renal-pyramid',
    'renal-column',
    'renal-pelvis',
    'major-calyx',
    'minor-calyx',
    'ureter',
    'renal-artery',
    'renal-vein',
    'renal-capsule',
    'renal-hilum',
  ],
  neuron: [
    'dendrites',
    'soma',
    'nucleus',
    'axon-hillock',
    'axon',
    'myelin-sheath',
    'node-of-ranvier',
    'axon-terminal',
    'schwann-cell',
  ],
  eye: [
    'cornea',
    'iris',
    'pupil',
    'lens',
    'retina',
    'optic-nerve',
    'sclera',
    'choroid',
    'vitreous-body',
    'ciliary-body',
    'fovea',
    'anterior-chamber',
  ],
  ear: [
    'auricle',
    'external-acoustic-meatus',
    'tympanic-membrane',
    'malleus',
    'incus',
    'stapes',
    'cochlea',
    'semicircular-canals',
    'vestibule',
    'eustachian-tube',
    'vestibulocochlear-nerve',
  ],
};

// Structures that were once quiz targets but are not drawn in the picture. Saved runs may still name them.
const RETIRED_TARGETS = {
  skull: ['vomer', 'inferior-nasal-concha'],
  thorax: ['floating-ribs'],
  'brain-sagittal': ['cerebellum'],
  heart: ['lad-artery', 'right-coronary-artery'],
  kidney: ['renal-medulla'],
  'muscles-anterior': ['gastrocnemius'],
  'muscles-posterior': ['erector-spinae', 'iliotibial-tract'],
};

// Some structures have different descriptions in different atlas views. Keep their
// stable IDs and generic fallback while retaining each view's authored explanation.
const BONE_VIEW_META = {};

/* ---------- state ---------- */
let anat = null;
let anatMode = 'explore';
let anatSystem = 'skeletal';
const ANAT_STORE = StudyStorage.read('cs-anat', {});
const ANAT_RUNS = StudyStorage.read('cs-anat-runs-v1', { sessions: {}, history: [] });
const anatObject = value => value && typeof value === 'object' && !Array.isArray(value);
function validAnatRun(run) {
  const known = id => VIEW_BONES[run.view].includes(id) || RETIRED_TARGETS[run.view]?.includes(id);
  if (
    !anatObject(run) ||
    !VIEWS[run.view] ||
    !['find', 'name'].includes(run.mode) ||
    !Array.isArray(run.queue) ||
    !run.queue.length ||
    new Set(run.queue).size !== run.queue.length ||
    !run.queue.every(known) ||
    !anatObject(run.metadata) ||
    !run.queue.every(id => anatObject(run.metadata[id]) && typeof run.metadata[id].name === 'string') ||
    !Array.isArray(run.answers) ||
    run.answers.length > run.queue.length ||
    !Array.isArray(run.orders) ||
    !Number.isInteger(run.idx) ||
    run.idx < 0 ||
    run.idx > run.queue.length ||
    run.idx > run.answers.length ||
    run.answers.length > run.idx + 1 ||
    (run.done && !run.completedAt) ||
    (run.completedAt && run.answers.length !== run.queue.length) ||
    !Number.isFinite(run.startedAt) ||
    (run.completedAt != null && !Number.isFinite(run.completedAt))
  )
    return false;
  return (
    run.answers.every(
      (answer, index) =>
        answer &&
        answer.target === run.queue[index] &&
        known(answer.selected) &&
        typeof answer.correct === 'boolean' &&
        answer.correct === (answer.selected === answer.target) &&
        Number.isFinite(answer.at)
    ) &&
    run.orders.every(
      (order, index) =>
        Array.isArray(order) &&
        new Set(order).size === order.length &&
        order.includes(run.queue[index]) &&
        order.every(id => run.queue.includes(id))
    )
  );
}
if (
  !anatObject(ANAT_STORE) ||
  Object.values(ANAT_STORE).some(value => !anatObject(value)) ||
  !anatObject(ANAT_RUNS) ||
  !anatObject(ANAT_RUNS.sessions) ||
  !Array.isArray(ANAT_RUNS.history) ||
  Object.entries(ANAT_RUNS.sessions).some(([key, run]) => !validAnatRun(run) || key !== `${run.view}:${run.mode}`) ||
  ANAT_RUNS.history.some(run => !validAnatRun(run))
)
  StudyStorage.sessionFailed();
StudyStorage.watch('cs-anat', () => ANAT_STORE);
StudyStorage.watch('cs-anat-runs-v1', () => ANAT_RUNS);
function saveAnat() {
  return StudyStorage.write('cs-anat', ANAT_STORE);
}
function saveAnatRun() {
  return StudyStorage.write('cs-anat-runs-v1', ANAT_RUNS);
}
function bestFor(view, mode) {
  const best = ANAT_STORE[view]?.[mode];
  // Some views list fewer structures than they used to, so an old best can be above today's total.
  return best == null ? null : Math.min(best, VIEW_BONES[view].length);
}
function anatMeta(id) {
  return anat?.metadata?.[id] || BONE_VIEW_META[anat?.view]?.[id] || BONE_META[id];
}
function anatUrl(view, mode) {
  const url = new URL(sectionUrl('anatomy'), location.origin);
  if (view) {
    url.searchParams.set('region', view);
    url.searchParams.set('mode', mode);
  } else {
    url.searchParams.set('system', anatSystem);
    url.searchParams.set('mode', anatMode);
  }
  if (url.pathname + url.search !== location.pathname + location.search)
    history.pushState({}, '', url.pathname + url.search);
}
function anatHome() {
  anatUrl();
  return renderAnatomy();
}

async function loadBones() {
  if (BONE_META.__loaded) return;
  const records = [];
  for (const file of ['data/bones.json', 'data/muscles.json', 'data/organs.json']) {
    const r = await fetch(file);
    if (!r.ok) throw new Error('Anatomy structure descriptions did not download');
    const arr = await r.json();
    if (!Array.isArray(arr) || arr.some(b => !anatObject(b) || typeof b.id !== 'string' || typeof b.name !== 'string'))
      throw new Error('Anatomy descriptions are invalid');
    records.push(...arr);
  }
  for (const b of records) {
    const m = BONE_META[b.id];
    if (m) {
      m.latin = b.latin || m.latin;
      m.blurb = b.blurb || m.blurb;
      m.pearl = b.pearl || m.pearl;
      if (typeof b.paired === 'boolean') m.paired = b.paired;
    } else
      BONE_META[b.id] = {
        name: b.name,
        latin: b.latin,
        paired: b.paired,
        blurb: b.blurb,
        pearl: b.pearl,
        region: b.region,
      };
    if (typeof b.view === 'string') (BONE_VIEW_META[b.view] ||= {})[b.id] = { ...BONE_META[b.id] };
  }
  BONE_META.__loaded = true;
}

function shuffle(a) {
  const x = a.slice();
  for (let i = x.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [x[i], x[j]] = [x[j], x[i]];
  }
  return x;
}

// figure element for a view (image+hotspots or inline svg). idAttr adds id="fig".
function creditEl({ credit }) {
  if (!credit) return 'Picture: drawn for Cortex Medical Academy.';
  const [license, url] = PICTURE_LICENSES[credit.license];
  const link = (href, text) => `<a href="${esc(href)}" target="_blank" rel="noopener">${esc(text)}</a>`;
  const titles = credit.files.map(file =>
    link(
      `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replaceAll(' ', '_'))}`,
      file.replace(/\.\w+$/, '')
    )
  );
  return `Picture: ${esc(credit.by)}, ${titles.join(' and ')}, Wikimedia Commons. ${url ? link(url, license) : license}. Changed: ${esc(credit.changes)}.${
    credit.license === 'bysa3' ? ' This changed picture is shared under the same license.' : ''
  }`;
}
function figEl(v, idAttr) {
  const id = idAttr ? ' id="fig"' : '';
  if (v.type === 'image') {
    const shapes = v.hotspots
      .map(h => {
        const a = `class="bone hot" data-bone="${h.id}"${h.also ? ` data-also="${h.also}"` : ''}${h.route ? ` data-route="${h.route}"` : ''} vector-effect="non-scaling-stroke"`;
        // The browser shows a <title> on hover, which would give away the quiz answers.
        const tip = anat.mode === 'explore' ? `<title>${esc((BONE_META[h.id] || {}).name || h.id)}</title>` : '';
        return h.d
          ? `<path ${a} d="${h.d}">${tip}</path>`
          : `<polygon ${a} points="${h.points.map(p => p.join(',')).join(' ')}">${tip}</polygon>`;
      })
      .join('');
    return `<div${id} class="anat-img" style="--r:${v.ratio}"><img src="${v.img}" alt="${esc(v.label)}" draggable="false"><svg class="hot-layer" viewBox="0 0 100 100" preserveAspectRatio="none">${shapes}</svg></div>`;
  }
  return `<svg${id} viewBox="${v.viewBox}" preserveAspectRatio="xMidYMid meet">${v.svg}</svg>`;
}
function thumbEl(v) {
  if (v.type === 'image') return `<span class="rc-svg rc-img"><img src="${v.img}" alt=""></span>`;
  return `<span class="rc-svg"><svg viewBox="${v.viewBox}" preserveAspectRatio="xMidYMid meet">${v.svg}</svg></span>`;
}

/* ---------- render: region/mode picker ---------- */

async function renderAnatomy() {
  if (typeof stopTimer === 'function') stopTimer();
  if (typeof session !== 'undefined') session = null;
  const requestedUrl = location.pathname + location.search;
  await AcademyLessons.load('anatomy', 'data/anatomy-foundations.json?v=5');
  if (StudyStorage.paused || location.pathname !== '/anatomy' || location.pathname + location.search !== requestedUrl)
    return;
  if (AcademyLessons.fromUrl('anatomy', renderAnatomy)) {
    anatLessonsBound = true;
    return;
  }
  const params = new URLSearchParams(location.search);
  if (typeof AnatomyGame !== 'undefined' && params.has('game')) {
    try {
      if (await AnatomyGame.fromUrl()) return;
    } catch {
      // The page below still opens, and offers the download again.
    }
    if (location.pathname !== '/anatomy' || location.pathname + location.search !== requestedUrl) return;
  }
  if (Object.hasOwn(SYSTEMS, params.get('system'))) anatSystem = params.get('system');
  if (['explore', 'find', 'name'].includes(params.get('mode'))) anatMode = params.get('mode');
  let atlasError = false;
  try {
    await loadBones();
  } catch {
    atlasError = true;
  }
  if (location.pathname !== '/anatomy' || location.pathname + location.search !== requestedUrl) return;
  if (Object.hasOwn(VIEWS, params.get('region')) && !atlasError) return startAnat(params.get('region'), anatMode);

  const sys = SYSTEMS[anatSystem];
  const root = el(`<div></div>`);
  root.appendChild(topbar('anatomy'));
  const main = el(`<main class="panel anat-home">
    <div class="hero"><h1>Anatomy &amp; Physiology.</h1><p class="sub">See where each part is, then learn how it works. Play the game, explore the atlas or follow the lessons.</p></div>
    <div id="ag-slot"></div>
    <section class="anat-atlas" aria-labelledby="anat-atlas-title">
    <h2 id="anat-atlas-title">Explore the atlas</h2>
    <p class="anat-modehint">Sixteen pictures you can click, from the whole skeleton to a single neuron. The descriptions have not been reviewed by an outside expert yet.</p>
    ${atlasError ? '<p role="status">Atlas descriptions did not download. Your saved work is kept.</p><button class="btn" id="anat-retry">Retry atlas download</button>' : ''}
    <div class="ctl"><span class="label">System</span>
      <div class="modes" id="asys">
        ${Object.entries(SYSTEMS)
          .map(
            ([k, s]) =>
              `<button class="mode ${k === anatSystem ? 'active' : ''}" data-asys="${k}">${esc(s.label)}</button>`
          )
          .join('')}
      </div>
    </div>
    <div class="ctl" style="margin-top:18px"><span class="label">Mode</span>
      <div class="modes" id="amode">
        <button class="mode ${anatMode === 'explore' ? 'active' : ''}" data-amode="explore">Explore</button>
        <button class="mode ${anatMode === 'find' ? 'active' : ''}" data-amode="find">Find it</button>
        <button class="mode ${anatMode === 'name' ? 'active' : ''}" data-amode="name">Name it</button>
      </div>
    </div>
    <p class="anat-modehint" id="amh"></p>
    <div class="region-grid"></div>
    <p class="anat-credit">Pictures come from Wikimedia Commons (public domain, CC0, CC BY and CC BY-SA) or were drawn for Cortex. Open a region to see its maker, source and license.</p>
    </section>
    ${AcademyLessons.catalog('anatomy')}
  </main>`);
  if (typeof AnatomyGame !== 'undefined') main.querySelector('#ag-slot').replaceWith(AnatomyGame.home(atlasError));

  const hints = {
    explore: 'Choose a structure on the diagram or in the text list to read about it.',
    find: 'We name a structure; you click it on the diagram.',
    name: 'We highlight a structure; you pick its name from four choices.',
  };
  const amh = main.querySelector('#amh');
  amh.textContent = hints[anatMode];

  const rg = main.querySelector('.region-grid');
  sys.regions.forEach(key => {
    const v = VIEWS[key];
    const n = VIEW_BONES[key].length;
    const fb = bestFor(key, 'find'),
      nb = bestFor(key, 'name');
    const best = Math.max(fb ?? -1, nb ?? -1);
    const label = anatSystem === 'muscular' ? 'muscles' : anatSystem === 'organs' ? 'parts' : 'structures';
    const bestTxt = best >= 0 ? `BEST ${best}/${n}${best === n ? ' &#9733;' : ''}` : `${n} ${label}`;
    const card = el(`<button class="rcard">
      ${thumbEl(v)}
      <span class="rc-meta"><span class="rc-name">${esc(v.label)}</span><span class="rc-count">${bestTxt}</span></span>
    </button>`);
    card.disabled = atlasError;
    card.addEventListener('click', () => startAnat(key, anatMode));
    rg.appendChild(card);
  });

  main.querySelectorAll('#asys .mode').forEach(b =>
    b.addEventListener('click', () => {
      if (anatSystem === b.dataset.asys) return;
      anatSystem = b.dataset.asys;
      anatHome();
    })
  );
  main.querySelectorAll('#amode .mode').forEach(b =>
    b.addEventListener('click', () => {
      anatMode = b.dataset.amode;
      main.querySelectorAll('#amode .mode').forEach(x => x.classList.toggle('active', x === b));
      amh.textContent = hints[anatMode];
      anatUrl();
    })
  );
  AcademyLessons.bind(main, 'anatomy', renderAnatomy);
  anatLessonsBound = true;
  const retry = main.querySelector('#anat-retry');
  if (retry) retry.onclick = renderAnatomy;
  root.appendChild(main);
  setView(root);
}

/* ---------- render: a region game ---------- */

function startAnat(view, mode, restart = false) {
  if (StudyStorage.paused || !VIEWS[view] || !['explore', 'find', 'name'].includes(mode)) return;
  anatSystem = Object.keys(SYSTEMS).find(system => SYSTEMS[system].regions.includes(view)) || anatSystem;
  const bones = VIEW_BONES[view].filter(id => BONE_META[id]);
  if (mode === 'explore') anat = { view, mode, queue: [], idx: 0, correct: 0, done: false };
  else {
    const key = `${view}:${mode}`,
      prior = ANAT_RUNS.sessions[key];
    // Start again when an unfinished run asks for a structure the picture no longer covers,
    // or still holds the card texts from before the December 2026 corrections.
    const stuck =
      prior &&
      !prior.completedAt &&
      (prior.startedAt < Date.UTC(2026, 11, 24) || !prior.queue.every(id => VIEW_BONES[view].includes(id)));
    if (prior && !restart && !stuck) anat = prior;
    else {
      if (prior) ANAT_RUNS.history = [...ANAT_RUNS.history, prior].slice(-50);
      anat = {
        view,
        mode,
        queue: shuffle(bones),
        idx: 0,
        correct: 0,
        done: false,
        answers: [],
        orders: [],
        startedAt: Date.now(),
        metadata: Object.fromEntries(bones.map(id => [id, { ...(BONE_VIEW_META[view]?.[id] || BONE_META[id]) }])),
      };
      ANAT_RUNS.sessions[key] = anat;
      if (!saveAnatRun()) return;
    }
    anat.correct = anat.answers.filter(answer => answer.correct).length;
  }
  anatUrl(view, mode);
  renderAnatView();
}

function renderAnatView() {
  const v = VIEWS[anat.view];
  const total = anat.queue.length;
  const root = el(`<div>
    <header class="topbar">
      <div class="side"><button class="backbtn" id="back">&larr; Regions</button></div>
      <div class="center"><span class="topstat">${esc(v.label).toUpperCase()} &middot; ${anat.mode.toUpperCase()}</span></div>
      <div class="side right"><span class="topstat" id="ascore">${anat.mode === 'explore' ? '' : `${anat.correct} / ${total}`}</span></div>
    </header>
    <main class="anat-stage">
      <div class="anat-prompt" id="prompt" tabindex="-1"></div>
      <div class="anat-figure ${v.type === 'image' ? 'is-image' : ''}">${figEl(v, true)}</div>
      <div class="anat-foot" id="foot"></div>
      <p class="anat-modehint">${esc(v.note)}<span class="anat-pinch"> Pinch to zoom in on small parts.</span></p>
      ${
        anat.mode === 'explore'
          ? `<nav class="anat-text-list" aria-label="Structures in this region">${VIEW_BONES[anat.view]
              .filter(id => BONE_META[id])
              .map(id => `<button class="btn" data-structure="${id}">${esc(BONE_META[id].name)}</button>`)
              .join('')}</nav>`
          : ''
      }
      <p class="anat-credit">${creditEl(v)}</p>
    </main>
  </div>`);
  root.querySelector('#back').addEventListener('click', anatHome);
  root.querySelectorAll('[data-structure]').forEach(
    button =>
      (button.onclick = () => {
        clearStates();
        boneEls(button.dataset.structure).forEach(shape => shape.classList.add('found'));
        showInfo(
          button.dataset.structure,
          VIEWS[anat.view].hotspots?.find(shape => shape.id === button.dataset.structure)?.route
        );
        document.getElementById('foot').scrollIntoView({ block: 'nearest' });
      })
  );

  const fig = root.querySelector('#fig');
  const exploreMode = anat.mode === 'explore';
  fig.querySelectorAll('.bone').forEach((b, i) => {
    b.setAttribute('tabindex', '0');
    b.setAttribute('role', 'button');
    const meta = anatMeta(b.dataset.bone);
    b.setAttribute('aria-label', exploreMode && meta ? meta.name : `Region ${i + 1}`);
    b.addEventListener('click', () => onBoneClick(b));
    b.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onBoneClick(b);
      }
    });
  });

  // hover name labels (Explore only — would spoil quizzes)
  if (anat.mode === 'explore') {
    const chip = el('<div class="bone-chip" style="display:none"></div>');
    root.appendChild(chip);
    fig.querySelectorAll('.bone').forEach(b => {
      b.addEventListener('mouseenter', () => {
        const m = BONE_META[b.dataset.bone];
        if (m) {
          chip.textContent = m.name;
          chip.style.display = 'block';
        }
      });
      b.addEventListener('mousemove', e => {
        chip.style.left = e.clientX + 'px';
        chip.style.top = e.clientY - 16 + 'px';
      });
      b.addEventListener('mouseleave', () => {
        chip.style.display = 'none';
      });
    });
  }

  setView(root);
  if (anat.mode === 'explore') setExplorePrompt();
  else if (anat.completedAt) finishAnat();
  else nextQuiz();
}

function boneEls(id) {
  return [...document.querySelectorAll(`#fig .bone[data-bone="${id}"]`)];
}
function clearStates() {
  document
    .querySelectorAll('#fig .bone')
    .forEach(b => b.classList.remove('correct', 'wrong', 'target', 'dim', 'found'));
}

function setExplorePrompt() {
  document.getElementById('prompt').innerHTML =
    `<span class="anat-q">Explore</span><span class="anat-sub">Choose a structure on the diagram or in the text list.</span>`;
  document.getElementById('foot').innerHTML = '';
}

function onBoneClick(node) {
  const route = node.dataset.route;
  const id = node.dataset.bone;

  if (anat.mode === 'explore') {
    if (route && (!id || !BONE_META[id])) {
      startAnat(route, 'explore');
      return;
    }
    clearStates();
    boneEls(id).forEach(e => e.classList.add('found'));
    showInfo(id, route);
    return;
  }
  if (anat.done || StudyStorage.paused || anat.answers[anat.idx]) return;
  // quiz: find-it — must click the prompted bone
  if (anat.mode === 'find') {
    const target = anat.queue[anat.idx];
    if (route && !id) return; // ignore pure routing shapes during quiz
    // A tap on a part is right for the larger structure it belongs to as well.
    const hit = id === target || Boolean(node.dataset.also?.split(' ').includes(target));
    boneEls(target).forEach(e => e.classList.add(hit ? 'correct' : 'target'));
    if (!hit && id) boneEls(id).forEach(e => e.classList.add('wrong'));
    lockAndAdvance(hit, target, false, hit ? target : id);
  }
}

function showInfo(id, route) {
  const m = anatMeta(id);
  const foot = document.getElementById('foot');
  if (!m) {
    foot.innerHTML = '';
    return;
  }
  foot.innerHTML = `<div class="anat-info">
    <div class="ai-head"><span class="ai-name">${esc(m.name)}</span><span class="ai-latin">${esc(m.latin || '')}</span></div>
    <p class="ai-blurb">${esc(m.blurb || '')}</p>
    ${m.pearl ? `<p class="ai-pearl"><span>PEARL</span> ${esc(m.pearl)}</p>` : ''}
    ${route ? `<button class="btn ai-route" data-route="${route}">Open ${esc(VIEWS[route].label)} &rarr;</button>` : ''}
  </div>`;
  const rb = foot.querySelector('.ai-route');
  if (rb) rb.addEventListener('click', () => startAnat(route, 'explore'));
  document.getElementById('prompt').innerHTML =
    `<span class="anat-q">Explore</span><span class="anat-sub">Choose a structure on the diagram or in the text list.</span>`;
}

// A structure the highlighted part also counts as is a true name for it, so it is never offered as a wrong answer.
function nameChoices(id) {
  const also = (VIEWS[anat.view].hotspots || []).filter(h => h.id === id).flatMap(h => (h.also || '').split(' '));
  return shuffle([id, ...shuffle(anat.queue.filter(x => x !== id && !also.includes(x))).slice(0, 3)]);
}

function nextQuiz() {
  clearStates();
  if (anat.idx >= anat.queue.length) {
    finishAnat();
    return;
  }
  const id = anat.queue[anat.idx];
  const m = anatMeta(id);
  document.getElementById('foot').innerHTML = '';

  if (anat.mode === 'find') {
    document.getElementById('prompt').innerHTML =
      `<span class="anat-q">Find: <b>${esc(m.name)}</b></span><span class="anat-sub">Click it on the diagram.</span>`;
  } else {
    // name-it
    boneEls(id).forEach(e => e.classList.add('target'));
    document.querySelectorAll('#fig .bone').forEach(b => {
      if (b.dataset.bone !== id) b.classList.add('dim');
    });
    if (!anat.orders[anat.idx]) {
      anat.orders[anat.idx] = nameChoices(id);
      if (!saveAnatRun()) return;
    }
    const opts = anat.orders[anat.idx];
    document.getElementById('prompt').innerHTML = `<span class="anat-q">Name the highlighted structure</span>`;
    const foot = document.getElementById('foot');
    foot.innerHTML = `<div class="anat-opts">${opts.map((o, i) => `<button class="opt" data-pick="${o}"><span class="key">${'ABCD'[i]}</span><span>${esc(anatMeta(o).name)}</span></button>`).join('')}</div>`;
    foot.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => pickName(b.dataset.pick, id)));
  }
  const saved = anat.answers[anat.idx];
  if (saved) {
    document.querySelectorAll('#fig .bone').forEach(shape => shape.classList.remove('dim'));
    document.querySelectorAll('.anat-opts .opt').forEach(button => {
      button.disabled = true;
      button.classList.toggle('correct', button.dataset.pick === id);
      button.classList.toggle('wrong', button.dataset.pick === saved.selected && !saved.correct);
    });
    boneEls(id).forEach(shape => shape.classList.add('correct'));
    lockAndAdvance(saved.correct, id, anat.mode === 'name', saved.selected);
  } else {
    document.getElementById('prompt').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

function pickName(pick, id) {
  if (anat.done || StudyStorage.paused || anat.answers[anat.idx]) return;
  const hit = pick === id;
  document.querySelectorAll('#fig .bone').forEach(b => b.classList.remove('dim'));
  boneEls(id).forEach(e => {
    e.classList.remove('target');
    e.classList.add('correct');
  });
  document.querySelectorAll('.anat-opts .opt').forEach(b => {
    b.disabled = true;
    if (b.dataset.pick === id) b.classList.add('correct');
    else if (b.dataset.pick === pick) b.classList.add('wrong');
  });
  lockAndAdvance(hit, id, true, pick);
}

function lockAndAdvance(hit, id, keepOpts, selected) {
  if (!anat.answers[anat.idx]) {
    anat.answers[anat.idx] = { target: id, selected, correct: hit, at: Date.now() };
    anat.correct = anat.answers.filter(answer => answer.correct).length;
    if (!saveAnatRun()) return;
  }
  const sc = document.getElementById('ascore');
  if (sc) sc.textContent = `${anat.correct} / ${anat.queue.length}`;
  const m = anatMeta(id);
  const foot = document.getElementById('foot');
  const verdict = `<div class="anat-verdict ${hit ? 'good' : 'bad'}">
    <span class="v-tag">${hit ? 'CORRECT' : 'ANSWER'}</span>
    <span class="v-name">${esc(m.name)}</span>
    ${m.pearl ? `<span class="v-pearl">${esc(m.pearl)}</span>` : ''}
    <button class="btn btn-solid" id="anext">${anat.idx + 1 >= anat.queue.length ? 'Results' : 'Next'} &rarr;</button>
  </div>`;
  if (keepOpts) foot.insertAdjacentHTML('beforeend', verdict);
  else foot.innerHTML = verdict;
  const nb = document.getElementById('anext');
  nb.addEventListener('click', () => {
    if (StudyStorage.paused || !anat.answers[anat.idx]) return;
    anat.idx++;
    if (saveAnatRun()) nextQuiz();
  });
  nb.focus();
}

function finishAnat() {
  if (StudyStorage.paused || anat.answers.length !== anat.queue.length) return;
  anat.done = true;
  anat.completedAt ||= Date.now();
  if (!saveAnatRun()) return;
  const total = anat.queue.length;
  const pct = Math.round((100 * anat.correct) / total);
  // Keep legacy best scores; the full first-answer record is stored separately.
  if (!ANAT_STORE[anat.view]) ANAT_STORE[anat.view] = {};
  const prev = ANAT_STORE[anat.view][anat.mode] ?? -1;
  if (anat.correct > prev) ANAT_STORE[anat.view][anat.mode] = anat.correct;
  if (!saveAnat()) return;
  clearStates();
  document.getElementById('prompt').innerHTML = '';
  document.getElementById('foot').innerHTML = `<div class="anat-results">
    <span class="label">${esc(VIEWS[anat.view].label)} &middot; ${anat.mode === 'find' ? 'Find it' : 'Name it'}</span>
    <div class="score">${String(anat.correct).padStart(2, '0')}<span class="of">/${String(total).padStart(2, '0')}</span></div>
    <div class="anat-pct">${pct}%</div>
    <p>First answers in this exercise. Completed ${esc(new Date(anat.completedAt).toLocaleString())}. This is not a measure of lasting mastery.</p>
    <div class="endbtns">
      <button class="btn btn-solid" id="again">Retry region</button>
      <button class="btn" id="explore2">Explore it</button>
      <button class="btn" id="regions">All regions</button>
    </div>
  </div>`;
  document.getElementById('again').addEventListener('click', () => startAnat(anat.view, anat.mode, true));
  document.getElementById('explore2').addEventListener('click', () => startAnat(anat.view, 'explore'));
  document.getElementById('regions').addEventListener('click', anatHome);
}

// Once the foundation course is bound, AcademyLessons re-renders this page itself after a save recovery.
let anatLessonsBound = false;
window.addEventListener('study-storage-recovered', () => {
  if (location.pathname === '/anatomy' && !anatLessonsBound && !new URLSearchParams(location.search).has('lesson'))
    renderAnatomy();
});

window.renderAnatomy = renderAnatomy;
