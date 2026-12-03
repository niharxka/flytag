import { useEffect, type ReactNode } from 'react';
import { Platform, View } from 'react-native';

import { useThemeColors } from '@/theme/useThemeMode';

// FlyTag is designed for phones. On a laptop's wide browser window the screens would stretch
// edge to edge, so the web build shows them in a centred, phone-width column.
const MAX_WIDTH = 480;

/**
 * Phone browsers colour the strips around their address bar from the page itself: the
 * `theme-color` tag and the html/body background. Keep both on the backdrop's base colour, so
 * the screen runs edge to edge in either theme instead of ending in a white or blue bar.
 */
function usePageColor(color: string) {
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    document.documentElement.style.backgroundColor = color;
    document.body.style.backgroundColor = color;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
  }, [color]);
}

export function WebFrame({ children }: { children: ReactNode }) {
  const c = useThemeColors();
  usePageColor(c.mist);
  if (Platform.OS !== 'web') return children;
  return (
    <View className="flex-1 items-center bg-mist-deep">
      <View className="w-full flex-1 overflow-hidden" style={{ maxWidth: MAX_WIDTH }}>
        {children}
      </View>
    </View>
  );
}
