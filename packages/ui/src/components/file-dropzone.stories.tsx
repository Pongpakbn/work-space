import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { FileDropzone } from './file-dropzone.js';
import { Field } from './field.js';
import { sampleFiles } from '../test/fixtures.js';
import { useT } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Forms/FileDropzone',
  component: FileDropzone,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `Pick one file by dropping it or clicking, instead of the browser's own "Choose file / No file chosen" input, which cannot be localised or styled. Once chosen, it shows the file name and size and can be replaced.

**Use** it inside a Field for one file. For several files, or uploads that show progress per file, build on it in the product (the design system has no multi-file uploader yet).

**Accessibility:** the real \`<input type="file">\` stays in the DOM, visually hidden, so labels, keyboard focus, form semantics and the browser's \`accept\` filter keep working. Drops ignore \`accept\`, so check the type in \`onFileChange\` when it matters.

**Tokens:** \`control.*\` (border, focus, invalid), \`background.subtle\` (drag-over).

**Products may** set \`accept\`, a hint ("PDF up to 20 MB") and the invalid state. **Products may not** hide the hint about allowed types and sizes when there are limits.

**References:** MDN [input type="file"](https://developer.mozilla.org/docs/Web/HTML/Element/input/file) · [GOV.UK file upload](https://design-system.service.gov.uk/components/file-upload/) · Contract: \`docs/architecture/05 §FileDropzone\``,
      },
    },
  },
} satisfies Meta<typeof FileDropzone>;
export default meta;
type Story = StoryObj<typeof meta>;

export const States: Story = {
  args: { file: null, onFileChange: () => {} },
  render: function Render() {
    const t = useT();
    const [file, setFile] = useState<File | null>(null);
    return (
      <div className="flex max-w-md flex-col gap-stack-lg">
        <Field label={t('รายงานโปรเจกต์', 'Project report')}>
          <FileDropzone accept=".pdf,application/pdf" file={file} onFileChange={setFile} hint={t('PDF ไม่เกิน 20 MB', 'PDF up to 20 MB')} />
        </Field>
        <Field label={t('เลือกไฟล์แล้ว', 'With a file')}>
          <FileDropzone file={new File(['x'.repeat(860_000)], sampleFiles.report)} onFileChange={() => {}} />
        </Field>
        <Field label={t('ปิดใช้งาน', 'Disabled')} disabled>
          <FileDropzone file={null} onFileChange={() => {}} />
        </Field>
      </div>
    );
  },
};
