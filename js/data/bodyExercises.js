/**
 * bodyExercises.js — Exercices de l'onglet Corps, par zone musculaire.
 * gear : avec matériel. body : au poids du corps, chez soi (sol, mur, chaise).
 * Les 4 premiers de chaque liste sont présélectionnés : ils forment la séance type.
 */
export const BODY_EXERCISES = {
  pectoraux: {
    gear: [
      { name: "Développé couché", equipment: "barbell", sets: 4, reps: "8-10", restSeconds: 90, tip: "Garde les pieds au sol et descends la barre avec contrôle vers la poitrine." },
      { name: "Développé incliné haltères", equipment: "dumbbell", sets: 3, reps: "8-12", restSeconds: 75, tip: "Garde les omoplates rapprochées et pousse les haltères sans cambrer le dos." },
      { name: "Écarté couché", equipment: "dumbbell", sets: 3, reps: "10-12", restSeconds: 60, tip: "Garde les coudes légèrement fléchis et arrête l'ouverture avant toute gêne." },
      { name: "Butterfly machine", equipment: "machine", sets: 3, reps: "10-12", restSeconds: 75, tip: "Garde les coudes souples, rapproche les bras devant la poitrine, puis reviens lentement." },
      { name: "Poulie vis-à-vis", equipment: "machine", sets: 3, reps: "12-15", restSeconds: 60, tip: "Rapproche les mains devant la poitrine sans hausser les épaules ni brusquer le geste." },
    ],
    body: [
      { name: "Pompes", equipment: "bodyweight", sets: 3, reps: "8-15", restSeconds: 60, tip: "Aligne tête, bassin et talons, puis rapproche la poitrine du sol sans creuser le dos." },
      { name: "Pompes larges", equipment: "bodyweight", sets: 3, reps: "8-12", restSeconds: 60, tip: "Pose les mains un peu au-delà des épaules et garde les coudes souples en descendant." },
      { name: "Pompes inclinées", equipment: "bodyweight", sets: 3, reps: "10-15", restSeconds: 60, tip: "Appuie les mains sur un mur stable ou un plan solide et garde le corps bien aligné." },
      { name: "Pompes serrées", equipment: "bodyweight", sets: 2, reps: "6-12", restSeconds: 60, tip: "Place les mains sous les épaules et descends lentement en gardant les coudes près du corps." },
    ],
  },
  epaules: {
    gear: [
      { name: "Développé militaire", equipment: "barbell", sets: 4, reps: "8-10", restSeconds: 90, tip: "Serre le ventre et pousse la barre au-dessus de la tête sans accentuer la cambrure." },
      { name: "Élévations latérales", equipment: "dumbbell", sets: 3, reps: "12-15", restSeconds: 60, tip: "Monte les bras jusqu'à hauteur d'épaule avec une charge légère et sans élan." },
      { name: "Oiseau haltères", equipment: "dumbbell", sets: 3, reps: "12-15", restSeconds: 60, tip: "Penche le buste avec le dos neutre et écarte les bras sans hausser les épaules." },
      { name: "Développé épaules machine", equipment: "machine", sets: 3, reps: "8-12", restSeconds: 75, tip: "Ajuste le siège pour pousser depuis les épaules et conserve les poignets alignés." },
      { name: "Élévations frontales", equipment: "dumbbell", sets: 2, reps: "12-15", restSeconds: 60, tip: "Lève les haltères devant toi jusqu'aux épaules sans balancer le buste." },
    ],
    body: [
      { name: "Pompes en V", equipment: "bodyweight", sets: 3, reps: "6-12", restSeconds: 60, tip: "Forme un V avec le bassin haut et rapproche doucement le sommet du crâne du sol." },
      { name: "Planche toucher d'épaule", equipment: "bodyweight", sets: 3, reps: "10 par côté", restSeconds: 60, tip: "En planche sur les mains, touche une épaule puis l'autre sans balancer le bassin." },
      { name: "Maintien bras en croix", equipment: "bodyweight", sets: 3, holdSeconds: 20, tip: "Tiens les bras à hauteur d'épaule, sans charge, et garde les épaules loin des oreilles." },
      { name: "Glissés au mur", equipment: "bodyweight", sets: 3, reps: "10-12", restSeconds: 45, tip: "Fais glisser les avant-bras sur le mur sans décoller les côtes ni hausser les épaules." },
    ],
  },
  trapezes: {
    gear: [
      { name: "Haussements d'épaules", equipment: "dumbbell", sets: 4, reps: "10-15", restSeconds: 60, tip: "Monte les épaules verticalement, marque une pause, puis relâche sans rouler les bras." },
      { name: "Rowing menton", equipment: "barbell", sets: 3, reps: "8-12", restSeconds: 75, tip: "Tire la barre près du corps jusqu'au bas de la poitrine sans monter les coudes trop haut." },
      { name: "Tirage visage", equipment: "machine", sets: 3, reps: "12-15", restSeconds: 60, tip: "Tire la corde vers le visage en écartant les mains et garde le cou détendu." },
      { name: "Rowing buste appuyé", equipment: "machine", sets: 3, reps: "10-12", restSeconds: 75, tip: "Garde la poitrine contre le support et rapproche les omoplates sans hausser les épaules." },
      { name: "Tractions", equipment: "pull-up-bar", sets: 3, reps: "6-10", restSeconds: 90, tip: "Initie le tirage en abaissant les épaules puis monte sans donner d'élan." },
    ],
    body: [
      { name: "Haussements sans charge", equipment: "bodyweight", sets: 3, reps: "15-20", restSeconds: 45, tip: "Monte les épaules vers les oreilles, tiens brièvement, puis redescends avec contrôle." },
      { name: "Y au sol", equipment: "bodyweight", sets: 3, reps: "10-12", restSeconds: 45, tip: "Allongé au sol, lève les bras en Y en gardant le front posé et les épaules basses." },
      { name: "Glissés en Y au mur", equipment: "bodyweight", sets: 3, reps: "10-12", restSeconds: 45, tip: "Fais glisser les mains en Y le long du mur sans cambrer ni hausser le cou." },
    ],
  },
  biceps: {
    gear: [
      { name: "Curl biceps barre", equipment: "barbell", sets: 4, reps: "8-12", restSeconds: 60, tip: "Garde les coudes près du buste et évite de balancer le corps pour monter la barre." },
      { name: "Curl marteau", equipment: "dumbbell", sets: 3, reps: "10-12", restSeconds: 60, tip: "Garde les pouces vers le haut et les coudes immobiles pendant toute la montée." },
      { name: "Curl biceps poulie", equipment: "machine", sets: 3, reps: "10-15", restSeconds: 60, tip: "Reste droit et plie les coudes sans les avancer pour garder la tension régulière." },
      { name: "Tractions supination", equipment: "pull-up-bar", sets: 3, reps: "6-10", restSeconds: 90, tip: "Prends une prise paumes vers toi et monte sans balancer les jambes." },
      { name: "Curl incliné haltères", equipment: "dumbbell", sets: 3, reps: "10-12", restSeconds: 60, tip: "Laisse les bras descendre sans douleur et remonte les haltères sans déplacer les coudes." },
    ],
    body: [
      { name: "Curl serviette sous pied", equipment: "bodyweight", sets: 3, reps: "10-15 par bras", restSeconds: 45, tip: "Assis, coince une serviette sous le pied et tire dessus en pliant le coude progressivement." },
      { name: "Curl isométrique", equipment: "bodyweight", sets: 3, holdSeconds: 20, tip: "Tire une main contre l'autre à hauteur de taille et maintiens les coudes près du buste." },
      { name: "Curl contre résistance", equipment: "bodyweight", sets: 3, reps: "10 par bras", restSeconds: 60, tip: "Avec une main, freine le poignet de l'autre bras pendant que tu plies lentement le coude." },
    ],
  },
  triceps: {
    gear: [
      { name: "Extension triceps poulie", equipment: "machine", sets: 4, reps: "10-15", restSeconds: 60, tip: "Garde les coudes près du corps et tends les bras sans verrouiller brutalement." },
      { name: "Barre au front", equipment: "barbell", sets: 3, reps: "8-12", restSeconds: 75, tip: "Garde les bras stables et fléchis les coudes vers le front avec une charge maîtrisée." },
      { name: "Développé couché prise serrée", equipment: "barbell", sets: 3, reps: "8-10", restSeconds: 90, tip: "Prends une largeur confortable et garde les poignets au-dessus des coudes en poussant." },
      { name: "Extension au-dessus tête", equipment: "dumbbell", sets: 3, reps: "10-12", restSeconds: 60, tip: "Garde les coudes orientés vers l'avant et descends l'haltère sans creuser le dos." },
      { name: "Dips assistés", equipment: "machine", sets: 3, reps: "8-12", restSeconds: 75, tip: "Descends avec contrôle dans une amplitude confortable et pousse sans hausser les épaules." },
    ],
    body: [
      { name: "Pompes serrées", equipment: "bodyweight", sets: 3, reps: "6-12", restSeconds: 60, tip: "Place les mains sous les épaules et garde les coudes près des côtes en descendant." },
      { name: "Dips sur chaise", equipment: "bodyweight", sets: 3, reps: "8-12", restSeconds: 60, tip: "Utilise une chaise stable, garde le dos proche du bord et limite la descente si l'épaule gêne." },
      { name: "Pompes contre mur", equipment: "bodyweight", sets: 3, reps: "12-20", restSeconds: 45, tip: "Place les mains proches l'une de l'autre au mur et garde les coudes orientés vers le bas." },
      { name: "Extension bras au sol", equipment: "bodyweight", sets: 3, reps: "8-12", restSeconds: 60, tip: "À genoux au sol, pose les avant-bras puis tends les coudes en gardant le tronc ferme." },
    ],
  },
  avantbras: {
    gear: [
      { name: "Flexions poignets", equipment: "barbell", sets: 3, reps: "12-15", restSeconds: 45, tip: "Pose les avant-bras sur les cuisses et fléchis les poignets sans décoller les coudes." },
      { name: "Extension poignets", equipment: "dumbbell", sets: 3, reps: "12-15", restSeconds: 45, tip: "Garde l'avant-bras posé et relève la main doucement sans faire pivoter le coude." },
      { name: "Marche du fermier", equipment: "dumbbell", sets: 3, holdSeconds: 30, tip: "Tiens les haltères le long du corps, marche droit et garde les épaules basses." },
      { name: "Suspension à la barre", equipment: "pull-up-bar", sets: 3, holdSeconds: 20, tip: "Suspends-toi à une barre solide avec les épaules actives et arrête avant que la prise lâche." },
      { name: "Curl inversé", equipment: "barbell", sets: 3, reps: "10-12", restSeconds: 60, tip: "Garde les paumes vers le sol et les poignets droits pendant la flexion des coudes." },
    ],
    body: [
      { name: "Essorage de serviette", equipment: "bodyweight", sets: 3, reps: "12 par côté", restSeconds: 45, tip: "Tords une serviette sèche dans chaque sens en gardant les poignets alignés." },
      { name: "Appuis sur les doigts", equipment: "bodyweight", sets: 3, holdSeconds: 10, tip: "À genoux sur le sol, appuie doucement sur les doigts puis allège si les poignets tirent." },
      { name: "Ouvrir et fermer les mains", equipment: "bodyweight", sets: 3, reps: "25", restSeconds: 45, tip: "Bras tendus devant toi, serre fort les poings puis écarte bien les doigts, sans t'arrêter." },
    ],
  },
  abdominaux: {
    gear: [
      { name: "Crunch machine", equipment: "machine", sets: 3, reps: "12-15", restSeconds: 45, tip: "Enroule le buste en rapprochant les côtes du bassin sans tirer sur la nuque." },
      { name: "Relevé de jambes suspendu", equipment: "pull-up-bar", sets: 3, reps: "8-12", restSeconds: 60, tip: "Enroule le bassin sans balancer les jambes et arrête si le bas du dos se creuse." },
      { name: "Crunch poulie", equipment: "machine", sets: 3, reps: "10-15", restSeconds: 60, tip: "Arrondis le haut du dos en soufflant et laisse les hanches stables pendant le mouvement." },
      { name: "Relevé de genoux à la chaise", equipment: "machine", sets: 3, reps: "10-12", restSeconds: 60, tip: "Plaque le dos au dossier et monte les genoux en enroulant le bassin, sans te balancer." },
      { name: "Crunch avec haltère", equipment: "dumbbell", sets: 3, reps: "10-15", restSeconds: 60, tip: "Tiens l'haltère contre la poitrine et décolle seulement les omoplates en soufflant." },
    ],
    body: [
      { name: "Gainement (planche)", equipment: "bodyweight", sets: 3, holdSeconds: 30, tip: "Aligne tête, bassin et talons, puis respire sans laisser le ventre tomber vers le sol." },
      { name: "Crunch", equipment: "bodyweight", sets: 3, reps: "12-15", restSeconds: 45, tip: "Décolle seulement les omoplates et garde le regard vers le plafond sans tirer la tête." },
      { name: "Relevé de jambes", equipment: "bodyweight", sets: 3, reps: "8-12", restSeconds: 60, tip: "Allongé au sol, garde le bas du dos posé et plie les genoux si nécessaire." },
      { name: "Dead bug", equipment: "bodyweight", sets: 3, reps: "10 par côté", restSeconds: 45, tip: "Allongé au sol, tends bras et jambe opposés sans décoller le bas du dos." },
    ],
  },
  obliques: {
    gear: [
      { name: "Pallof press", equipment: "machine", sets: 3, reps: "10 par côté", restSeconds: 45, tip: "Tiens la poignée devant la poitrine et résiste à la rotation sans bouger le bassin." },
      { name: "Flexion latérale haltère", equipment: "dumbbell", sets: 3, reps: "12 par côté", restSeconds: 45, tip: "Fais glisser l'haltère le long de la cuisse sans tourner le buste ni pencher en avant." },
      { name: "Rotation poulie", equipment: "machine", sets: 3, reps: "10 par côté", restSeconds: 60, tip: "Tourne le buste dans une amplitude confortable en gardant les hanches face à l'avant." },
      { name: "Rotation assise haltère", equipment: "dumbbell", sets: 3, reps: "10 par côté", restSeconds: 60, tip: "Assis, buste légèrement incliné et dos droit, tourne les épaules sans donner d'élan." },
      { name: "Relevé genoux côté", equipment: "pull-up-bar", sets: 3, reps: "8 par côté", restSeconds: 60, tip: "Monte les genoux vers un côté sans élan et garde les épaules stables sous la barre." },
    ],
    body: [
      { name: "Planche latérale", equipment: "bodyweight", sets: 3, holdSeconds: 20, tip: "Aligne épaule, bassin et chevilles, puis garde les hanches hautes sans retenir le souffle." },
      { name: "Crunch croisé", equipment: "bodyweight", sets: 3, reps: "10 par côté", restSeconds: 45, tip: "Allongé au sol, rapproche une épaule du genou opposé sans tirer sur la nuque." },
      { name: "Toucher de talons", equipment: "bodyweight", sets: 3, reps: "12 par côté", restSeconds: 45, tip: "Allongé au sol, rapproche une main du talon du même côté sans tirer sur la nuque." },
      { name: "Planche latérale genoux", equipment: "bodyweight", sets: 3, holdSeconds: 20, tip: "Pose les genoux au sol et soulève le bassin en gardant le coude sous l'épaule." },
    ],
  },
  dos: {
    gear: [
      { name: "Tractions", equipment: "pull-up-bar", sets: 4, reps: "6-10", restSeconds: 90, tip: "Commence en abaissant les épaules puis tire la poitrine vers la barre sans élan." },
      { name: "Rowing barre", equipment: "barbell", sets: 4, reps: "8-10", restSeconds: 90, tip: "Garde le dos neutre, le ventre serré et tire la barre vers le bas des côtes." },
      { name: "Tirage vertical", equipment: "machine", sets: 3, reps: "10-12", restSeconds: 75, tip: "Tire la barre vers le haut de la poitrine en gardant le buste stable et les épaules basses." },
      { name: "Tirage horizontal", equipment: "machine", sets: 3, reps: "10-12", restSeconds: 75, tip: "Tire les poignées vers le ventre sans arrondir le dos ni donner d'à-coup." },
      { name: "Soulevé de terre", equipment: "barbell", sets: 3, reps: "6-8", restSeconds: 120, tip: "Garde la barre près des jambes et le dos neutre, puis pousse le sol pour te redresser." },
    ],
    body: [
      { name: "Superman", equipment: "bodyweight", sets: 3, reps: "10-12", restSeconds: 45, tip: "Allongé au sol, lève légèrement bras et jambes sans forcer la cambrure lombaire." },
      { name: "Y au sol", equipment: "bodyweight", sets: 3, reps: "10-12", restSeconds: 45, tip: "Lève les bras en Y depuis le sol en gardant le front posé et les épaules basses." },
      { name: "Oiseau au sol", equipment: "bodyweight", sets: 3, reps: "10 par côté", restSeconds: 45, tip: "À quatre pattes, tends un bras sur le côté puis repose-le sans tourner le bassin." },
      { name: "Anges au sol", equipment: "bodyweight", sets: 3, reps: "10-12", restSeconds: 45, tip: "Allongé au sol, fais glisser les bras en arc sans décoller les côtes ni hausser les épaules." },
    ],
  },
  lombaires: {
    gear: [
      { name: "Extension lombaire", equipment: "machine", sets: 2, reps: "10-12", restSeconds: 60, tip: "Garde le dos neutre et remonte seulement jusqu'à l'alignement du corps, sans hyperextension." },
      { name: "Soulevé roumain léger", equipment: "dumbbell", sets: 2, reps: "10-12", restSeconds: 75, tip: "Haltères légers, recule les hanches avec le dos long et arrête-toi avant d'arrondir le dos." },
      { name: "Marche valise", equipment: "dumbbell", sets: 2, holdSeconds: 30, tip: "Un haltère d'un seul côté, marche droit sans pencher, puis change de main à mi-temps." },
      { name: "Tirage horizontal", equipment: "machine", sets: 2, reps: "12-15", restSeconds: 75, tip: "Charge légère, garde le buste immobile et le dos neutre en tirant vers le ventre." },
      { name: "Good morning léger", equipment: "barbell", sets: 2, reps: "10", restSeconds: 75, tip: "Avec une barre très légère, pousse les hanches en arrière en conservant le dos neutre." },
    ],
    body: [
      { name: "Bird-dog", equipment: "bodyweight", sets: 2, reps: "8 par côté", restSeconds: 45, tip: "À quatre pattes, tends bras et jambe opposés sans creuser le dos ni tourner le bassin." },
      { name: "Pont fessier", equipment: "bodyweight", sets: 2, reps: "10-12", restSeconds: 45, tip: "Pousse dans les talons et monte le bassin sans cambrer, puis redescends doucement au sol." },
      { name: "Chat-vache (dos)", equipment: "bodyweight", sets: 2, reps: "8-10", restSeconds: 30, tip: "À quatre pattes, arrondis puis relâche doucement le dos dans une amplitude confortable." },
      { name: "Gainement (planche)", equipment: "bodyweight", sets: 2, holdSeconds: 15, tip: "Garde le corps aligné et respire librement, en arrêtant dès que le bas du dos fatigue." },
    ],
  },
  fessiers: {
    gear: [
      { name: "Hip thrust", equipment: "barbell", sets: 4, reps: "8-12", restSeconds: 90, tip: "Pousse dans les talons et termine le mouvement en serrant les fessiers sans cambrer." },
      { name: "Presse à cuisses", equipment: "machine", sets: 3, reps: "10-12", restSeconds: 90, tip: "Place les pieds assez haut sur le plateau et garde le bassin en contact avec le siège." },
      { name: "Fentes haltères", equipment: "dumbbell", sets: 3, reps: "10 par jambe", restSeconds: 75, tip: "Fais un pas stable et descends droit en gardant le genou avant dans l'axe du pied." },
      { name: "Soulevé roumain haltères", equipment: "dumbbell", sets: 3, reps: "10-12", restSeconds: 90, tip: "Pousse les hanches en arrière avec le dos neutre et garde les haltères proches des jambes." },
      { name: "Extension hanche poulie", equipment: "machine", sets: 3, reps: "12 par jambe", restSeconds: 60, tip: "Pousse le pied en arrière sans tourner le bassin ni creuser le bas du dos." },
    ],
    body: [
      { name: "Pont fessier", equipment: "bodyweight", sets: 3, reps: "12-15", restSeconds: 45, tip: "Pousse dans les talons, serre les fessiers en haut et évite de cambrer le dos." },
      { name: "Fentes", equipment: "bodyweight", sets: 3, reps: "10 par jambe", restSeconds: 60, tip: "Garde le buste stable et pousse dans le pied avant pour revenir debout." },
      { name: "Extension hanche", equipment: "bodyweight", sets: 3, reps: "12 par jambe", restSeconds: 45, tip: "À quatre pattes, pousse un pied vers le plafond sans creuser le bas du dos." },
      { name: "Pont fessier une jambe", equipment: "bodyweight", sets: 3, reps: "8 par jambe", restSeconds: 60, tip: "Garde le bassin de niveau et monte par le talon sans laisser le dos se cambrer." },
    ],
  },
  quadriceps: {
    gear: [
      { name: "Squat", equipment: "barbell", sets: 4, reps: "6-10", restSeconds: 120, tip: "Garde les pieds ancrés et les genoux dans l'axe des orteils pendant la descente." },
      { name: "Presse à cuisses", equipment: "machine", sets: 3, reps: "10-12", restSeconds: 90, tip: "Descends sans décoller le bassin et pousse le plateau sans verrouiller les genoux." },
      { name: "Fentes haltères", equipment: "dumbbell", sets: 3, reps: "10 par jambe", restSeconds: 75, tip: "Descends avec contrôle et garde le genou avant aligné avec le milieu du pied." },
      { name: "Leg extension", equipment: "machine", sets: 3, reps: "12-15", restSeconds: 60, tip: "Ajuste le rouleau au-dessus des chevilles et tends les genoux sans à-coup." },
      { name: "Squat gobelet", equipment: "dumbbell", sets: 3, reps: "10-12", restSeconds: 75, tip: "Tiens l'haltère près du torse et garde les talons au sol en descendant." },
    ],
    body: [
      { name: "Squat au poids du corps", equipment: "bodyweight", sets: 3, reps: "12-15", restSeconds: 60, tip: "Pousse les hanches en arrière et garde les genoux dans l'axe des pieds." },
      { name: "Fentes", equipment: "bodyweight", sets: 3, reps: "10 par jambe", restSeconds: 60, tip: "Fais un pas stable et descends droit sans laisser le genou avant rentrer vers l'intérieur." },
      { name: "Chaise au mur", equipment: "bodyweight", sets: 3, holdSeconds: 30, tip: "Appuie tout le dos au mur et garde les genoux au-dessus des chevilles." },
      { name: "Montée sur chaise", equipment: "bodyweight", sets: 3, reps: "10 par jambe", restSeconds: 60, tip: "Utilise une chaise stable, pousse dans le pied posé dessus et redescends sans tomber." },
    ],
  },
  ischios: {
    gear: [
      { name: "Leg curl", equipment: "machine", sets: 4, reps: "10-12", restSeconds: 75, tip: "Garde les hanches en contact avec le siège et ramène le rouleau sans élan." },
      { name: "Soulevé de terre roumain", equipment: "barbell", sets: 4, reps: "8-10", restSeconds: 90, tip: "Pousse les hanches en arrière avec le dos neutre jusqu'à sentir l'arrière des cuisses." },
      { name: "Soulevé roumain haltères", equipment: "dumbbell", sets: 3, reps: "10-12", restSeconds: 75, tip: "Garde les haltères proches des jambes et fléchis légèrement les genoux en reculant les hanches." },
      { name: "Good morning", equipment: "barbell", sets: 3, reps: "8-10", restSeconds: 90, tip: "Avec une charge maîtrisée, incline le buste depuis les hanches en gardant le dos neutre." },
      { name: "Tirage entre jambes", equipment: "machine", sets: 3, reps: "10-12", restSeconds: 75, tip: "Recule les hanches avec le dos neutre puis redresse-toi en contractant l'arrière des cuisses." },
    ],
    body: [
      { name: "Pont talons", equipment: "bodyweight", sets: 3, reps: "10-12", restSeconds: 60, tip: "Pose les talons loin des fessiers et soulève le bassin sans cambrer le bas du dos." },
      { name: "Marche pont", equipment: "bodyweight", sets: 3, reps: "8 par côté", restSeconds: 60, tip: "En pont au sol, avance les talons à petits pas en gardant le bassin levé et stable." },
      { name: "Flexion genoux serviette", equipment: "bodyweight", sets: 3, reps: "8-10", restSeconds: 60, tip: "Sur sol lisse, ramène doucement les talons vers toi sur une serviette sans creuser le dos." },
      { name: "Charnière de hanches", equipment: "bodyweight", sets: 3, reps: "12-15", restSeconds: 45, tip: "Pousse les hanches en arrière avec les genoux souples et le dos long, puis redresse-toi." },
    ],
  },
  mollets: {
    gear: [
      { name: "Mollets debout", equipment: "machine", sets: 4, reps: "12-15", restSeconds: 60, tip: "Monte haut sur les pointes, marque une pause puis redescends les talons lentement." },
      { name: "Mollets assis", equipment: "machine", sets: 4, reps: "12-15", restSeconds: 60, tip: "Garde les genoux sous le rouleau et réalise chaque montée sans rebondir." },
      { name: "Mollets à la presse", equipment: "machine", sets: 3, reps: "12-15", restSeconds: 60, tip: "Pose l'avant-pied sur le bord du plateau et garde les genoux légèrement souples." },
      { name: "Mollets debout haltères", equipment: "dumbbell", sets: 3, reps: "12-15", restSeconds: 60, tip: "Tiens les haltères sans te balancer et contrôle la descente des talons." },
      { name: "Mollets debout barre", equipment: "barbell", sets: 3, reps: "10-12", restSeconds: 75, tip: "Stabilise la barre et monte verticalement sans verrouiller les genoux." },
    ],
    body: [
      { name: "Mollets debout au sol", equipment: "bodyweight", sets: 4, reps: "15-20", restSeconds: 45, tip: "Monte sur les pointes puis redescends lentement en gardant les chevilles stables." },
      { name: "Mollets une jambe", equipment: "bodyweight", sets: 3, reps: "12 par jambe", restSeconds: 45, tip: "Tiens un mur pour l'équilibre et monte sans tourner le pied vers l'intérieur." },
      { name: "Mollets genoux fléchis", equipment: "bodyweight", sets: 3, reps: "15-20", restSeconds: 45, tip: "Fléchis légèrement les genoux et soulève les talons sans laisser les chevilles rouler." },
      { name: "Mollets sur marche", equipment: "bodyweight", sets: 3, reps: "12-15", restSeconds: 45, tip: "Utilise une marche stable, descends les talons sans douleur puis remonte complètement." },
    ],
  },
};
