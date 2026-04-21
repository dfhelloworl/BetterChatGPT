import React, { useEffect, useMemo, useState } from 'react';
import useStore from '@store/store';
import { shallow } from 'zustand/shallow';

import countTokens from '@utils/messageUtils';
import useTokenUsage from '@hooks/useTokenUsage';
import { ModelOptions } from '@type/chat';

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
      : 'gpt-3.5-turbo'
  );

  const { countStringTokens, estimateInputCost } = useTokenUsage();

  const inputContentTokens = useMemo(() => {
    return countStringTokens(inputContent);
  }, [inputContent, countStringTokens]);

  const { estimatedCost } = useMemo(() => {
    return estimateInputCost(inputContent, contextTokenCount, model as ModelOptions);
  }, [inputContent, contextTokenCount, model, estimateInputCost]);

  useEffect(() => {
    if (!generating) setContextTokenCount(countTokens(messages, model));
  }, [messages, generating, model]);

  return (
    <div className='text-xs italic text-gray-900 dark:text-gray-300'>
      输入 token ~ {inputContentTokens} / 上下文 ~ {contextTokenCount} / 本次预估 ~ {estimatedCost}
    </div>
  );
});

export default TokenCount;
