import { MessageInterface, ModelOptions, Role, TotalTokenUsed } from '@type/chat';

import useStore from '@store/store';

import { modelCost, defaultModel } from '@constants/chat';

import { Tiktoken } from '@dqbd/tiktoken/lite';
const cl100k_base = await import('@dqbd/tiktoken/encoders/cl100k_base.json');

const encoder = new Tiktoken(
  cl100k_base.bpe_ranks,
  {
    ...cl100k_base.special_tokens,
    '<|im_start|>': 100264,
    '<|im_end|>': 100265,
  },
  cl100k_base.pat_str
);

const isGpt35TurboLegacy = (model: ModelOptions): boolean => {
  return model === 'gpt-3.5-turbo' || model === 'gpt-3.5-turbo-0301';
};

export const getChatGPTEncoding = (
  messages: MessageInterface[],
  model: ModelOptions
): number => {
  let tokensPerMessage: number;
  let tokensPerName: number;

  if (isGpt35TurboLegacy(model)) {
    tokensPerMessage = 4;
    tokensPerName = -1;
  } else {
    tokensPerMessage = 3;
    tokensPerName = 1;
  }

  let numTokens = 0;

  for (const message of messages) {
    numTokens += tokensPerMessage;
    numTokens += encoder.encode(message.role).length;
    numTokens += encoder.encode(message.content).length;
  }

  numTokens += 3;

  return numTokens;
};

export const getChatGPTEncodingDetailed = (
  messages: MessageInterface[],
  model: ModelOptions
): {
  totalTokens: number;
  messageTokens: number[];
  formatOverhead: number;
} => {
  let tokensPerMessage: number;
  let tokensPerName: number;

  if (isGpt35TurboLegacy(model)) {
    tokensPerMessage = 4;
    tokensPerName = -1;
  } else {
    tokensPerMessage = 3;
    tokensPerName = 1;
  }

  const messageTokens: number[] = [];
  let totalMessageTokens = 0;

  for (const message of messages) {
    const roleTokens = encoder.encode(message.role).length;
    const contentTokens = encoder.encode(message.content).length;
    const msgTotal = tokensPerMessage + roleTokens + contentTokens;
    messageTokens.push(msgTotal);
    totalMessageTokens += msgTotal;
  }

  const replyPrimerTokens = 3;
  const formatOverhead = messages.length * tokensPerMessage + replyPrimerTokens;

  return {
    totalTokens: totalMessageTokens + replyPrimerTokens,
    messageTokens,
    formatOverhead,
  };
};

export const countStringTokens = (text: string): number => {
  if (!text || text.length === 0) return 0;
  return encoder.encode(text, 'all').length;
};

const countTokens = (messages: MessageInterface[], model: ModelOptions): number => {
  if (messages.length === 0) return 0;
  return getChatGPTEncoding(messages, model);
};

export const limitMessageTokens = (
  messages: MessageInterface[],
  limit: number = 4096,
  model: ModelOptions
): MessageInterface[] => {
  const limitedMessages: MessageInterface[] = [];
  let tokenCount = 0;

  const isSystemFirstMessage = messages[0]?.role === 'system';
  let retainSystemMessage = false;

  if (isSystemFirstMessage) {
    const systemTokenCount = countTokens([messages[0]], model);
    if (systemTokenCount < limit) {
      tokenCount += systemTokenCount;
      retainSystemMessage = true;
    }
  }

  for (let i = messages.length - 1; i >= 1; i--) {
    const count = countTokens([messages[i]], model);
    if (count + tokenCount > limit) break;
    tokenCount += count;
    limitedMessages.unshift({ ...messages[i] });
  }

  if (retainSystemMessage) {
    limitedMessages.splice(-3, 0, { ...messages[0] });
  } else if (!isSystemFirstMessage) {
    const firstMessageTokenCount = countTokens([messages[0]], model);
    if (firstMessageTokenCount + tokenCount < limit) {
      limitedMessages.unshift({ ...messages[0] });
    }
  }

  return limitedMessages;
};

export const updateTotalTokenUsed = (
  model: ModelOptions,
  promptMessages: MessageInterface[],
  completionMessage: MessageInterface
) => {
  const setTotalTokenUsed = useStore.getState().setTotalTokenUsed;
  const updatedTotalTokenUsed: TotalTokenUsed = JSON.parse(
    JSON.stringify(useStore.getState().totalTokenUsed)
  );

  const newPromptTokens = countTokens(promptMessages, model);
  const newCompletionTokens = countTokens([completionMessage], model);
  const { promptTokens = 0, completionTokens = 0 } =
    updatedTotalTokenUsed[model] ?? {};

  updatedTotalTokenUsed[model] = {
    promptTokens: promptTokens + newPromptTokens,
    completionTokens: completionTokens + newCompletionTokens,
  };
  setTotalTokenUsed(updatedTotalTokenUsed);
};

export const getMessageContentTokens = (content: string): number => {
  if (!content || content.length === 0) return 0;
  return encoder.encode(content, 'all').length;
};

export const isPromptMessage = (role: Role): boolean => {
  return role === 'user' || role === 'system';
};

export const isCompletionMessage = (role: Role): boolean => {
  return role === 'assistant';
};

export const calculateMessageCost = (
  role: Role,
  contentTokens: number,
  model: ModelOptions
): number => {
  const costModel = modelCost[model] || modelCost[defaultModel];
  
  if (isPromptMessage(role)) {
    return (costModel.prompt.price / costModel.prompt.unit) * contentTokens;
  } else {
    return (costModel.completion.price / costModel.completion.unit) * contentTokens;
  }
};

export const calculateMessagesCost = (
  messages: MessageInterface[],
  model: ModelOptions
): {
  totalTokens: number;
  totalCost: number;
  breakdown: {
    tokens: number;
    cost: number;
    role: Role;
  }[];
} => {
  const breakdown = messages.map((msg) => {
    const tokens = getMessageContentTokens(msg.content);
    const cost = calculateMessageCost(msg.role, tokens, model);
    return {
      tokens,
      cost,
      role: msg.role,
    };
  });

  const totalTokens = breakdown.reduce((sum, item) => sum + item.tokens, 0);
  const totalCost = breakdown.reduce((sum, item) => sum + item.cost, 0);

  return {
    totalTokens,
    totalCost,
    breakdown,
  };
};

export const formatCost = (cost: number): string => {
  if (cost === 0) return '$0.000';
  return '$' + cost.toPrecision(3);
};

export default countTokens;
