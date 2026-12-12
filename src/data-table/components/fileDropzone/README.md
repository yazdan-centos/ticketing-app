# FileDropzone

Drop these into your project (paths are relative to the project root):

- `src/components/ui/dropzone/*`  (component, queue hook, helpers, icons)
- `src/i18n/uploadFa.ts`

Two one-line edits:

1. `src/i18n/fa.ts` — add the import and the property
   ```ts
   import { uploadFa } from './uploadFa';
   export const fa = {
     upload: uploadFa,
     // ...existing keys
   ```
2. `src/components/ui/index.ts` — optional re-export: `export * from './dropzone';`

## Usage

```tsx
import { FileDropzone } from '@/components/ui/dropzone';

// 1) Auto-upload with progress (like the attached list)
<FileDropzone
  maxFileSize={10 * 1024 * 1024}
  accept={['image/*', '.pdf', '.zip']}
  upload={(file, { onProgress, signal }) =>
    attachmentService.upload(ticketId, file, onProgress, signal)}
  onUploaded={() => queryClient.invalidateQueries({ queryKey: queryKeys.tickets.detail(ticketId) })}
/>

// 2) Collect only (e.g. inside a modal form; upload after the ticket is created)
<FileDropzone multiple maxFiles={5} onFilesChange={setFiles} />
```

`upload` must reject on failure and should pass `signal` to axios (`{ signal }`) so Cancel really aborts the request.
