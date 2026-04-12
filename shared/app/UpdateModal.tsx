import React from 'react';
import { Modal, View, Text, Pressable, ActivityIndicator } from 'react-native';

interface UpdateModalProps {
  visible: boolean;
  isDownloadingUpdate: boolean;
  updateError: string;
  onUpdateNow: () => void;
  onClose: () => void;
}

export function UpdateModal({
  visible,
  isDownloadingUpdate,
  updateError,
  onUpdateNow,
  onClose,
}: UpdateModalProps) {
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.6)',
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 20,
        }}
      >
        <View className="w-full max-w-[360px] bg-bg-secondary rounded-2xl p-lg border border-border-default">
          <View className="items-center mb-md">
            <Text className="text-3xl text-accent">⬇</Text>
          </View>
          <Text className="text-xl font-sans-bold text-text-primary text-center mb-xs">Update available</Text>
          <Text className="text-sm font-sans text-text-secondary text-center mb-lg">
            A new version of SetForge is ready. Install now for the latest improvements.
          </Text>

          {updateError ? (
            <Text className="text-xs font-sans text-danger text-center mb-sm">{updateError}</Text>
          ) : null}

          <Pressable
            disabled={isDownloadingUpdate}
            onPress={onUpdateNow}
            className="bg-accent rounded-xl px-lg py-md items-center justify-center mb-sm"
            style={{ opacity: isDownloadingUpdate ? 0.8 : 1 }}
          >
            {isDownloadingUpdate ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <ActivityIndicator color="#0F0F0F" size="small" />
                <Text className="text-sm font-sans-bold text-bg-primary">Downloading...</Text>
              </View>
            ) : (
              <Text className="text-sm font-sans-bold text-bg-primary">Update now</Text>
            )}
          </Pressable>

          <Pressable onPress={onClose} className="px-lg py-sm items-center justify-center">
            <Text className="text-sm font-sans-medium text-text-secondary">Later</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
