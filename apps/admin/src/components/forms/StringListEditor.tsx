import { ArrowDown, ArrowUp, Plus, X } from 'lucide-react';
import { useId } from 'react';
import { Button, Input, Textarea } from '../ui';

/**
 * Edits a list of short texts (rotating words, paragraphs, terminal output lines):
 * add, remove, move up / down.
 */
export function StringListEditor({
  label,
  itemLabel,
  values,
  onChange,
  errors,
  max,
  multiline = false,
  addLabel,
}: {
  label: string;
  itemLabel: string;
  values: string[];
  onChange: (values: string[]) => void;
  errors?: (string | undefined)[];
  max: number;
  multiline?: boolean;
  addLabel: string;
}) {
  const id = useId();
  const set = (index: number, value: string) =>
    onChange(values.map((item, i) => (i === index ? value : item)));
  const move = (from: number, to: number) => {
    const next = [...values];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item!);
    onChange(next);
  };

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 t-label text-text">{label}</legend>
      {values.map((value, index) => {
        const fieldId = `${id}-${index}`;
        const error = errors?.[index];
        const common = {
          id: fieldId,
          value,
          invalid: Boolean(error),
          'aria-label': `${itemLabel} ${index + 1}`,
          'aria-describedby': error ? `${fieldId}-error` : undefined,
        };
        return (
          <div key={index} className="flex flex-col gap-1">
            <div className="flex items-start gap-2">
              {multiline ? (
                <Textarea
                  {...common}
                  rows={4}
                  onChange={(event) => set(index, event.target.value)}
                />
              ) : (
                <Input
                  {...common}
                  className="h-10"
                  onChange={(event) => set(index, event.target.value)}
                />
              )}
              <div className="flex shrink-0 gap-1">
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Move ${itemLabel.toLowerCase()} ${index + 1} up`}
                  disabled={index === 0}
                  onClick={() => move(index, index - 1)}
                >
                  <ArrowUp aria-hidden="true" className="size-4" strokeWidth={1.5} />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Move ${itemLabel.toLowerCase()} ${index + 1} down`}
                  disabled={index === values.length - 1}
                  onClick={() => move(index, index + 1)}
                >
                  <ArrowDown aria-hidden="true" className="size-4" strokeWidth={1.5} />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Remove ${itemLabel.toLowerCase()} ${index + 1}`}
                  onClick={() => onChange(values.filter((_, i) => i !== index))}
                >
                  <X aria-hidden="true" className="size-4" strokeWidth={1.5} />
                </Button>
              </div>
            </div>
            {error && (
              <p id={`${fieldId}-error`} className="t-small text-danger">
                {error}
              </p>
            )}
          </div>
        );
      })}
      {values.length < max && (
        <Button
          variant="secondary"
          className="self-start"
          onClick={() => onChange([...values, ''])}
        >
          <Plus aria-hidden="true" className="size-4" strokeWidth={2} />
          {addLabel}
        </Button>
      )}
    </fieldset>
  );
}
