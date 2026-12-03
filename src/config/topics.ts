import type { Difficulty } from "@/features/session/difficulty";

export type Topic = {
  /** Stable id stored in practice_sessions.topic_id: never rename or reuse. */
  id: string;
  /** English prompt for the conversation model. */
  title: string;
  /** Short pt-BR label shown in the UI. */
  labelPt: string;
  levels: readonly Difficulty[];
};

const B = ["beginner"] as const;
const BI = ["beginner", "intermediate"] as const;
const I = ["intermediate"] as const;
const IA = ["intermediate", "advanced"] as const;
const A = ["advanced"] as const;
const ALL = ["beginner", "intermediate", "advanced"] as const;

// Beginner: concrete, everyday, present tense. Advanced: abstract, opinion, hypotheticals.
export const TOPICS: readonly Topic[] = [
  // Daily life
  {
    id: "morning-routine",
    title: "Your morning routine",
    labelPt: "Sua rotina matinal",
    levels: BI,
  },
  { id: "favorite-food", title: "Your favorite food", labelPt: "Sua comida favorita", levels: B },
  {
    id: "weekend-plans",
    title: "Your plans for the weekend",
    labelPt: "Planos para o fim de semana",
    levels: BI,
  },
  { id: "family", title: "Your family", labelPt: "Sua família", levels: B },
  { id: "pets", title: "Pets and animals you like", labelPt: "Animais de estimação", levels: B },
  {
    id: "hometown",
    title: "The city where you live",
    labelPt: "A cidade onde você mora",
    levels: BI,
  },
  {
    id: "weather",
    title: "The weather today and your favorite season",
    labelPt: "O clima e sua estação favorita",
    levels: B,
  },
  {
    id: "daily-commute",
    title: "How you get to work or school",
    labelPt: "Como você vai ao trabalho ou à escola",
    levels: BI,
  },
  {
    id: "house-chores",
    title: "House chores you like and dislike",
    labelPt: "Tarefas de casa",
    levels: BI,
  },
  { id: "shopping", title: "Going shopping", labelPt: "Fazer compras", levels: B },
  {
    id: "clothes",
    title: "Clothes and your personal style",
    labelPt: "Roupas e seu estilo",
    levels: BI,
  },
  {
    id: "birthday",
    title: "How you like to celebrate your birthday",
    labelPt: "Como você comemora seu aniversário",
    levels: B,
  },
  { id: "best-friend", title: "Your best friend", labelPt: "Seu melhor amigo", levels: B },
  { id: "neighborhood", title: "Your neighborhood", labelPt: "Seu bairro", levels: B },
  { id: "sleep-habits", title: "Your sleep habits", labelPt: "Seus hábitos de sono", levels: BI },
  {
    id: "perfect-day",
    title: "Your idea of a perfect day",
    labelPt: "Seu dia perfeito",
    levels: ALL,
  },

  // Food
  { id: "cooking", title: "Cooking at home", labelPt: "Cozinhar em casa", levels: BI },
  { id: "breakfast", title: "What you eat for breakfast", labelPt: "Seu café da manhã", levels: B },
  {
    id: "restaurants",
    title: "A restaurant you like",
    labelPt: "Um restaurante de que você gosta",
    levels: BI,
  },
  {
    id: "street-food",
    title: "Street food in your country",
    labelPt: "Comida de rua no seu país",
    levels: BI,
  },
  { id: "healthy-eating", title: "Eating healthy", labelPt: "Alimentação saudável", levels: I },
  {
    id: "food-traditions",
    title: "Food traditions and family recipes",
    labelPt: "Tradições e receitas de família",
    levels: IA,
  },
  { id: "coffee-or-tea", title: "Coffee or tea", labelPt: "Café ou chá", levels: B },

  // Free time
  { id: "hobbies", title: "Your hobbies", labelPt: "Seus hobbies", levels: B },
  {
    id: "movies",
    title: "A movie you watched recently",
    labelPt: "Um filme que você viu recentemente",
    levels: BI,
  },
  { id: "music", title: "The music you listen to", labelPt: "A música que você ouve", levels: B },
  { id: "books", title: "A book you liked", labelPt: "Um livro de que você gostou", levels: BI },
  {
    id: "sports",
    title: "Sports you play or watch",
    labelPt: "Esportes que você pratica ou assiste",
    levels: BI,
  },
  { id: "video-games", title: "Video games", labelPt: "Videogames", levels: BI },
  { id: "tv-series", title: "Your favorite TV series", labelPt: "Sua série favorita", levels: BI },
  {
    id: "concerts",
    title: "Concerts and live events",
    labelPt: "Shows e eventos ao vivo",
    levels: I,
  },
  {
    id: "learning-instrument",
    title: "Learning a musical instrument",
    labelPt: "Aprender um instrumento",
    levels: I,
  },
  {
    id: "outdoor-activities",
    title: "Activities outdoors and in nature",
    labelPt: "Atividades ao ar livre",
    levels: BI,
  },
  {
    id: "board-games",
    title: "Board games and card games",
    labelPt: "Jogos de tabuleiro e cartas",
    levels: B,
  },

  // Travel
  { id: "last-vacation", title: "Your last vacation", labelPt: "Suas últimas férias", levels: BI },
  {
    id: "dream-destination",
    title: "A place you dream of visiting",
    labelPt: "Um lugar que você sonha conhecer",
    levels: BI,
  },
  { id: "packing", title: "Packing for a trip", labelPt: "Fazer as malas", levels: B },
  { id: "airport", title: "At the airport", labelPt: "No aeroporto", levels: BI },
  {
    id: "hotel-check-in",
    title: "Checking in at a hotel",
    labelPt: "Fazer check-in no hotel",
    levels: B,
  },
  {
    id: "asking-directions",
    title: "Asking for directions in a new city",
    labelPt: "Pedir informações numa cidade nova",
    levels: B,
  },
  {
    id: "travel-mishaps",
    title: "Something that went wrong on a trip",
    labelPt: "Um imprevisto em viagem",
    levels: I,
  },
  {
    id: "solo-travel",
    title: "Traveling alone versus with others",
    labelPt: "Viajar sozinho ou acompanhado",
    levels: IA,
  },
  {
    id: "tourism-impact",
    title: "The impact of tourism on local communities",
    labelPt: "O impacto do turismo nas comunidades",
    levels: A,
  },
  {
    id: "living-abroad",
    title: "Living in another country",
    labelPt: "Morar em outro país",
    levels: IA,
  },

  // Work and study
  {
    id: "your-job",
    title: "What you do for work or study",
    labelPt: "Seu trabalho ou estudo",
    levels: BI,
  },
  { id: "dream-job", title: "Your dream job", labelPt: "Seu emprego dos sonhos", levels: BI },
  {
    id: "job-interview",
    title: "Preparing for a job interview",
    labelPt: "Preparar-se para uma entrevista",
    levels: I,
  },
  { id: "remote-work", title: "Working from home", labelPt: "Trabalho remoto", levels: IA },
  { id: "teamwork", title: "Working in a team", labelPt: "Trabalhar em equipe", levels: I },
  { id: "first-job", title: "Your first job", labelPt: "Seu primeiro emprego", levels: I },
  {
    id: "school-memories",
    title: "Memories from school",
    labelPt: "Lembranças da escola",
    levels: BI,
  },
  {
    id: "learning-english",
    title: "Why you are learning English",
    labelPt: "Por que você estuda inglês",
    levels: ALL,
  },
  {
    id: "work-life-balance",
    title: "Work-life balance",
    labelPt: "Equilíbrio entre trabalho e vida pessoal",
    levels: IA,
  },
  { id: "career-change", title: "Changing careers", labelPt: "Mudar de carreira", levels: IA },
  {
    id: "leadership",
    title: "What makes a good leader",
    labelPt: "O que faz um bom líder",
    levels: A,
  },
  {
    id: "four-day-week",
    title: "A four-day work week",
    labelPt: "Semana de quatro dias",
    levels: A,
  },

  // Technology
  {
    id: "smartphones",
    title: "How you use your smartphone",
    labelPt: "Como você usa o celular",
    levels: BI,
  },
  {
    id: "favorite-app",
    title: "An app you use every day",
    labelPt: "Um app que você usa todo dia",
    levels: B,
  },
  {
    id: "social-media",
    title: "Social media in your life",
    labelPt: "Redes sociais na sua vida",
    levels: I,
  },
  {
    id: "ai-daily-life",
    title: "Artificial intelligence in everyday life",
    labelPt: "Inteligência artificial no dia a dia",
    levels: IA,
  },
  {
    id: "online-privacy",
    title: "Privacy on the internet",
    labelPt: "Privacidade na internet",
    levels: A,
  },
  { id: "screen-time", title: "Too much screen time", labelPt: "Tempo de tela", levels: I },
  {
    id: "future-tech",
    title: "Technology in 20 years",
    labelPt: "A tecnologia daqui a 20 anos",
    levels: IA,
  },
  {
    id: "automation-jobs",
    title: "Automation and the future of jobs",
    labelPt: "Automação e o futuro dos empregos",
    levels: A,
  },
  { id: "online-shopping", title: "Shopping online", labelPt: "Compras pela internet", levels: BI },

  // Health and well-being
  {
    id: "exercise",
    title: "Exercise and staying active",
    labelPt: "Exercício e vida ativa",
    levels: BI,
  },
  {
    id: "stress",
    title: "How you deal with stress",
    labelPt: "Como você lida com o estresse",
    levels: I,
  },
  {
    id: "habits",
    title: "A habit you want to build or break",
    labelPt: "Um hábito que você quer criar ou largar",
    levels: I,
  },
  {
    id: "mental-health",
    title: "Taking care of mental health",
    labelPt: "Cuidar da saúde mental",
    levels: IA,
  },
  {
    id: "happiness",
    title: "What makes people happy",
    labelPt: "O que deixa as pessoas felizes",
    levels: A,
  },

  // Culture and society
  {
    id: "holidays",
    title: "A holiday in your country",
    labelPt: "Um feriado no seu país",
    levels: BI,
  },
  {
    id: "traditions",
    title: "Traditions you keep",
    labelPt: "Tradições que você mantém",
    levels: I,
  },
  { id: "languages", title: "Learning languages", labelPt: "Aprender idiomas", levels: I },
  {
    id: "city-vs-country",
    title: "Living in the city or in the countryside",
    labelPt: "Cidade ou campo",
    levels: I,
  },
  {
    id: "generations",
    title: "Differences between generations",
    labelPt: "Diferenças entre gerações",
    levels: IA,
  },
  {
    id: "public-transport",
    title: "Public transportation where you live",
    labelPt: "Transporte público onde você mora",
    levels: I,
  },
  {
    id: "volunteering",
    title: "Volunteering and helping others",
    labelPt: "Voluntariado",
    levels: IA,
  },
  { id: "art-museums", title: "Art and museums", labelPt: "Arte e museus", levels: IA },
  {
    id: "fake-news",
    title: "Fake news and how to spot it",
    labelPt: "Fake news e como reconhecer",
    levels: A,
  },
  {
    id: "consumerism",
    title: "Consumerism and buying less",
    labelPt: "Consumismo e comprar menos",
    levels: A,
  },
  {
    id: "education-system",
    title: "How schools should change",
    labelPt: "Como as escolas deveriam mudar",
    levels: A,
  },

  // Environment
  { id: "recycling", title: "Recycling at home", labelPt: "Reciclagem em casa", levels: BI },
  {
    id: "climate-change",
    title: "Climate change and daily choices",
    labelPt: "Mudança climática e escolhas do dia a dia",
    levels: IA,
  },
  {
    id: "nature-places",
    title: "A beautiful natural place you know",
    labelPt: "Um lugar natural bonito que você conhece",
    levels: BI,
  },
  { id: "electric-cars", title: "Electric cars", labelPt: "Carros elétricos", levels: IA },
  {
    id: "fast-fashion",
    title: "Fast fashion and its costs",
    labelPt: "Fast fashion e seus custos",
    levels: A,
  },

  // Hypotheticals
  {
    id: "superpower",
    title: "If you could have one superpower",
    labelPt: "Se você tivesse um superpoder",
    levels: IA,
  },
  {
    id: "lottery",
    title: "If you won the lottery",
    labelPt: "Se você ganhasse na loteria",
    levels: IA,
  },
  {
    id: "time-travel",
    title: "If you could travel in time",
    labelPt: "Se você pudesse viajar no tempo",
    levels: IA,
  },
  {
    id: "desert-island",
    title: "Three things to take to a desert island",
    labelPt: "Três coisas para uma ilha deserta",
    levels: BI,
  },
  {
    id: "meet-anyone",
    title: "A famous person you would like to meet",
    labelPt: "Uma pessoa famosa que você gostaria de conhecer",
    levels: I,
  },
  {
    id: "world-without-internet",
    title: "A world without the internet",
    labelPt: "Um mundo sem internet",
    levels: A,
  },
  {
    id: "live-forever",
    title: "Would you want to live forever?",
    labelPt: "Você gostaria de viver para sempre?",
    levels: A,
  },
  { id: "mars-colony", title: "Living on Mars", labelPt: "Morar em Marte", levels: A },

  // Opinion
  {
    id: "best-age",
    title: "The best age to be",
    labelPt: "A melhor idade para se ter",
    levels: IA,
  },
  {
    id: "success",
    title: "What success means to you",
    labelPt: "O que sucesso significa para você",
    levels: A,
  },
  {
    id: "money-happiness",
    title: "Can money buy happiness?",
    labelPt: "Dinheiro compra felicidade?",
    levels: A,
  },
  {
    id: "kindness",
    title: "A small act of kindness",
    labelPt: "Um pequeno gesto de gentileza",
    levels: I,
  },
  {
    id: "advice-younger-self",
    title: "Advice for your younger self",
    labelPt: "Um conselho para você mais jovem",
    levels: IA,
  },
];
