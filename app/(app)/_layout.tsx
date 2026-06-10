import { Stack } from "expo-router";

export default function AppLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="home" />
      <Stack.Screen name="create-circle" />
      <Stack.Screen name="circle/[id]" />
    </Stack>
  );
}
