export type AndroidBackAction = 'back' | 'home' | 'exit';

export function getAndroidBackAction(
  pathname: string,
  historyIndex: unknown
): AndroidBackAction {
  if (typeof historyIndex === 'number' && historyIndex > 0) return 'back';
  return pathname === '/' ? 'exit' : 'home';
}
