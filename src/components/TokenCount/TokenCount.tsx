import React, { useEffect, useMemo, useState } from 'react';
import useStore from '@store/store';
import { shallow } from 'zustand/shallow';

import countTokens, { countStringTokens } from '@utils/messageUtils';
import { modelCost, modelMaxToken, defaultModel } from '@constants/chat';
import { ModelOptions } from '@type/chat';

const getSafeModelCost = (model: string) => {
  const modelKey = model as ModelOptions;
  return modelCost[modelKey] || modelCost[defaultModel];
};

const getSafeModelMaxToken = (model: string) => {
  const modelKey = model as ModelOptions;
  return modelMaxToken[modelKey] || modelMaxToken[defaultModel];
};

interface TokenCountProps {
  inputContent?: string;
}

const TokenCount = React.memo(({ inputContent = '' }: TokenCountProps) => {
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

  const inputTokens = useMemo(() => {
    return countStringTokens(inputContent);
  }, [inputContent]);

  const cost = useMemo(() => {
    const costModel = getSafeModelCost(model);
    const totalTokens = contextTokenCount + inputTokens;
    const promptPrice =
      costModel.prompt.price *
      (totalTokens / costModel.prompt.unit);
    
    const estimatedCompletionTokens = Math.min(
      getSafeModelMaxToken(model) - totalTokens,
      1000
    );
    const completionPrice =
      costModel.completion.price *
      (Math.max(0, estimatedCompletionTokens) / costModel.completion.unit);
    
    const totalPrice = promptPrice + completionPrice;
    return totalPrice.toPrecision(3);
  }, [model, contextTokenCount, inputTokens]);

  useEffect(() => {
    if (!generating) setContextTokenCount(countTokens(messages, model));
  }, [messages, generating, model]);

  return (
    <div className='text-xs italic text-gray-900 dark:text-gray-300'>
      输入 token ~ {inputTokens} / 上下文 ~ {contextTokenCount} / 本次预估 ~ ${cost}
    </div>
  );
});

export default TokenCount;
