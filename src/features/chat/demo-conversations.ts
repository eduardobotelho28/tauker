// Scripted conversations played on the home screen to show how a session feels.
// Each one mirrors a real session: the AI opens, the student answers five times.

export type DemoMessage = { role: "assistant" | "user"; content: string };

export type DemoConversation = { topic: string; messages: DemoMessage[] };

export const DEMO_CONVERSATIONS: DemoConversation[] = [
  {
    topic: "Food",
    messages: [
      {
        role: "assistant",
        content: "Hi! Let's talk about food. What did you have for breakfast today?",
      },
      { role: "user", content: "I had coffee and bread with cheese." },
      { role: "assistant", content: "Classic! Do you usually eat breakfast at home?" },
      { role: "user", content: "Yes, but on weekends I go to a bakery near my house." },
      { role: "assistant", content: "Sounds lovely. What's your favorite thing to order there?" },
      { role: "user", content: "Pão de queijo, of course! It is a cheese bread from Brazil." },
      { role: "assistant", content: "Yum! Can you cook any Brazilian dishes yourself?" },
      { role: "user", content: "I can make feijoada, but it takes all the day." },
      { role: "assistant", content: "Worth it! Who do you usually cook it for?" },
      { role: "user", content: "For my family on Sundays. Everybody loves it." },
      {
        role: "assistant",
        content: "That's a delicious tradition. Great chat today, see you tomorrow!",
      },
    ],
  },
  {
    topic: "Travel",
    messages: [
      {
        role: "assistant",
        content: "Hey there! Today's topic is travel. Where was your last trip?",
      },
      { role: "user", content: "I went to Florianópolis last summer with my friends." },
      { role: "assistant", content: "Nice! What did you enjoy the most there?" },
      { role: "user", content: "The beaches are amazing and the water was very clear." },
      { role: "assistant", content: "Did you try anything new during the trip?" },
      { role: "user", content: "Yes, I tried surfing for the first time. I fell a lot!" },
      { role: "assistant", content: "Ha, everyone does at first! Would you try it again?" },
      { role: "user", content: "Definitely. Next time I want to take some classes." },
      { role: "assistant", content: "Good plan. Where would you like to travel next?" },
      { role: "user", content: "I dream about visiting Japan someday." },
      {
        role: "assistant",
        content: "Japan is a great dream! Thanks for sharing, see you tomorrow!",
      },
    ],
  },
  {
    topic: "Work",
    messages: [
      { role: "assistant", content: "Hello! Let's chat about work. What do you do?" },
      { role: "user", content: "I am a software developer in a small company." },
      { role: "assistant", content: "Cool! What does a normal day look like for you?" },
      { role: "user", content: "I have a meeting in the morning and then I write code." },
      { role: "assistant", content: "Do you work from home or at the office?" },
      { role: "user", content: "Mostly from home. I go to the office on Tuesdays." },
      { role: "assistant", content: "What do you like most about working from home?" },
      { role: "user", content: "I save time because I don't need to drive in the traffic." },
      { role: "assistant", content: "That's a big win! And what's the hardest part?" },
      { role: "user", content: "Sometimes I feel alone and I miss my coworkers." },
      {
        role: "assistant",
        content: "Totally understandable. Great answers today, see you tomorrow!",
      },
    ],
  },
  {
    topic: "Movies",
    messages: [
      {
        role: "assistant",
        content: "Hi! Today we're talking about movies. Seen anything good lately?",
      },
      { role: "user", content: "Yes, I watched a horror movie on Friday night." },
      { role: "assistant", content: "Brave! Do you like horror movies in general?" },
      { role: "user", content: "I like, but I can't sleep well after watching them." },
      { role: "assistant", content: "Ha! Do you prefer watching at home or at the cinema?" },
      { role: "user", content: "At the cinema, because the sound and the screen are better." },
      { role: "assistant", content: "Agreed. What's a movie you could watch again and again?" },
      { role: "user", content: "The Lord of the Rings. I have watched it maybe ten times." },
      { role: "assistant", content: "A true fan! Do you prefer the books or the movies?" },
      { role: "user", content: "The movies. I tried the books but they are very long." },
      { role: "assistant", content: "Fair enough! Lovely chat, see you tomorrow!" },
    ],
  },
  {
    topic: "Hobbies",
    messages: [
      { role: "assistant", content: "Hey! Let's talk about hobbies. What do you do for fun?" },
      { role: "user", content: "I like playing guitar and riding my bike." },
      { role: "assistant", content: "Nice combo! How long have you played the guitar?" },
      { role: "user", content: "Since I was fifteen, so almost ten years." },
      { role: "assistant", content: "Impressive! What kind of music do you play?" },
      { role: "user", content: "Mostly rock and some Brazilian songs, like bossa nova." },
      { role: "assistant", content: "Great taste. And where do you usually ride your bike?" },
      { role: "user", content: "In a park close to my home, on Saturday mornings." },
      { role: "assistant", content: "Sounds relaxing. Would you like to try a new hobby?" },
      { role: "user", content: "Maybe painting. I think it can help me to relax." },
      {
        role: "assistant",
        content: "Painting is a wonderful idea! Thanks for chatting, see you tomorrow!",
      },
    ],
  },
];

/** Index of the next demo to play, never repeating the one that just ended. */
export function pickDemoIndex(
  count: number,
  previous: number | null,
  random: () => number,
): number {
  if (count <= 1 || previous === null) return Math.floor(random() * count);
  // Pick among the other `count - 1` items, then skip over `previous`.
  const index = Math.floor(random() * (count - 1));
  return index >= previous ? index + 1 : index;
}
