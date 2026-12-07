// Scripted DP3 scenario reproduced from the Figma prototype ("SIFU — Minimal Debate
// Learning Prototype"). Used when no OpenRouter key is configured or with ?demo=1.
import type { Material, QuizQuestion, Summary, Topic } from "./types";

export const DEMO_MATERIAL: Material = {
  fileName: "happiness_in_philosophy.pptx",
  kind: "demo",
  slides: [
    { n: 1, text: "Happiness in Philosophy\nWhat makes a life good?" },
    { n: 2, text: "Three answers to one question\nAristotle: flourishing through virtue\nEpicurus: tranquility and freedom from unnecessary suffering\nConfucius: moral character and harmonious relationships" },
    { n: 3, text: "Aristotle — Eudaimonia\nHappiness is flourishing: an activity of the soul in accordance with virtue over a complete life.\nVirtues such as courage, wisdom and justice are developed through practice." },
    { n: 4, text: "Aristotle — Function argument\nHumans flourish by actively exercising their distinctive capacities (reason) well, not by passive contentment." },
    { n: 5, text: "Epicurus — Ataraxia\nThe goal of life is tranquility (ataraxia) and the absence of pain (aponia).\nMental tranquility matters more than intense physical pleasure." },
    { n: 6, text: "Epicurus — Kinds of desire\nNatural and necessary desires (food, shelter, friendship) vs. natural but unnecessary vs. vain desires (fame, wealth).\nFriendship is among the greatest goods; injustice brings fear of discovery and anxiety." },
    { n: 7, text: "Confucius — Ren and relationships\nRen (humaneness, benevolence) is cultivated in relationships: family, friends, community.\nThe junzi (exemplary person) fulfils responsibilities to others through ritual propriety (li)." },
    { n: 8, text: "Comparing the views\nIs a good life about feeling well, being good, or living well with others?\nWhere do the three views agree? Where do they conflict?" },
  ],
};

const POSITIONS = [
  { name: "Aristotle", summary: "A good life is flourishing through developing and exercising virtue.", slides: [3, 4] },
  { name: "Epicurus", summary: "A good life is tranquil, free from fear and unnecessary desires, and rich in friendship.", slides: [5, 6] },
  { name: "Confucius", summary: "A good life is cultivating moral character within harmonious relationships.", slides: [7] },
];

export const DEMO_TOPICS: Topic[] = [
  {
    id: "demo-1",
    question: "What makes a life good?",
    why: "Defending one answer forces you to explain how virtue, tranquility and relationships differ — not just list them.",
    idea: "What each thinker says a good life is",
    importance: "core",
    slides: [2, 3, 4, 5, 6, 7, 8],
    positions: POSITIONS,
  },
  {
    id: "demo-2",
    question: "Is happiness more important than moral virtue?",
    why: "Tests whether you can separate feeling well from being good across the three thinkers.",
    idea: "Feeling well versus being good",
    importance: "important",
    slides: [3, 4, 5, 8],
    positions: POSITIONS,
  },
  {
    id: "demo-3",
    question: "Can someone live a good life without meaningful relationships?",
    why: "Makes you weigh the role friendship and community play in each view.",
    idea: "The role of friends and community",
    importance: "side",
    slides: [6, 7],
    positions: POSITIONS,
  },
];

export const DEMO_COURSE = "Introduction to Philosophy — Happiness";

/** Claim, evidence, objection, then the agent's summary. */
export const DEMO_BRAINSTORM = {
  agent: [
    "Let's explore three different interpretations of a good life. Aristotle emphasizes virtue and human flourishing [Slide 3]. Epicurus emphasizes tranquility and freedom from unnecessary suffering [Slide 5]. Confucius emphasizes moral character and harmonious relationships [Slide 7]. Which one is closest to what you think, and why?",
    "That is close to Epicurus, who said simple pleasures, friendship and freedom from fear make a good life [Slide 6]. What would you point to as evidence that this is enough?",
    "Good, that fits his split between necessary and vain desires [Slide 6]. Aristotle would object: can someone live well if they feel happy but never develop their character [Slide 3]? How would you answer?",
    "Here is where you stand: you think peace of mind makes a life good, because people who are content don't need anything extraordinary, and you answered Aristotle by treating contentment as a kind of wisdom. You're ready: choose your side.",
  ],
  you: [
    "I think happiness and peace of mind are the most important things.",
    "I think someone can live a good life without achieving something extraordinary, as long as they're content with what they have.",
    "Knowing when you have enough takes character too. Always chasing more just creates stress.",
  ],
};

export const DEMO_OPENING =
  "I think Epicurus offers a better foundation because a good life doesn't require constant achievement. Someone who lives simply, has close friends, and is free from unnecessary worries can have a fulfilling life.";

export const DEMO_DRAFT_TIP = "Name a slide that supports you, such as Epicurus' kinds of desire.";

