import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import type { ReactNode } from 'react';
import { cx } from '../ui';

/**
 * Drag-to-reorder list (DESIGN.md §4.4). The handle also works with the keyboard:
 * focus it, Space to pick up, arrow keys to move, Space to drop.
 */
export function SortableList<T extends { id: string }>({
  items,
  label,
  itemName,
  onReorder,
  children,
}: {
  items: T[];
  label: string;
  itemName: (item: T) => string;
  onReorder: (items: T[]) => void;
  children: (item: T) => ReactNode;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = items.findIndex((item) => item.id === active.id);
    const to = items.findIndex((item) => item.id === over.id);
    onReorder(arrayMove(items, from, to));
  };
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={items} strategy={verticalListSortingStrategy}>
        <ul aria-label={label} className="flex flex-col gap-2">
          {items.map((item) => (
            <SortableRow key={item.id} id={item.id} name={itemName(item)}>
              {children(item)}
            </SortableRow>
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}

function SortableRow({ id, name, children }: { id: string; name: string; children: ReactNode }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cx(
        'flex items-center gap-2 rounded-md border bg-surface p-3',
        isDragging ? 'relative z-10 border-border-strong shadow-hover' : 'border-border',
      )}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        aria-label={`Move ${name}`}
        className="grid size-8 shrink-0 cursor-grab touch-none place-items-center rounded-sm text-subtle hover:bg-surface-2 hover:text-text"
        {...attributes}
        {...listeners}
      >
        <GripVertical aria-hidden="true" className="size-4" strokeWidth={1.5} />
      </button>
      <div className="min-w-0 flex-1">{children}</div>
    </li>
  );
}
