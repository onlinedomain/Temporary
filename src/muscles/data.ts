// Les 208 muscles du site. Une paire gauche/droite compte pour un seul muscle.
// Ce fichier est aussi lu par scripts/build-muscles-model.mjs, qui associe chaque
// muscle à ses maillages dans l'atlas Z-Anatomy (« #n » : n-ième faisceau, compté
// depuis le pouce ou le gros orteil).

export type RegionId =
  | 'visage' | 'gorge' | 'cou' | 'buste' | 'dos' | 'epaule'
  | 'avantbras' | 'main' | 'bassin' | 'cuisse' | 'jambe' | 'pied'

export interface Region { id: RegionId; name: string; hint: string }

export interface Muscle {
  id: string
  region: RegionId
  name: string
  latin: string
  /** Rôle principal, montré après la réponse. */
  role: string
  /** Anciens noms ou variantes acceptés quand on écrit la réponse. */
  aliases: string[]
  meshes: string[]
}

export const REGIONS: Region[] = [
  { id: 'visage', name: 'Visage et crâne', hint: 'Mimiques et mastication' },
  { id: 'gorge', name: 'Yeux, langue et gorge', hint: 'Regard, voix et déglutition' },
  { id: 'cou', name: 'Cou et nuque', hint: 'Port et rotation de la tête' },
  { id: 'buste', name: 'Buste', hint: 'Poitrine, côtes et abdomen' },
  { id: 'dos', name: 'Dos', hint: 'Du trapèze aux muscles des vertèbres' },
  { id: 'epaule', name: 'Épaule et bras', hint: 'Coiffe des rotateurs, biceps, triceps' },
  { id: 'avantbras', name: 'Avant-bras', hint: 'Fléchisseurs et extenseurs' },
  { id: 'main', name: 'Main', hint: 'Pouce, petit doigt et paume' },
  { id: 'bassin', name: 'Hanche et bassin', hint: 'Fessiers et plancher pelvien' },
  { id: 'cuisse', name: 'Cuisse', hint: 'Quadriceps, adducteurs, ischio-jambiers' },
  { id: 'jambe', name: 'Jambe', hint: 'Mollet, tibia et chevilles' },
  { id: 'pied', name: 'Pied', hint: 'Plante, dos du pied et orteils' },
]

