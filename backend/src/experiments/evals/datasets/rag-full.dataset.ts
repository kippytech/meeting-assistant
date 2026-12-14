const ragSmokeDataset = [
  { input: "How long do I have to return an item?" },
  { input: "How long does a refund take to process?" },
  { input: "Can I return an item after 45 days?" },
];

export const ragFullDataset = [
  ...ragSmokeDataset,

  { input: "Can I return an item without a receipt?" },
  { input: "Are sale items eligible for refunds?" },
  { input: "Can I return an item purchased six months ago?" },
  { input: "How long does it take to receive a refund?" },
  { input: "What is the company's warranty policy?" },
  { input: "Does the company offer international returns?" },
];