import dayjs from "dayjs";

import { getApiTokenValue } from "@/app/api/api-tokens/api-token.service";
import { getNow } from "@/app/utils/now.util";
import {
  ApiTokenName,
  AuthorLevel,
  Visibility,
} from "@/generated/prisma/enums";
import { sendTemplateEmail } from "@/lib/brevo";
import type {
  ConversationTag,
  PendingMessageNotification,
} from "@/types/conversation.type";

import type { MessageDb } from "./conversation.db.type";
import {
  createMessage,
  createMessageReceipts,
  createNotificationRecipients,
  findConversationMessageIds,
  findMessages,
  findNotifiedPairs,
  findReadPairs,
  findStaleNotificationIds,
  findUnreadMessageCounts,
  markNotificationsAbandoned,
  markNotificationsProcessed,
  updateMessageTagKey,
  upsertConversation,
} from "./conversation.repository";
import {
  assertCanAccessVisibility,
  assertCanPostMessage,
  assertCanTag,
  assertTagKnown,
  buildDigests,
} from "./conversation.util";

const NOTIFICATION_ABANDON_DAYS = 3;

export const postMessage = async (
  {
    structureTarificationId,
    visibility,
    author,
    text,
    tagKey,
    fileKeys,
  }: {
    structureTarificationId: number;
    visibility: Visibility;
    author: ConversationParticipant;
    text: string;
    tagKey: string | null;
    fileKeys: string[];
  },
  tags: ConversationTag[]
): Promise<MessageDb> => {
  assertCanPostMessage({ level: author.level, visibility, tagKey }, tags);
  const conversation = await upsertConversation(
    structureTarificationId,
    visibility
  );
  return createMessage({
    conversationId: conversation.id,
    authorId: author.id,
    authorLevel: author.level,
    text,
    tagKey,
    fileKeys: [...new Set(fileKeys)],
  });
};

export const getMessages = ({
  structureTarificationId,
  visibility,
  isAgentReader,
}: {
  structureTarificationId: number;
  visibility: Visibility;
  isAgentReader: boolean;
}): Promise<MessageDb[]> => {
  assertCanAccessVisibility(isAgentReader, visibility);
  return findMessages(structureTarificationId, visibility);
};

export const getUnreadMessageCounts = async ({
  structureTarificationId,
  userId,
  isAgentReader,
}: {
  structureTarificationId: number;
  userId: number;
  isAgentReader: boolean;
}): Promise<Record<Visibility, number>> => {
  const conversations = await findUnreadMessageCounts(
    structureTarificationId,
    userId
  );
  const getCount = (visibility: Visibility): number =>
    conversations.find((conversation) => conversation.visibility === visibility)
      ?._count.messages ?? 0;
  return {
    SHARED: getCount(Visibility.SHARED),
    AGENTS: isAgentReader ? getCount(Visibility.AGENTS) : 0,
  };
};

export const changeMessageTag = (
  {
    messageId,
    tagKey,
    editorLevel,
  }: { messageId: number; tagKey: string | null; editorLevel: AuthorLevel },
  tags: ConversationTag[]
): Promise<MessageDb> => {
  assertCanTag(editorLevel);
  if (tagKey !== null) {
    assertTagKnown(tagKey, tags);
  }
  return updateMessageTagKey(messageId, tagKey);
};

export const markMessagesAsRead = async ({
  structureTarificationId,
  visibility,
  reader,
  messageIds,
}: {
  structureTarificationId: number;
  visibility: Visibility;
  reader: ConversationParticipant;
  messageIds: number[];
}) => {
  assertCanAccessVisibility(reader.level !== AuthorLevel.OPERATEUR, visibility);
  const conversationMessageIds = await findConversationMessageIds(
    structureTarificationId,
    visibility,
    messageIds
  );
  return createMessageReceipts(reader.id, conversationMessageIds);
};

export const sendMessageDigests = async (
  pendingMessages: PendingMessageNotification[]
): Promise<{ sentCount: number; failedCount: number }> => {
  const templateId = getMessageTemplateId();
  const apiKey = await getApiTokenValue(ApiTokenName.BREVO);
  const messageIds = pendingMessages.map((message) => message.messageId);
  const [notifiedPairs, readPairs] = await Promise.all([
    findNotifiedPairs(messageIds),
    findReadPairs(messageIds),
  ]);
  const digests = buildDigests(pendingMessages, [
    ...notifiedPairs,
    ...readPairs,
  ]);
  const failedUserIds = new Set<number>();
  for (const digest of digests) {
    try {
      const brevoMessageId = await sendTemplateEmail(apiKey, {
        to: digest.email,
        templateId,
        params: {
          nombre: digest.notificationIds.length,
          conversations: digest.conversations,
        },
      });
      await createNotificationRecipients(
        digest.notificationIds.map((notificationId) => ({
          notificationId,
          userId: digest.userId,
          email: digest.email,
          brevoMessageId,
        }))
      );
    } catch (error) {
      failedUserIds.add(digest.userId);
      console.error(error);
    }
  }
  await markNotificationsProcessed(
    pendingMessages
      .filter(
        (message) =>
          !message.recipients.some((recipient) =>
            failedUserIds.has(recipient.userId)
          )
      )
      .map((message) => message.notificationId),
    getNow()
  );
  return {
    sentCount: digests.length - failedUserIds.size,
    failedCount: failedUserIds.size,
  };
};

export const abandonStaleNotifications = async (): Promise<number> => {
  const now = getNow();
  const staleNotificationIds = await findStaleNotificationIds(
    dayjs(now).subtract(NOTIFICATION_ABANDON_DAYS, "day").toDate()
  );
  await markNotificationsAbandoned(staleNotificationIds, now);
  return staleNotificationIds.length;
};

const getMessageTemplateId = (): number | null =>
  Number(process.env.BREVO_MESSAGE_TEMPLATE_ID) || null;

type ConversationParticipant = { id: number; level: AuthorLevel };
