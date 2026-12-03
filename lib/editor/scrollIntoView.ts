import {
  type ScrollView,
  type View,
} from 'react-native';

export type ScrollIntoViewOptions = {
  viewportHeight: number;
  marginTop?: number;
  marginBottom?: number;
  keyboardHeight?: number;
};

export function scrollElementIntoView(
  scrollRef: React.RefObject<ScrollView | null>,
  contentRef: React.RefObject<View | null>,
  targetRef: React.RefObject<View | null>,
  scrollYRef: React.MutableRefObject<number>,
  options: ScrollIntoViewOptions,
) {
  const scrollView = scrollRef.current;
  const content = contentRef.current;
  const target = targetRef.current;
  if (!scrollView || !content || !target) return;

  const marginTop = options.marginTop ?? 88;
  const marginBottom = options.marginBottom ?? 28;
  const keyboardHeight = options.keyboardHeight ?? 0;
  const viewportHeight = options.viewportHeight;

  if (viewportHeight <= 0) return;

  target.measureLayout(
    content,
    (_x, y, _width, height) => {
      const visibleHeight = Math.max(80, viewportHeight - keyboardHeight);
      const currentY = scrollYRef.current;
      const itemTop = y;
      const itemBottom = y + height;
      const viewTop = currentY + marginTop;
      const viewBottom = currentY + visibleHeight - marginBottom;

      let nextY = currentY;
      if (itemTop < viewTop) {
        nextY = itemTop - marginTop;
      } else if (itemBottom > viewBottom) {
        nextY = itemBottom - visibleHeight + marginBottom;
      } else {
        return;
      }

      nextY = Math.max(0, nextY);
      scrollYRef.current = nextY;
      scrollView.scrollTo({ y: nextY, animated: true });
    },
    () => {},
  );
}

export function scrollBlockIntoView(
  scrollRef: React.RefObject<ScrollView | null>,
  contentRef: React.RefObject<View | null>,
  blockRef: View | null,
  scrollYRef: React.MutableRefObject<number>,
  options: ScrollIntoViewOptions,
) {
  if (!blockRef) return;
  scrollElementIntoView(
    scrollRef,
    contentRef,
    { current: blockRef },
    scrollYRef,
    options,
  );
}
