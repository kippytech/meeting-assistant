import "dotenv/config"
import { mastra } from "../../config/mastra.js";


const baselineId = 'df2c877b-a04e-4819-a336-9f764000af9f'
const candidateId = '8d2a26f0-c402-4520-9e57-5348b34c75a3' //'9dc9aad1-fce0-4347-9556-c80776ec7597'

const comparison = await mastra.datasets.compareExperiments({
  experimentIds: [
    baselineId,
    candidateId,
  ],
  baselineId: baselineId
});

//console.dir(comparison, { depth: null });
type AgentOutput = {
  text?: string;
  error?: {
    message?: string;
  };
}

const rows = comparison.items.map((item) => {
  const baseline = item.results[baselineId];
  const candidate = item.results[candidateId];

  //for 1 scorer
  const scorerId = Object.keys(
    baseline?.scores ?? candidate?.scores ?? {}
  )[0];

  const baselineScore = scorerId
    ? baseline?.scores[scorerId] ?? null
    : null;

  const candidateScore = scorerId
    ? candidate?.scores[scorerId] ?? null
    : null;

    //for all scorers
//   const scorerIds = new Set([
//     ...Object.keys(baseline?.scores ?? {}),
//     ...Object.keys(candidate?.scores ?? {}),
//     ]);

//   for (const scorerId of scorerIds) {
//     const baselineScore = baseline?.scores[scorerId] ?? null;
//     const candidateScore = candidate?.scores[scorerId] ?? null;
//   }

  const baselineOutput = baseline?.output as AgentOutput | null;
  const candidateOutput = candidate?.output as AgentOutput | null;

  return {
    question: item.input,
    baselineOutput: baselineOutput?.text,
    candidateOutput: candidateOutput?.text,
    baselineScore,
    candidateScore,
    delta:
      baselineScore !== null && candidateScore !== null
        ? Number((candidateScore - baselineScore).toFixed(4))
        : null,
  };
});

console.log("\n========== EXPERIMENT COMPARISON ==========");
console.log("Baseline:", baselineId);
console.log("Candidate:", candidateId);

console.table(rows);

const average = (key: "baselineScore" | "candidateScore") => {
  const scores = rows
    .map((row) => row[key])
    .filter((score): score is number => score !== null);

  return scores.length
    ? Number((scores.reduce((sum, score) => sum + score, 0) / scores.length).toFixed(4))
    : null;
};

const baselineAverage = average("baselineScore");
const candidateAverage = average("candidateScore");

console.log("\n========== AGGREGATE ==========");
console.log({
  baselineAverage,
  candidateAverage,
  delta:
    baselineAverage !== null && candidateAverage !== null
      ? Number((candidateAverage - baselineAverage).toFixed(4))
      : null,
});



