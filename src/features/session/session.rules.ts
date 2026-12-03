import type { Topic } from "@/config/topics";
import type { Difficulty } from "./difficulty";

type PickTopicInput = {
  topics: readonly Topic[];
  level: Difficulty;
  /** Ids of the user's recent topics, to avoid repeats. */
  excludeIds: readonly string[];
  /** Returns a number in [0, 1), like Math.random. */
  random: () => number;
};

export function pickTopic({ topics, level, excludeIds, random }: PickTopicInput): Topic {
  const forLevel = topics.filter((topic) => topic.levels.includes(level));
  const fresh = forLevel.filter((topic) => !excludeIds.includes(topic.id));
  // Every topic of the level was used recently: repeating beats having nothing to talk about.
  const candidates = fresh.length > 0 ? fresh : forLevel;

  const topic = candidates[Math.floor(random() * candidates.length)];
  if (!topic) throw new Error(`No topics available for level "${level}"`);
  return topic;
}
