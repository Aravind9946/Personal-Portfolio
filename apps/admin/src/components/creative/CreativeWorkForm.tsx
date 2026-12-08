import { creativeWorkInputSchema } from '@portfolio/shared';
import { Controller } from 'react-hook-form';
import type { CreativeWork } from '../../lib/types';
import { MediaPicker } from '../forms/MediaPicker';
import { RowForm } from '../forms/RowForm';
import type { RowFormProps } from '../forms/RowListCard';
import { StatusSelect } from '../forms/StatusSelect';
import { useRowForm } from '../forms/use-row-form';
import { Checkbox, Field, Input, Select } from '../ui';
import { ColourInput } from './ColourInput';
import { workTypeOptions } from './work-types';

/** One video or song in "Selected work"; a song can also be the "Now singing" track. */
export function CreativeWorkForm(props: RowFormProps<CreativeWork>) {
  const { row } = props;
  const { form, rowProps } = useRowForm(props, creativeWorkInputSchema, {
    workType: row?.workType ?? 'reel',
    title: row?.title ?? '',
    creditsText: row?.creditsText ?? '',
    videoFileId: row?.videoFileId ?? null,
    thumbnailImageId: row?.thumbnailImageId ?? null,
    audioFileId: row?.audioFileId ?? null,
    externalVideoUrl: row?.externalVideoUrl ?? '',
    placeholderColourStart: row?.placeholderColourStart ?? null,
    placeholderColourEnd: row?.placeholderColourEnd ?? null,
    isNowSinging: row?.isNowSinging ?? false,
    publishStatus: row?.publishStatus ?? 'draft',
  });
  const {
    register,
    control,
    watch,
    formState: { errors },
  } = form;
  const id = `work-${row?.id ?? 'new'}`;
  const isSong = watch('workType') === 'song';

  return (
    <RowForm label={row ? `Work ${row.title}` : 'New work'} {...rowProps}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id={`${id}-type`} label="Type">
          {({ invalid, ...aria }) => (
            <Select
              invalid={invalid}
              options={workTypeOptions}
              {...aria}
              {...register('workType')}
            />
          )}
        </Field>
        <Field id={`${id}-title`} label="Title" error={errors.title?.message}>
          {({ invalid, ...aria }) => (
            <Input invalid={invalid} className="h-10" {...aria} {...register('title')} />
          )}
        </Field>
      </div>
      <Field id={`${id}-credits`} label="Credits line" error={errors.creditsText?.message}>
        {({ invalid, ...aria }) => (
          <Input
            invalid={invalid}
            className="h-10"
            placeholder="Freelance · concept, shoot, edit"
            {...aria}
            {...register('creditsText')}
          />
        )}
      </Field>
      <Controller
        control={control}
        name="thumbnailImageId"
        render={({ field }) => (
          <MediaPicker label="Thumbnail" value={field.value ?? null} onChange={field.onChange} />
        )}
      />
      {isSong ? (
        <Controller
          control={control}
          name="audioFileId"
          render={({ field }) => (
            <MediaPicker
              label="Audio"
              fileType="audio"
              value={field.value ?? null}
              onChange={field.onChange}
            />
          )}
        />
      ) : (
        <Controller
          control={control}
          name="videoFileId"
          render={({ field }) => (
            <MediaPicker
              label="Video"
              fileType="video"
              value={field.value ?? null}
              onChange={field.onChange}
            />
          )}
        />
      )}
      <Field
        id={`${id}-external`}
        label="Or a YouTube / Instagram link"
        error={errors.externalVideoUrl?.message}
      >
        {({ invalid, ...aria }) => (
          <Input
            type="url"
            invalid={invalid}
            className="h-10"
            placeholder="https://"
            {...aria}
            {...register('externalVideoUrl')}
          />
        )}
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        {(['placeholderColourStart', 'placeholderColourEnd'] as const).map((name) => (
          <Field
            key={name}
            id={`${id}-${name}`}
            label={
              name === 'placeholderColourStart'
                ? 'Placeholder colour (from)'
                : 'Placeholder colour (to)'
            }
            error={errors[name]?.message}
          >
            {({ invalid, ...aria }) => (
              <Controller
                control={control}
                name={name}
                render={({ field }) => (
                  <ColourInput
                    invalid={invalid}
                    {...aria}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    ref={field.ref}
                  />
                )}
              />
            )}
          </Field>
        ))}
      </div>
      <div className="grid items-end gap-3 sm:grid-cols-2">
        <StatusSelect id={`${id}-status`} registration={register('publishStatus')} />
        {isSong && (
          <Checkbox
            id={`${id}-now-singing`}
            label="Play in the “Now singing” card"
            {...register('isNowSinging')}
          />
        )}
      </div>
    </RowForm>
  );
}
