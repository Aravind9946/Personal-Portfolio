import {
  allowedFileFormats,
  heroSectionInputSchema,
  myProfileInputSchema,
} from '@portfolio/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { ApiError, fallbackErrorMessage } from '../../lib/api';
import { queries } from '../../lib/queries/content';
import { overviewQuery } from '../../lib/queries/overview';
import { checkFile, uploadFile } from '../../lib/upload';
import { Button, Card, Checkbox, useToast } from '../ui';
import { AutoSaveInput } from './AutoSaveInput';
import { saveHeroHeadline, saveMyProfile, saveWebsiteSettings } from './save';

const imageTypes = Object.entries(allowedFileFormats)
  .filter(([, rules]) => rules.fileType === 'image')
  .map(([type]) => type);

/** Profile & hero (DESIGN.md §4.3): photo, greeting, a tagline per side, open-to-work badge. */
export function ProfileHeroCard() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const profile = useQuery(queries.myProfile).data;
  const settings = useQuery(queries.websiteSettings).data;
  const developerHero = useQuery(queries.heroSection('developer')).data;
  const creatorHero = useQuery(queries.heroSection('creator')).data;
  const photo = useQuery({
    ...queries.uploadedFile(profile?.profilePhotoId ?? ''),
    enabled: Boolean(profile?.profilePhotoId),
  }).data;

  const fileInput = useRef<HTMLInputElement>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [savedNote, setSavedNote] = useState(false);
  const saved = () => {
    setSavedNote(true);
    setTimeout(() => setSavedNote(false), 2500);
  };
  const fail = (error: unknown) =>
    toast.error(error instanceof ApiError ? error.message : fallbackErrorMessage);

  const changePhoto = async (file: File | undefined) => {
    if (!file) return;
    const problem = checkFile(file, imageTypes);
    if (problem) {
      toast.error(problem);
      return;
    }
    setPhotoBusy(true);
    try {
      const uploaded = await uploadFile(file);
      await saveMyProfile(queryClient, { profilePhotoId: uploaded.id });
      void queryClient.invalidateQueries({ queryKey: ['uploaded-files'] });
      void queryClient.invalidateQueries({ queryKey: overviewQuery.queryKey });
      saved();
    } catch (error) {
      fail(error);
    } finally {
      setPhotoBusy(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const removePhoto = async () => {
    setPhotoBusy(true);
    try {
      await saveMyProfile(queryClient, { profilePhotoId: null });
      saved();
    } catch (error) {
      fail(error);
    } finally {
      setPhotoBusy(false);
    }
  };

  const badgeText = settings?.openToWorkBadgeText || 'Open to work';

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="t-card-title text-text">Profile &amp; hero</h2>
        <p aria-live="polite" className="t-small text-success">
          {savedNote ? 'Saved' : ''}
        </p>
      </div>

      <div className="flex items-center gap-4">
        <div className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-accent bg-surface-2 shadow-btn">
          {photo ? (
            <img
              src={photo.url}
              alt={photo.altText || 'Profile photo'}
              className="size-full object-cover"
            />
          ) : (
            <span className="t-small text-subtle">Photo</span>
          )}
        </div>
        <input
          ref={fileInput}
          type="file"
          accept={imageTypes.join(',')}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => void changePhoto(event.target.files?.[0])}
        />
        <Button loading={photoBusy} onClick={() => fileInput.current?.click()}>
          Replace photo
        </Button>
        {profile?.profilePhotoId && (
          <Button variant="ghost" disabled={photoBusy} onClick={() => void removePhoto()}>
            Remove
          </Button>
        )}
      </div>

      <AutoSaveInput
        label="Greeting"
        value={profile?.greetingText ?? ''}
        schema={myProfileInputSchema.shape.greetingText}
        onSave={(greetingText) => saveMyProfile(queryClient, { greetingText })}
        onSaved={saved}
      />
      <AutoSaveInput
        label="Developer tagline"
        value={developerHero?.headlineText ?? ''}
        schema={heroSectionInputSchema.shape.headlineText}
        onSave={(text) => saveHeroHeadline(queryClient, 'developer', text)}
        onSaved={saved}
      />
      <AutoSaveInput
        label="Creator tagline"
        value={creatorHero?.headlineText ?? ''}
        schema={heroSectionInputSchema.shape.headlineText}
        onSave={(text) => saveHeroHeadline(queryClient, 'creator', text)}
        onSaved={saved}
      />

      <Checkbox
        id="open-to-work"
        label={`Show “${badgeText}” badge`}
        checked={settings?.showOpenToWorkBadge ?? false}
        disabled={!settings}
        onChange={(event) =>
          void saveWebsiteSettings(queryClient, { showOpenToWorkBadge: event.target.checked })
            .then(saved)
            .catch(fail)
        }
        labelFirst
      />
    </Card>
  );
}
