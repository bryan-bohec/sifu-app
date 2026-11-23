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

export type Topic = {
  id: string;
  question: string;
  why: string; // why debating this helps learning
  slides: number[];
  positions: Position[];
};

export type Speaker = "you" | "brainstorm" | "agentA" | "agentB" | "facilitator";

export type Msg = {
  id: string;
  speaker: Speaker;
  text: string;
  round?: number;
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
  | "summary"
  | "done";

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
  reason?: string;
  brainstorm: Msg[];
  debate: Msg[];
  debateStep: number;
  followup: Msg[];
  followupStep: number;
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
