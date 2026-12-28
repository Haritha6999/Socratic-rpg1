import type { BossCard, LanguageCode, SamplePack, UserGender } from "./types.ts";

export const SAMPLE_PACKS: SamplePack[] = [
  {
    id: "thermodynamics-entropy",
    title: "Laws of Thermodynamics & Entropy",
    subject: "Physics",
    art_key: "entropy",
    summary: "Zeroth, First, and Second Laws, entropy multiplicity, Carnot cycles, and refrigerator misconceptions.",
    notes_text: `# Laws of Thermodynamics & Entropy (Revision Notes)

## 1. Zeroth Law & Thermal Equilibrium
If system A is in thermal equilibrium with system C, and system B is also in thermal equilibrium with system C, then A and B are in thermal equilibrium with each other. This defines temperature as a measurable state property.

## 2. First Law of Thermodynamics (Conservation of Energy)
Energy cannot be created or destroyed, only transformed. Mathematically: ΔU = Q - W (where ΔU is change in internal energy, Q is heat added to the system, and W is work done by the system).
- Isothermal ideal gas process: ΔT = 0, so ΔU = 0 and Q = W.
- Adiabatic process: Q = 0, so ΔU = -W (rapid compression heats gas; expansion cools it).

## 3. Second Law & Entropy (S)
Natural processes tend to move toward states of higher disorder (higher microstate multiplicity Ω).
- Clausius statement: Heat cannot spontaneously flow from a colder body to a hotter body without external work.
- Kelvin-Planck statement: No cyclic heat engine can convert 100% of absorbed heat into mechanical work.
- Entropy change for a reversible process: ΔS = Q_rev / T (in Kelvin). For any real irreversible process in an isolated system, ΔS_universe > 0.

## 4. Carnot Engine & Maximum Efficiency
An ideal reversible Carnot cycle operates between a hot reservoir T_H and cold reservoir T_C (in Kelvin):
- Efficiency η = 1 - (T_C / T_H).
- 100% efficiency is impossible unless T_C = 0 K, which violates the Third Law of Thermodynamics.

## 5. Common Exam Misconception
Students often confuse "entropy" with "energy lost" or claim a refrigerator violates the Second Law. A refrigerator moves heat from cold to hot ONLY because electrical work W is supplied, so total entropy of the room + refrigerator still increases.`,
  },
  {
    id: "cellular-respiration",
    title: "Cellular Respiration & ATP Production",
    subject: "Biology",
    art_key: "cell",
    summary: "Glycolysis, Krebs cycle, electron transport chain, oxygen as final electron acceptor, and fermentation.",
    notes_text: `# Cellular Respiration & ATP Production

## 1. Overall Equation & Purpose
Cellular respiration oxidizes glucose to generate ATP:
C6H12O6 + 6 O2 -> 6 CO2 + 6 H2O + ~30-32 ATP.

## 2. Glycolysis (Cytosol)
- Occurs in the cytoplasm and does NOT require oxygen (anaerobic).
- Splits 1 glucose (6C) into 2 pyruvate (3C) molecules.
- Net yield: 2 ATP (substrate-level phosphorylation) and 2 NADH.

## 3. Pyruvate Oxidation & Krebs (Citric Acid) Cycle (Mitochondrial Matrix)
- Pyruvate enters mitochondria and becomes Acetyl-CoA (releasing CO2 and NADH).
- Each turn of the Krebs cycle (2 turns per glucose) yields 3 NADH, 1 FADH2, 1 GTP/ATP, and 2 CO2.

## 4. Oxidative Phosphorylation & Chemiosmosis (Inner Mitochondrial Membrane)
- NADH and FADH2 donate electrons to the Electron Transport Chain (ETC).
- Oxygen acts as the final electron acceptor, combining with H+ to form H2O.
- Proton (H+) gradient across the inner membrane drives ATP Synthase to produce ~26-28 ATP.

## 5. Anaerobic Fermentation
Without O2, the ETC backs up. Cells regenerate NAD+ via lactic acid fermentation (muscles) or alcoholic fermentation (yeast) so glycolysis can continue producing 2 ATP.`,
  },
  {
    id: "newtons-laws-momentum",
    title: "Newton's Laws & Linear Momentum",
    subject: "Mechanics",
    art_key: "scholar",
    summary: "Inertia, force as rate of change of momentum, action-reaction pairs, and impulse conservation.",
    notes_text: `# Newton's Laws of Motion & Momentum

## 1. First Law (Law of Inertia)
A body remains at rest or in uniform straight-line motion unless acted upon by a net external force. Mass is the quantitative measure of translational inertia.

## 2. Second Law (Force & Momentum)
Net external force equals the rate of change of linear momentum: F_net = dp/dt = d(mv)/dt. For constant mass, F_net = ma. Impulse J = F * Δt = Δp explains why airbags reduce peak impact force by increasing stopping time.

## 3. Third Law (Action-Reaction Pairs)
For every force exerted by body A on body B, body B exerts an equal and opposite force on body A (F_AB = -F_BA). These two forces act on DIFFERENT bodies, so they never cancel each other out on a single free-body diagram.

## 4. Conservation of Linear Momentum
When net external force on an isolated system is zero, total momentum p_total remains constant before and after collisions. In elastic collisions kinetic energy is also conserved; in inelastic collisions it is partially converted into heat/sound/deformation.`,
  },
];

