import { Club } from '../../types';
import { ClubWhatsAppConfig, PollEvent, PollColorToken } from '../../types/whatsapp';
import { getPollColorToken } from './pollFormatting';
import { doesPollMatchConfig, WhatsAppGroupEntry } from './groupCatalog';
import { resolvePollActivityWindow } from './pollScheduleWindow';

export interface PartitionClubPollsInput {
  visiblePolls: PollEvent[];
  clubConfig: ClubWhatsAppConfig;
  effectiveLinkedGroupIds: string[];
  groupCatalog: WhatsAppGroupEntry[];
  groupNameById: Map<string, string>;
  latestNameByAlias: Map<string, string>;
  pollColors?: Record<string, string>;
  club?: Club | null;
  nowMs: number;
}

export interface PartitionClubPollsResult {
  relevantPolls: PollEvent[];
  expiredPolls: PollEvent[];
  unmatchedPolls: PollEvent[];
}

export const partitionClubPolls = ({
  visiblePolls,
  clubConfig,
  effectiveLinkedGroupIds,
  groupCatalog,
  groupNameById,
  latestNameByAlias,
  pollColors,
  club,
  nowMs,
}: PartitionClubPollsInput): PartitionClubPollsResult => {
  const hasLinked = clubConfig.linkedGroups.length > 0 || effectiveLinkedGroupIds.length > 0;
  const relevantPolls: PollEvent[] = [];
  const expiredPolls: PollEvent[] = [];
  const unmatchedPolls: PollEvent[] = [];

  visiblePolls.forEach((p) => {
    const groupMatches = hasLinked && doesPollMatchConfig(p, clubConfig, effectiveLinkedGroupIds, groupCatalog);
    if (!groupMatches) {
      unmatchedPolls.push(p);
      return;
    }

    const win = resolvePollActivityWindow(p, club, nowMs);
    const latestName =
      (p.groupId ? groupNameById.get(p.groupId) : undefined) ||
      latestNameByAlias.get(p.group.trim().toLowerCase());
    const colorToken: PollColorToken = pollColors?.[p.pollId]
      ? getPollColorToken(p.pollId, pollColors[p.pollId])
      : p.colorToken;

    const enriched: PollEvent = {
      ...p,
      group: latestName || p.group,
      colorToken,
      displayDate: win.displayDate,
      displayTime: win.displayTime,
      targetIsoDate: win.targetIsoDate,
    };

    if (win.isExpired) expiredPolls.push(enriched);
    else relevantPolls.push(enriched);
  });

  return { relevantPolls, expiredPolls, unmatchedPolls };
};
