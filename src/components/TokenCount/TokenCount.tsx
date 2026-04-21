import React, { useEffect, useMemo, useState } from 'react';
import useStore from '@store/store';
import { shallow } from 'zustand/shallow';

import countTokens, { countStringTokens } from '@utils/messageUtils';
import { modelCost, modelMaxToken, defaultModel } from '@constants/chat';
import { ModelOptions, Role } from '@type/chat';

const getSafeModelCost = (model: string) => {
  const modelKey = model as ModelOptions;
  return modelCost[modelKey] || modelCost[defaultModel];
};

const getSafeModelMaxToken = (model: string) => {
  const modelKey = model as ModelOptions;
  return modelMaxToken[modelKey] || modelMaxToken[defaultModel];
};

const isGpt35TurboLegacy = (model: string): boolean => {
  return model === 'gpt-3.5-turbo' || model === 'gpt-3.5-turbo-0301';
};

const getTokensPerMessage = (model: string): number => {
  return isGpt35TurboLegacy(model) ? 4 : 3;
};

interface TokenCountProps {
  inputContent?: string;
  inputRole?: Role;
}

const TokenCount = React.memo(({ 
  inputContent = '', 
  inputRole = 'user' 
}: TokenCountProps) => {
  const [contextTokenCount, setContextTokenCount] = useState<number>(0);
  const generating = useStore((state) => state.generating);
  const messages = useStore(
    (state) =>
      state.chats &&
      state.chats.length > 0 &&
      state.currentChatIndex >= 0 &&
      state.currentChatIndex < state.chats.length &&
      state.chats[state.currentChatIndex]
        ? state.chats[state.currentChatIndex].messages
        : [],
    shallow
  );

  const model = useStore((state) =>
    state.chats &&
    state.chats.length > 0 &&
    state.currentChatIndex >= 0 &&
    state.currentChatIndex < state.chats.length &&
    state.chats[state.currentChatIndex]
      ? state.chats[state.currentChatIndex].config.model
      : defaultModel
  );

  const inputContentTokens = useMemo(() => {
    return countStringTokens(inputContent);
  }, [inputContent]);

  const inputMessageTokens = useMemo(() => {
    if (!inputContent || inputContent.length === 0) return 0;
    const tokensPerMessage = getTokensPerMessage(model);
    const roleTokens = countStringTokens(inputRole);
    return tokensPerMessage + roleTokens + inputContentTokens;
  }, [inputContent, inputRole, model, inputContentTokens]);

  const totalPromptTokens = useMemo(() => {
    return contextTokenCount + inputMessageTokens;
  }, [contextTokenCount, inputMessageTokens]);

  const cost = useMemo(() => {
    const costModel = getSafeModelCost(model);
    const promptPrice =
      costModel.prompt.price *
      (totalPromptTokens / costModel.prompt.unit);
    
    const estimatedCompletionTokens = Math.min(
      getSafeModelMaxToken(model) - totalPromptTokens,
      1000
    );
    const completionPrice =
      costModel.completion.price *
      (Math.max(0, estimatedCompletionTokens) / costModel.completion.unit);
    
    const totalPrice = promptPrice + completionPrice;
    return totalPrice.toPrecision(3);
  }, [model, totalPromptTokens]);

  useEffect(() => {
    if (!generating) setContextTokenCount(countTokens(messages, model));
  }, [messages, generating, model]);

  return (
    <div className='text-xs italic text-gray-900 dark:text-gray-300'>
      输入 token ~ {inputContentTokens} / 上下文 ~ {contextTokenCount} / 本次预估 ~ ${cost}
    </div>
  );
});

export default TokenCount;
