export interface Step {
  fen: string
  text: string
  /** Coups acceptés en notation standard (anglaise), ou « mate » : tout coup qui fait mat. */
  accept: string[] | 'mate'
  hint: string
  success: string
}
export interface Lesson {
  id: string
  title: string
  group: 'Les pièces' | 'Les règles du roi' | 'Gagner' | 'Bien débuter'
  steps: Step[]
}

export const LESSONS: Lesson[] = [
  {
    id: 'pion', title: 'Le pion', group: 'Les pièces',
    steps: [
      { fen: '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1', text: 'Le pion avance tout droit d’une case. Depuis sa case de départ, il peut avancer de deux. Avance-le.', accept: ['e3', 'e4'], hint: 'Pousse le pion e2 en e3 ou e4.', success: 'Oui. Attention, un pion ne recule jamais.' },
      { fen: '4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1', text: 'Le pion capture en diagonale, d’une case vers l’avant. Prends le pion noir.', accept: ['exd5'], hint: 'La cible est en d5.', success: 'Bien pris. C’est la seule pièce qui capture autrement qu’elle avance.' },
      { fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2', text: 'Le pion noir vient d’avancer de deux cases et s’est placé à côté du tien. Tu peux le prendre « en passant », comme s’il n’avait avancé que d’une case, mais seulement tout de suite.', accept: ['exd6'], hint: 'Ton pion va en d6, derrière le pion noir.', success: 'C’est la prise en passant.' },
      { fen: '7k/P7/8/8/8/8/8/K7 w - - 0 1', text: 'Un pion qui atteint la dernière rangée se transforme. Avance-le et choisis la dame, la pièce la plus forte.', accept: ['a8=Q+'], hint: 'Joue a7-a8 puis choisis la dame.', success: 'Promotion réussie : un simple pion est devenu une dame.' },
    ],
  },
  {
    id: 'tour', title: 'La tour', group: 'Les pièces',
    steps: [
      { fen: '4k3/8/8/n7/8/8/8/R3K3 w - - 0 1', text: 'La tour se déplace en ligne droite, d’autant de cases qu’elle veut. Elle vaut 5 points. Capture le cavalier.', accept: ['Rxa5'], hint: 'Monte la colonne a.', success: 'Bien vu. La tour aime les colonnes ouvertes.' },
      { fen: '4k3/8/8/8/8/8/8/R5K1 w - - 0 1', text: 'Donne échec au roi noir : attaque-le avec ta tour.', accept: ['Ra8+', 'Re1+'], hint: 'Place la tour sur la même rangée ou la même colonne que le roi.', success: 'Échec ! Le roi noir doit réagir.' },
    ],
  },
  {
    id: 'fou', title: 'Le fou', group: 'Les pièces',
    steps: [
      { fen: '4k3/8/7r/8/8/8/8/2B1K3 w - - 0 1', text: 'Le fou se déplace en diagonale, sans limite de distance. Il vaut 3 points. Capture la tour.', accept: ['Bxh6'], hint: 'Suis la diagonale de c1 à h6.', success: 'Tu échanges une longue diagonale contre une tour gratuite.' },
      { fen: '4k3/8/8/8/8/8/8/4KB2 w - - 0 1', text: 'Un fou reste toute la partie sur la même couleur de cases. Donne échec avec le tien.', accept: ['Bb5+'], hint: 'Cherche la diagonale qui mène en e8.', success: 'Échec depuis l’autre bout de l’échiquier.' },
    ],
  },
  {
    id: 'cavalier', title: 'Le cavalier', group: 'Les pièces',
    steps: [
      { fen: '4k3/8/8/8/8/5q2/3P1P2/4K1N1 w - - 0 1', text: 'Le cavalier avance en L : deux cases dans un sens, puis une sur le côté. Il vaut 3 points. Capture la dame.', accept: ['Nxf3+', 'Nxf3'], hint: 'Depuis g1, le L mène en f3.', success: 'Une dame contre rien : excellent.' },
      { fen: '4k3/8/8/3N4/8/8/8/4K3 w - - 0 1', text: 'Le cavalier est la seule pièce qui saute par-dessus les autres. Donne échec au roi.', accept: ['Nc7+', 'Nf6+'], hint: 'Quelle case est à un L de e8 et à un L de d5 ?', success: 'On ne peut pas bloquer l’échec d’un cavalier.' },
    ],
  },
  {
    id: 'dame', title: 'La dame', group: 'Les pièces',
    steps: [
      { fen: '4k3/8/8/7b/8/8/8/3QK3 w - - 0 1', text: 'La dame combine la tour et le fou. Elle vaut 9 points. Capture le fou noir.', accept: ['Qxh5+'], hint: 'Suis la diagonale de d1 à h5.', success: 'Prise avec échec, parfait.' },
      { fen: '4k3/3p4/2p5/8/Q3n3/8/8/4K3 w - - 0 1', text: 'Avant de capturer, vérifie si la cible est défendue. Ici, une prise est gratuite et l’autre te coûte la dame. Choisis bien.', accept: ['Qxe4+'], hint: 'Le pion c6 est défendu par le pion d7.', success: 'Exact : le cavalier n’était pas défendu.' },
    ],
  },
  {
    id: 'roi', title: 'Le roi et l’échec', group: 'Les règles du roi',
    steps: [
      { fen: '4k3/8/8/8/8/8/4q3/4K3 w - - 0 1', text: 'Le roi se déplace d’une case dans toutes les directions. Il n’a pas le droit de rester attaqué. Ici, la dame qui l’attaque n’est pas défendue.', accept: ['Kxe2'], hint: 'Le roi peut capturer.', success: 'Le roi sait aussi se défendre.' },
      { fen: '4r2k/8/8/8/8/8/3P4/4K3 w - - 0 1', text: 'Échec ! Première parade : fuir sur une case qui n’est pas attaquée.', accept: ['Kd1', 'Kf1', 'Kf2'], hint: 'Quitte la colonne e.', success: 'Ton roi est en sécurité.' },
      { fen: '4r2k/8/8/8/8/8/3P1P2/3QKR2 w - - 0 1', text: 'Deuxième parade : bloquer, en plaçant une pièce entre l’attaquant et le roi.', accept: ['Qe2'], hint: 'La dame peut s’interposer en e2.', success: 'L’attaque est bloquée.' },
      { fen: '7k/8/8/8/4r3/2N5/3P1P2/3QKR2 w - - 0 1', text: 'Troisième parade, souvent la meilleure : capturer l’attaquant.', accept: ['Nxe4'], hint: 'Ton cavalier attaque e4.', success: 'Tu connais les trois parades : fuir, bloquer, capturer.' },
    ],
  },
  {
    id: 'roque', title: 'Le roque', group: 'Les règles du roi',
    steps: [
      { fen: '4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1', text: 'Le roque met le roi à l’abri et sort la tour en un seul coup. Déplace le roi de deux cases vers la tour.', accept: ['O-O'], hint: 'Déplace le roi de e1 en g1.', success: 'C’est le petit roque.' },
      { fen: '4k3/8/8/8/8/8/PPP5/R3K3 w Q - 0 1', text: 'Le grand roque se fait de l’autre côté. Il faut que ni le roi ni la tour n’aient bougé, que la voie soit libre, et que le roi ne soit pas en échec ni ne traverse une case attaquée.', accept: ['O-O-O'], hint: 'Déplace le roi de e1 en c1.', success: 'Roque plutôt tôt dans tes parties.' },
    ],
  },
  {
    id: 'mat', title: 'Mat en un coup', group: 'Gagner',
    steps: [
      { fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', text: 'Il y a mat quand le roi est en échec sans aucune parade. Ici, il est enfermé derrière ses pions.', accept: 'mate', hint: 'Occupe la dernière rangée.', success: 'C’est le mat du couloir, très fréquent.' },
      { fen: '6k1/8/6K1/8/8/8/1Q6/8 w - - 0 1', text: 'Avec l’aide du roi, la dame peut mater toute seule au bord de l’échiquier.', accept: 'mate', hint: 'La dame protégée par le roi peut se coller au roi noir.', success: 'Mat. Le roi aide beaucoup en fin de partie.' },
      { fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', text: 'Le mat du berger : la case f7 n’est défendue que par le roi. Termine la partie.', accept: 'mate', hint: 'La dame et le fou visent la même case.', success: 'Mat du berger. Pense aussi à t’en protéger !' },
      { fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', text: 'Le roi noir est étouffé par ses propres pièces. Trouve le mat.', accept: 'mate', hint: 'Seul le cavalier peut sauter jusqu’à lui.', success: 'C’est le mat à l’étouffée.' },
      { fen: '7k/8/6K1/8/8/8/8/5Q2 w - - 0 1', text: 'Attention au pat : si l’adversaire n’a plus de coup légal sans être en échec, la partie est nulle. Trouve le mat, pas le pat.', accept: 'mate', hint: 'Évite Df7. Il faut donner échec.', success: 'Mat, et non pat. Vérifie toujours ce point quand tu gagnes.' },
    ],
  },
  {
    id: 'fourchette', title: 'La fourchette', group: 'Gagner',
    steps: [
      { fen: 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', text: 'Une fourchette attaque deux pièces à la fois. L’adversaire ne peut en sauver qu’une. Attaque le roi et la tour.', accept: ['Nc7+'], hint: 'Une case est à un L de e8 et de a8.', success: 'Le roi doit bouger, et tu prends la tour.' },
      { fen: '4k3/8/8/2n1n3/8/3P4/8/7K w - - 0 1', text: 'Même un pion peut faire une fourchette. Attaque les deux cavaliers.', accept: ['d4'], hint: 'Le pion capture en diagonale : place-le entre les deux.', success: 'Tu gagneras un cavalier contre un pion au pire.' },
    ],
  },
  {
    id: 'clouage', title: 'Clouage et enfilade', group: 'Gagner',
    steps: [
      { fen: '4k3/8/4n3/8/8/8/8/R5K1 w - - 0 1', text: 'Une pièce est clouée quand elle ne peut pas bouger sans exposer son roi. Cloue le cavalier.', accept: ['Re1'], hint: 'Aligne la tour, le cavalier et le roi.', success: 'Le cavalier est cloué. Tu peux maintenant l’attaquer encore.' },
      { fen: '4q3/8/8/4k3/8/8/8/R5K1 w - - 0 1', text: 'L’enfilade est l’inverse : la pièce de devant doit bouger et découvre celle de derrière.', accept: ['Re1+'], hint: 'Le roi et la dame sont sur la même colonne.', success: 'Le roi s’écarte et tu prends la dame.' },
    ],
  },
  {
    id: 'ouverture', title: 'Les premiers coups', group: 'Bien débuter',
    steps: [
      { fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', text: 'Premier principe : occuper le centre avec un pion.', accept: ['e4', 'd4'], hint: 'Avance le pion e ou le pion d de deux cases.', success: 'Tu contrôles le centre et tu ouvres la voie à tes pièces.' },
      { fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', text: 'Deuxième principe : sortir les cavaliers et les fous. Développe un cavalier en attaquant le pion e5.', accept: ['Nf3'], hint: 'Le cavalier g1 peut attaquer e5.', success: 'Tu développes une pièce et tu crées une menace.' },
      { fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', text: 'Sors maintenant ton fou vers une case active.', accept: ['Bc4', 'Bb5'], hint: 'Vise f7 depuis c4, ou le cavalier depuis b5.', success: 'Il ne reste plus rien entre le roi et la tour.' },
      { fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', text: 'Troisième principe : mettre le roi à l’abri sans tarder.', accept: ['O-O'], hint: 'Fais le petit roque.', success: 'Centre, développement, roque : tu es prêt pour une vraie partie.' },
    ],
  },
]
