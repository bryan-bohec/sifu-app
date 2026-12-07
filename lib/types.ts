export type Slide = { n: number; text: string };

export type Material = {
  fileName: string;
  kind: "pptx" | "pdf" | "demo";
  slides: Slide[];
};

export type SubjectType = "interpretive" | "fixed-answer";

export type Position = {
  name: string; // e.g. "Epicurus" or "Microservices"
  summary: string; // one-line stance
  slides: number[];
};

/** How central a question is to the uploaded material. */
export type Importance = "core" | "important" | "side";

export type Topic = {
  id: string;
  question: string;
  why: string; // why debating this helps learning
  idea?: string; // the main idea it tests
  importance?: Importance;
  own?: boolean; // written by the student
  slides: number[];
  positions: Position[];
};

export type Speaker = "you" | "brainstorm" | "agentA" | "agentB" | "facilitator";

/** How a debater takes the student's latest point. */
export type Stance = "agree" | "partly" | "challenge";

export type Msg = {
  id: string;
  speaker: Speaker;
  text: string;
  round?: number;
  stance?: Stance;
  pending?: boolean;
  error?: string;
};

export type EvidencePoint = { point: string; quote?: string; slides?: number[] };

export type Rubric = {
  claim: number;
  evidence: number;
  counterarguments: number;
  material: number;
};

export type Summary = {
  understanding: string;
  strong: EvidencePoint[];
  missed: EvidencePoint[];
  improve: EvidencePoint[];
  rubric: Rubric;
};

export type Stage =
  | "upload"
  | "analyze"
  | "topics"
  | "brainstorm"
  | "position"
  | "debate"
  | "followup"
  | "quiz"
  | "summary"
  | "done";

/** One multiple-choice question on the course material. */
export type QuizQuestion = {
  id: string;
  prompt: string;
  options: string[];
  /** Index of the correct option. */
  answer: number;
  /** Why the answer is right, with [Slide n] citations. */
  explain: string;
  slides: number[];
  /** The side or concept it tests, e.g. "Epicurus". */
  about?: string;
};

/** The post-debate quiz; answers[i] is the chosen option index, or null until checked. */
export type Quiz = { questions: QuizQuestion[]; answers: (number | null)[] };

/** The opening argument put together from what the student said while brainstorming. */
export type Draft = { side?: string; text: string; tip?: string; from: number };

/** What the feedback assessor sees of the quiz. */
export type QuizResult = { prompt: string; chosen: string | null; correct: string; right: boolean };

export type Session = {
  id: string;
  createdAt: number;
  updatedAt: number;
  demo: boolean;
  stage: Stage;
  material?: Material;
  course?: string;
  subjectType?: SubjectType;
  topics?: Topic[];
  topic?: Topic;
  position?: Position;
  opponents?: Position[]; // 1 or 2 AI opponents
  debateMode?: "chat" | "voice";
  /** Drafted from the brainstorm; the student edits it into `reason`. */
  draft?: Draft;
  /** The student's opening argument, which starts the debate. */
  reason?: string;
  brainstorm: Msg[];
  debate: Msg[];
  debateStep: number;
  followup: Msg[];
  followupStep: number;
  quiz?: Quiz;
  summary?: Summary;
  revision?: string;
  revisit?: string;
};

/** Context sent to the agent API for every call. */
export type AgentContext = {
  slides: Slide[];
  course?: string;
  subjectType?: SubjectType;
  topic?: Pick<Topic, "question" | "slides" | "positions">;
  position?: Position;
  opponents?: Position[];
  reason?: string;
};

export type AgentRole =
  | "brainstorm"
  | "agentA"
  | "agentB"
  | "facilitatorQuestion"
  | "facilitatorFeedback";

export type AgentRequest = {
  role: AgentRole;
  ctx: AgentContext;
  transcript: { speaker: Speaker; text: string; round?: number }[];
  round?: number;
  questionNumber?: number;
  debateTranscript?: { speaker: Speaker; text: string; round?: number }[];
};