export function getPrebuiltBosses(
  language: LanguageCode = "en",
  userGender?: UserGender
): BossCard[] {
  const now = new Date().toISOString();
  const isFemale = userGender === "female";

  return [
    {
      boss_id: `prebuilt-lord-entropy-${language}${userGender ? `-${userGender}` : ""}`,
      created_at: now,
      source_title: "Laws of Thermodynamics & Entropy",
      language,
      ...(userGender ? { user_gender: userGender } : {}),
      boss_name: isFemale ? "Lady Entropy" : "Lord Entropy",
      boss_title: isFemale ? "Empress of Heat Death" : "Sovereign of Heat Death",
      persona_prompt: isFemale
        ? "A sharp, poised celestial empress who tests thermodynamic balance through alchemical heat-flow paradoxes and real-world cooling systems."
        : "A solemn thermodynamic forge-lord who challenges students with engine paradoxes, piston cycles, and refrigerator misconceptions.",
      opening_riddle: isFemale
        ? "I chill a sunlit conservatory vault by pumping warmth outward into a hotter summer hall. Tell me, challenger—why does my cooling spell still increase the universe's entropy?"
        : "A heavy foundry refrigerator drives heat from a cold vault into a warm room. Prove why my industrial engine does not shatter the Second Law of Thermodynamics!",
      max_hp: 100,
      art_key: "entropy",
      rubric_concepts: [
        {
          concept_id: "first_law_energy",
          title: "First Law of Thermodynamics",
          key_points: [
            "Energy is conserved: ΔU = Q - W",
            "Isothermal ideal gas has ΔU = 0 so Q = W",
            "Adiabatic process has Q = 0 so ΔU = -W",
          ],
          expected_diagram_hint: isFemale
            ? "Sketch a luminous PV curve contrasting a gentle isothermal arc with a steeper adiabatic descent."
            : "Sketch a cylinder-piston PV diagram comparing an isothermal and adiabatic compression stroke.",
          misconception_trap: "Confusing adiabatic (no heat exchange) with constant temperature.",
          max_damage: 25,
        },
        {
          concept_id: "second_law_entropy",
          title: "Second Law & Entropy",
          key_points: [
            "Isolated systems move toward higher microstate multiplicity",
            "Total entropy of universe increases for real irreversible processes",
            "Refrigerator requires external electrical work W, increasing total room entropy",
          ],
          expected_diagram_hint: isFemale
            ? "Draw warm and cool thermal chambers linked by heat flow arrows Q and an external work input W."
            : "Draw hot and cold engine reservoirs with heat Q and shaft/electrical work input W.",
          misconception_trap: isFemale
            ? "Assuming cooling a room lowers total universal entropy without accounting for waste heat."
            : "Claiming a refrigerator cools spontaneously without external work input.",
          max_damage: 25,
        },
        {
          concept_id: "carnot_efficiency",
          title: "Carnot Engine Efficiency",
          key_points: [
            "Maximum reversible efficiency is η = 1 - Tc / Th",
            "Temperatures must be in Kelvin, not Celsius",
            "100% efficiency is impossible above absolute zero",
          ],
          expected_diagram_hint: isFemale
            ? "Map a star-like cycle between hot glow Th and icy sink Tc labeled strictly in Kelvin."
            : "Sketch the reversible Carnot heat engine between boiler Th and condenser Tc in Kelvin.",
          misconception_trap: "Plugging Celsius temperatures into Tc / Th.",
          max_damage: 25,
        },
        {
          concept_id: "zeroth_law",
          title: "Zeroth Law & Equilibrium",
          key_points: [
            "Thermal equilibrium is transitive across systems A, B, and C",
            "Defines temperature as a measurable state property",
          ],
          expected_diagram_hint: "Draw three blocks A, B, and C showing C equilibrating with both.",
          misconception_trap: "Treating temperature as the same thing as stored heat.",
          max_damage: 25,
        },
      ],
    },
    {
      boss_id: `prebuilt-mitochondrial-warden-${language}${userGender ? `-${userGender}` : ""}`,
      created_at: now,
      source_title: "Cellular Respiration & ATP Production",
      language,
      ...(userGender ? { user_gender: userGender } : {}),
      boss_name: isFemale ? "Mitochondrial Matriarch" : "Mitochondrial Warden",
      boss_title: isFemale
        ? "Sovereign of the Proton Gradient"
        : "Architect of the Proton Gradient",
      persona_prompt: isFemale
        ? "A radiant biological matriarch who tests how cellular compartments harmonize to weave ATP from electron flow and oxygen."
        : "An ancient biological sentinel who probes where each stage occurs, what drives ATP synthase, and why oxygen matters.",
      opening_riddle: isFemale
        ? "A marathon runner's oxygen supply dips during her final sprint, even though glucose is abundant. Why does her cell's ATP symphony stall immediately?"
        : "If oxygen never directly touches glucose inside a muscle fiber, why does the engine stop making most of its ATP the moment oxygen disappears?",
      max_hp: 100,
      art_key: "cell",
      rubric_concepts: [
        {
          concept_id: "glycolysis",
          title: "Glycolysis in Cytosol",
          key_points: [
            "Splits 6C glucose into two 3C pyruvate molecules",
            "Occurs in cytosol and is anaerobic",
            "Net yield is 2 ATP and 2 NADH",
          ],
          expected_diagram_hint: "Flow arrow from Glucose (6C) to 2 Pyruvate (3C) + 2 ATP + 2 NADH.",
          misconception_trap: "Saying glycolysis takes place inside the mitochondria.",
          max_damage: 25,
        },
        {
          concept_id: "krebs_cycle",
          title: "Krebs Cycle",
          key_points: [
            "Occurs in the mitochondrial matrix",
            "Converts Acetyl-CoA into CO2 while charging NADH and FADH2",
          ],
          expected_diagram_hint: "Draw a cyclic diagram feeding Acetyl-CoA in and NADH/FADH2/CO2 out.",
          misconception_trap: "Assuming the Krebs cycle itself makes the bulk of ATP directly.",
          max_damage: 25,
        },
        {
          concept_id: "etc_oxygen",
          title: "Electron Transport & Chemiosmosis",
          key_points: [
            "Oxygen acts as the final electron acceptor forming H2O",
            "Proton (H+) gradient across inner membrane powers ATP synthase",
          ],
          expected_diagram_hint: isFemale
            ? "Sketch the glowing inner membrane showing H+ cascading through the ATP synthase rotor."
            : "Sketch the inner membrane with H+ pumping and the ATP synthase turbine.",
          misconception_trap: "Forgetting oxygen's exact role at the end of the ETC.",
          max_damage: 25,
        },
        {
          concept_id: "fermentation",
          title: "Anaerobic Fermentation",
          key_points: [
            "Regenerates NAD+ when O2 is absent",
            "Allows glycolysis to continue yielding 2 ATP",
          ],
          expected_diagram_hint: "Show Pyruvate converting to lactate/ethanol to recycle NADH back to NAD+.",
          misconception_trap: "Thinking fermentation generates extra ATP beyond glycolysis.",
          max_damage: 25,
        },
      ],
    },
    {
      boss_id: `prebuilt-inertia-arbiter-${language}${userGender ? `-${userGender}` : ""}`,
      created_at: now,
      source_title: "Newton's Laws & Linear Momentum",
      language,
      ...(userGender ? { user_gender: userGender } : {}),
      boss_name: isFemale ? "The Kinetic Oracle" : "The Inertia Arbiter",
      boss_title: isFemale ? "Seer of Momentum" : "Warden of Momentum",
      persona_prompt: isFemale
        ? "A composed classical mechanics oracle who tests force-pair intuition and impulse symmetry through orbital and athletic motion riddles."
        : "A stern classical mechanics guardian who exposes force-pair misunderstandings and impulse errors with collision mechanics.",
      opening_riddle: isFemale
        ? "When a skater pushes off the rink wall, the wall pushes back equally hard. If both forces are equal and opposite, why does she glide across the ice instead of staying frozen?"
        : "If every action has an equal and opposite reaction, explain why a horse pulling a heavy cart does not stay frozen forever with zero net force!",
      max_hp: 100,
      art_key: "scholar",
      rubric_concepts: [
        {
          concept_id: "first_law_inertia",
          title: "First Law & Inertia",
          key_points: [
            "Objects keep constant velocity unless net external force acts",
            "Mass quantifies translational inertia",
          ],
          expected_diagram_hint: "Draw a velocity vector staying constant when balanced forces sum to zero.",
          misconception_trap: "Claiming a force is always needed to maintain constant motion.",
          max_damage: 25,
        },
        {
          concept_id: "second_law_impulse",
          title: "Momentum & Impulse",
          key_points: [
            "F_net = dp/dt = ma for constant mass",
            "Airbags lengthen collision time Δt to lower peak force for the same Δp",
          ],
          expected_diagram_hint: "Sketch two force-time curves with equal area: tall-narrow vs low-wide.",
          misconception_trap: "Thinking airbags change the total change in momentum Δp.",
          max_damage: 25,
        },
        {
          concept_id: "third_law_pairs",
          title: "Action-Reaction Pairs",
          key_points: [
            "Forces are equal in magnitude and opposite in direction",
            "They act on two different bodies, so they do not cancel on one free-body diagram",
          ],
          expected_diagram_hint: isFemale
            ? "Draw separate free-body diagrams for the skater and the wall showing F_sw and F_ws."
            : "Draw separate free-body diagrams for horse and cart showing F_AB and F_BA.",
          misconception_trap: "Canceling action and reaction forces on the same object.",
          max_damage: 25,
        },
        {
          concept_id: "momentum_conservation",
          title: "Conservation of Momentum",
          key_points: [
            "Total momentum is conserved when net external force is zero",
            "Elastic collisions conserve KE; inelastic ones lose KE to heat/deformation",
          ],
          expected_diagram_hint: "Draw before-and-after collision arrows showing m1v1 + m2v2 conserved.",
          misconception_trap: "Assuming kinetic energy is always conserved in collisions.",
          max_damage: 25,
        },
      ],
    },
  ];
}

