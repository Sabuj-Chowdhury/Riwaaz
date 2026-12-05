declare module "drift-zoom" {
  export interface DriftOptions {
    paneContainer?: HTMLElement;
    inlinePane?: boolean;
    inlineOffsetX?: number;
    inlineOffsetY?: number;
    containInline?: boolean;
    hoverBoundingBox?: boolean;
    zoomFactor?: number;
    sourceAttribute?: string;
    handleTouch?: boolean;
    namespace?: string;
    showWhitespaceAtEdges?: boolean;
    onShow?: () => void;
    onHide?: () => void;
  }

  export default class Drift {
    constructor(
      element: HTMLElement | string,
      options?: DriftOptions,
    );
    destroy(): void;
    enable(): void;
    disable(): void;
    isShowing(): boolean;
    setZoomImageURL(url: string): void;
  }
}
