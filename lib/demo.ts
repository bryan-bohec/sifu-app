// Scripted DP3 scenario reproduced from the Figma prototype ("SIFU — Minimal Debate
// Learning Prototype"). Used when no OpenRouter key is configured or with ?demo=1.
import type { Material, Summary, Topic } from "./types";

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
    slides: [2, 8],
    positions: POSITIONS,
  },
  {
    id: "demo-2",
    question: "Is happiness more important than moral virtue?",
    why: "Tests whether you can separate feeling well from being good across the three thinkers.",
    slides: [3, 5],
    positions: POSITIONS,
  },
  {
    id: "demo-3",
    question: "Can someone live a good life without meaningful relationships?",
    why: "Makes you weigh the role friendship and community play in each view.",
    slides: [6, 7],
    positions: POSITIONS,
  },
];

export const DEMO_COURSE = "Introduction to Philosophy — Happiness";

export const DEMO_BRAINSTORM = {
  agent: [
    "Let's explore three different interpretations of a good life. Aristotle emphasizes virtue and human flourishing [Slide 3]. Epicurus emphasizes tranquility and freedom from unnecessary suffering [Slide 5]. Confucius emphasizes moral character and harmonious relationships [Slide 7]. Which one is closest to what you think — and why?",
    "Interesting! That is close to Epicurus' philosophy. He believed that simple pleasures, friendship, and freedom from fear contribute to a good life [Slide 6]. But consider Aristotle's perspective: can someone truly live well if they feel happy but don't develop good character? [Slide 3]",
    "Good argument. You could defend Epicurus by explaining why contentment matters more than ambition or achievement. However, remember that Epicurus also valued wisdom and friendship, not just feeling happy [Slide 6].",
  ],
  you: [
    "I think happiness and peace of mind are the most important things.",
    "I think someone can live a good life without achieving something extraordinary, as long as they're content with what they have.",
  ],
};

export const DEMO_REASON =
  "A good life doesn't need extraordinary achievement: tranquility, friendship and limiting unnecessary desires are enough.";

/** Indexed by DEBATE_SCHEDULE step. */
export const DEMO_DEBATE: string[] = [
  "A good life is about more than simply feeling content. Aristotle believed that humans flourish by developing virtues such as courage, wisdom, and justice [Slide 3]. Wouldn't a life dedicated to becoming a better person be more fulfilling?",
  "Confucius believed that a good life comes from cultivating moral character and maintaining meaningful relationships [Slide 7]. Can someone truly live well if they focus on their own peace of mind while neglecting others?",
  "I think Epicurus offers a better foundation because a good life doesn't require constant achievement. Someone who lives simply, has close friends, and is free from unnecessary worries can have a fulfilling life.",
  "But imagine someone who is perfectly content doing nothing to develop their abilities. Would you still consider that a good life? Aristotle would argue that flourishing requires actively exercising our potential [Slide 4].",
  "Not everyone needs to maximize their potential to live well. Sometimes constantly trying to improve ourselves creates stress and dissatisfaction. I think knowing when we have enough is also a form of wisdom.",
  "What about our responsibilities toward other people? Sometimes helping family or society requires personal sacrifices [Slide 7]. Should we avoid those responsibilities just because they disturb our peace?",
  "No. Epicurus valued friendship and meaningful connections. I think helping people we care about contributes to a peaceful and fulfilling life, even when it involves temporary difficulties.",
  "Contentment matters, but Aristotle would argue that a truly good life also requires excellent character and worthwhile activity [Slide 3]. Feeling satisfied alone doesn't guarantee that we're living well.",
  "And Confucius would emphasize that our lives are connected to others [Slide 7]. A good life isn't just personal happiness, but also becoming someone who contributes positively to their relationships and community.",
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
