import { creatorLinkInputSchema, creatorLinkTypeValues } from '@portfolio/shared';
import type { CreatorLink } from '../../lib/types';
import { RowForm } from '../forms/RowForm';
import type { RowFormProps } from '../forms/RowListCard';
import { useRowForm } from '../forms/use-row-form';
import { Field, Input, Select } from '../ui';

const typeOptions = creatorLinkTypeValues.map((value) => ({
  value,
  label: { youtube_channel: 'YouTube channel', blog: 'Blog', other: 'Other' }[value],
}));

/** A channel / blog card in the Creator About. */
export function CreatorLinkForm(props: RowFormProps<CreatorLink>) {
  const { row } = props;
  const { form, rowProps } = useRowForm(props, creatorLinkInputSchema, {
    linkType: row?.linkType ?? 'youtube_channel',
    title: row?.title ?? '',
    subtitle: row?.subtitle ?? '',
    linkUrl: row?.linkUrl ?? '',
  });
  const {
    register,
    formState: { errors },
  } = form;
  const id = `creator-link-${row?.id ?? 'new'}`;

  return (
    <RowForm label={row ? `Link ${row.title || row.linkType}` : 'New link'} {...rowProps}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id={`${id}-type`} label="Type">
          {({ invalid, ...aria }) => (
            <Select invalid={invalid} options={typeOptions} {...aria} {...register('linkType')} />
          )}
        </Field>
        <Field id={`${id}-title`} label="Name" error={errors.title?.message}>
          {({ invalid, ...aria }) => (
            <Input invalid={invalid} className="h-10" {...aria} {...register('title')} />
          )}
        </Field>
        <Field id={`${id}-subtitle`} label="Subtitle" error={errors.subtitle?.message}>
          {({ invalid, ...aria }) => (
            <Input invalid={invalid} className="h-10" {...aria} {...register('subtitle')} />
          )}
        </Field>
        <Field id={`${id}-url`} label="Link" error={errors.linkUrl?.message}>
          {({ invalid, ...aria }) => (
            <Input
              type="url"
              invalid={invalid}
              className="h-10"
              placeholder="https://"
              {...aria}
              {...register('linkUrl')}
            />
          )}
        </Field>
      </div>
    </RowForm>
  );
}