// nom | latin | maillages | rôle | variantes acceptées (séparées par des virgules)
const TABLE: Record<RegionId, string> = {
  visage: `
Frontal|Venter frontalis|frontalis|Hausse les sourcils et plisse le front|ventre frontal,occipito-frontal ventre frontal
Occipital|Venter occipitalis|occipitalis|Tire le cuir chevelu vers l’arrière|ventre occipital,occipito-frontal ventre occipital
Temporo-pariétal|M. temporoparietalis|temporoparietalis|Tend le cuir chevelu au-dessus de l’oreille|
Corrugateur du sourcil|M. corrugator supercilii|corrugator_supercilii|Fronce les sourcils|corrugateur,sourcilier
Procérus|M. procerus|procerus|Plisse la racine du nez|pyramidal du nez
Orbiculaire de l’œil|M. orbicularis oculi|orbital_part_of_orbicularis_oculi palpebral_part_of_orbicularis_oculi|Ferme les paupières|orbiculaire des paupières
Nasal|M. nasalis|nasalis|Resserre et ouvre les narines|muscle du nez
Abaisseur du septum nasal|M. depressor septi nasi|depressor_septi_nasi|Abaisse la cloison du nez|abaisseur de la cloison nasale
Releveur de la lèvre supérieure et de l’aile du nez|M. levator labii superioris alaeque nasi|levator_nasolabialis|Relève la lèvre et dilate la narine|releveur naso-labial
Releveur de la lèvre supérieure|M. levator labii superioris|levator_labii_superioris|Relève la lèvre supérieure|
Releveur de l’angle de la bouche|M. levator anguli oris|levator_anguli_oris|Relève le coin de la bouche|canin,élévateur de l’angle de la bouche
Petit zygomatique|M. zygomaticus minor|zygomaticus_minor|Relève la lèvre supérieure vers le côté|
Grand zygomatique|M. zygomaticus major|zygomaticus_major|Étire la bouche vers le haut : le sourire|
Risorius|M. risorius|risorius|Étire le coin de la bouche sur le côté|
Buccinateur|M. buccinator|bucinator|Plaque la joue contre les dents, sert à souffler|
Orbiculaire de la bouche|M. orbicularis oris|orbicularis_oris|Ferme et avance les lèvres|orbiculaire des lèvres
Abaisseur de l’angle de la bouche|M. depressor anguli oris|depressor_anguli_oris|Abaisse le coin de la bouche : la moue|triangulaire des lèvres
Abaisseur de la lèvre inférieure|M. depressor labii inferioris|depressor_labii_inferioris|Abaisse la lèvre inférieure|carré du menton
Mentonnier|M. mentalis|mentalis|Relève et plisse le menton|muscle de la houppe du menton
Masséter|M. masseter|deep_part_of_masseter superficial_part_of_masseter|Ferme la mâchoire avec force|
Temporal|M. temporalis|temporalis|Ferme la mâchoire et la ramène en arrière|
Ptérygoïdien médial|M. pterygoideus medialis|medial_pterygoid|Ferme la mâchoire, face interne|ptérygoïdien interne
Ptérygoïdien latéral|M. pterygoideus lateralis|inferior_head_of_lateral_pterygoid superior_head_of_lateral_pterygoid|Avance la mâchoire et aide à ouvrir la bouche|ptérygoïdien externe`,
  gorge: `
Releveur de la paupière supérieure|M. levator palpebrae superioris|levator_palpebrae_superioris|Ouvre l’œil en levant la paupière|élévateur de la paupière supérieure
Droit supérieur|M. rectus superior|superior_rectus|Tourne l’œil vers le haut|droit supérieur de l’œil
Droit inférieur|M. rectus inferior|inferior_rectus|Tourne l’œil vers le bas|droit inférieur de l’œil
Droit médial|M. rectus medialis|medial_rectus|Tourne l’œil vers le nez|droit interne,droit médial de l’œil
Droit latéral|M. rectus lateralis|lateral_rectus|Tourne l’œil vers la tempe|droit externe,droit latéral de l’œil
Oblique supérieur|M. obliquus superior|superior_oblique|Tourne l’œil vers le bas et le fait pivoter|grand oblique de l’œil,oblique supérieur de l’œil
Oblique inférieur|M. obliquus inferior|inferior_oblique|Tourne l’œil vers le haut et le fait pivoter|petit oblique de l’œil,oblique inférieur de l’œil
Génioglosse|M. genioglossus|genioglossus|Tire la langue hors de la bouche|
Hyoglosse|M. hyoglossus|hyoglossus|Abaisse la langue|
Palato-pharyngien|M. palatopharyngeus|palatopharyngeus|Relève le pharynx pendant la déglutition|pharyngo-staphylin
Stylo-pharyngien|M. stylopharyngeus|stylopharyngeus|Relève et élargit le pharynx|
Constricteur supérieur du pharynx|M. constrictor pharyngis superior|superior_pharyngeal_constrictor|Resserre le haut du pharynx|constricteur supérieur
Constricteur moyen du pharynx|M. constrictor pharyngis medius|middle_pharyngeal_constrictor|Resserre le milieu du pharynx|constricteur moyen
Constricteur inférieur du pharynx|M. constrictor pharyngis inferior|inferior_pharyngeal_constrictor|Resserre le bas du pharynx|constricteur inférieur
Crico-thyroïdien|M. cricothyroideus|oblique_part_of_cricothyroid straight_part_of_cricothyroid|Tend les cordes vocales : sons aigus|
Crico-aryténoïdien postérieur|M. cricoarytenoideus posterior|posterior_crico_arytenoid|Écarte les cordes vocales pour respirer|
Crico-aryténoïdien latéral|M. cricoarytenoideus lateralis|lateral_crico_arytenoid|Rapproche les cordes vocales|
Thyro-aryténoïdien|M. thyroarytenoideus|external_part_of_thyro_arytenoid thyro_epiglottic_part_of_thyro_arytenoid|Détend les cordes vocales : sons graves|
Aryténoïdien transverse|M. arytenoideus transversus|transverse_arytenoid|Ferme l’arrière de la glotte|`,
  cou: `
Platysma|Platysma|platysma|Tend la peau du cou et abaisse la mâchoire|peaucier du cou
Sterno-cléido-mastoïdien|M. sternocleidomastoideus|sternocleidomastoid|Tourne et incline la tête|scm
Digastrique|M. digastricus|anterior_belly_of_digastric intermediate_tendon_of_digastric posterior_belly_of_digastric|Ouvre la bouche et relève l’os hyoïde|
Stylo-hyoïdien|M. stylohyoideus|stylohyoid|Relève l’os hyoïde vers l’arrière|
Mylo-hyoïdien|M. mylohyoideus|mylohyoid|Forme le plancher de la bouche|
Génio-hyoïdien|M. geniohyoideus|geniohyoid|Avance l’os hyoïde|
Omo-hyoïdien|M. omohyoideus|omohyoid|Abaisse l’os hyoïde, relié à la scapula|
Sterno-hyoïdien|M. sternohyoideus|sternohyoid|Abaisse l’os hyoïde, relié au sternum|
Sterno-thyroïdien|M. sternothyroideus|sternothyroid|Abaisse le larynx|
Thyro-hyoïdien|M. thyrohyoideus|thyrohyoid|Relève le larynx|
Scalène antérieur|M. scalenus anterior|scalenus_anterior|Incline le cou et soulève la première côte|
Scalène moyen|M. scalenus medius|scalenus_medius|Incline le cou et soulève la première côte|
Scalène postérieur|M. scalenus posterior|scalenus_posterior|Incline le cou et soulève la deuxième côte|
Long du cou|M. longus colli|longus_colli|Fléchit le cou vers l’avant|
Long de la tête|M. longus capitis|longus_capitis|Fléchit la tête vers l’avant|
Droit antérieur de la tête|M. rectus capitis anterior|rectus_anterior_capitis|Fléchit la tête sur l’atlas|petit droit antérieur de la tête
Droit latéral de la tête|M. rectus capitis lateralis|rectus_lateralis_capitis|Incline la tête sur le côté|
Splénius de la tête|M. splenius capitis|splenius_capitis|Redresse et tourne la tête|
Splénius du cou|M. splenius colli|splenius_colli|Redresse et tourne le cou|splénius cervical
Grand droit postérieur de la tête|M. rectus capitis posterior major|rectus_posterior_major_capitis|Redresse la tête et la tourne|
Petit droit postérieur de la tête|M. rectus capitis posterior minor|rectus_posterior_minor_capitis|Redresse la tête|
Oblique inférieur de la tête|M. obliquus capitis inferior|obliquus_inferior_capitis|Tourne la tête : le « non »|grand oblique de la tête
Oblique supérieur de la tête|M. obliquus capitis superior|obliquus_superior_capitis|Redresse et incline la tête|petit oblique de la tête`,
  buste: `
Grand pectoral|M. pectoralis major|abdominal_part_of_pectoralis_major clavicular_head_of_pectoralis_major sternocostal_head_of_pectoralis_major|Ramène le bras vers la poitrine|pectoral
Petit pectoral|M. pectoralis minor|pectoralis_minor|Abaisse l’épaule et la tire vers l’avant|
Subclavier|M. subclavius|subclavius|Stabilise la clavicule|sous-clavier
Dentelé antérieur|M. serratus anterior|serratus_anterior|Plaque la scapula contre les côtes|grand dentelé
Intercostaux externes|Mm. intercostales externi|external_intercostal_muscles|Soulèvent les côtes à l’inspiration|intercostal externe
Intercostaux internes|Mm. intercostales interni|internal_intercostal_muscles|Abaissent les côtes à l’expiration forcée|intercostal interne
Intercostaux intimes|Mm. intercostales intimi|innermost_intercostal_muscles|Couche la plus profonde entre les côtes|intercostal intime
Transverse du thorax|M. transversus thoracis|transversus_thoracis|Abaisse les côtes, derrière le sternum|triangulaire du sternum
Diaphragme|Diaphragma|diaphragm|Muscle principal de l’inspiration|
Droit de l’abdomen|M. rectus abdominis|rectus_abdominis|Fléchit le tronc : la « tablette »|grand droit de l’abdomen,grand droit,droit abdominal
Oblique externe de l’abdomen|M. obliquus externus abdominis|external_abdominal_oblique|Tourne et incline le tronc, couche superficielle|oblique externe,grand oblique
Oblique interne de l’abdomen|M. obliquus internus abdominis|internal_abdominal_oblique|Tourne et incline le tronc, couche moyenne|oblique interne,petit oblique
Transverse de l’abdomen|M. transversus abdominis|transversus_abdominis|Gaine le ventre, couche profonde|transverse
Pyramidal|M. pyramidalis|pyramidalis|Tend la ligne blanche, au-dessus du pubis|pyramidal de l’abdomen`,
  dos: `
Trapèze|M. trapezius|ascending_part_of_trapezius descending_part_of_trapezius transverse_part_of_trapezius|Hausse, recule et abaisse les épaules|
Grand dorsal|M. latissimus dorsi|latissimus_dorsi|Tire le bras vers le bas et l’arrière|
Élévateur de la scapula|M. levator scapulae|levator_scapulae|Hausse la scapula|angulaire de l’omoplate,releveur de la scapula
Petit rhomboïde|M. rhomboideus minor|rhomboid_minor|Rapproche la scapula de la colonne|
Grand rhomboïde|M. rhomboideus major|rhomboid_major|Rapproche la scapula de la colonne|
Dentelé postéro-supérieur|M. serratus posterior superior|serratus_posterior_superior|Relié aux côtes du haut, aide à inspirer|petit dentelé postéro-supérieur,dentelé postérieur supérieur
Dentelé postéro-inférieur|M. serratus posterior inferior|serratus_posterior_inferior|Relié aux côtes du bas, aide à expirer|petit dentelé postéro-inférieur,dentelé postérieur inférieur
Ilio-costal du cou|M. iliocostalis colli|iliocostalis_colli|Redresse le cou, colonne externe|iliocostal cervical
Ilio-costal du thorax|M. iliocostalis thoracis|iliocostalis_thoracis|Redresse le haut du dos, colonne externe|iliocostal thoracique
Ilio-costal des lombes|M. iliocostalis lumborum|iliocostalis_lumborum|Redresse le bas du dos, colonne externe|iliocostal lombaire
Longissimus de la tête|M. longissimus capitis|longissimus_capitis|Redresse et incline la tête, colonne moyenne|petit complexus
Longissimus du cou|M. longissimus colli|longissimus_colli|Redresse le cou, colonne moyenne|longissimus cervical
Longissimus du thorax|M. longissimus thoracis|longissimus_thoracis|Redresse le dos, colonne moyenne|long dorsal,longissimus thoracique
Épineux du cou|M. spinalis colli|spinalis_colli|Redresse le cou, contre les épines des vertèbres|épineux cervical
Épineux du thorax|M. spinalis thoracis|spinalis_thoracis|Redresse le dos, contre les épines des vertèbres|épineux thoracique
Semi-épineux du cou|M. semispinalis colli|semispinalis_colli|Redresse et tourne le cou|demi-épineux du cou,semi-épineux cervical
Semi-épineux du thorax|M. semispinalis thoracis|semispinalis_thoracis|Redresse et tourne le haut du dos|demi-épineux du thorax,semi-épineux thoracique
Multifides|Mm. multifidi|multifidus_colli multifidus_lumborum multifidus_thoracis|Stabilisent les vertèbres une à une|multifide,multifidus
Rotateurs|Mm. rotatores|rotatores|Petits muscles de rotation entre deux vertèbres|rotateurs du rachis
Interépineux|Mm. interspinales|interspinales_colli_muscles interspinales_lumborum_muscles interspinales_thoracis_muscles|Relient les épines de vertèbres voisines|
Intertransversaires des lombes|Mm. intertransversarii lumborum|dorsal_parts_of_lateral_intertransversarii_lumborum_muscles ventral_parts_of_lateral_intertransversarii_lumborum_muscles|Inclinent les lombaires sur le côté|intertransversaires
Élévateurs des côtes|Mm. levatores costarum|levatores_breves_costarum levatores_longi_costarum|Soulèvent les côtes depuis les vertèbres|surcostaux
Carré des lombes|M. quadratus lumborum|quadratus_lumborum|Incline le tronc sur le côté|`,
  epaule: `
Deltoïde|M. deltoideus|acromial_part_of_deltoid clavicular_part_of_deltoid scapular_spinal_part_of_deltoid|Écarte le bras du corps|
Supra-épineux|M. supraspinatus|supraspinatus|Coiffe des rotateurs : amorce l’écartement du bras|sus-épineux
Infra-épineux|M. infraspinatus|infraspinatus|Coiffe des rotateurs : tourne le bras vers l’extérieur|sous-épineux
Petit rond|M. teres minor|teres_minor|Coiffe des rotateurs : tourne le bras vers l’extérieur|
Subscapulaire|M. subscapularis|subscapularis|Coiffe des rotateurs : tourne le bras vers l’intérieur|sous-scapulaire
Grand rond|M. teres major|teres_major|Ramène le bras contre le corps et vers l’arrière|
Biceps brachial|M. biceps brachii|long_head_of_biceps_brachii short_head_of_biceps_brachii|Fléchit le coude et tourne la paume vers le haut|biceps
Brachial|M. brachialis|brachialis|Fléchit le coude, sous le biceps|brachial antérieur
Coraco-brachial|M. coracobrachialis|coracobrachialis|Ramène le bras vers l’avant et le corps|
Triceps brachial|M. triceps brachii|lateral_head_of_triceps_brachii long_head_of_triceps_brachii medial_head_of_triceps_brachii|Tend le coude|triceps
Anconé|M. anconeus|anconeus|Aide à tendre le coude|`,
  avantbras: `
Rond pronateur|M. pronator teres|deep_head_of_pronator_teres superficial_head_of_pronator_teres|Tourne la paume vers le bas|
Fléchisseur radial du carpe|M. flexor carpi radialis|flexor_carpi_radialis|Fléchit le poignet côté pouce|grand palmaire
Long palmaire|M. palmaris longus|palmaris_longus|Fléchit le poignet et tend la paume|petit palmaire
Fléchisseur ulnaire du carpe|M. flexor carpi ulnaris|humeral_head_of_flexor_carpi_ulnaris ulnar_head_of_flexor_carpi_ulnaris|Fléchit le poignet côté petit doigt|cubital antérieur
Fléchisseur superficiel des doigts|M. flexor digitorum superficialis|humero_ulnar_head_of_flexor_digitorum_superficialis radial_head_of_flexor_digitorum_superficialis|Fléchit les phalanges moyennes|fléchisseur commun superficiel des doigts
Fléchisseur profond des doigts|M. flexor digitorum profundus|flexor_digitorum_profundus|Fléchit le bout des doigts|fléchisseur commun profond des doigts
Long fléchisseur du pouce|M. flexor pollicis longus|flexor_pollicis_longus|Fléchit le bout du pouce|long fléchisseur propre du pouce
Carré pronateur|M. pronator quadratus|pronator_quadratus|Tourne la paume vers le bas, près du poignet|
Brachio-radial|M. brachioradialis|brachioradialis|Fléchit le coude, pouce vers le haut|long supinateur,huméro-stylo-radial
Long extenseur radial du carpe|M. extensor carpi radialis longus|extensor_carpi_radialis_longus|Redresse le poignet côté pouce|premier radial
Court extenseur radial du carpe|M. extensor carpi radialis brevis|extensor_carpi_radialis_brevis|Redresse le poignet|deuxième radial
Extenseur des doigts|M. extensor digitorum|extensor_digitorum|Tend les doigts|extenseur commun des doigts
Extenseur du petit doigt|M. extensor digiti minimi|extensor_digiti_minimi|Tend le petit doigt|extenseur propre du petit doigt
Extenseur ulnaire du carpe|M. extensor carpi ulnaris|humeral_head_of_extensor_carpi_ulnaris ulnar_head_of_extensor_carpi_ulnaris|Redresse le poignet côté petit doigt|cubital postérieur
Supinateur|M. supinator|supinator|Tourne la paume vers le haut|court supinateur
Long abducteur du pouce|M. abductor pollicis longus|abductor_pollicis_longus|Écarte le pouce|
Court extenseur du pouce|M. extensor pollicis brevis|extensor_pollicis_brevis|Tend la première phalange du pouce|
Long extenseur du pouce|M. extensor pollicis longus|extensor_pollicis_longus|Tend le bout du pouce|
Extenseur de l’index|M. extensor indicis|extensor_indicis|Tend l’index seul|extenseur propre de l’index`,
  main: `
Court abducteur du pouce|M. abductor pollicis brevis|abductor_pollicis_brevis|Écarte le pouce de la paume|
Court fléchisseur du pouce|M. flexor pollicis brevis|deep_head_of_flexor_pollicis_brevis superficial_head_of_flexor_pollicis_brevis|Fléchit la base du pouce|
Opposant du pouce|M. opponens pollicis|opponens_pollicis|Amène le pouce face aux autres doigts|
Adducteur du pouce|M. adductor pollicis|oblique_head_of_adductor_pollicis transverse_head_of_adductor_pollicis|Ramène le pouce contre la main|
Abducteur du petit doigt|M. abductor digiti minimi manus|abductor_digiti_minimi_of_hand|Écarte le petit doigt|
Court fléchisseur du petit doigt|M. flexor digiti minimi brevis manus|flexor_digiti_minimi_of_hand|Fléchit la base du petit doigt|fléchisseur du petit doigt
Opposant du petit doigt|M. opponens digiti minimi manus|opponens_digiti_minimi_of_hand|Creuse la paume côté petit doigt|
1er lombrical de la main|M. lumbricalis manus I|lumbrical_muscles_of_hand#1|Côté index : fléchit la base du doigt et tend son bout|
2e lombrical de la main|M. lumbricalis manus II|lumbrical_muscles_of_hand#2|Côté majeur : fléchit la base du doigt et tend son bout|
3e lombrical de la main|M. lumbricalis manus III|lumbrical_muscles_of_hand#3|Côté annulaire : fléchit la base du doigt et tend son bout|
4e lombrical de la main|M. lumbricalis manus IV|lumbrical_muscles_of_hand#4|Côté petit doigt : fléchit la base du doigt et tend son bout|
1er interosseux dorsal de la main|M. interosseus dorsalis manus I|dorsal_interossei_muscles_of_hand#1|Entre pouce et index : écarte l’index|
2e interosseux dorsal de la main|M. interosseus dorsalis manus II|dorsal_interossei_muscles_of_hand#2|Entre index et majeur : écarte les doigts|
3e interosseux dorsal de la main|M. interosseus dorsalis manus III|dorsal_interossei_muscles_of_hand#3|Entre majeur et annulaire : écarte les doigts|
4e interosseux dorsal de la main|M. interosseus dorsalis manus IV|dorsal_interossei_muscles_of_hand#4|Entre annulaire et petit doigt : écarte l’annulaire|
Interosseux palmaire|M. interosseus palmaris|palmar_interossei_muscles|Resserre les doigts ; la main en compte plusieurs, un seul est montré|interosseux palmaires`,
  bassin: `
Grand fessier|M. gluteus maximus|gluteus_maximus|Tend la hanche : se lever, monter, courir|grand glutéal
Moyen fessier|M. gluteus medius|gluteus_medius|Écarte la cuisse et stabilise le bassin|moyen glutéal
Petit fessier|M. gluteus minimus|gluteus_minimus|Écarte la cuisse, sous le moyen fessier|petit glutéal
Tenseur du fascia lata|M. tensor fasciae latae|tensor_fasciae_latae|Tend le fascia lata et fléchit la hanche|tfl
Piriforme|M. piriformis|piriformis|Tourne la cuisse vers l’extérieur|pyramidal du bassin
Jumeau supérieur|M. gemellus superior|superior_gemellus|Tourne la cuisse vers l’extérieur|
Jumeau inférieur|M. gemellus inferior|inferior_gemellus|Tourne la cuisse vers l’extérieur|
Obturateur interne|M. obturatorius internus|obturator_internus|Tourne la cuisse vers l’extérieur, depuis l’intérieur du bassin|
Obturateur externe|M. obturatorius externus|obturator_externus|Tourne la cuisse vers l’extérieur, depuis l’avant du bassin|
Carré fémoral|M. quadratus femoris|quadratus_femoris|Tourne la cuisse vers l’extérieur, sous les jumeaux|carré crural
Iliaque|M. iliacus|iliacus|Fléchit la hanche, partie iliaque de l’ilio-psoas|
Grand psoas|M. psoas major|psoas_major|Fléchit la hanche, partie lombaire de l’ilio-psoas|psoas
Coccygien|M. coccygeus|coccygeus|Soutient l’arrière du plancher pelvien|ischio-coccygien
Ilio-coccygien|M. iliococcygeus|iliococcygeus|Soutient les organes du bassin, partie de l’élévateur de l’anus|
Pubo-coccygien|M. pubococcygeus|pubococcygeus|Soutient les organes du bassin, partie de l’élévateur de l’anus|
Sphincter externe de l’anus|M. sphincter ani externus|external_anal_sphincter|Assure la continence volontaire|sphincter anal externe`,
  cuisse: `
Droit fémoral|M. rectus femoris|rectus_femoris|Quadriceps : tend le genou et fléchit la hanche|droit antérieur de la cuisse,droit antérieur
Vaste latéral|M. vastus lateralis|vastus_lateralis|Quadriceps : tend le genou, côté externe|vaste externe
Vaste médial|M. vastus medialis|vastus_medialis|Quadriceps : tend le genou, côté interne|vaste interne
Vaste intermédiaire|M. vastus intermedius|vastus_intermedius|Quadriceps : tend le genou, sous le droit fémoral|crural
Sartorius|M. sartorius|sartorius|Fléchit et croise la jambe : position du tailleur|couturier
Pectiné|M. pectineus|pectineus|Ramène et fléchit la cuisse|
Long adducteur|M. adductor longus|adductor_longus|Ramène la cuisse vers l’intérieur|moyen adducteur
Court adducteur|M. adductor brevis|adductor_brevis|Ramène la cuisse vers l’intérieur|petit adducteur
Grand adducteur|M. adductor magnus|adductor_magnus adductor_minimus|Le plus puissant des adducteurs|
Gracile|M. gracilis|gracilis|Ramène la cuisse et fléchit le genou|droit interne de la cuisse
Biceps fémoral|M. biceps femoris|long_head_of_biceps_femoris short_head_of_biceps_femoris|Ischio-jambier externe : fléchit le genou|biceps crural
Semi-tendineux|M. semitendinosus|semitendinosus|Ischio-jambier interne, terminé par un long tendon|demi-tendineux
Semi-membraneux|M. semimembranosus|semimembranosus|Ischio-jambier interne et profond|demi-membraneux`,
  jambe: `
Tibial antérieur|M. tibialis anterior|tibialis_anterior|Relève le pied|jambier antérieur
Long extenseur des orteils|M. extensor digitorum longus|extensor_digitorum_longus tendon_of_extensor_digitorum_longus|Tend les orteils et relève le pied|extenseur commun des orteils
Long extenseur de l’hallux|M. extensor hallucis longus|extensor_hallucis_longus|Tend le gros orteil|long extenseur du gros orteil,extenseur propre du gros orteil
Troisième fibulaire|M. fibularis tertius|fibularis_tertius|Relève le bord externe du pied|troisième péronier,péronier antérieur,3e fibulaire
Long fibulaire|M. fibularis longus|fibularis_longus|Tourne la plante vers l’extérieur, soutient la voûte|long péronier latéral,long péronier
Court fibulaire|M. fibularis brevis|fibularis_brevis|Tourne la plante vers l’extérieur|court péronier latéral,court péronier
Gastrocnémien|M. gastrocnemius|lateral_head_of_gastrocnemius medial_head_of_gastrocnemius|Mollet : pointe le pied et fléchit le genou|jumeaux,jumeaux du mollet
Soléaire|M. soleus|soleus|Mollet profond : pointe le pied, tient la posture|
Plantaire|M. plantaris|plantaris|Petit muscle au très long tendon, aide le mollet|plantaire grêle
Poplité|M. popliteus|popliteus|Déverrouille le genou tendu|
Tibial postérieur|M. tibialis posterior|tibialis_posterior|Soutient la voûte et tourne la plante vers l’intérieur|jambier postérieur
Long fléchisseur des orteils|M. flexor digitorum longus|flexor_digitorum_longus|Fléchit les orteils|fléchisseur commun des orteils
Long fléchisseur de l’hallux|M. flexor hallucis longus|flexor_hallucis_longus|Fléchit le gros orteil, donne l’élan du pas|long fléchisseur du gros orteil`,
  pied: `
Court extenseur des orteils|M. extensor digitorum brevis|extensor_digitorum_brevis|Tend les orteils, sur le dos du pied|pédieux
Court extenseur de l’hallux|M. extensor hallucis brevis|extensor_hallucis_brevis|Tend le gros orteil, sur le dos du pied|court extenseur du gros orteil
Abducteur de l’hallux|M. abductor hallucis|abductor_hallucis|Écarte le gros orteil, bord interne du pied|abducteur du gros orteil
Court fléchisseur de l’hallux|M. flexor hallucis brevis|lateral_head_of_flexor_hallucis_brevis medial_head_of_flexor_hallucis_brevis|Fléchit la base du gros orteil|court fléchisseur du gros orteil
Adducteur de l’hallux|M. adductor hallucis|oblique_head_of_adductor_hallucis transverse_head_of_adductor_hallucis|Ramène le gros orteil vers les autres|adducteur du gros orteil
Court fléchisseur des orteils|M. flexor digitorum brevis|flexor_digitorum_brevis|Fléchit les orteils, au centre de la plante|court fléchisseur plantaire
Carré plantaire|M. quadratus plantae|quadratus_plantae|Redresse la traction du long fléchisseur des orteils|chair carrée de sylvius
Abducteur du petit orteil|M. abductor digiti minimi pedis|abductor_digiti_minimi_of_foot|Écarte le petit orteil, bord externe du pied|
Court fléchisseur du petit orteil|M. flexor digiti minimi brevis pedis|flexor_digiti_minimi_of_foot|Fléchit la base du petit orteil|fléchisseur du petit orteil
Opposant du petit orteil|M. opponens digiti minimi pedis|opponens_digiti_minimi_of_foot|Tire le cinquième métatarsien vers l’intérieur|
Lombrical du pied|M. lumbricalis pedis|lumbrical_muscles_of_foot|Fléchit la base d’un orteil ; le pied en compte quatre, un seul est montré|lombricaux du pied
1er interosseux dorsal du pied|M. interosseus dorsalis pedis I|dorsal_interossei_muscles_of_foot#1|Entre les 1er et 2e métatarsiens : écarte les orteils|
2e interosseux dorsal du pied|M. interosseus dorsalis pedis II|dorsal_interossei_muscles_of_foot#2|Entre les 2e et 3e métatarsiens : écarte les orteils|
3e interosseux dorsal du pied|M. interosseus dorsalis pedis III|dorsal_interossei_muscles_of_foot#3|Entre les 3e et 4e métatarsiens : écarte les orteils|
4e interosseux dorsal du pied|M. interosseus dorsalis pedis IV|dorsal_interossei_muscles_of_foot#4|Entre les 4e et 5e métatarsiens : écarte les orteils|
1er interosseux plantaire|M. interosseus plantaris I|plantar_interossei_muscles#1|Ramène le 3e orteil vers le 2e|
2e interosseux plantaire|M. interosseus plantaris II|plantar_interossei_muscles#2|Ramène le 4e orteil vers le 2e|
3e interosseux plantaire|M. interosseus plantaris III|plantar_interossei_muscles#3|Ramène le 5e orteil vers le 2e|`,
}

export const slug = (s: string) =>
  s.toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export const MUSCLES: Muscle[] = REGIONS.flatMap((region) =>
  TABLE[region.id].trim().split('\n').map((line) => {
    const [name, latin, meshes, role, aliases] = line.split('|')
    return {
      id: slug(name),
      region: region.id,
      name,
      latin,
      role,
      meshes: meshes.split(' '),
      aliases: aliases ? aliases.split(',') : [],
    }
  }),
)
