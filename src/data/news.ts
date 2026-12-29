export interface NewsTimelineItem {
  period: string;
  club: string;
  detail: string;
}

export interface NewsArticle {
  slug: string;
  tag: string;
  date: string;
  readTime: string;
  title: string;
  excerpt: string;
  image: string;
  imageCredit: string;
  disclaimer: string;
  sections: { heading: string; body: string }[];
  timeline: NewsTimelineItem[];
  poll: {
    question: string;
    options: { id: string; label: string }[];
  };
}

export const NEWS_ARTICLES: NewsArticle[] = [
  {
    slug: 'donnarumma-traidor-mercado',
    tag: 'Rumor · Mercado de pases',
    date: '29 dic 2026',
    readTime: '2 min',
    title:
      'Donnarumma, otra vez en el centro de la tormenta: ¿traidor si juega en el Inter o posible refuerzo del Liverpool?',
    excerpt:
      'Surgido en el Milan y consagrado en la selección italiana, su nombre vuelve a agitar el mercado entre la rivalidad clásica en Milán y el interés de la Premier League.',
    image: '/news/donnarumma-inter.jpg',
    imageCredit: 'Imagen: SPORF',
    disclaimer:
      'Nota de debate basada en rumores de mercado. No hay confirmación oficial de traspaso a Inter ni a Liverpool.',
    sections: [
      {
        heading: 'El origen en AC Milan',
        body: 'Debutó con apenas 16 años, fue el arquero del futuro rossonero y se ganó el corazón de San Siro. Su salida libre al PSG en 2021 nunca fue perdonada por la Curva Sud, que lo recibió con silbidos y billetes falsos cada vez que volvió a pisar el estadio.',
      },
      {
        heading: 'El ruido en el mercado: Inter o Liverpool',
        body: 'Cada ventana reabre la novela. La imagen con la camiseta del Inter vuelve a encender la pregunta del fútbol italiano sobre si cruzar la vereda sería la traición definitiva, mientras que en paralelo suena la opción de la Premier League con el Liverpool como posible destino de jerarquía.',
      },
      {
        heading: '¿Se lo considera traidor?',
        body: 'En el fútbol moderno conviven dos posturas: el hincha que no perdona una salida libre ni mucho menos ir al clásico rival, y el que lo entiende como una carrera corta donde pesan lo deportivo y lo económico. ¿Vos de qué lado estás?',
      },
    ],
    timeline: [
      { period: '2015–2021', club: 'AC Milan', detail: '251 partidos, debut a los 16' },
      { period: '2021–2025', club: 'PSG', detail: 'Salida libre y polémica en San Siro' },
      { period: '2026', club: 'Rumor de mercado', detail: 'Inter y Liverpool en el debate' },
    ],
    poll: {
      question: '¿Lo considerás traidor si juega en el Inter?',
      options: [
        { id: 'si', label: 'Sí, después del Milan no se vuelve' },
        { id: 'no', label: 'No, el fútbol hoy es un laburo' },
        { id: 'premier', label: 'Solo si no se va a otra liga (ej. Liverpool)' },
      ],
    },
  },
];

export function getArticleBySlug(slug: string): NewsArticle | undefined {
  return NEWS_ARTICLES.find((a) => a.slug === slug);
}
