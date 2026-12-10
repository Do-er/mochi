  /* --- selection: 预览选区上下文，供复制与格式条定位前后文 --- */
  const FOCUS_CONTEXT = 240;

  function flattenText(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  function rangeTouchesRoot(root, range) {
    if (!root || !range) return false;
    try {
      if (typeof range.intersectsNode === "function" && range.intersectsNode(root)) return true;
    } catch (_) { /* ignore */ }
    try {
      return root.contains(range.commonAncestorContainer);
    } catch (_) {
      return false;
    }
  }

  function clipRangeToRoot(root, range) {
    const clipped = range.cloneRange();
    const bound = document.createRange();
    bound.selectNodeContents(root);
    try {
      if (clipped.compareBoundaryPoints(Range.START_TO_START, bound) < 0) {
        clipped.setStart(bound.startContainer, bound.startOffset);
      }
      if (clipped.compareBoundaryPoints(Range.END_TO_END, bound) > 0) {
        clipped.setEnd(bound.endContainer, bound.endOffset);
      }
    } catch (_) {
      clipped.selectNodeContents(root);
    }
    return clipped;
  }

  function surroundingFromRange(root, range) {
    const beforeRange = document.createRange();
    beforeRange.selectNodeContents(root);
    const afterRange = document.createRange();
    afterRange.selectNodeContents(root);
    try {
      beforeRange.setEnd(range.startContainer, range.startOffset);
      afterRange.setStart(range.endContainer, range.endOffset);
    } catch (_) {
      return { before: "", after: "" };
    }
    return {
      before: flattenText(beforeRange.toString()).slice(-FOCUS_CONTEXT),
      after: flattenText(afterRange.toString()).slice(0, FOCUS_CONTEXT),
    };
  }
