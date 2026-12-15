// Interests a logged-in user can save. Topics tagged with one of them come up more often for
// that user (see pickTopic). Ids are stored in user_interests: never rename or reuse.

export const INTEREST_IDS = [
  "movies",
  "series",
  "games",
  "music",
  "sports",
  "books",
  "technology",
  "cooking",
  "travel",
  "fitness",
  "animals",
  "science",
  "fashion",
  "art",
  "cars",
] as const;

export type InterestId = (typeof INTEREST_IDS)[number];

/** pt-BR labels for the interests picker. */
export const INTEREST_LABELS: Record<InterestId, string> = {
  movies: "Filmes",
  series: "Séries",
  games: "Videogames",
  music: "Música",
  sports: "Esportes",
  books: "Livros",
  technology: "Tecnologia",
  cooking: "Culinária",
  travel: "Viagens",
  fitness: "Academia e saúde",
  animals: "Animais",
  science: "Ciência e espaço",
  fashion: "Moda",
  art: "Arte e design",
  cars: "Carros e motos",
};
