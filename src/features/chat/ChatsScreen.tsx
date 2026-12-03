import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useIsGuest } from '@/features/auth';
import { formatChatTime, formatRideDate, formatRideTime } from '@/lib/dates';
import { errorMessage } from '@/lib/errors';
import { spacing } from '@/theme/tokens';
import { useThemeColors } from '@/theme/useThemeMode';
import { AvatarStack, Backdrop, Button, EmptyState, GlassView, Icon, TAB_BAR_HEIGHT } from '@/ui';

import type { ChatSummary } from './chat.api';
import { useMyChats } from './chat.hooks';
import { previewLine } from './chat.logic';

function ChatRow({ chat }: { chat: ChatSummary }) {
  const when = `${formatRideDate(chat.departAt)} · ${formatRideTime(chat.departAt)}`;
  const preview = previewLine(chat);
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/rides/[rideId]/chat', params: { rideId: chat.rideId } })}
      accessibilityRole="button"
      accessibilityLabel={`Chat for ${when}. ${preview}`}
    >
      <GlassView className="flex-row items-center gap-space-3 rounded-lg p-space-4">
        <Icon
          name={chat.direction === 'to_campus' ? 'plane-land' : 'plane-depart'}
          size={24}
          className="text-ink"
        />
        <View className="min-w-0 flex-1 gap-[2px]">
          <View className="flex-row items-center justify-between gap-space-2">
            <Text className="type-heading flex-1 text-ink" numberOfLines={1}>
              {when}
            </Text>
            {chat.lastAt && (
              <Text className="type-caption text-ink-muted">{formatChatTime(chat.lastAt)}</Text>
            )}
          </View>
          <Text className="type-body-sm text-ink-muted" numberOfLines={1}>
            {preview}
          </Text>
        </View>
        <AvatarStack names={chat.riderNames} size={28} max={3} />
      </GlassView>
    </Pressable>
  );
}

/** Chats tab (§9.7): one row per ride you're in, most recent activity first. */
export function ChatsScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const guest = useIsGuest();
  const chats = useMyChats(!guest);
  const { refetch } = chats;
  // Fresh every time the tab is opened (new messages may have arrived elsewhere). refetch()
  // ignores `enabled`, so guests are skipped here too.
  useFocusEffect(
    useCallback(() => {
      if (!guest) void refetch();
    }, [refetch, guest]),
  );

  // Space taken by the floating tab bar: lists scroll under it, and anything centred is centred
  // in the space above it, so it looks centred to the eye.
  const tabBarSpace = insets.bottom + TAB_BAR_HEIGHT + spacing.space4;
  const centred = { flex: 1, justifyContent: 'center' as const, paddingBottom: tabBarSpace };

  return (
    <Backdrop>
      <SafeAreaView className="flex-1" edges={['top']}>
        {guest ? (
          <View style={centred}>
            <EmptyState
              icon="chat"
              title="Your ride chats show up here"
              body="Sign in with your UCSD account to join a ride and plan the trip with your co-riders."
              action={
                <Button variant="sky" onPress={() => router.push('/welcome')}>
                  Sign in
                </Button>
              }
            />
          </View>
        ) : chats.isPending ? (
          <View style={centred}>
            <ActivityIndicator color={c.inkMuted} accessibilityLabel="Loading chats" />
          </View>
        ) : chats.isError ? (
          <View style={centred}>
            <EmptyState
              icon="chat"
              title="Couldn’t load chats"
              body={errorMessage(chats.error)}
              action={
                <Button variant="secondary" onPress={() => chats.refetch()}>
                  Try again
                </Button>
              }
            />
          </View>
        ) : (
          <FlatList
            data={chats.data}
            keyExtractor={(chat) => chat.rideId}
            renderItem={({ item }) => <ChatRow chat={item} />}
            // No header above: the list starts space-5 below the status bar, like the other tabs' content.
            contentContainerClassName="gap-space-3 px-space-4 pt-space-5"
            // flexGrow lets the empty state below fill the screen so it can centre; with chats in
            // the list it changes nothing and rows stay at the top.
            contentContainerStyle={{ flexGrow: 1, paddingBottom: tabBarSpace + spacing.space2 }}
            refreshControl={
              <RefreshControl
                refreshing={chats.isRefetching}
                onRefresh={() => void chats.refetch()}
                tintColor={c.inkMuted}
              />
            }
            ListEmptyComponent={
              <View className="flex-1 justify-center">
                <EmptyState
                  icon="chat"
                  title="No chats yet!"
                  body={'Join or post a ride\nto chat with your co-riders'}
                  action={
                    <Button variant="sky" icon="search" onPress={() => router.push('/')}>
                      Find a ride
                    </Button>
                  }
                />
              </View>
            }
          />
        )}
      </SafeAreaView>
    </Backdrop>
  );
}
