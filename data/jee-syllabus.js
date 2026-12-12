// Complete JEE Main + Advanced Syllabus Data
// Organized by Subject -> Branch -> Chapters -> Subtopics + Metadata

export const SUBJECTS = [
  { id: 'physics', name: 'Physics', color: '#38bdf8', accent: '#0284c7' },
  { id: 'chemistry', name: 'Chemistry', color: '#34d399', accent: '#059669' },
  { id: 'maths', name: 'Mathematics', color: '#a78bfa', accent: '#7c3aed' }
];

export const STAGES = [
  { id: 'theory', label: 'Theory / Lectures' },
  { id: 'notes', label: 'Notes & Formulas' },
  { id: 'practice', label: 'Module / Sheet' },
  { id: 'pyq', label: 'PYQs' },
  { id: 'revision', label: 'Revised' }
];

export const MASTERY_LEVELS = [
  { id: 'not-started', label: 'Not Started' },
  { id: 'learning', label: 'Learning' },
  { id: 'practicing', label: 'Practicing' },
  { id: 'needs-revision', label: 'Needs Revision' },
  { id: 'mastered', label: 'Mastered' }
];

export const DEFAULT_SYLLABUS = [
  // ================= PHYSICS =================
  {
    id: 'phy-units',
    subject: 'physics',
    branch: 'General Physics',
    name: 'Units, Dimensions & Error Analysis',
    cls: '11',
    weightage: 'Medium',
    targetQuestions: 80,
    subtopics: ['Dimensional Analysis', 'Significant Figures', 'Error Propagation', 'Vernier Calipers & Screw Gauge']
  },
  {
    id: 'phy-kinematics',
    subject: 'physics',
    branch: 'Mechanics',
    name: 'Kinematics (1D & 2D)',
    cls: '11',
    weightage: 'High',
    targetQuestions: 140,
    subtopics: ['Motion in 1D & Graphs', 'Projectile Motion', 'Relative Velocity', 'River-Boat & Rain-Man Problems']
  },
  {
    id: 'phy-nlm',
    subject: 'physics',
    branch: 'Mechanics',
    name: 'Laws of Motion & Friction',
    cls: '11',
    weightage: 'High',
    targetQuestions: 150,
    subtopics: ['Free Body Diagrams & Constraints', 'Pseudo Force', 'Static & Kinetic Friction', 'Circular Dynamics']
  },
  {
    id: 'phy-wep',
    subject: 'physics',
    branch: 'Mechanics',
    name: 'Work, Energy & Power',
    cls: '11',
    weightage: 'High',
    targetQuestions: 130,
    subtopics: ['Work-Energy Theorem', 'Conservative Forces & Potential Energy', 'Vertical Circular Motion', 'Power & Equilibrium']
  },
  {
    id: 'phy-com',
    subject: 'physics',
    branch: 'Mechanics',
    name: 'Centre of Mass & Collisions',
    cls: '11',
    weightage: 'Medium',
    targetQuestions: 130,
    subtopics: ['COM of Continuous Bodies', 'Conservation of Momentum', 'Elastic & Inelastic Collisions', 'Variable Mass Systems']
  },
  {
    id: 'phy-rotational',
    subject: 'physics',
    branch: 'Mechanics',
    name: 'Rotational Motion',
    cls: '11',
    weightage: 'High',
    targetQuestions: 180,
    subtopics: ['Moment of Inertia', 'Torque & Angular Acceleration', 'Angular Momentum Conservation', 'Rolling Motion & Instantaneous Axis']
  },
  {
    id: 'phy-gravitation',
    subject: 'physics',
    branch: 'Mechanics',
    name: 'Gravitation',
    cls: '11',
    weightage: 'Medium',
    targetQuestions: 100,
    subtopics: ['Gravitational Field & Potential', 'Kepler Laws', 'Escape & Orbital Velocity', 'Satellites & Energy']
  },
  {
    id: 'phy-solids-fluids',
    subject: 'physics',
    branch: 'Properties of Matter',
    name: 'Mechanical Properties of Solids & Fluids',
    cls: '11',
    weightage: 'Medium',
    targetQuestions: 120,
    subtopics: ['Elasticity & Young Modulus', 'Pascal & Archimedes Principle', 'Bernoulli Theorem & Viscosity', 'Surface Tension & Capillarity']
  },
  {
    id: 'phy-thermo',
    subject: 'physics',
    branch: 'Thermal Physics',
    name: 'Thermal Physics, KTG & Thermodynamics',
    cls: '11',
    weightage: 'High',
    targetQuestions: 160,
    subtopics: ['Calorimetry & Thermal Expansion', 'Heat Transfer (Conduction & Radiation)', 'Kinetic Theory of Gases', 'Laws of Thermodynamics & Carnot Cycle']
  },
  {
    id: 'phy-shm-waves',
    subject: 'physics',
    branch: 'Oscillations & Waves',
    name: 'SHM & Mechanical Waves',
    cls: '11',
    weightage: 'High',
    targetQuestions: 140,
    subtopics: ['SHM Kinematics & Energy', 'Pendulums & Spring Combinations', 'Travelling & Standing Waves', 'Organ Pipes, Beats & Doppler Effect']
  },
  {
    id: 'phy-electrostatics',
    subject: 'physics',
    branch: 'Electrodynamics',
    name: 'Electrostatics & Capacitance',
    cls: '12',
    weightage: 'High',
    targetQuestions: 180,
    subtopics: ['Coulomb Law & Electric Field', 'Gauss Law & Flux', 'Electric Potential & Dipole', 'Capacitors & Dielectrics']
  },
  {
    id: 'phy-current',
    subject: 'physics',
    branch: 'Electrodynamics',
    name: 'Current Electricity',
    cls: '12',
    weightage: 'High',
    targetQuestions: 150,
    subtopics: ['Drift Velocity & Ohm Law', 'Kirchhoff Laws & Circuits', 'RC Circuits', 'Measuring Instruments (Meter Bridge, Potentiometer)']
  },
  {
    id: 'phy-magnetism',
    subject: 'physics',
    branch: 'Electrodynamics',
    name: 'Moving Charges & Magnetism',
    cls: '12',
    weightage: 'High',
    targetQuestions: 150,
    subtopics: ['Biot-Savart & Ampere Law', 'Force on Moving Charge & Current', 'Torque on Magnetic Dipole', 'Earth Magnetism & Magnetic Materials']
  },
  {
    id: 'phy-emi-ac',
    subject: 'physics',
    branch: 'Electrodynamics',
    name: 'EMI & Alternating Current',
    cls: '12',
    weightage: 'High',
    targetQuestions: 140,
    subtopics: ['Faraday & Lenz Law', 'Motional EMF & Induced Electric Field', 'Self & Mutual Inductance (LR Circuits)', 'LCR Series/Parallel AC & Resonance']
  },
  {
    id: 'phy-emw',
    subject: 'physics',
    branch: 'Optics & Modern',
    name: 'Electromagnetic Waves',
    cls: '12',
    weightage: 'Low',
    targetQuestions: 50,
    subtopics: ['Displacement Current', 'EM Wave Properties & Energy Density', 'Electromagnetic Spectrum']
  },
  {
    id: 'phy-ray-optics',
    subject: 'physics',
    branch: 'Optics & Modern',
    name: 'Ray Optics & Optical Instruments',
    cls: '12',
    weightage: 'High',
    targetQuestions: 150,
    subtopics: ['Plane & Spherical Mirrors', 'Refraction, TIR & Prisms', 'Thin Lenses & Combinations', 'Microscope & Telescope']
  },
  {
    id: 'phy-wave-optics',
    subject: 'physics',
    branch: 'Optics & Modern',
    name: 'Wave Optics',
    cls: '12',
    weightage: 'Medium',
    targetQuestions: 110,
    subtopics: ['Huygens Principle', 'YDSE & Thin Film Interference', 'Diffraction', 'Polarization & Brewster Law']
  },
  {
    id: 'phy-modern',
    subject: 'physics',
    branch: 'Optics & Modern',
    name: 'Modern Physics & Nuclear Physics',
    cls: '12',
    weightage: 'High',
    targetQuestions: 160,
    subtopics: ['Photoelectric Effect & de Broglie', 'Bohr Model & X-Rays', 'Nuclear Binding Energy & Fission/Fusion', 'Radioactivity']
  },
  {
    id: 'phy-semiconductors',
    subject: 'physics',
    branch: 'Electronics',
    name: 'Semiconductors & Logic Gates',
    cls: '12',
    weightage: 'Medium',
    targetQuestions: 90,
    subtopics: ['Intrinsic & Extrinsic Semiconductors', 'PN Junction Diode & Rectifiers', 'Zener Diode & Photodiodes', 'Logic Gates']
  },

  // ================= CHEMISTRY =================
  {
    id: 'chem-mole',
    subject: 'chemistry',
    branch: 'Physical Chemistry',
    name: 'Mole Concept & Stoichiometry',
    cls: '11',
    weightage: 'Medium',
    targetQuestions: 120,
    subtopics: ['Molarity, Molality & Equivalents', 'Limiting Reagent', 'Redox Balancing', 'Eudiometry']
  },
  {
    id: 'chem-atomic',
    subject: 'chemistry',
    branch: 'Physical Chemistry',
    name: 'Atomic Structure',
    cls: '11',
    weightage: 'High',
    targetQuestions: 120,
    subtopics: ['Bohr Model & Hydrogen Spectrum', 'Quantum Numbers', 'Schrodinger Wave Equation & Orbitals', 'Electronic Configuration']
  },
  {
    id: 'chem-bonding',
    subject: 'chemistry',
    branch: 'Inorganic Chemistry',
    name: 'Chemical Bonding & Molecular Structure',
    cls: '11',
    weightage: 'High',
    targetQuestions: 150,
    subtopics: ['VSEPR & Hybridisation', 'Molecular Orbital Theory (MOT)', 'Fajan Rule & Dipole Moment', 'Hydrogen Bonding & Back Bonding']
  },
  {
    id: 'chem-thermo',
    subject: 'chemistry',
    branch: 'Physical Chemistry',
    name: 'Chemical Thermodynamics & Thermochemistry',
    cls: '11',
    weightage: 'High',
    targetQuestions: 140,
    subtopics: ['First Law & Enthalpy', 'Hess Law & Bond Enthalpy', 'Entropy & Second Law', 'Gibbs Free Energy']
  },
  {
    id: 'chem-equilibrium',
    subject: 'chemistry',
    branch: 'Physical Chemistry',
    name: 'Chemical & Ionic Equilibrium',
    cls: '11',
    weightage: 'High',
    targetQuestions: 150,
    subtopics: ['Kp, Kc & Le Chatelier Principle', 'pH of Acids/Bases & Salt Hydrolysis', 'Buffer Solutions & Indicators', 'Solubility Product (Ksp)']
  },
  {
    id: 'chem-periodic',
    subject: 'chemistry',
    branch: 'Inorganic Chemistry',
    name: 'Classification & Periodicity',
    cls: '11',
    weightage: 'Medium',
    targetQuestions: 90,
    subtopics: ['Atomic & Ionic Radii', 'Ionization Enthalpy', 'Electron Gain Enthalpy', 'Electronegativity & Oxide Nature']
  },
  {
    id: 'chem-goc',
    subject: 'chemistry',
    branch: 'Organic Chemistry',
    name: 'GOC, IUPAC & Isomerism',
    cls: '11',
    weightage: 'High',
    targetQuestions: 180,
    subtopics: ['IUPAC Nomenclature', 'Inductive, Resonance & Hyperconjugation', 'Acidic & Basic Strength', 'Structural, Geometrical & Optical Isomerism']
  },
  {
    id: 'chem-hydrocarbons',
    subject: 'chemistry',
    branch: 'Organic Chemistry',
    name: 'Hydrocarbons',
    cls: '11',
    weightage: 'High',
    targetQuestions: 140,
    subtopics: ['Alkanes & Free Radical Substitution', 'Alkenes & Electrophilic Addition', 'Alkynes Reactions', 'Aromaticity & Benzene Electrophilic Substitution']
  },
  {
    id: 'chem-solutions',
    subject: 'chemistry',
    branch: 'Physical Chemistry',
    name: 'Solutions & Colligative Properties',
    cls: '12',
    weightage: 'High',
    targetQuestions: 120,
    subtopics: ['Henry & Raoult Law', 'Ideal & Non-Ideal Solutions', 'Elevation in BP & Depression in FP', 'Osmotic Pressure & Van’t Hoff Factor']
  },
  {
    id: 'chem-electrochem',
    subject: 'chemistry',
    branch: 'Physical Chemistry',
    name: 'Electrochemistry',
    cls: '12',
    weightage: 'High',
    targetQuestions: 130,
    subtopics: ['Galvanic Cell & Nernst Equation', 'Conductance & Kohlrausch Law', 'Electrolysis & Faraday Laws', 'Batteries & Fuel Cells']
  },
  {
    id: 'chem-kinetics',
    subject: 'chemistry',
    branch: 'Physical Chemistry',
    name: 'Chemical Kinetics',
    cls: '12',
    weightage: 'High',
    targetQuestions: 120,
    subtopics: ['Rate Law & Order of Reaction', 'Zero & First Order Kinetics', 'Arrhenius Equation & Activation Energy', 'Parallel & Sequential Reactions']
  },
  {
    id: 'chem-pblock-df',
    subject: 'chemistry',
    branch: 'Inorganic Chemistry',
    name: 'p-Block, d & f-Block Elements',
    cls: '12',
    weightage: 'High',
    targetQuestions: 150,
    subtopics: ['Group 13-18 Trends & Compounds', 'Transition Elements Properties', 'KMnO4 & K2Cr2O7', 'Lanthanoids & Actinoids']
  },
  {
    id: 'chem-coordination',
    subject: 'chemistry',
    branch: 'Inorganic Chemistry',
    name: 'Coordination Compounds',
    cls: '12',
    weightage: 'High',
    targetQuestions: 140,
    subtopics: ['Werner Theory & IUPAC Naming', 'Isomerism in Complexes', 'VBT & Crystal Field Theory (CFT)', 'Organometallics & Stability']
  },
  {
    id: 'chem-haloalkanes',
    subject: 'chemistry',
    branch: 'Organic Chemistry',
    name: 'Haloalkanes, Alcohols, Phenols & Ethers',
    cls: '12',
    weightage: 'High',
    targetQuestions: 160,
    subtopics: ['SN1, SN2, E1, E2 Mechanisms', 'Grignard Reagent', 'Alcohol & Phenol Reactions', 'Ethers & Epoxides']
  },
  {
    id: 'chem-carbonyls',
    subject: 'chemistry',
    branch: 'Organic Chemistry',
    name: 'Aldehydes, Ketones, Acids & Amines',
    cls: '12',
    weightage: 'High',
    targetQuestions: 170,
    subtopics: ['Nucleophilic Addition', 'Aldol, Cannizzaro & Named Reactions', 'Carboxylic Acids & Derivatives', 'Amines & Diazonium Salts']
  },
  {
    id: 'chem-biomolecules',
    subject: 'chemistry',
    branch: 'Organic Chemistry',
    name: 'Biomolecules & Practical Chemistry',
    cls: '12',
    weightage: 'Medium',
    targetQuestions: 100,
    subtopics: ['Carbohydrates & Amino Acids', 'Nucleic Acids & Vitamins', 'Purification & Quantitative Analysis', 'Salt Analysis & Functional Group Tests']
  },

  // ================= MATHEMATICS =================
  {
    id: 'math-sets-quadratic',
    subject: 'maths',
    branch: 'Algebra',
    name: 'Sets, Relations, Functions & Quadratic',
    cls: '11',
    weightage: 'High',
    targetQuestions: 150,
    subtopics: ['Sets & Relations', 'Domain, Range & Inverse Functions', 'Nature of Roots & Location of Roots', 'Graphs & Theory of Equations']
  },
  {
    id: 'math-complex',
    subject: 'maths',
    branch: 'Algebra',
    name: 'Complex Numbers',
    cls: '11',
    weightage: 'High',
    targetQuestions: 140,
    subtopics: ['Modulus, Conjugate & Argument', 'De Moivre Theorem & Cube Roots of Unity', 'Rotation Theorem', 'Geometry in Argand Plane']
  },
  {
    id: 'math-seq',
    subject: 'maths',
    branch: 'Algebra',
    name: 'Sequences & Series',
    cls: '11',
    weightage: 'High',
    targetQuestions: 130,
    subtopics: ['AP, GP & HP', 'AGP & Special Series', 'Method of Differences', 'AM-GM-HM Inequalities']
  },
  {
    id: 'math-pnc-binomial',
    subject: 'maths',
    branch: 'Algebra',
    name: 'Permutations, Combinations & Binomial',
    cls: '11',
    weightage: 'High',
    targetQuestions: 160,
    subtopics: ['Fundamental Counting & Grouping', 'Circular Permutations & Derangement', 'General & Middle Terms in Binomial', 'Multinomial & Series Summation']
  },
  {
    id: 'math-trig',
    subject: 'maths',
    branch: 'Trigonometry',
    name: 'Trigonometric Ratios, Equations & ITF',
    cls: '11',
    weightage: 'Medium',
    targetQuestions: 120,
    subtopics: ['Identities & Compound Angles', 'Trigonometric Equations', 'Inverse Trigonometric Functions (ITF)', 'Properties & Principal Values']
  },
  {
    id: 'math-lines-circles',
    subject: 'maths',
    branch: 'Coordinate Geometry',
    name: 'Straight Lines & Circles',
    cls: '11',
    weightage: 'High',
    targetQuestions: 160,
    subtopics: ['Forms of Line & Angle Bisectors', 'Pair of Straight Lines', 'Equations & Tangents to Circle', 'Radical Axis & Family of Circles']
  },
  {
    id: 'math-conics',
    subject: 'maths',
    branch: 'Coordinate Geometry',
    name: 'Conic Sections (Parabola, Ellipse, Hyperbola)',
    cls: '11',
    weightage: 'High',
    targetQuestions: 180,
    subtopics: ['Parabola Standard & Tangents', 'Ellipse Properties & Auxiliary Circle', 'Hyperbola & Rectangular Hyperbola', 'Parametric Coordinates & Normals']
  },
  {
    id: 'math-matrices',
    subject: 'maths',
    branch: 'Algebra',
    name: 'Matrices & Determinants',
    cls: '12',
    weightage: 'High',
    targetQuestions: 140,
    subtopics: ['Properties of Determinants', 'Adjoint & Inverse of Matrix', 'System of Linear Equations', 'Cayley-Hamilton & Special Matrices']
  },
  {
    id: 'math-limits-diff',
    subject: 'maths',
    branch: 'Calculus',
    name: 'Limits, Continuity & Differentiability',
    cls: '12',
    weightage: 'High',
    targetQuestions: 150,
    subtopics: ['Standard Limits & L’Hopital / Expansions', 'Continuity & Types of Discontinuity', 'Differentiability & Functional Equations', 'Rules of Differentiation']
  },
  {
    id: 'math-aod',
    subject: 'maths',
    branch: 'Calculus',
    name: 'Application of Derivatives (AOD)',
    cls: '12',
    weightage: 'High',
    targetQuestions: 160,
    subtopics: ['Tangent & Normal', 'Monotonicity', 'Maxima & Minima', 'Rolle & Mean Value Theorems']
  },
  {
    id: 'math-integration',
    subject: 'maths',
    branch: 'Calculus',
    name: 'Indefinite & Definite Integration',
    cls: '12',
    weightage: 'High',
    targetQuestions: 180,
    subtopics: ['Substitution & Integration by Parts', 'King & Queen Properties of Definite Integrals', 'Leibniz Rule', 'Reduction Formulas & Limit of Sum']
  },
  {
    id: 'math-area-de',
    subject: 'maths',
    branch: 'Calculus',
    name: 'Area Under Curves & Differential Equations',
    cls: '12',
    weightage: 'High',
    targetQuestions: 140,
    subtopics: ['Area Bounded by Curves', 'Variable Separable & Homogeneous DE', 'Linear Differential Equations', 'Exact Differential Forms']
  },
  {
    id: 'math-vectors-3d',
    subject: 'maths',
    branch: 'Vectors & 3D',
    name: 'Vectors & 3D Geometry',
    cls: '12',
    weightage: 'High',
    targetQuestions: 170,
    subtopics: ['Dot, Cross & Scalar/Vector Triple Product', 'Direction Cosines & Ratios', 'Line in 3D & Skew Lines', 'Planes, Foot of Perpendicular & Distances']
  },
  {
    id: 'math-prob-stats',
    subject: 'maths',
    branch: 'Algebra',
    name: 'Probability & Statistics',
    cls: '12',
    weightage: 'High',
    targetQuestions: 130,
    subtopics: ['Conditional Probability & Bayes Theorem', 'Random Variables & Binomial Distribution', 'Mean, Variance & Standard Deviation']
  }
];
