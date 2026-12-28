/**
 * Détermine l'index du "prochain type de séance" dans la rotation du
 * programme, à partir de la dernière séance effectuée sur cet objectif.
 * Permet de proposer directement la séance suivante une fois la séance du
 * jour terminée (ex : après "Push", "Pull" est recommandé la fois d'après),
 * sans jamais bloquer le choix libre d'un autre type de séance.
 */
export function recommendedDayIndex(program, allSessions) {
  if (program.days.length <= 1) return 0;

  const relevant = allSessions
    .filter((s) => s.objectiveId === program.objectiveId)
    .sort((a, b) => new Date(b.startedAt) - new Date(a.startedAt));

  if (relevant.length === 0) return 0;

  const lastIndex = program.days.findIndex((d) => d.name === relevant[0].dayName);
  if (lastIndex === -1) return 0;

  return (lastIndex + 1) % program.days.length;
}
