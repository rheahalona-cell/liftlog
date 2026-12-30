window.LIFTLOG_SEED = {
  version: 1,
  rampGuide: {
    'Week 1': '2 sets/lift · ~3 RIR (re-groove form, check right hip & C6)',
    'Week 2': '3 sets main / 2 aux · 2–3 RIR (build work capacity)',
    'Week 3': 'Full prescribed sets · 2 RIR (begin modest weight jumps)',
    'Week 4+': 'Full sets · 1–2 RIR (+2.5–5 lb upper / +5–10 lb lower at top of range)'
  },
  locations: ['All', 'Commercial Gym', 'Dumbbells / Home', 'TRX / Bodyweight'],

  exercises: {
    // === UPPER A ===
    bb_bench: {
      id: 'bb_bench',
      name: 'Barbell Bench Press',
      category: 'Upper',
      unit: 'Total (bar + plates)',
      isBarbell: true,
      locations: ['Commercial Gym'],
      defaultRestSec: 90,
      defaultReps: '8-10',
      cues: 'Keep head resting flat on the bench with zero chin thrust. Tuck elbows ~45° from ribs to protect C6 and shoulders.',
      baseline: { weight: 105, display: '105 lb (3×4, then 100×4)', status: 'Recorded (Jun/Jul)', est1rm: 119 },
      swaps: ['db_bench', 'machine_chest_press', 'trx_chest_press', 'pushup_incline']
    },
    db_bench: {
      id: 'db_bench',
      name: 'Dumbbell Bench Press',
      category: 'Upper',
      unit: 'Per hand',
      isBarbell: false,
      locations: ['Commercial Gym', 'Dumbbells / Home'],
      defaultRestSec: 90,
      defaultReps: '8-10',
      cues: 'Flat or 15° incline. Neutral or 45° grip; keep neck neutral and relaxed flat against the bench.',
      swaps: ['bb_bench', 'machine_chest_press', 'db_floor_press', 'pushup_incline']
    },
    machine_chest_press: {
      id: 'machine_chest_press',
      name: 'Machine Chest Press',
      category: 'Upper',
      unit: 'Machine stack',
      isBarbell: false,
      locations: ['Commercial Gym'],
      defaultRestSec: 90,
      defaultReps: '8-12',
      cues: 'Adjust seat so handles align mid-chest; keep head relaxed back against the pad.',
      swaps: ['bb_bench', 'db_bench', 'trx_chest_press']
    },
    db_floor_press: {
      id: 'db_floor_press',
      name: 'DB Floor Press',
      category: 'Upper',
      unit: 'Per hand',
      isBarbell: false,
      locations: ['Commercial Gym', 'Dumbbells / Home'],
      defaultRestSec: 90,
      defaultReps: '8-12',
      cues: 'Great travel/home substitute; rest head comfortably on floor and lightly tap triceps down.',
      swaps: ['db_bench', 'pushup_incline', 'trx_chest_press']
    },
    trx_chest_press: {
      id: 'trx_chest_press',
      name: 'TRX Chest Press',
      category: 'Upper',
      unit: 'Bodyweight',
      isBarbell: false,
      locations: ['Commercial Gym', 'TRX / Bodyweight'],
      defaultRestSec: 75,
      defaultReps: '8-12',
      cues: 'Face away from anchor in a straight plank; keep shoulders down away from ears (C6-friendly).',
      swaps: ['pushup_incline', 'db_bench', 'bb_bench']
    },
    pushup_incline: {
      id: 'pushup_incline',
      name: 'Incline Push-Ups',
      category: 'Upper',
      unit: 'Bodyweight',
      isBarbell: false,
      locations: ['Commercial Gym', 'Dumbbells / Home', 'TRX / Bodyweight'],
      defaultRestSec: 60,
      defaultReps: '8-15',
      cues: 'Hands on bench or sturdy counter. Keep chin tucked gently and body rigid from head to heels.',
      swaps: ['trx_chest_press', 'db_bench', 'bb_bench']
    },

    cs_row: {
      id: 'cs_row',
      name: 'Chest-Supported Row',
      category: 'Upper',
      unit: 'Per hand',
      isBarbell: false,
      locations: ['Commercial Gym', 'Dumbbells / Home'],
      defaultRestSec: 80,
      defaultReps: '8-12',
      cues: 'Chest support spares your lower back for Day 2. Drive elbows back and squeeze shoulder blades without shrugging.',
      baseline: { weight: 45, display: '30–45 lb (4×8)', status: 'Planned (Jun/Jul)', est1rm: null },
      swaps: ['seated_cable_row', 'trx_row', 'band_row', 'one_arm_db_row']
    },
    seated_cable_row: {
      id: 'seated_cable_row',
      name: 'Seated Cable Row',
      category: 'Upper',
      unit: 'Cable stack',
      isBarbell: false,
      locations: ['Commercial Gym'],
      defaultRestSec: 75,
      defaultReps: '8-12',
      cues: 'Tall spine, slight chest lift, pull neutral handle to lower ribs without craning your neck forward.',
      swaps: ['cs_row', 'one_arm_cable_row', 'trx_row']
    },
    one_arm_db_row: {
      id: 'one_arm_db_row',
      name: 'Single-Arm DB Row',
      category: 'Upper',
      unit: 'Per hand',
      isBarbell: false,
      locations: ['Commercial Gym', 'Dumbbells / Home'],
      defaultRestSec: 75,
      defaultReps: '8-12',
      cues: 'Brace free hand on bench so lower back stays neutral; look down slightly ahead, pull elbow toward hip.',
      swaps: ['cs_row', 'one_arm_cable_row', 'trx_row']
    },
    trx_row: {
      id: 'trx_row',
      name: 'TRX Inverted Row',
      category: 'Upper',
      unit: 'Bodyweight',
      isBarbell: false,
      locations: ['Commercial Gym', 'TRX / Bodyweight'],
      defaultRestSec: 75,
      defaultReps: '8-12',
      cues: 'Face anchor, keep body plank-straight, pull ribs to handles while keeping upper traps relaxed.',
      swaps: ['cs_row', 'band_row', 'one_arm_db_row']
    },
    band_row: {
      id: 'band_row',
      name: 'Resistance Band Row',
      category: 'Upper',
      unit: 'Bodyweight',
      isBarbell: false,
      locations: ['Dumbbells / Home', 'TRX / Bodyweight'],
      defaultRestSec: 60,
      defaultReps: '12-15',
      cues: 'Anchor at chest height; pause 1 second at squeeze with chin gently tucked.',
      swaps: ['trx_row', 'cs_row', 'one_arm_db_row']
    },

    cable_chest_fly: {
      id: 'cable_chest_fly',
      name: 'Cable Chest Fly',
      category: 'Upper',
      unit: 'Per side',
      isBarbell: false,
      locations: ['Commercial Gym'],
      defaultRestSec: 60,
      defaultReps: '10-15',
      cues: 'Soft elbow bend, smooth stretch, bring hands together mid-chest without shrugging shoulders.',
      baseline: { weight: null, display: 'Not found', status: '—', est1rm: null },
      swaps: ['trx_chest_fly', 'pec_deck', 'db_chest_fly', 'trx_reverse_fly']
    },
    trx_chest_fly: {
      id: 'trx_chest_fly',
      name: 'TRX Chest Fly',
      category: 'Upper',
      unit: 'Bodyweight',
      isBarbell: false,
      locations: ['Commercial Gym', 'TRX / Bodyweight'],
      defaultRestSec: 60,
      defaultReps: '8-12',
      cues: 'Face AWAY from anchor in a forward plank. Open arms wide with soft elbows, then squeeze together in front of your chest.',
      swaps: ['cable_chest_fly', 'pec_deck', 'db_chest_fly']
    },
    pec_deck: {
      id: 'pec_deck',
      name: 'Pec Deck Machine',
      category: 'Upper',
      unit: 'Machine stack',
      isBarbell: false,
      locations: ['Commercial Gym'],
      defaultRestSec: 60,
      defaultReps: '10-15',
      cues: 'Head rests comfortably back against pad; adjust handles slightly below shoulder height for easy neck posture.',
      swaps: ['cable_chest_fly', 'trx_chest_fly', 'db_chest_fly']
    },
    db_chest_fly: {
      id: 'db_chest_fly',
      name: 'Dumbbell Chest Fly',
      category: 'Upper',
      unit: 'Per hand',
      isBarbell: false,
      locations: ['Commercial Gym', 'Dumbbells / Home'],
      defaultRestSec: 60,
      defaultReps: '10-15',
      cues: 'Flat bench or floor; soft elbow bend, control the stretch smoothly.',
      swaps: ['cable_chest_fly', 'trx_chest_fly', 'pec_deck']
    },
    trx_reverse_fly: {
      id: 'trx_reverse_fly',
      name: 'TRX Reverse Fly (Rear Delt)',
      category: 'Upper',
      unit: 'Bodyweight',
      isBarbell: false,
      locations: ['Commercial Gym', 'TRX / Bodyweight'],
      defaultRestSec: 60,
      defaultReps: '8-12',
      cues: 'Face TOWARD anchor, lean back, open arms out wide to pull body up. Awesome rear-delt & C6 posture work!',
      swaps: ['reverse_pec_deck', 'cable_face_pull', 'band_pull_apart']
    },

    cable_face_pull: {
      id: 'cable_face_pull',
      name: 'Cable Face Pull',
      category: 'Upper',
      unit: 'Cable stack',
      isBarbell: false,
      locations: ['Commercial Gym'],
      defaultRestSec: 60,
      defaultReps: '12-15',
      cues: 'Keep chin lightly tucked and neck relaxed (no upper-trap shrug for C6). Pull rope toward forehead with thumbs leading back.',
      baseline: { weight: 45, display: '45 lb (3×15)', status: 'Recorded (Jun/Jul)', est1rm: null },
      swaps: ['band_pull_apart', 'trx_reverse_fly', 'reverse_pec_deck']
    },
    band_pull_apart: {
      id: 'band_pull_apart',
      name: 'Band Pull-Apart',
      category: 'Upper',
      unit: 'Bodyweight',
      isBarbell: false,
      locations: ['Commercial Gym', 'Dumbbells / Home', 'TRX / Bodyweight'],
      defaultRestSec: 45,
      defaultReps: '12-20',
      cues: 'Hold band shoulder-width, keep shoulders depressed away from ears, squeeze shoulder blades together.',
      swaps: ['cable_face_pull', 'trx_reverse_fly', 'reverse_pec_deck']
    },

    db_lateral_raise: {
      id: 'db_lateral_raise',
      name: 'DB Lateral Raise',
      category: 'Upper',
      unit: 'Per hand',
      isBarbell: false,
      locations: ['Commercial Gym', 'Dumbbells / Home'],
      defaultRestSec: 50,
      defaultReps: '12-15',
      cues: 'Stop at shoulder height so upper traps stay relaxed and C6 stays happy. Smooth, controlled lowering.',
      baseline: { weight: 5, display: '5 lb each (2×10)', status: 'Planned (Jun/Jul)', est1rm: null },
      swaps: ['cable_lateral_raise', 'band_lateral_raise']
    },
    cable_lateral_raise: {
      id: 'cable_lateral_raise',
      name: 'Cable Lateral Raise',
      category: 'Upper',
      unit: 'Per side',
      isBarbell: false,
      locations: ['Commercial Gym'],
      defaultRestSec: 50,
      defaultReps: '12-15',
      cues: 'Constant smooth tension; keep shoulder dropped down away from your ear.',
      swaps: ['db_lateral_raise', 'band_lateral_raise']
    },
    band_lateral_raise: {
      id: 'band_lateral_raise',
      name: 'Band Lateral Raise',
      category: 'Upper',
      unit: 'Bodyweight',
      isBarbell: false,
      locations: ['Dumbbells / Home', 'TRX / Bodyweight'],
      defaultRestSec: 45,
      defaultReps: '12-15',
      cues: 'Stand on light band, raise slightly forward of sides (scapular plane) to shoulder height.',
      swaps: ['db_lateral_raise', 'cable_lateral_raise']
    },

    rope_triceps: {
      id: 'rope_triceps',
      name: 'Rope Triceps Pushdown',
      category: 'Upper',
      unit: 'Cable stack',
      isBarbell: false,
      locations: ['Commercial Gym'],
      defaultRestSec: 50,
      defaultReps: '10-15',
      cues: 'Elbows softly pinned at sides, shoulders relaxed down away from ears.',
      swaps: ['db_kickback', 'flat_db_skullcrusher', 'bench_dip']
    },
    db_kickback: {
      id: 'db_kickback',
      name: 'DB Triceps Kickback',
      category: 'Upper',
      unit: 'Per hand',
      isBarbell: false,
      locations: ['Commercial Gym', 'Dumbbells / Home'],
      defaultRestSec: 45,
      defaultReps: '10-15',
      cues: 'Support torso on bench for neck/back comfort; extend elbow straight back cleanly.',
      swaps: ['rope_triceps', 'flat_db_skullcrusher']
    },
    flat_db_skullcrusher: {
      id: 'flat_db_skullcrusher',
      name: 'Flat DB Skullcrusher',
      category: 'Upper',
      unit: 'Per hand',
      isBarbell: false,
      locations: ['Commercial Gym', 'Dumbbells / Home'],
      defaultRestSec: 60,
      defaultReps: '10-12',
      cues: 'C6-friendly swap for overhead extensions. Rest head flat on bench, lower DBs smoothly beside temples.',
      swaps: ['rope_triceps', 'oh_cable_triceps']
    },
    bench_dip: {
      id: 'bench_dip',
      name: 'Bench Triceps Dip',
      category: 'Upper',
      unit: 'Bodyweight',
      isBarbell: false,
      locations: ['Commercial Gym', 'Dumbbells / Home', 'TRX / Bodyweight'],
      defaultRestSec: 60,
      defaultReps: '8-15',
      cues: 'Keep hips close to bench and shoulders depressed (never let ears sink toward shoulders).',
      swaps: ['rope_triceps', 'flat_db_skullcrusher']
    },

    // === LOWER A ===
    bb_hip_thrust: {
      id: 'bb_hip_thrust',
      name: 'Barbell Hip Thrust',
      category: 'Lower',
      unit: 'Total (bar + plates)',
      isBarbell: true,
      locations: ['Commercial Gym'],
      defaultRestSec: 105,
      defaultReps: '8-10',
      cues: 'Heavy right-hip bone load with ZERO neck compression. Chin slightly tucked, ribs down, gaze forward (do not crank neck back!).',
      swaps: ['glute_drive_machine', 'db_hip_thrust', 'single_leg_glute_bridge']
    },
    glute_drive_machine: {
      id: 'glute_drive_machine',
      name: 'Glute Drive Machine',
      category: 'Lower',
      unit: 'Total (bar + plates)',
      isBarbell: false,
      locations: ['Commercial Gym'],
      defaultRestSec: 105,
      defaultReps: '8-10',
      cues: 'Fast setup, great hip bone loading. Keep chin lightly tucked and pause 1 sec at lockout.',
      swaps: ['bb_hip_thrust', 'db_hip_thrust', 'single_leg_glute_bridge']
    },
    db_hip_thrust: {
      id: 'db_hip_thrust',
      name: 'Dumbbell Hip Thrust',
      category: 'Lower',
      unit: 'Total load',
      isBarbell: false,
      locations: ['Commercial Gym', 'Dumbbells / Home'],
      defaultRestSec: 90,
      defaultReps: '10-12',
      cues: 'Rest one heavy DB across hips (pad/towel OK). Drive through heels, keep neck neutral.',
      swaps: ['bb_hip_thrust', 'single_leg_glute_bridge']
    },
    single_leg_glute_bridge: {
      id: 'single_leg_glute_bridge',
      name: 'Single-Leg Glute Bridge',
      category: 'Lower',
      unit: 'Bodyweight',
      isBarbell: false,
      unilateral: true,
      locations: ['Commercial Gym', 'Dumbbells / Home', 'TRX / Bodyweight'],
      defaultRestSec: 60,
      defaultReps: '10-12/leg',
      cues: 'RIGHT LEG FIRST! Head relaxed on floor/mat. Amazing unilateral right-hip stimulus with zero equipment.',
      swaps: ['bb_hip_thrust', 'db_hip_thrust']
    },

    db_rdl: {
      id: 'db_rdl',
      name: 'Dumbbell RDL',
      category: 'Lower',
      unit: 'Per hand',
      isBarbell: false,
      locations: ['Commercial Gym', 'Dumbbells / Home'],
      defaultRestSec: 90,
      defaultReps: '8-10',
      cues: 'Straps OK so heavy grip doesn’t tug on C6/traps. Hinge hips back, keep gaze slightly ahead on the floor (neutral neck).',
      swaps: ['trap_bar_dl', 'bb_rdl', 'single_leg_rdl']
    },
    trap_bar_dl: {
      id: 'trap_bar_dl',
      name: 'Trap-Bar Deadlift',
      category: 'Lower',
      unit: 'Total (bar + plates)',
      isBarbell: true,
      locations: ['Commercial Gym'],
      defaultRestSec: 120,
      defaultReps: '6-8',
      cues: 'Neutral handles, stellar hip bone density stimulus. Straps OK; watch that hanging load doesn’t tug on C6.',
      swaps: ['db_rdl', 'bb_rdl', 'bb_hip_thrust']
    },
    bb_rdl: {
      id: 'bb_rdl',
      name: 'Barbell RDL',
      category: 'Lower',
      unit: 'Total (bar + plates)',
      isBarbell: true,
      locations: ['Commercial Gym'],
      defaultRestSec: 105,
      defaultReps: '8-10',
      cues: 'Slide bar close to legs, keep neck aligned with spine (never look up in the mirror).',
      swaps: ['db_rdl', 'trap_bar_dl', 'single_leg_rdl']
    },
    single_leg_rdl: {
      id: 'single_leg_rdl',
      name: 'Kickstand / Single-Leg DB RDL',
      category: 'Lower',
      unit: 'Per hand',
      isBarbell: false,
      unilateral: true,
      locations: ['Commercial Gym', 'Dumbbells / Home'],
      defaultRestSec: 75,
      defaultReps: '8-10/leg',
      cues: 'RIGHT LEG FIRST! Back toes rest lightly as a kickstand for balance. Huge right-hip bone & stabilizer stimulus.',
      swaps: ['db_rdl', 'single_leg_glute_bridge']
    },

    leg_curl: {
      id: 'leg_curl',
      name: 'Seated / Lying Leg Curl',
      category: 'Lower',
      unit: 'Machine stack',
      isBarbell: false,
      locations: ['Commercial Gym'],
      defaultRestSec: 65,
      defaultReps: '10-12',
      cues: 'Control the lowering (2–3 sec eccentric) and relax your neck against the pad.',
      swaps: ['trx_ham_curl', 'db_rdl']
    },
    trx_ham_curl: {
      id: 'trx_ham_curl',
      name: 'TRX Hamstring Curl',
      category: 'Lower',
      unit: 'Bodyweight',
      isBarbell: false,
      locations: ['Commercial Gym', 'TRX / Bodyweight'],
      defaultRestSec: 60,
      defaultReps: '10-12',
      cues: 'Head flat on mat, heels in straps, bridge hips up and curl heels toward glutes.',
      swaps: ['leg_curl', 'single_leg_glute_bridge']
    },

    hip_abduction: {
      id: 'hip_abduction',
      name: 'Hip Abduction Machine',
      category: 'Lower',
      unit: 'Machine stack',
      isBarbell: false,
      locations: ['Commercial Gym'],
      defaultRestSec: 60,
      defaultReps: '12-15',
      cues: 'Direct glute medius pull across the outer right hip—prime osteopenia stimulus! Sit tall, pause at open position.',
      swaps: ['banded_lateral_walk', 'side_lying_clamshell']
    },
    banded_lateral_walk: {
      id: 'banded_lateral_walk',
      name: 'Banded Lateral Walks',
      category: 'Lower',
      unit: 'Bodyweight',
      isBarbell: false,
      locations: ['Commercial Gym', 'Dumbbells / Home', 'TRX / Bodyweight'],
      defaultRestSec: 45,
      defaultReps: '12/side',
      cues: 'Mini-band above knees or ankles. Keep toes forward and stay low in an athletic mini-hinge.',
      swaps: ['hip_abduction', 'side_lying_clamshell']
    },
    side_lying_clamshell: {
      id: 'side_lying_clamshell',
      name: 'Side-Lying Hip Abduction / Clam',
      category: 'Lower',
      unit: 'Bodyweight',
      isBarbell: false,
      unilateral: true,
      locations: ['Commercial Gym', 'Dumbbells / Home', 'TRX / Bodyweight'],
      defaultRestSec: 45,
      defaultReps: '12-15/side',
      cues: 'Right side priority! Support head comfortably on arm/rolled towel so C6 stays completely neutral.',
      swaps: ['hip_abduction', 'banded_lateral_walk']
    },

    dead_bug: {
      id: 'dead_bug',
      name: 'Dead Bug',
      category: 'Lower',
      unit: 'Bodyweight',
      isBarbell: false,
      locations: ['Commercial Gym', 'Dumbbells / Home', 'TRX / Bodyweight'],
      defaultRestSec: 45,
      defaultReps: '8-10/side',
      cues: 'Zero neck flexion! Keep head resting on the floor (or small folded towel). Gently press low back into mat.',
      swaps: ['pallof_press', 'bird_dog']
    },
    pallof_press: {
      id: 'pallof_press',
      name: 'Cable Pallof Press',
      category: 'Lower',
      unit: 'Cable stack',
      isBarbell: false,
      locations: ['Commercial Gym'],
      defaultRestSec: 45,
      defaultReps: '10/side',
      cues: 'Anti-rotation core without crunching or neck strain. Tall spine, exhale as you press straight out.',
      swaps: ['dead_bug', 'bird_dog']
    },
    bird_dog: {
      id: 'bird_dog',
      name: 'Bird Dog',
      category: 'Lower',
      unit: 'Bodyweight',
      isBarbell: false,
      locations: ['Commercial Gym', 'Dumbbells / Home', 'TRX / Bodyweight'],
      defaultRestSec: 45,
      defaultReps: '8-10/side',
      cues: 'Look straight down at floor between hands to keep neck neutral; reach heel straight back, hold 2 sec.',
      swaps: ['dead_bug', 'pallof_press']
    },

    // === UPPER B ===
    lat_pulldown: {
      id: 'lat_pulldown',
      name: 'Neutral-Grip Lat Pulldown',
      category: 'Upper',
      unit: 'Cable stack',
      isBarbell: false,
      locations: ['Commercial Gym'],
      defaultRestSec: 90,
      defaultReps: '8-12',
      cues: 'Drive elbows toward ribs/pockets and keep shoulders depressed away from ears. Much friendlier on C6 than wide pulls.',
      swaps: ['assisted_pullup', 'straight_arm_pulldown', 'trx_row']
    },
    assisted_pullup: {
      id: 'assisted_pullup',
      name: 'Assisted Neutral Pull-Up',
      category: 'Upper',
      unit: 'Machine stack',
      isBarbell: false,
      locations: ['Commercial Gym'],
      defaultRestSec: 90,
      defaultReps: '6-10',
      cues: 'Keep chest proud and gaze straight ahead (don’t crane chin up over the bar).',
      swaps: ['lat_pulldown', 'trx_row']
    },
    straight_arm_pulldown: {
      id: 'straight_arm_pulldown',
      name: 'Straight-Arm Cable Pulldown',
      category: 'Upper',
      unit: 'Cable stack',
      isBarbell: false,
      locations: ['Commercial Gym'],
      defaultRestSec: 60,
      defaultReps: '10-15',
      cues: 'Great lats isolation with minimal shoulder/neck tension.',
      swaps: ['lat_pulldown', 'trx_row']
    },

    incline_db_press: {
      id: 'incline_db_press',
      name: 'Incline DB Press (30–45°)',
      category: 'Upper',
      unit: 'Per hand',
      isBarbell: false,
      locations: ['Commercial Gym', 'Dumbbells / Home'],
      defaultRestSec: 90,
      defaultReps: '8-10',
      cues: '30–45° angle is gentle on C6. Rest head flat on bench pad; straight DB overhead press is fine only if 100% symptom-free.',
      swaps: ['landmine_press', 'seated_db_ohp', 'trx_chest_press']
    },
    landmine_press: {
      id: 'landmine_press',
      name: 'Landmine Press',
      category: 'Upper',
      unit: 'Plates loaded',
      isBarbell: false,
      locations: ['Commercial Gym'],
      defaultRestSec: 80,
      defaultReps: '8-10/side',
      cues: 'Ideal angled overhead option for C6 necks! Half-kneeling or standing tall with relaxed opposite trap.',
      swaps: ['incline_db_press', 'seated_db_ohp']
    },
    seated_db_ohp: {
      id: 'seated_db_ohp',
      name: 'Seated DB Shoulder Press',
      category: 'Upper',
      unit: 'Per hand',
      isBarbell: false,
      locations: ['Commercial Gym', 'Dumbbells / Home'],
      defaultRestSec: 90,
      defaultReps: '8-10',
      cues: 'Use neutral grip and stop immediately if vertical pressing causes any neck stiffness or tingling.',
      swaps: ['landmine_press', 'incline_db_press']
    },

    one_arm_cable_row: {
      id: 'one_arm_cable_row',
      name: 'Single-Arm Cable Row',
      category: 'Upper',
      unit: 'Per side',
      isBarbell: false,
      locations: ['Commercial Gym'],
      defaultRestSec: 60,
      defaultReps: '10-12/side',
      cues: 'Seated or half-kneeling spares your lower back for Day 4 while building anti-rotation core stability.',
      swaps: ['one_arm_db_row', 'trx_row', 'band_row']
    },

    reverse_pec_deck: {
      id: 'reverse_pec_deck',
      name: 'Reverse Pec Deck',
      category: 'Upper',
      unit: 'Machine stack',
      isBarbell: false,
      locations: ['Commercial Gym'],
      defaultRestSec: 60,
      defaultReps: '12-15',
      cues: 'Strong upper-back posture with relaxed neck and zero shrugging.',
      swaps: ['trx_reverse_fly', 'cable_face_pull', 'band_pull_apart']
    },

    biceps_curl: {
      id: 'biceps_curl',
      name: 'DB / Cable Biceps Curl',
      category: 'Upper',
      unit: 'Per hand',
      isBarbell: false,
      locations: ['Commercial Gym', 'Dumbbells / Home'],
      defaultRestSec: 50,
      defaultReps: '10-12',
      cues: 'Keep shoulders relaxed back and avoid jutting your chin forward on the last reps.',
      swaps: ['hammer_curl', 'band_curl']
    },
    hammer_curl: {
      id: 'hammer_curl',
      name: 'DB Hammer Curl',
      category: 'Upper',
      unit: 'Per hand',
      isBarbell: false,
      locations: ['Commercial Gym', 'Dumbbells / Home'],
      defaultRestSec: 50,
      defaultReps: '10-12',
      cues: 'Neutral grip is extra comfortable for wrists, elbows, and forearms.',
      swaps: ['biceps_curl', 'band_curl']
    },
    band_curl: {
      id: 'band_curl',
      name: 'Resistance Band Curl',
      category: 'Upper',
      unit: 'Bodyweight',
      isBarbell: false,
      locations: ['Dumbbells / Home', 'TRX / Bodyweight'],
      defaultRestSec: 45,
      defaultReps: '12-15',
      cues: 'Stand smoothly on band, elbows tucked lightly by ribs.',
      swaps: ['biceps_curl', 'hammer_curl']
    },

    oh_cable_triceps: {
      id: 'oh_cable_triceps',
      name: 'Overhead Cable Triceps Ext.',
      category: 'Upper',
      unit: 'Cable stack',
      isBarbell: false,
      locations: ['Commercial Gym'],
      defaultRestSec: 50,
      defaultReps: '10-15',
      cues: 'Watch neck posture (no forward head shove). Swap to flat DB skullcrusher or rope pushdown if overhead bugs C6.',
      swaps: ['flat_db_skullcrusher', 'rope_triceps', 'bench_dip']
    },

    // === LOWER B ===
    leg_press: {
      id: 'leg_press',
      name: 'Leg Press',
      category: 'Lower',
      unit: 'Plates loaded',
      isBarbell: false,
      locations: ['Commercial Gym'],
      defaultRestSec: 105,
      defaultReps: '10-12',
      cues: 'Zero neck compression! Keep head flat on backrest, push full foot tripod (avoid letting right knee cave inward).',
      swaps: ['belt_squat', 'goblet_squat', 'box_squat_db']
    },
    belt_squat: {
      id: 'belt_squat',
      name: 'Belt Squat',
      category: 'Lower',
      unit: 'Plates loaded',
      isBarbell: false,
      locations: ['Commercial Gym'],
      defaultRestSec: 105,
      defaultReps: '10-12',
      cues: 'Gold-standard squat for C6 + osteopenia: heavy hip & femur loading with ZERO spine/neck pressure.',
      swaps: ['leg_press', 'goblet_squat']
    },
    goblet_squat: {
      id: 'goblet_squat',
      name: 'DB Goblet Squat',
      category: 'Lower',
      unit: 'Total load',
      isBarbell: false,
      locations: ['Commercial Gym', 'Dumbbells / Home'],
      defaultRestSec: 90,
      defaultReps: '10-12',
      cues: 'Keep elbows tucked and DB right against chest; zero bar on neck/traps!',
      swaps: ['leg_press', 'belt_squat', 'box_squat_db']
    },
    box_squat_db: {
      id: 'box_squat_db',
      name: 'Bodyweight / DB Box Squat',
      category: 'Lower',
      unit: 'Bodyweight',
      isBarbell: false,
      locations: ['Commercial Gym', 'Dumbbells / Home', 'TRX / Bodyweight'],
      defaultRestSec: 75,
      defaultReps: '10-15',
      cues: 'Tap bench/chair with control; track knees cleanly over mid-foot.',
      swaps: ['goblet_squat', 'leg_press']
    },

    db_step_ups: {
      id: 'db_step_ups',
      name: 'Dumbbell Step-Ups',
      category: 'Lower',
      unit: 'Per hand',
      isBarbell: false,
      unilateral: true,
      locations: ['Commercial Gym', 'Dumbbells / Home'],
      defaultRestSec: 80,
      defaultReps: '8-10/leg',
      cues: 'RIGHT LEG FIRST! Box ~knee height or lower. Drive through the working heel, minimal push-off from back foot, level hips.',
      swaps: ['bw_step_ups', 'reverse_lunge', 'split_squat']
    },
    bw_step_ups: {
      id: 'bw_step_ups',
      name: 'Bodyweight Step-Ups',
      category: 'Lower',
      unit: 'Bodyweight',
      isBarbell: false,
      unilateral: true,
      locations: ['Commercial Gym', 'Dumbbells / Home', 'TRX / Bodyweight'],
      defaultRestSec: 60,
      defaultReps: '10-12/leg',
      cues: 'RIGHT LEG FIRST! Control the step-down for bonus hip stability.',
      swaps: ['db_step_ups', 'reverse_lunge']
    },

    split_squat: {
      id: 'split_squat',
      name: 'Bulgarian Split Squat',
      category: 'Lower',
      unit: 'Per hand',
      isBarbell: false,
      unilateral: true,
      locations: ['Commercial Gym', 'Dumbbells / Home'],
      defaultRestSec: 75,
      defaultReps: '8-10/leg',
      cues: 'RIGHT LEG FIRST! Light rack/wall touch for balance is totally smart—focus on loading the right hip.',
      swaps: ['reverse_lunge', 'trx_split_squat', 'db_step_ups']
    },
    reverse_lunge: {
      id: 'reverse_lunge',
      name: 'Reverse Lunge',
      category: 'Lower',
      unit: 'Per hand',
      isBarbell: false,
      unilateral: true,
      locations: ['Commercial Gym', 'Dumbbells / Home', 'TRX / Bodyweight'],
      defaultRestSec: 75,
      defaultReps: '8-10/leg',
      cues: 'RIGHT LEG FIRST! Gentle step back, soft upright torso, front heel rooted firmly.',
      swaps: ['split_squat', 'trx_split_squat', 'db_step_ups']
    },
    trx_split_squat: {
      id: 'trx_split_squat',
      name: 'TRX-Assisted Split Squat',
      category: 'Lower',
      unit: 'Bodyweight',
      isBarbell: false,
      unilateral: true,
      locations: ['Commercial Gym', 'TRX / Bodyweight'],
      defaultRestSec: 60,
      defaultReps: '10-12/leg',
      cues: 'RIGHT LEG FIRST! Light handle support lets you own depth and hip alignment.',
      swaps: ['split_squat', 'reverse_lunge']
    },

    seated_calf_raise: {
      id: 'seated_calf_raise',
      name: 'Seated / Leg-Press Calf Raise',
      category: 'Lower',
      unit: 'Machine load',
      isBarbell: false,
      locations: ['Commercial Gym'],
      defaultRestSec: 60,
      defaultReps: '12-15',
      cues: 'SKIP standing shoulder-pad calf machines so nothing compresses C6! Full bottom stretch and crisp pause at top.',
      swaps: ['single_leg_calf_raise']
    },
    single_leg_calf_raise: {
      id: 'single_leg_calf_raise',
      name: 'Single-Leg Calf Raise',
      category: 'Lower',
      unit: 'Bodyweight',
      isBarbell: false,
      unilateral: true,
      locations: ['Commercial Gym', 'Dumbbells / Home', 'TRX / Bodyweight'],
      defaultRestSec: 45,
      defaultReps: '12-15/leg',
      cues: 'Hold wall lightly for balance, slow lower over a step edge.',
      swaps: ['seated_calf_raise']
    },

    suitcase_carry: {
      id: 'suitcase_carry',
      name: 'Single-DB Suitcase Carry',
      category: 'Lower',
      unit: 'Per hand',
      isBarbell: false,
      unilateral: true,
      locations: ['Commercial Gym', 'Dumbbells / Home'],
      defaultRestSec: 50,
      defaultReps: '25 yd/side',
      cues: 'Keep ribs stacked and shoulders level—don’t lean! Pick a moderate DB that doesn’t yank traps or irritate C6.',
      swaps: ['farmers_carry', 'pallof_press']
    },
    farmers_carry: {
      id: 'farmers_carry',
      name: 'Light Farmer’s Carry',
      category: 'Lower',
      unit: 'Per hand',
      isBarbell: false,
      locations: ['Commercial Gym', 'Dumbbells / Home'],
      defaultRestSec: 60,
      defaultReps: '25 yd',
      cues: 'Tall spine, relaxed neck, brisk controlled steps.',
      swaps: ['suitcase_carry', 'dead_bug']
    }
  },

  days: [
    {
      id: 'day1',
      short: 'Upper A',
      title: 'Day 1 — Upper A',
      subtitle: 'Horizontal Focus & Shoulders · ~35 min lifting',
      exercises: ['bb_bench', 'cs_row', 'cable_chest_fly', 'cable_face_pull', 'db_lateral_raise', 'rope_triceps'],
      boneBlock: null,
      cardio: {
        type: 'incline_walk',
        title: 'Incline Power Walk',
        desc: '1 min easy (2%), then 4 rounds of 1 min steep (8–12%) / 1 min recovery (3–4%), 1 min cool-down.'
      }
    },
    {
      id: 'day2',
      short: 'Lower A',
      title: 'Day 2 — Lower A',
      subtitle: 'Hip-Hinge, Glutes & Bone Loading · ~35–38 min lifting',
      exercises: ['bb_hip_thrust', 'db_rdl', 'leg_curl', 'hip_abduction', 'dead_bug'],
      boneBlock: {
        type: 'heel_drops',
        title: 'Heel Drops / Marching Stomps',
        desc: '2–3 × 10 right after warm-up. Tall spine, soft knees, light rack hold — zero jumping!'
      },
      cardio: {
        type: 'kb_emom',
        title: 'Kettlebell Finisher (EMOM)',
        desc: '6–8 rounds: 10–12 crisp Russian KB swings every minute on the minute (or 10-min incline walk).'
      }
    },
    {
      id: 'day3',
      short: 'Upper B',
      title: 'Day 3 — Upper B',
      subtitle: 'Upper Back, Incline & Arms · ~35 min lifting',
      exercises: ['lat_pulldown', 'incline_db_press', 'one_arm_cable_row', 'reverse_pec_deck', 'biceps_curl', 'oh_cable_triceps'],
      boneBlock: null,
      cardio: {
        type: 'incline_walk',
        title: 'Steady Brisk Incline Walk',
        desc: '10 min brisk walk at 6–10% incline (adjust grade so talking takes short sentences).'
      }
    },
    {
      id: 'day4',
      short: 'Lower B',
      title: 'Day 4 — Lower B',
      subtitle: 'Quads, Single-Leg & Step-Ups · ~35–40 min lifting',
      exercises: ['leg_press', 'db_step_ups', 'split_squat', 'seated_calf_raise', 'suitcase_carry'],
      boneBlock: {
        type: 'heel_drops',
        title: 'Heel Drops / Marching Stomps',
        desc: '2–3 × 10 right after warm-up. Tall spine, soft knees, light rack hold — zero jumping!'
      },
      cardio: {
        type: 'step_ups',
        title: 'Low Step-Up Conditioning',
        desc: '6–8 min steady pace on an 8–12" box, alternating lead legs every 10 reps (or 10-min incline walk).'
      }
    }
  ],

  history: [
    {
      id: 'session_2026_12_29_day1',
      date: '2026-12-29',
      week: 'Week 1',
      dayId: 'day1',
      dayTitle: 'Day 1 — Upper A',
      cardioNote: 'Incline Power Walk — 11.5 min (1 min warm-up + ~10 min alternating 1 min @ 10% / 1 min @ 4%)',
      entries: [
        {
          exerciseId: 'bb_bench',
          name: 'Barbell Bench Press',
          unit: 'Total (bar + plates)',
          notes: '45 lb bar + 12.5 lb/side',
          sets: [
            { tag: 'warmup', weight: 45, reps: 10, rir: '', done: true },
            { tag: 'working', weight: 70, reps: 8, rir: '', done: true },
            { tag: 'working', weight: 70, reps: 8, rir: '', done: true }
          ]
        },
        {
          exerciseId: 'cs_row',
          name: 'Chest-Supported Row',
          unit: 'Per hand',
          notes: 'Completed 3 sets',
          sets: [
            { tag: 'working', weight: 25, reps: 8, rir: '', done: true },
            { tag: 'working', weight: 25, reps: 8, rir: '', done: true },
            { tag: 'working', weight: 25, reps: 8, rir: '', done: true }
          ]
        },
        {
          exerciseId: 'trx_reverse_fly',
          name: 'TRX Reverse Fly (Rear Delt)',
          unit: 'Bodyweight',
          notes: 'Facing anchor (bonus rear delt set)',
          sets: [
            { tag: 'bodyweight', weight: 0, reps: 8, rir: '', done: true }
          ]
        },
        {
          exerciseId: 'trx_chest_fly',
          name: 'TRX Chest Fly',
          unit: 'Bodyweight',
          notes: 'Facing away from anchor; replaced cable chest fly',
          sets: [
            { tag: 'bodyweight', weight: 0, reps: 8, rir: '', done: true },
            { tag: 'bodyweight', weight: 0, reps: 8, rir: '', done: true }
          ]
        },
        {
          exerciseId: 'cable_face_pull',
          name: 'Cable Face Pull',
          unit: 'Cable stack',
          notes: 'Chin tucked, no shrug',
          sets: [
            { tag: 'working', weight: 30, reps: 12, rir: '', done: true },
            { tag: 'working', weight: 35, reps: 10, rir: '', done: true },
            { tag: 'working', weight: 35, reps: 10, rir: '', done: true }
          ]
        },
        {
          exerciseId: 'db_lateral_raise',
          name: 'DB Lateral Raise',
          unit: 'Per hand',
          notes: 'Stop at shoulder height',
          sets: [
            { tag: 'working', weight: 5, reps: 15, rir: '', done: true },
            { tag: 'working', weight: 5, reps: 12, rir: '', done: true },
            { tag: 'working', weight: 5, reps: 12, rir: '', done: true }
          ]
        }
      ],
      skipped: ['Rope Triceps Pushdown']
    }
  ]
};