const result = {
  baselineId: 'df2c877b-a04e-4819-a336-9f764000af9f',
  items: [
    {
      itemId: '959c84af-b47e-4451-84ef-0b68d64e5a19',
      input: 'Can I return an item after 45 days?',
      groundTruth: 'The stated return window is 30 days. A return after 45 days falls outside this window.',
      results: {
        'df2c877b-a04e-4819-a336-9f764000af9f': {
          output: {
            text: 'No. According to the return policy, items can be returned only within **30 calendar days** of delivery. Items returned after that period are not eligible for a refund.',
            toolCalls: [
              {
                type: 'tool-call',
                runId: '65361b5f-5004-4534-b22b-f9a2af14dacf',
                from: 'AGENT',
                payload: {
                  toolCallId: 'fc_efa28adf-943e-4c84-9c61-34921d2c6f9c',
                  toolName: 'retrievePolicyDocuments',
                  args: { query: 'return policy 45 days' }
                },
                traceId: 'fe330d9bf63144a3aaa22253f5b9de31'
              }
            ],
            toolResults: [
              {
                type: 'tool-result',
                runId: '65361b5f-5004-4534-b22b-f9a2af14dacf',
                from: 'AGENT',
                payload: {
                  args: { query: 'return policy 45 days' },
                  toolCallId: 'fc_efa28adf-943e-4c84-9c61-34921d2c6f9c',
                  toolName: 'retrievePolicyDocuments',
                  result: {
                    documents: [
                      {
                        id: 'shipping-policy',
                        text: '\n' +
                          '      Standard shipping takes 2-3 business days.\n' +
                          '      Express shipping takes 1 business day.\n' +
                          '    '
                      },
                      {
                        id: 'return-policy',
                        text: '\n' +
                          '      Customers may return items within 30 calendar days\n' +
                          '      of delivery. Returned items must be unused and in\n' +
                          '      their original packaging.\n' +
                          '    '
                      },
                      {
                        id: 'refund-processing',
                        text: '\n' +
                          '      Once a returned item has been received and inspected,\n' +
                          '      approved refunds are processed within 5-7 business days.\n' +
                          '    '
                      }
                    ]
                  }
                },
                traceId: 'fe330d9bf63144a3aaa22253f5b9de31'
              }
            ],
            sources: [],
            files: [],
            usage: {
              inputTokens: 660,
              outputTokens: 220,
              totalTokens: 880,
              reasoningTokens: 149,
              raw: {
                inputTokens: { total: 445, noCache: 445 },
                outputTokens: { total: 115, text: 43, reasoning: 72 },
                raw: {
                  prompt_tokens: 445,
                  completion_tokens: 115,
                  total_tokens: 560,
                  completion_tokens_details: { reasoning_tokens: 72 }
                }
              }
            },
            reasoningText: `The user asks about returning an item after 45 days. Need to retrieve relevant policy documents using retrievePolicyDocuments. Then answer using the retrieved content only. No policy creation. So call retrievePolicyDocuments with query. Then analyze the result. The user hasn't provided context. Likely there's a return policy that might say "returns accepted within 30 days" etc. We'll retrieve.We have a return-policy doc stating customers may return items within 30 calendar days of delivery. The user asks if they can return after 45 days. The docs indicate no. We must explicitly say info unavailable if not present, but we do have a relevant doc. So answer: No, returns are accepted within 30 days. Provide concise answer.`,
            traceId: 'fe330d9bf63144a3aaa22253f5b9de31',
            error: null
          },
          scores: { 'context-precision-scorer': 0.5 }
        },
        '9dc9aad1-fce0-4347-9556-c80776ec7597': {
          output: {
            text: 'No. Our return policy allows returns only within **30 calendar days** of delivery【return-policy】. 45 days is outside that window, so the item cannot be returned.',
            toolCalls: [
              {
                type: 'tool-call',
                runId: '5f1eb7ff-efc0-4ae1-b0d8-1b927275a242',
                from: 'AGENT',
                payload: {
                  toolCallId: 'fc_e7846ba3-ed41-4f0f-a29e-afcd41ae7a52',
                  toolName: 'retrievePolicyDocuments',
                  args: { query: 'return after 45 days' }
                },
                traceId: '275500912c574e70bae67ba3530e4e88'
              }
            ],
            toolResults: [
              {
                type: 'tool-result',
                runId: '5f1eb7ff-efc0-4ae1-b0d8-1b927275a242',
                from: 'AGENT',
                payload: {
                  args: { query: 'return after 45 days' },
                  toolCallId: 'fc_e7846ba3-ed41-4f0f-a29e-afcd41ae7a52',
                  toolName: 'retrievePolicyDocuments',
                  result: {
                    documents: [
                      {
                        id: 'shipping-policy',
                        text: '\n' +
                          '      Standard shipping takes 2-3 business days.\n' +
                          '      Express shipping takes 1 business day.\n' +
                          '    '
                      },
                      {
                        id: 'return-policy',
                        text: '\n' +
                          '      Customers may return items within 30 calendar days\n' +
                          '      of delivery. Returned items must be unused and in\n' +
                          '      their original packaging.\n' +
                          '    '
                      },
                      {
                        id: 'refund-processing',
                        text: '\n' +
                          '      Once a returned item has been received and inspected,\n' +
                          '      approved refunds are processed within 5-7 business days.\n' +
                          '    '
                      }
                    ]
                  }
                },
                traceId: '275500912c574e70bae67ba3530e4e88'
              }
            ],
            sources: [],
            files: [],
            usage: {
              inputTokens: 608,
              outputTokens: 147,
              totalTokens: 755,
              reasoningTokens: 74,
              raw: {
                inputTokens: { total: 393, noCache: 393 },
                outputTokens: { total: 94, text: 45, reasoning: 49 },
                raw: {
                  prompt_tokens: 393,
                  completion_tokens: 94,
                  total_tokens: 487,
                  completion_tokens_details: { reasoning_tokens: 49 }
                }
              }
            },
            reasoningText: 'We need to retrieve relevant policy documents. We use retrievePolicyDocuments with query: "return after 45 days policy".The return policy says customers may return items within 30 calendar days of delivery. So 45 days is not allowed. The policy says 30 days. Need to answer: No, policy only allows 30 days. Use retrieved documents.',
            traceId: '275500912c574e70bae67ba3530e4e88',
            error: null
          },
          scores: { 'context-precision-scorer': 0.5 }
        }
      }
    },
    {
      itemId: 'e684f731-8f72-408d-9b66-77edf0b1fdd5',
      input: 'How long does a refund take to process?',
      groundTruth: 'Refunds are processed within 5–7 business days after the returned item is received and inspected.',
      results: {
        'df2c877b-a04e-4819-a336-9f764000af9f': {
          output: {
            text: 'Refunds are processed within **5–7 business days** after a returned item has been received and inspected.',
            toolCalls: [
              {
                type: 'tool-call',
                runId: '6e10d83c-dd39-4ac6-86db-eb171d258b91',
                from: 'AGENT',
                payload: {
                  toolCallId: 'fc_11c31ae8-6c82-40ba-a6d2-3f4169abe798',
                  toolName: 'retrievePolicyDocuments',
                  args: { query: 'refund process time' }
                },
                traceId: '0384524b1c844f839285bfbf0d3100c5'
              }
            ],
            toolResults: [
              {
                type: 'tool-result',
                runId: '6e10d83c-dd39-4ac6-86db-eb171d258b91',
                from: 'AGENT',
                payload: {
                  args: { query: 'refund process time' },
                  toolCallId: 'fc_11c31ae8-6c82-40ba-a6d2-3f4169abe798',
                  toolName: 'retrievePolicyDocuments',
                  result: {
                    documents: [
                      {
                        id: 'shipping-policy',
                        text: '\n' +
                          '      Standard shipping takes 2-3 business days.\n' +
                          '      Express shipping takes 1 business day.\n' +
                          '    '
                      },
                      {
                        id: 'return-policy',
                        text: '\n' +
                          '      Customers may return items within 30 calendar days\n' +
                          '      of delivery. Returned items must be unused and in\n' +
                          '      their original packaging.\n' +
                          '    '
                      },
                      {
                        id: 'refund-processing',
                        text: '\n' +
                          '      Once a returned item has been received and inspected,\n' +
                          '      approved refunds are processed within 5-7 business days.\n' +
                          '    '
                      }
                    ]
                  }
                },
                traceId: '0384524b1c844f839285bfbf0d3100c5'
              }
            ],
            sources: [],
            files: [],
            usage: {
              inputTokens: 613,
              outputTokens: 106,
              totalTokens: 719,
              reasoningTokens: 49,
              raw: {
                inputTokens: { total: 399, noCache: 399 },
                outputTokens: { total: 46, text: 31, reasoning: 15 },
                raw: {
                  prompt_tokens: 399,
                  completion_tokens: 46,
                  total_tokens: 445,
                  completion_tokens_details: { reasoning_tokens: 15 }
                }
              }
            },
            reasoningText: `We need to retrieve policy documents first using retrievePolicyDocuments with query "refund process time". Then answer using those documents. No policy details invented. We'll call tool.Now answer: refund processing time: 5-7 business days.`,
            traceId: '0384524b1c844f839285bfbf0d3100c5',
            error: null
          },
          scores: { 'context-precision-scorer': 0.33 }
        },
        '9dc9aad1-fce0-4347-9556-c80776ec7597': {
          output: {
            text: 'Approved refunds are processed within **5–7 business days** after the returned item is received and inspected.',
            toolCalls: [
              {
                type: 'tool-call',
                runId: '1abe21c3-ecff-42c2-894a-b5a0582dd6c9',
                from: 'AGENT',
                payload: {
                  toolCallId: 'fc_03c3d5ee-207c-4967-9387-9d5f4c9be4c3',
                  toolName: 'retrievePolicyDocuments',
                  args: { query: 'refund process time policy' }
                },
                traceId: '4342855c83b748b6901e0326e1006334'
              }
            ],
            toolResults: [
              {
                type: 'tool-result',
                runId: '1abe21c3-ecff-42c2-894a-b5a0582dd6c9',
                from: 'AGENT',
                payload: {
                  args: { query: 'refund process time policy' },
                  toolCallId: 'fc_03c3d5ee-207c-4967-9387-9d5f4c9be4c3',
                  toolName: 'retrievePolicyDocuments',
                  result: {
                    documents: [
                      {
                        id: 'shipping-policy',
                        text: '\n' +
                          '      Standard shipping takes 2-3 business days.\n' +
                          '      Express shipping takes 1 business day.\n' +
                          '    '
                      },
                      {
                        id: 'return-policy',
                        text: '\n' +
                          '      Customers may return items within 30 calendar days\n' +
                          '      of delivery. Returned items must be unused and in\n' +
                          '      their original packaging.\n' +
                          '    '
                      },
                      {
                        id: 'refund-processing',
                        text: '\n' +
                          '      Once a returned item has been received and inspected,\n' +
                          '      approved refunds are processed within 5-7 business days.\n' +
                          '    '
                      }
                    ]
                  }
                },
                traceId: '4342855c83b748b6901e0326e1006334'
              }
            ],
            sources: [],
            files: [],
            usage: {
              inputTokens: 599,
              outputTokens: 118,
              totalTokens: 717,
              reasoningTokens: 61,
              raw: {
                inputTokens: { total: 385, noCache: 385 },
                outputTokens: { total: 72, text: 30, reasoning: 42 },
                raw: {
                  prompt_tokens: 385,
                  completion_tokens: 72,
                  total_tokens: 457,
                  completion_tokens_details: { reasoning_tokens: 42 }
                }
              }
            },
            reasoningText: 'We need to answer about company policy regarding refunds processing time. Must use retrievePolicyDocuments.We have a document with id "refund-processing" that states: "Once a returned item has been received and inspected, approved refunds are processed within 5-7 business days." That is the answer.',
            traceId: '4342855c83b748b6901e0326e1006334',
            error: null
          },
          scores: { 'context-precision-scorer': 0.33 }
        }
      }
    },
    {
      itemId: 'ffd51800-548a-4e03-9056-2162b277c84f',
      input: 'How long do I have to return an item?',
      groundTruth: 'Items can be returned within 30 days.',
      results: {
        'df2c877b-a04e-4819-a336-9f764000af9f': {
          output: {
            text: 'You have 30 calendar days from the delivery date to return an item.',
            toolCalls: [
              {
                type: 'tool-call',
                runId: '4ba7dbb7-5902-41bd-8f0b-adfe75303b2c',
                from: 'AGENT',
                payload: {
                  toolCallId: 'fc_c2cdcd98-b5c9-42df-9eba-5a31e303d84f',
                  toolName: 'retrievePolicyDocuments',
                  args: { query: 'return an item time limit' }
                },
                traceId: 'b0147e1a2290487281a66074a84954bf'
              }
            ],
            toolResults: [
              {
                type: 'tool-result',
                runId: '4ba7dbb7-5902-41bd-8f0b-adfe75303b2c',
                from: 'AGENT',
                payload: {
                  args: { query: 'return an item time limit' },
                  toolCallId: 'fc_c2cdcd98-b5c9-42df-9eba-5a31e303d84f',
                  toolName: 'retrievePolicyDocuments',
                  result: {
                    documents: [
                      {
                        id: 'shipping-policy',
                        text: '\n' +
                          '      Standard shipping takes 2-3 business days.\n' +
                          '      Express shipping takes 1 business day.\n' +
                          '    '
                      },
                      {
                        id: 'return-policy',
                        text: '\n' +
                          '      Customers may return items within 30 calendar days\n' +
                          '      of delivery. Returned items must be unused and in\n' +
                          '      their original packaging.\n' +
                          '    '
                      },
                      {
                        id: 'refund-processing',
                        text: '\n' +
                          '      Once a returned item has been received and inspected,\n' +
                          '      approved refunds are processed within 5-7 business days.\n' +
                          '    '
                      }
                    ]
                  }
                },
                traceId: 'b0147e1a2290487281a66074a84954bf'
              }
            ],
            sources: [],
            files: [],
            usage: {
              inputTokens: 647,
              outputTokens: 162,
              totalTokens: 809,
              reasoningTokens: 110,
              raw: {
                inputTokens: { total: 432, noCache: 432 },
                outputTokens: { total: 70, text: 24, reasoning: 46 },
                raw: {
                  prompt_tokens: 432,
                  completion_tokens: 70,
                  total_tokens: 502,
                  completion_tokens_details: { reasoning_tokens: 46 }
                }
              }
            },
            reasoningText: 'User asks: "How long do I have to return an item?" This is a policy question. We must retrieve relevant documents. Use retrievePolicyDocuments with query "return an item time limit" or similar. Then answer based on retrieved docs. No policy details invented. If docs not contain answer, say unavailable.We have a return policy document that states: "Customers may return items within 30 calendar days of delivery. Returned items must be unused and in their original packaging."\n' +
              '\n' +
              'Thus answer: 30 calendar days. Use concise answer.',
            traceId: 'b0147e1a2290487281a66074a84954bf',
            error: null
          },
          scores: { 'context-precision-scorer': 0.5 }
        },
        '9dc9aad1-fce0-4347-9556-c80776ec7597': {
          output: {
            text: 'Customers can return items within **30 calendar days** of delivery.',
            toolCalls: [
              {
                type: 'tool-call',
                runId: '5fa0a9ee-d6f7-4931-93a0-47e55567184b',
                from: 'AGENT',
                payload: {
                  toolCallId: 'fc_37cdca0d-ed5e-402e-ba5c-318a2b19277b',
                  toolName: 'retrievePolicyDocuments',
                  args: { query: 'return an item policy' }
                },
                traceId: 'ce6bcad8426942e0be5c20a9e19ffe27'
              }
            ],
            toolResults: [
              {
                type: 'tool-result',
                runId: '5fa0a9ee-d6f7-4931-93a0-47e55567184b',
                from: 'AGENT',
                payload: {
                  args: { query: 'return an item policy' },
                  toolCallId: 'fc_37cdca0d-ed5e-402e-ba5c-318a2b19277b',
                  toolName: 'retrievePolicyDocuments',
                  result: {
                    documents: [
                      {
                        id: 'shipping-policy',
                        text: '\n' +
                          '      Standard shipping takes 2-3 business days.\n' +
                          '      Express shipping takes 1 business day.\n' +
                          '    '
                      },
                      {
                        id: 'return-policy',
                        text: '\n' +
                          '      Customers may return items within 30 calendar days\n' +
                          '      of delivery. Returned items must be unused and in\n' +
                          '      their original packaging.\n' +
                          '    '
                      },
                      {
                        id: 'refund-processing',
                        text: '\n' +
                          '      Once a returned item has been received and inspected,\n' +
                          '      approved refunds are processed within 5-7 business days.\n' +
                          '    '
                      }
                    ]
                  }
                },
                traceId: 'ce6bcad8426942e0be5c20a9e19ffe27'
              }
            ],
            sources: [],
            files: [],
            usage: {
              inputTokens: 620,
              outputTokens: 111,
              totalTokens: 731,
              reasoningTokens: 62,
              raw: {
                inputTokens: { total: 405, noCache: 405 },
                outputTokens: { total: 46, text: 22, reasoning: 24 },
                raw: {
                  prompt_tokens: 405,
                  completion_tokens: 46,
                  total_tokens: 451,
                  completion_tokens_details: { reasoning_tokens: 24 }
                }
              }
            },
            reasoningText: 'We need to retrieve policy documents related to return policy. Use retrievePolicyDocuments with query "return an item" or "return policy". Then answer concisely with info from documents.We have return-policy document. It says 30 calendar days of delivery. So answer: 30 calendar days.',
            traceId: 'ce6bcad8426942e0be5c20a9e19ffe27',
            error: null
          },
          scores: { 'context-precision-scorer': 0.5 }
        }
      }
    }
  ]
}