/** Indexed by the two-opponent debate schedule. */
export const DEMO_DEBATE: string[] = [
  DEMO_OPENING,
  "Aristotle would say a good life is more than feeling content. We flourish by developing virtues such as courage, wisdom and justice [Slide 3].",
  "Confucius would say a good life grows out of moral character and the relationships we keep [Slide 7].",
  "Aristotle makes life sound like constant self-improvement, and that creates stress and dissatisfaction. I think knowing when we have enough is also a form of wisdom.",
  "[PARTLY] You're right that knowing when you have enough is wise. But imagine someone perfectly content who never uses their abilities [Slide 4]. Is that still a good life?",
  "It can be. Not everyone needs to maximize their potential to live well, as long as they are at peace and treat others well.",
  "[CHALLENGE] What about duties to others? Caring for family often costs us our peace [Slide 7]. Should we avoid those duties because they disturb us?",
  "No. Epicurus valued friendship and meaningful connections. I think helping people we care about contributes to a peaceful and fulfilling life, even when it involves temporary difficulties.",
  "Your best point was that wisdom includes knowing when to stop. Still, feeling satisfied doesn't guarantee we are living well: that also takes excellent character and worthwhile activity [Slide 3].",
  "You showed that friendship belongs in a peaceful life. I'd go further: a good life means becoming someone your family and community can rely on [Slide 7].",
  "I agree that virtue and relationships are important. But I believe Epicurus provides the most realistic approach because his philosophy teaches us to appreciate simple things, build friendships, and avoid unnecessary desires. A good life doesn't have to be extraordinary. It can be a peaceful life where we are content with what truly matters.",
];

/** Indexed by FOLLOWUP_SCHEDULE step. */
export const DEMO_FOLLOWUP: string[] = [
  "Imagine someone who feels peaceful and satisfied but consistently treats other people unfairly. Would Epicurus consider that person to be living a good life?",
  "Probably not. Epicurus also believed that justice and friendship are important because unfair behavior can create conflict and anxiety. A peaceful life shouldn't come at the expense of others.",
  "Good. You've recognized that Epicurean happiness involves more than pleasant feelings [Slide 6].",
  "What is one strength of Aristotle's or Confucius' philosophy that your chosen position might not emphasize as strongly?",
  "Aristotle's emphasis on developing our abilities is valuable because sometimes personal growth requires discomfort. If we focus too much on avoiding suffering, we might miss opportunities to improve ourselves.",
  "Excellent reflection. You've identified a potential limitation of your argument while acknowledging the value of another perspective [Slide 4].",
];

/** Post-debate quiz for the demo deck: two questions on Epicurus, two on Aristotle, one on Confucius. */
export const DEMO_QUIZ: QuizQuestion[] = [
  {
    id: "q1",
    prompt: "According to Epicurus, what is the goal of a good life?",
    options: [
      "Intense physical pleasure whenever possible",
      "Tranquility of mind and freedom from pain",
      "Fulfilling duties within one's family and community",
      "Exercising reason well over a complete life",
    ],
    answer: 1,
    explain: "Epicurus aims at ataraxia (tranquility) and aponia (absence of pain), and ranks calm of mind above intense pleasure [Slide 5].",
    slides: [5],
    about: "Epicurus",
  },
  {
    id: "q2",
    prompt: "Which of these would Epicurus call a natural and necessary desire?",
    options: ["Fame", "Great wealth", "Friendship", "Luxurious food"],
    answer: 2,
    explain: "Food, shelter and friendship are natural and necessary; fame and wealth are vain desires, and luxury is natural but unnecessary [Slide 6].",
    slides: [6],
    about: "Epicurus",
  },
  {
    id: "q3",
    prompt: "For Aristotle, eudaimonia (flourishing) is best described as:",
    options: [
      "An activity of the soul in accordance with virtue over a complete life",
      "A calm state free from fear and pain",
      "Harmony reached through ritual propriety",
      "Satisfying every natural desire",
    ],
    answer: 0,
    explain: "Aristotle defines flourishing as virtuous activity across a whole life, not a feeling or a state of calm [Slide 3].",
    slides: [3],
    about: "Aristotle",
  },
  {
    id: "q4",
    prompt: "What does Aristotle's function argument say humans flourish by?",
    options: [
      "Avoiding situations that cause anxiety",
      "Being content with whatever they have",
      "Following the customs of their community",
      "Exercising their distinctive capacity, reason, well",
    ],
    answer: 3,
    explain: "Humans flourish by actively using reason well, not by passive contentment [Slide 4].",
    slides: [4],
    about: "Aristotle",
  },
  {
    id: "q5",
    prompt: "In Confucius' view, where is ren (humaneness) cultivated?",
    options: [
      "In solitary reflection away from society",
      "In relationships with family, friends and community",
      "In a life of pleasure without pain",
      "In the study of abstract reason",
    ],
    answer: 1,
    explain: "Ren grows through relationships, and the junzi fulfils responsibilities to others through ritual propriety (li) [Slide 7].",
    slides: [7],
    about: "Confucius",
  },
];

export const DEMO_SUMMARY: Summary = {
  understanding:
    "You demonstrated a good understanding of Epicurus' philosophy, especially his emphasis on tranquility, moderation, and freedom from unnecessary suffering.",
  strong: [
    { point: "Clearly explained why contentment can contribute to a fulfilling life.", quote: "a good life doesn't require constant achievement", slides: [5] },
    { point: "Distinguished meaningful happiness from constant achievement.", quote: "knowing when we have enough is also a form of wisdom", slides: [6] },
    { point: "Connected friendship and relationships to Epicurean well-being.", quote: "helping people we care about contributes to a peaceful and fulfilling life", slides: [6] },
  ],
  missed: [
    { point: "Could explain the difference between physical pleasure and mental tranquility more clearly.", slides: [5] },
    { point: "Could further examine Aristotle's concept of eudaimonia.", slides: [3] },
    { point: "Could explore Confucius' concept of ren (humaneness or benevolence) in greater depth.", slides: [7] },
  ],
  improve: [
    { point: "Support philosophical claims with examples from the course material.", slides: [] },
    { point: "Explain how Epicurus distinguishes necessary desires from unnecessary desires.", slides: [6] },
    { point: "Consider situations where personal peace conflicts with moral responsibilities.", slides: [7] },
  ],
  rubric: { claim: 3, evidence: 2, counterarguments: 3, material: 2 },
};
