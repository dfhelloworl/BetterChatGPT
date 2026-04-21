import { useMemo } from 'react';
import { MessageInterface, ModelOptions, Role, TotalTokenUsed } from '@type/chat';
import { modelCost, modelMaxToken, defaultModel } from '@constants/chat';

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

export interface ModelPricing {
  prompt: { price: number; unit: number };
  completion: { price: number; unit: number };
}

export interface MessageTokenInfo {
  tokens: number;
  cost: number;
  role: Role;
  isPrompt: boolean;
}

export interface ChatTokenInfo {
  totalTokens: number;
  totalCost: number;
  promptTokens: number;
  promptCost: number;
  completionTokens: number;
  completionCost: number;
  messages: MessageTokenInfo[];
}

export interface InputEstimate {
  inputTokens: number;
  estimatedCost: string;
}

const isGpt35TurboLegacy = (model: ModelOptions): boolean => {
  return model === 'gpt-3.5-turbo' || model === 'gpt-3.5-turbo-0301';
};

const getTokensPerMessage = (model: ModelOptions): number => {
  return isGpt35TurboLegacy(model) ? 4 : 3;
};

const getSafeModelPricing = (model: string): ModelPricing => {
  const modelKey = model as ModelOptions;
  return modelCost[modelKey] || modelCost[defaultModel];
};

const getSafeModelMaxToken = (model: string): number => {
  const modelKey = model as ModelOptions;
  return modelMaxToken[modelKey] || modelMaxToken[defaultModel];
};

const isPromptMessage = (role: Role): boolean => {
  return role === 'user' || role === 'system';
};

const isCompletionMessage = (role: Role): boolean => {
  return role === 'assistant';
};

const countStringTokens = (text: string): number => {
  if (!text || text.length === 0) return 0;
  return encoder.encode(text, 'all').length;
};

const calculateMessageCost = (
  role: Role,
  contentTokens: number,
  model: ModelOptions
): number => {
  const pricing = getSafeModelPricing(model);
  
  if (isPromptMessage(role)) {
    return (pricing.prompt.price / pricing.prompt.unit) * contentTokens;
  } else {
    return (pricing.completion.price / pricing.completion.unit) * contentTokens;
  }
};

const getMessageTokenInfo = (
  message: MessageInterface,
  model: ModelOptions
): MessageTokenInfo => {
  const contentTokens = countStringTokens(message.content);
  const cost = calculateMessageCost(message.role, contentTokens, model);
  
  return {
    tokens: contentTokens,
    cost,
    role: message.role,
    isPrompt: isPromptMessage(message.role),
  };
};

const calculateChatTokenInfo = (
  messages: MessageInterface[],
  model: ModelOptions
): ChatTokenInfo => {
  const messageInfos = messages.map(msg => getMessageTokenInfo(msg, model));
  
  let promptTokens = 0;
  let promptCost = 0;
  let completionTokens = 0;
  let completionCost = 0;
  
  messageInfos.forEach(info => {
    if (info.isPrompt) {
      promptTokens += info.tokens;
      promptCost += info.cost;
    } else {
      completionTokens += info.tokens;
      completionCost += info.cost;
    }
  });
  
  return {
    totalTokens: promptTokens + completionTokens,
    totalCost: promptCost + completionCost,
    promptTokens,
    promptCost,
    completionTokens,
    completionCost,
    messages: messageInfos,
  };
};

const getMessagesTotalTokens = (
  messages: MessageInterface[],
  model: ModelOptions
): number => {
  let tokensPerMessage: number;

  if (isGpt35TurboLegacy(model)) {
    tokensPerMessage = 4;
  } else {
    tokensPerMessage = 3;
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

const updateTotalTokenUsed = (
  model: ModelOptions,
  promptMessages: MessageInterface[],
  completionMessage: MessageInterface,
  currentTotal: TotalTokenUsed
): TotalTokenUsed => {
  const newPromptTokens = getMessagesTotalTokens(promptMessages, model);
  const newCompletionTokens = getMessagesTotalTokens([completionMessage], model);
  const { promptTokens = 0, completionTokens = 0 } =
    currentTotal[model] ?? {};

  const updatedTotal = { ...currentTotal };
  updatedTotal[model] = {
    promptTokens: promptTokens + newPromptTokens,
    completionTokens: completionTokens + newCompletionTokens,
  };

  return updatedTotal;
};

const formatCost = (cost: number): string => {
  if (cost === 0) return '$0.000';
  return '$' + cost.toPrecision(3);
};

const getRoleLabel = (role: Role): string => {
  switch (role) {
    case 'user':
      return '用户 (Prompt)';
    case 'assistant':
      return '助手 (Completion)';
    case 'system':
      return '系统 (Prompt)';
    default:
      return role;
  }
};

const estimateInputCost = (
  inputContent: string,
  contextTokens: number,
  model: ModelOptions
): InputEstimate => {
  const pricing = getSafeModelPricing(model);
  const maxTokens = getSafeModelMaxToken(model);
  
  const inputTokens = countStringTokens(inputContent);
  
  const tokensPerMessage = getTokensPerMessage(model);
  const inputMessageTokens = inputContent ? tokensPerMessage + countStringTokens('user') + inputTokens : 0;
  const totalPromptTokens = contextTokens + inputMessageTokens;
  
  const promptPrice = (pricing.prompt.price / pricing.prompt.unit) * totalPromptTokens;
  
  const estimatedCompletionTokens = Math.min(
    maxTokens - totalPromptTokens,
    1000
  );
  const completionPrice =
    (pricing.completion.price / pricing.completion.unit) * Math.max(0, estimatedCompletionTokens);
  
  const totalPrice = promptPrice + completionPrice;
  
  return {
    inputTokens,
    estimatedCost: formatCost(totalPrice),
  };
};

const useTokenUsage = () => {
  const tokenUsage = useMemo(() => {
    return {
      countStringTokens,
      countMessagesTokens: getMessagesTotalTokens,
      
      isPromptMessage,
      isCompletionMessage,
      getRoleLabel,
      
      getSafeModelPricing,
      getSafeModelMaxToken,
      
      calculateMessageCost,
      getMessageTokenInfo,
      calculateChatTokenInfo,
      formatCost,
      
      updateTotalTokenUsed,
      
      estimateInputCost,
      
      defaultModel,
    };
  }, []);
  
  return tokenUsage;
};

export default useTokenUsage;
