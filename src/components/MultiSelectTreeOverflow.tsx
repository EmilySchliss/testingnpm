import React, {
  ReactElement,
  Ref,
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import {
  MultiSelectTree,
  MultiSelectTreeChangeEvent,
  MultiSelectTreeProps
} from '@progress/kendo-react-dropdowns';
import { useResizeObserver } from './hooks/useResizeObserver';

interface TreeItem {
  id: string;
  text: string;
  items?: TreeItem[];
}

const treeData: TreeItem[] = [
  {
    id: '1',
    text: 'Beverages',
    items: [
      { id: '1_1', text: 'Tea' },
      { id: '1_2', text: 'Coffee' },
      { id: '1_3', text: 'Juice' },
      { id: '1_4', text: 'Soda' }
    ]
  },
  {
    id: '2',
    text: 'Produce',
    items: [
      { id: '2_1', text: 'Fruits' },
      { id: '2_2', text: 'Vegetables' },
      { id: '2_3', text: 'Herbs' }
    ]
  },
  {
    id: '3',
    text: 'Snacks',
    items: [
      { id: '3_1', text: 'Chips' },
      { id: '3_2', text: 'Crackers' },
      { id: '3_3', text: 'Nuts' },
      { id: '3_4', text: 'Pretzels' },
      { id: '3_5', text: 'Popcorn' }
    ]
  }
];

export const MultiSelectTreeOverflowExample = () => {
  const [value, setValue] = useState<TreeItem[]>([]);

  const handleChange = useCallback((event: MultiSelectTreeChangeEvent) => {
    setValue(event.value as TreeItem[]);
  }, []);

  const valueRender = useMemo<NonNullable<MultiSelectTreeProps['valueRender']>>(
    () => (element, valueProps) => (
      <OverflowValueRender
        element={element}
        valueProps={valueProps}
        textField="text"
        valueField="id"
      />
    ),
    []
  );

  return (
    <div style={{ maxWidth: 420 }}>
      <MultiSelectTree
        data={treeData}
        textField="text"
        valueField="id"
        value={value}
        onChange={handleChange}
        placeholder="Pick a few items..."
        valueRender={valueRender}
        filterable
      />
    </div>
  );
};

interface OverflowValueRenderProps {
  element: ReactElement;
  valueProps: {
    value: any[];
    onTagRemove?: (event: any) => void;
  };
  textField: string;
  valueField: string;
}

const OverflowValueRender: React.FC<OverflowValueRenderProps> = ({
  element,
  valueProps,
  textField,
  valueField
}) => {
  const overflowRef = useRef<HTMLDivElement | null>(null);

  return React.cloneElement(
    element,
    {
      ref: mergeRefs((element as any).ref, overflowRef)
    },
    <OverflowTagList
      ref={overflowRef}
      items={valueProps.value ?? []}
      onRemove={valueProps.onTagRemove}
      textField={textField}
      valueField={valueField}
    />
  );
};

interface OverflowTagListProps {
  items: any[];
  onRemove?: (event: any) => void;
  textField: string;
  valueField: string;
}

const OverflowTagList = forwardRef<HTMLDivElement, OverflowTagListProps>(
  ({ items, onRemove, textField, valueField }, ref) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const indicatorMeasureRef = useRef<HTMLSpanElement | null>(null);
    const [containerWidth, setContainerWidth] = useState<number>(0);
    const [visibleCount, setVisibleCount] = useState<number>(items.length);

    const handleResize = useCallback((entry: ResizeObserverEntry) => {
      setContainerWidth(entry.contentRect.width);
    }, []);

    useResizeObserver(containerRef, handleResize);

    const measurementCache = useRef(new Map<string | number, number>());

    const registerMeasurement = useCallback(
      (key: string | number) => (element: HTMLSpanElement | null) => {
        if (element) {
          const width = element.getBoundingClientRect().width;
          measurementCache.current.set(key, width);
        } else {
          measurementCache.current.delete(key);
        }
      },
      []
    );

    const getKey = useCallback(
      (item: any) => item?.[valueField] ?? item,
      [valueField]
    );

    const getText = useCallback(
      (item: any) => {
        const text = item?.[textField];
        return text === undefined ? String(item) : text;
      },
      [textField]
    );

    const getIndicatorWidth = useCallback(
      (count: number) => {
        if (count <= 0) {
          return 0;
        }
        const indicator = indicatorMeasureRef.current;
        if (!indicator) {
          return 0;
        }
        indicator.textContent = `+${count}`;
        indicator.style.display = 'inline-flex';
        const width = indicator.getBoundingClientRect().width;
        return width;
      },
      []
    );

    useLayoutEffect(() => {
      if (!containerRef.current) {
        return;
      }

      const widths = items.map((item) => {
        const key = getKey(item);
        const measured = measurementCache.current.get(key);
        return measured ?? 0;
      });

      const availableWidth = containerWidth || containerRef.current.clientWidth;
      if (!availableWidth) {
        setVisibleCount(items.length);
        return;
      }

      let nextVisible = widths.length;
      let consumed = 0;

      for (let index = 0; index < widths.length; index += 1) {
        const remaining = widths.length - (index + 1);
        const indicatorWidth = remaining > 0 ? getIndicatorWidth(remaining) : 0;
        const required = consumed + widths[index] + indicatorWidth;

        if (required > availableWidth) {
          nextVisible = index;
          break;
        }

        consumed += widths[index];
      }

      if (nextVisible < widths.length) {
        // Make sure the indicator fits together with the visible tags.
        while (nextVisible > 0) {
          const remaining = widths.length - nextVisible;
          const indicatorWidth = remaining > 0 ? getIndicatorWidth(remaining) : 0;
          const totalWidth = widths
            .slice(0, nextVisible)
            .reduce((sum, current) => sum + current, 0);

          if (totalWidth + indicatorWidth <= availableWidth) {
            break;
          }

          nextVisible -= 1;
        }

        if (nextVisible === 0 && widths.length > 0) {
          // If no tag fits, ensure at least the indicator fits.
          getIndicatorWidth(widths.length);
        }
      }

      if (nextVisible !== visibleCount) {
        setVisibleCount(nextVisible);
      }
    }, [containerWidth, getIndicatorWidth, getKey, items, visibleCount]);

    useEffect(() => {
      setVisibleCount(items.length);
    }, [items.length]);

    const handleRemove = useCallback(
      (event: React.MouseEvent, item: any) => {
        if (!onRemove) {
          return;
        }

        onRemove({
          dataItem: item,
          syntheticEvent: event,
          nativeEvent: event.nativeEvent
        });
      },
      [onRemove]
    );

    const displayedItems = items.slice(0, visibleCount);
    const overflowCount = Math.max(items.length - visibleCount, 0);

    return (
      <>
        <div
          ref={mergeRefs(ref, containerRef)}
          className="k-chip-list"
          style={{
            gap: 4,
            display: 'flex',
            flexWrap: 'nowrap',
            alignItems: 'center',
            overflow: 'hidden'
          }}
        >
          {displayedItems.map((item) => {
            const key = getKey(item);
            const text = getText(item);
            return (
              <span
                key={key}
                className="k-chip k-chip-filled k-chip-solid k-chip-sm"
                style={{ display: 'inline-flex', alignItems: 'center' }}
              >
                <span className="k-chip-content">{text}</span>
                <button
                  type="button"
                  aria-label={`Remove ${text}`}
                  className="k-chip-action k-chip-remove"
                  onClick={(event) => handleRemove(event, item)}
                  style={{ border: 'none', background: 'none', cursor: 'pointer' }}
                >
                  ×
                </button>
              </span>
            );
          })}
          {overflowCount > 0 && (
            <span
              className="k-chip k-chip-filled k-chip-solid k-chip-sm k-chip-disabled"
              style={{ display: 'inline-flex', alignItems: 'center' }}
            >
              <span className="k-chip-content">+{overflowCount}</span>
            </span>
          )}
        </div>

        <div
          aria-hidden
          style={{
            position: 'absolute',
            visibility: 'hidden',
            height: 0,
            overflow: 'hidden',
            pointerEvents: 'none'
          }}
        >
          {items.map((item) => {
            const key = getKey(item);
            return (
              <span
                key={`measure-${key}`}
                ref={registerMeasurement(key)}
                className="k-chip k-chip-filled k-chip-solid k-chip-sm"
                style={{ display: 'inline-flex', alignItems: 'center', marginRight: 4 }}
              >
                <span className="k-chip-content">{getText(item)}</span>
              </span>
            );
          })}
          <span
            ref={indicatorMeasureRef}
            className="k-chip k-chip-filled k-chip-solid k-chip-sm"
            style={{ display: 'inline-flex', alignItems: 'center', marginRight: 4 }}
          />
        </div>
      </>
    );
  }
);

OverflowTagList.displayName = 'OverflowTagList';

function mergeRefs<T>(...refs: Array<Ref<T> | undefined>) {
  return (value: T) => {
    refs.forEach((ref) => {
      if (!ref) {
        return;
      }
      if (typeof ref === 'function') {
        ref(value);
      } else {
        try {
          (ref as React.MutableRefObject<T | null>).current = value;
        } catch (error) {
          // noop
        }
      }
    });
  };
}
